// SEO + SSR helpers (server-side only)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const configPath = path.join(ROOT, 'config', 'seo.json');

function getConfig() {
  try { return JSON.parse(fs.readFileSync(configPath, 'utf8')); }
  catch (e) { return { baseUrl: 'http://localhost:3000', siteName: 'فرهان پارت', googleSiteVerification: '', business: {} }; }
}

function baseUrl() { return String(getConfig().baseUrl || 'http://localhost:3000').replace(/\/$/, ''); }
function abs(p) { return baseUrl() + (p.startsWith('/') ? p : '/' + p); }
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function json(v) { return JSON.stringify(v).replace(/</g, '\\u003c'); }

function toFa(n) { return String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]); }
function formatPrice(n) { return toFa(Number(n || 0).toLocaleString('en-US')) + ' تومان'; }
function finalPrice(p) { return p.discount ? Math.round(Number(p.price) * (1 - Number(p.discount) / 100)) : Number(p.price); }
function compressedImage(src) {
  return String(src || '').replace(/(^|\/)uploads\/products\//, '$1uploads/products-compressed/');
}

function globalJsonLd() {
  const c = getConfig();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        '@id': abs('/#business'),
        'additionalType': 'https://schema.org/AutoPartsStore',
        'name': c.business.name || c.siteName,
        'url': abs('/'),
        'telephone': c.business.telephone,
        'email': c.business.email,
        'priceRange': c.business.priceRange,
        'openingHours': c.business.openingHours,
        'address': Object.assign({ '@type': 'PostalAddress' }, c.business.address || {}),
        'geo': Object.assign({ '@type': 'GeoCoordinates' }, c.business.geo || {})
      },
      {
        '@type': 'WebSite',
        '@id': abs('/#website'),
        'url': abs('/'),
        'name': c.siteName,
        'inLanguage': 'fa-IR',
        'publisher': { '@id': abs('/#business') }
      }
    ]
  };
}

function articleJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': abs('/blog.html#blog'),
    'url': abs('/blog.html'),
    'name': 'مجله فرهان پارت — راهنمای خرید و نگهداری خودرو',
    'inLanguage': 'fa-IR',
    'publisher': { '@id': abs('/#business') }
  };
}

function contentArticleJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': abs('/blog.html#article'),
    'headline': 'راهنمای خرید و نگهداری لوازم یدکی خودرو',
    'description': 'مقالات تخصصی درباره خرید لوازم یدکی، نگهداری خودرو و معرفی قطعات اصلی.',
    'inLanguage': 'fa-IR',
    'datePublished': '2026-01-01',
    'author': { '@id': abs('/#business') },
    'publisher': { '@id': abs('/#business') },
    'mainEntityOfPage': abs('/blog.html')
  };
}

function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': items.map((it, i) => ({
      '@type': 'ListItem',
      'position': i + 1,
      'name': it.name,
      'item': it.url ? abs(it.url) : undefined
    }))
  };
}

function productJsonLd(p) {
  const url = abs('/product.html?id=' + encodeURIComponent(p.id));
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': url + '#product',
    'name': p.name,
    'description': p.description || '',
    'sku': p.sku || p.id,
    'image': [abs(compressedImage(p.image || (p.images || [])[0] || ''))],
    'brand': { '@type': 'Brand', 'name': p.brand || 'فرهان پارت' },
    'category': p.category || '',
    'audience': { '@type': 'Audience', 'audienceType': ' owners of ' + (p.compatible_cars || []).join(', ') },
    'offers': {
      '@type': 'Offer',
      'url': url,
      'priceCurrency': 'IRR',
      'price': finalPrice(p),
      'availability': p.stock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      'seller': { '@id': abs('/#business') }
    }
  };
}

function itemListJsonLd(products) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    'numberOfItems': products.length,
    'itemListElement': products.slice(0, 20).map((p, i) => ({
      '@type': 'ListItem',
      'position': i + 1,
      'url': abs('/product.html?id=' + encodeURIComponent(p.id)),
      'name': p.name
    }))
  };
}

