// ============ Main Server ============
const { loadLocalEnv } = require('./lib/env');
loadLocalEnv();
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const seo = require('./utils/seo');
const files = require('./lib/files');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'frhan-secret-key';
const IS_NETLIFY = process.env.NETLIFY === 'true' || process.env.NETLIFY_SERVER === 'true';

// Initialize DB
const { loadDB, saveDB } = require('./models/db');
loadDB();

// Middleware
app.use(cors());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Add no-cache headers for HTML pages
app.use((req, res, next) => {
  if (req.path.endsWith('.html')) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  next();
});

// ============ SEO / SSR ============
const seoProducts = files.readJSON('data/products.json').products || [];
const LEGACY_REDIRECTS = {
  '/shop.html': '/shop-full.html',
  '/shop-clean.html': '/shop-full.html',
  '/shop-debug.html': '/shop-full.html',
  '/shop-final.html': '/shop-full.html',
  '/shop-final-v2.html': '/shop-full.html',
  '/shop-products.html': '/shop-full.html',
  '/shop-simple.html': '/shop-full.html',
  '/shop-simple-final.html': '/shop-full.html',
  '/shop-static.html': '/shop-full.html',
  '/shop-v2.html': '/shop-full.html',
  '/shop-v3.html': '/shop-full.html',
  '/shop-v4.html': '/shop-full.html',
  '/shop-v5.html': '/shop-full.html',
  '/shop-working.html': '/shop-full.html',
  '/temp-products.html': '/shop-full.html'
};

function sendNotFound(req, res) {
  if (!files.exists('404.html')) return res.status(404).send('404 - Not Found');
  const html = seo.renderGenericPage(files.readText('404.html'), '404.html', req.query).html;
  res.status(404).type('html').send(html);
}

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    'User-agent: *\n' +
    'Allow: /\n' +
    'Disallow: /admin/\n' +
    'Disallow: /api/\n' +
    'Disallow: /payment-gateway.html\n' +
    'Disallow: /test.html\n\n' +
    'Sitemap: ' + seo.baseUrl() + '/sitemap.xml\n'
  );
});

app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml').send(seo.sitemapXml(seoProducts));
});

app.use((req, res, next) => {
  if (req.method !== 'GET') return next();

  const clean = req.path.replace(/\/$/, '') || '/';
  const legacy = LEGACY_REDIRECTS[clean];
  if (legacy) {
    const qs = req.url.includes('?') ? '?' + req.url.split('?').slice(1).join('?') : '';
    return res.redirect(301, legacy + qs);
  }

  if (!clean.endsWith('.html') && clean !== '/') return next();

  const file = clean === '/' ? 'index.html' : clean.replace(/^\//, '');
  if (!/^[a-zA-Z0-9\-]+\.html$/.test(file)) return next();
  if (!files.exists(file)) return next();

  let html = files.readText(file);
  const query = req.query || {};

  if (file === 'product.html') {
    const product = seoProducts.find(p => p.id === query.id);
    if (!product) return sendNotFound(req, res);
    const related = seoProducts.filter(p => p.id !== product.id && p.category === product.category).slice(0, 4);
    html = seo.renderProductPage(html, product, related);
  } else if (file === 'shop-full.html') {
    html = seo.renderShopPage(html, seoProducts, query);
  } else {
    const rendered = seo.renderGenericPage(html, file, query);
    html = rendered.html;
    if (rendered.private) res.setHeader('X-Robots-Tag', 'noindex, follow');
  }

  res.type('html').send(html);
});

// Never expose internal files / private data through the static server
app.use((req, res, next) => {
  const blocked =
    /^\/(?:data\/db\.json|config\/|models\/|routes\/|utils\/|middleware\/|node_modules\/|pm2\/|\.env|server\.js|package(?:-lock)?\.json|ecosystem\.config\.js)/i.test(req.path);
  if (blocked) return sendNotFound(req, res);
  next();
});

// Static files (versioned assets can be cached by the browser)
app.use(express.static(path.join(__dirname), {
  setHeaders(res, filePath) {
    if (/\.(css|js|png|jpg|jpeg|webp|svg|woff2?)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    }
  }
}));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ============ Routes ============
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/import', require('./routes/import'));
app.use('/api/admin/users', require('./routes/admin-users'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api', require('./routes/shop'));

// Admin auth middleware
function adminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : req.cookies?.token;
  if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') return res.status(403).json({ success: false, message: 'فقط مدیر' });
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'توکن نامعتبر' });
  }
}

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { phone, password } = req.body;
  const db = loadDB();
  const user = db.users.find(u => u.phone === phone && u.role === 'admin');
  const bcrypt = require('bcryptjs');
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ success: false, message: 'اطلاعات وارد شده اشتباه است' });
  }
  const token = jwt.sign({ id: user.id, phone: user.phone, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.json({ success: true, data: { token, name: user.name } });
});

// Order tracking API
app.post('/api/orders/track', (req, res) => {
  const { order_id, phone } = req.body;
  const db = loadDB();
  const order = db.orders?.find(o => o.id === order_id && o.user_phone === phone);
  if (!order) return res.json({ success: false, message: 'سفارشی با این مشخصات یافت نشد' });
  res.json({ success: true, data: order });
});

// Create admin user if not exists
function ensureAdmin() {
  const db = loadDB();
  const bcrypt = require('bcryptjs');
  const adminExists = db.users.some(u => u.role === 'admin');
  if (!adminExists) {
    db.users.push({
      id: 'admin-001',
      name: 'مدیر سیستم',
      phone: process.env.ADMIN_PHONE || '09120000000',
      password: bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123'),
      role: 'admin',
      created_at: Date.now()
    });
    saveDB();
    console.log('✅ ادمین ایجاد شد: ' + (process.env.ADMIN_PHONE || '09120000000') + ' / ' + (process.env.ADMIN_PASSWORD ? '(از متغیر محیطی)' : 'admin123'));
  }
}
if (!IS_NETLIFY) ensureAdmin();

// Blog preview placeholder (no published posts yet)
app.get('/api/blog/posts', (req, res) => {
  res.json({ success: true, data: [] });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() });
});

// Admin pages routing (using middleware instead of wildcards)
app.use((req, res, next) => {
  if (req.path.startsWith('/admin')) {
    return res.type('html').send(files.readText('admin/index.html'));
  }
  next();
});

// Catch-all for SPA routing (non-API, non-admin paths)
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) return next(); // Let API routes handle themselves
  
  const filePath = path.join(__dirname, req.path === '/' ? 'index.html' : req.path);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    sendNotFound(req, res);
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ success: false, message: err.message || 'خطای سرور' });
});

if (!IS_NETLIFY && require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n${'═'.repeat(50)}`);
    console.log('  فرهان پارت - فروشگاه لوازم یدکی خودرو');
    console.log(`${'═'.repeat(50)}\n`);
    console.log(`   🌐 سایت:   http://localhost:${PORT}`);
    console.log(`   🔌 API:     http://localhost:${PORT}/api`);
    console.log(`   👤 مدیریت: http://localhost:${PORT}/admin`);
    console.log(`   📊 سلامت:  http://localhost:${PORT}/api/health\n`);
    console.log(`   🔑 ادمین:   ${process.env.ADMIN_PHONE || '09120000000'} / ${process.env.ADMIN_PASSWORD ? '(از متغیر محیطی)' : 'admin123'}\n`);
  });
}

module.exports = app;
module.exports.ensureAdmin = ensureAdmin;