function stripExistingSeo(html) {
  return html
    .replace(/<link[^>]*rel=["']canonical["'][^>]*>/gi, '')
    .replace(/<meta[^>]*name=["']robots["'][^>]*>/gi, '')
    .replace(/<meta[^>]*name=["']google-site-verification["'][^>]*>/gi, '');
}

function setTitle(html, title) {
  if (/<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title\b([^>]*)>[\s\S]*?<\/title>/i, (m, attrs) => `<title${attrs}>${esc(title)}</title>`);
  }
  return html.replace('</head>', `<title>${esc(title)}</title></head>`);
}

function setDescription(html, description) {
  if (/<meta[^>]*name=["']description["'][^>]*>/i.test(html)) {
    return html.replace(/<meta[^>]*name=["']description["'][^>]*>/i, `<meta name="description" content="${esc(description)}">`);
  }
  return html.replace('</head>', `<meta name="description" content="${esc(description)}">\n</head>`);
}

function injectHead(html, opts) {
  const o = opts || {};
  html = stripExistingSeo(html);
  const cfg = getConfig();
  const snippet = [];

  if (cfg.googleSiteVerification) {
    snippet.push(`<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">`);
  }
  snippet.push(`<link rel="canonical" href="${esc(abs(o.canonical || '/'))}">`);
  snippet.push(`<meta name="robots" content="${esc(o.robots || 'index, follow')}">`);
  if (o.jsonLd) {
    const graphs = Array.isArray(o.jsonLd) ? o.jsonLd : [o.jsonLd];
    graphs.forEach(g => snippet.push(`<script type="application/ld+json">${json(g)}</script>`));
  }
  if (!html.includes('fonts.googleapis.com')) {
    snippet.push('<link rel="preconnect" href="https://fonts.googleapis.com">');
    snippet.push('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
  }

  return html.replace('</head>', snippet.join('\n') + '\n</head>');
}

function productCardHTML(p) {
  const img = compressedImage(p.image || (p.images || [])[0] || '');
  const name = esc(p.name);
  const id = esc(p.id);
  const price = formatPrice(finalPrice(p));
  return `<a class="product-card" href="product.html?id=${encodeURIComponent(p.id)}" aria-label="مشاهده و خرید ${name}">
    <div class="product-img">
      <img src="${esc(img)}" alt="${name}" loading="lazy" width="300" height="300">
      ${p.discount ? `<span class="product-badge">${p.discount}٪</span>` : ''}
      <span class="product-status ${p.stock !== false ? 'in' : 'out'}">${p.stock !== false ? '✓ موجود' : '✕ ناموجود'}</span>
    </div>
    <div class="product-info">
      <div class="product-brand">${esc(p.brand || '')}</div>
      <div class="product-name">${name}</div>
      <div class="product-price"><span class="product-new-price">${price}</span></div>
    </div>
  </a>`;
}

function replaceOnce(html, from, to) {
  if (!html.includes(from)) return html;
  return html.replace(from, to);
}

function renderProductPage(html, p, related) {
  const catNames = { brakes: 'ترمز', suspension: 'جلوبندی و تعلیق', engine: 'موتوری', electric: 'برقی و سنسور', filters: 'فیلترها', cooling: 'خنککننده' };
  const catName = catNames[p.category] || 'قطعات خودرو';
  const img = compressedImage(p.image || (p.images || [])[0] || '');
  const specs = Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('') || '<tr><td colspan="2">مشخصاتی ثبت نشده</td></tr>';
  const cars = (p.compatible_cars || []).map(c => `<span class="pd-car-tag">${esc(c)}</span>`).join('') || '<span style="color:var(--text-muted)">—</span>';

  html = setTitle(html, `${p.name} | خرید آنلاین | فرهان پارت`);
  html = setDescription(html, `خرید ${p.name} - ${p.brand || 'برند معتبر'} با قیمت ${formatPrice(finalPrice(p))} و ارسال سریع. مشخصات و خودروهای سازگار را ببینید.`);
  html = injectHead(html, {
    canonical: '/product.html?id=' + encodeURIComponent(p.id),
    jsonLd: [
      globalJsonLd(),
      productJsonLd(p),
      breadcrumbJsonLd([
        { name: 'خانه', url: '/' },
        { name: 'فروشگاه', url: '/shop-full.html' },
        { name: catName, url: '/shop-full.html?cat=' + encodeURIComponent(p.category || '') },
        { name: p.name }
      ])
    ]
  });

  html = html.replace(/<img id="pdMainImg"[^>]*>/i, `<img id="pdMainImg" src="${esc(img)}" alt="${esc(p.name)}" width="800" height="800">`);
  html = replaceOnce(html, '<h1 class="pd-name" id="pdName">در حال بارگذاری...</h1>', `<h1 class="pd-name" id="pdName">${esc(p.name)}</h1>`);
  html = replaceOnce(html, '<div class="pd-brand-badge" id="pdBrandBadge">برند</div>', `<div class="pd-brand-badge" id="pdBrandBadge">🏭 ${esc(p.brand || 'فرهان پارت')}</div>`);
  html = replaceOnce(html, '<div class="pd-sku" id="pdSku"></div>', `<div class="pd-sku" id="pdSku">کد کالا: ${esc(p.sku || p.id)}</div>`);
  html = replaceOnce(html, '<span id="pdNewPrice"></span>', `<span id="pdNewPrice">${formatPrice(finalPrice(p))}</span>`);
  html = replaceOnce(html, '<span class="pd-old-price" id="pdOldPrice"></span>', `<span class="pd-old-price" id="pdOldPrice">${p.originalPrice ? formatPrice(p.originalPrice) : ''}</span>`);
  html = replaceOnce(html, '<div class="pd-stock" id="pdStock"></div>', `<div class="pd-stock ${p.stock !== false ? 'in' : 'out'}" id="pdStock">${p.stock !== false ? '✅ موجود در انبار' : '❌ ناموجود'}</div>`);
  html = replaceOnce(html, '<p class="pd-desc-text" id="pdDesc"></p>', `<p class="pd-desc-text" id="pdDesc">${esc(p.description || '')}</p>`);
  html = replaceOnce(html, '<table class="pd-specs-table" id="pdSpecsTable"></table>', `<table class="pd-specs-table" id="pdSpecsTable">${specs}</table>`);
  html = replaceOnce(html, '<div class="pd-cars-tags" id="pdCarsTags"></div>', `<div class="pd-cars-tags" id="pdCarsTags">${cars}</div>`);

  const crumb = `<nav class="breadcrumb" style="margin-bottom:20px" aria-label="مسیر دسترسی"><a href="index.html">خانه</a><span class="sep">/</span><a href="shop-full.html">فروشگاه</a><span class="sep">/</span><a href="shop-full.html?cat=${encodeURIComponent(p.category || '')}">${esc(catName)}</a><span class="sep">/</span><span class="current" id="pdBcCat">${esc(catName)}</span></nav>`;
  html = html.replace(/<nav class="breadcrumb"[^>]*>[\s\S]*?<\/nav>/i, crumb);
  html = replaceOnce(html, '<div class="products-grid" id="pdRelatedGrid"></div>', `<div class="products-grid" id="pdRelatedGrid">${(related || []).map(productCardHTML).join('')}</div>`);

  const ssr = `<script>window.__SSR_PRODUCT__=${json(p)};window.__SSR_RELATED__=${json(related || [])};</script>`;
  html = /<body[^>]*>/i.test(html) ? html.replace(/<body[^>]*>/i, m => m + '\n' + ssr) : html.replace('</body>', ssr + '\n</body>');
  return html;
}

function filterProducts(products, query) {
  const norm = s => String(s || '').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  let list = [...products];
  if (query.q) {
    const q = norm(query.q);
    list = list.filter(p => norm(`${p.name} ${p.brand} ${p.sku} ${p.description}`).includes(q));
  }
  if (query.cat) list = list.filter(p => p.category === query.cat);
  if (query.sale === '1') list = list.filter(p => Number(p.discount) > 0);
  return list;
}

function renderShopPage(html, products, query) {
  const filtered = filterProducts(products, query || {});
  const titles = {
    q: query?.q ? `جستجوی «${query.q}» | لوازم یدکی | فرهان پارت` : null,
    cat: query?.cat ? `خرید قطعات ${query.cat} | فرهان پارت` : null,
    sale: query?.sale === '1' ? 'فروش ویژه لوازم یدکی خودرو | فرهان پارت' : null
  };
  html = setTitle(html, titles.q || titles.cat || titles.sale || 'فروشگاه لوازم یدکی خودرو | خرید آنلاین قطعات | فرهان پارت');
  html = setDescription(html, 'خرید آنلاین لوازم یدکی خودرو با ضمانت اصالت، قیمت مناسب و ارسال سریع. لنت ترمز، جلوبندی، موتوری، فیلتر و قطعات برقی.');
  html = injectHead(html, {
    canonical: '/shop-full.html',
    jsonLd: [globalJsonLd(), itemListJsonLd(filtered)]
  });
  const cards = filtered.slice(0, 12).map(productCardHTML).join('') || '<p style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted)">محصولی یافت نشد.</p>';
  html = replaceOnce(html, '<div class="shop-grid" id="productsGrid">\n', `<div class="shop-grid" id="productsGrid">\n      ${cards}\n`);
  const ssr = `<script>window.__SSR_PRODUCTS__=${json(products)};</script>`;
  html = /<body[^>]*>/i.test(html) ? html.replace(/<body[^>]*>/i, m => m + '\n' + ssr) : html.replace('</body>', ssr + '\n</body>');
  return html;
}

function renderGenericPage(html, filePath, query) {
  const names = {
    'index.html': ['خانه', 'فروشگاه تخصصی لوازم یدکی خودرو فرهان پارت | مشهد', 'خرید آنلاین لوازم یدکی اصل و باکیفیت خودرو در مشهد با قیمت مناسب و ارسال سریع. لنت ترمز، جلوبندی، فیلتر و قطعات موتوری.'],
    'about.html': ['درباره ما', 'درباره فرهان پارت | فروشگاه لوازم یدکی مشهد', 'درباره فرهان پارت، فروشگاه تخصصی لوازم یدکی خودرو در مشهد با سالها تجربه، ضمانت اصالت کالا و پشتیبانی حرفهای.'],
    'contact.html': ['تماس با ما', 'تماس با فرهان پارت | آدرس و شماره تلفن مشهد', 'اطلاعات تماس، آدرس و نقشه فروشگاه فرهان پارت در مشهد، اقدسیه ۲۲، رزم ۵. تلفن ۰۹۱۵۰۷۷۰۰۳۱.'],
    'blog.html': ['مجله', 'مجله فرهان پارت | راهنمای خرید و نگهداری خودرو', 'مقالات و راهنمای خرید لوازم یدکی خودرو، نگهداری خودرو و معرفی قطعات اصلی از کارشناسان فرهان پارت.'],
    'faq.html': ['سوالات متداول', 'سوالات متداول خرید لوازم یدکی | فرهان پارت', 'پاسخ به سوالات متداول درباره خرید لوازم یدکی، ارسال، ضمانت بازگشت و اصالت کالا در فرهان پارت.'],
    'credit.html': ['خرید اعتباری', 'خرید اعتباری لوازم یدکی خودرو | فرهان پارت', 'خرید اقساطی و اعتباری لوازم یدکی خودرو با اسنپپی و دیجیپی در فرهان پارت مشهد.'],
    'wishlist.html': ['علاقهمندیها', 'علاقهمندیها | فرهان پارت', 'محصولات ذخیره شده در لیست علاقهمندیهای فرهان پارت.'],
    'track-order.html': ['پیگیری سفارش', 'پیگیری سفارش آنلاین | فرهان پارت', 'وضعیت سفارش خود را با شماره سفارش و شماره تلفن در فرهان پارت پیگیری کنید.'],
    'checkout.html': ['تسویه حساب', 'تسویه حساب و پرداخت امن | فرهان پارت', 'تکمیل اطلاعات تحویل و پرداخت امن سفارش لوازم یدکی خودرو در فرهان پارت.'],
    'login.html': ['ورود و ثبت نام', 'ورود و ثبت نام کاربری | فرهان پارت', 'ورود به حساب کاربری یا ثبت نام در فرهان پارت برای خرید و پیگیری سفارشها.'],
    'account.html': ['حساب کاربری', 'حساب کاربری من | فرهان پارت', 'مشاهده سفارشها، اطلاعات حساب و علاقهمندیها در فرهان پارت.'],
    'payment-gateway.html': ['درگاه پرداخت', 'درگاه پرداخت امن | فرهان پارت', 'صفحه پرداخت امن سفارش فرهان پارت.'],
    '404.html': ['صفحه پیدا نشد', 'صفحه پیدا نشد | فرهان پارت', 'صفحهای که دنبال میکنید پیدا نشد. به صفحه اصلی یا فروشگاه لوازم یدکی فرهان پارت برگردید.']
  };
  const key = path.basename(filePath);
  const meta = names[key];
  const canonical = key === 'index.html' ? '/' : '/' + key;
  const private = ['checkout.html', 'login.html', 'account.html', 'wishlist.html', 'payment-gateway.html', '404.html'].includes(key);
  if (meta) {
    html = setTitle(html, meta[1]);
    html = setDescription(html, meta[2]);
  }
  html = injectHead(html, {
    canonical,
    robots: private ? 'noindex, follow' : 'index, follow',
    jsonLd: key === 'blog.html' ? [globalJsonLd(), articleJsonLd(), contentArticleJsonLd()] : [globalJsonLd()]
  });
  return { html, private };
}

function sitemapXml(products) {
  const urls = [
    ['/', 'daily', '1.0'],
    ['/shop-full.html', 'daily', '0.9'],
    ['/about.html', 'monthly', '0.7'],
    ['/contact.html', 'monthly', '0.7'],
    ['/blog.html', 'weekly', '0.8'],
    ['/faq.html', 'monthly', '0.6'],
    ['/credit.html', 'monthly', '0.7'],
    ['/track-order.html', 'monthly', '0.5']
  ].concat((products || []).map(p => ['/product.html?id=' + encodeURIComponent(p.id), 'weekly', '0.7']));

  const today = new Date().toISOString().slice(0, 10);
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(([u, freq, pr]) => `  <url>\n    <loc>${esc(abs(u))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${pr}</priority>\n  </url>`).join('\n') +
    '\n</urlset>\n';
}

module.exports = {
  getConfig, baseUrl, abs, esc, formatPrice, finalPrice, compressedImage,
  globalJsonLd, productJsonLd, productCardHTML,
  injectHead, setTitle, setDescription,
  renderProductPage, renderShopPage, renderGenericPage, filterProducts,
  sitemapXml
};
