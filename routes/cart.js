// ============ Cart & Checkout Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired } = require('../middleware/auth');

// POST /api/cart/add
router.post('/add', (req, res) => {
  try {
    const { product_id, quantity = 1 } = req.body;
    if (!product_id) {
      return res.status(400).json({ success: false, message: 'شناسه محصول الزامی است' });
    }

    const db = loadDB();
    const product = db.products.find(p => p.id === product_id || p.sku === product_id);
    if (!product) return res.status(404).json({ success: false, message: 'محصول یافت نشد' });
    if (!product.stock) return res.status(400).json({ success: false, message: 'این محصول موجود نیست' });
    if (quantity < 1) return res.status(400).json({ success: false, message: 'تعداد باید حداقل 1 باشد' });

    // Read cart from cookies or header
    let cart = [];
    const cookieHeader = req.headers.cookie || '';
    const match = cookieHeader.match(/cart=([^;]+)/);
    if (match) {
      try { cart = JSON.parse(decodeURIComponent(match[1])); } catch {}
    }

    const existing = cart.find(item => item.product_id === product.id);
    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.push({ product_id: product.id, name: product.name, sku: product.sku, price: product.price, quantity, image: product.image });
    }

    // Save cart cookie (7 days)
    res.cookie('cart', encodeURIComponent(JSON.stringify(cart)), { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true });
    
    const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    res.json({ success: true, message: 'به سبد اضافه شد', data: { count: cart.reduce((s,i) => s+i.quantity, 0), total } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/cart
router.get('/', (req, res) => {
  try {
    const cookieHeader = req.headers.cookie || '';
    const match = cookieHeader.match(/cart=([^;]+)/);
    let cart = [];
    if (match) {
      try { cart = JSON.parse(decodeURIComponent(match[1])); } catch {}
    }

    const db = loadDB();
    const items = cart.map(item => {
      const product = db.products.find(p => p.id === item.product_id);
      return {
        ...item,
        product: product || null,
        stock: product?.stock ?? false,
        price_after_discount: product ? product.price - (product.price * (product.discount || 0) / 100) : item.price
      };
    }).filter(item => item.product !== null);

    const subtotal = items.reduce((s, i) => s + i.price_after_discount * i.quantity, 0);
    const discount = items.reduce((s, i) => {
      if (i.product?.discount) return s + (i.product.price - i.price_after_discount) * i.quantity;
      return s;
    }, 0);
    const shipping = subtotal >= (db.settings.free_shipping_min || 5000000) ? 0 : (db.settings.shipping_cost || 35000);
    const tax = Math.round(subtotal * 0.09);
    const total = subtotal + shipping;

    res.json({ success: true, data: { items, subtotal, discount, shipping, tax, total } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/cart/update
router.put('/update', (req, res) => {
  const { product_id, quantity } = req.body;
  if (!product_id || quantity < 0) {
    return res.status(400).json({ success: false, message: 'مقادیر نامعتبر' });
  }

  let cart = [];
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/cart=([^;]+)/);
  if (match) {
    try { cart = JSON.parse(decodeURIComponent(match[1])); } catch {}
  }

  const idx = cart.findIndex(i => i.product_id === product_id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'محصول در سبد نیست' });

  if (quantity <= 0) {
    cart.splice(idx, 1);
  } else {
    cart[idx].quantity = quantity;
  }

  res.cookie('cart', encodeURIComponent(JSON.stringify(cart)), { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true });
  res.json({ success: true });
});

// POST /api/cart/remove
router.post('/remove', (req, res) => {
  const { product_id } = req.body;
  let cart = [];
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/cart=([^;]+)/);
  if (match) {
    try { cart = JSON.parse(decodeURIComponent(match[1])); } catch {}
  }

  cart = cart.filter(i => i.product_id !== product_id);
  res.cookie('cart', encodeURIComponent(JSON.stringify(cart)), { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true });
  res.json({ success: true });
});

// POST /api/cart/clear
router.post('/clear', (req, res) => {
  res.clearCookie('cart');
  res.json({ success: true });
});

// POST /api/checkout - Place order
router.post('/checkout', authRequired, (req, res) => {
  try {
    const db = loadDB();
    const { items, shipping_method, payment_method, notes } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'سبد خرید خالی است' });
    }

    let subtotal = 0;
    for (const item of items) {
      const product = db.products.find(p => p.id === item.product_id);
      if (!product || !product.stock) {
        return res.status(400).json({ success: false, message: `محصول ${item.name} موجود نیست` });
      }
      const price = product.price - (product.price * (product.discount || 0) / 100);
      subtotal += price * item.quantity;
      
      // Decrease stock
      product.stock = product.stock > item.quantity ? product.stock - item.quantity : false;
      product.sales = (product.sales || 0) + item.quantity;
    }

    const shipping = subtotal >= (db.settings.free_shipping_min || 5000000) ? 0 : (db.settings.shipping_cost || 35000);
    const tax = Math.round(subtotal * 0.09);
    const total = subtotal + shipping;

    const order = {
      id: 'FP-' + Date.now().toString().slice(-6),
      user_id: req.user.id,
      user_name: req.user.name,
      user_phone: req.user.phone,
      items,
      subtotal,
      discount: 0,
      shipping,
      tax,
      total,
      shipping_address: req.body.shipping_address,
      city: req.body.city,
      postal_code: req.body.postal_code,
      payment_method,
      status: 'pending',
      tracking_code: '',
      notes: notes || '',
      created_at: Date.now(),
      updated_at: Date.now()
    };

    db.orders.push(order);
    saveDB();
    
    // Trigger admin notification for new order
    try {
      const http = require('http');
      const notifyConfig = db.config?.notifications || {};
      if (notifyConfig.enabled !== false) {
        const notifMsg = JSON.stringify({ 
          text: `🔔 سفارش جدید ثبت شد!\n\nکد: ${order.id}\nمشتری: ${order.user_name}\nتلفن: ${order.user_phone}\nمبلغ: ${order.total.toLocaleString()} تومان\nوضعیت: در انتظار پرداخت` 
        });
        
        // Send webhook if configured
        if (notifyConfig.webhook_url) {
          const url = new URL(notifyConfig.webhook_url);
          const reqOpts = {
            hostname: url.hostname, port: url.port, path: url.pathname,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(notifMsg) }
          };
          const notifyReq = http.request(reqOpts, (res) => console.log('Notification sent:', res.statusCode));
          notifyReq.on('error', e => console.error('Notify error:', e));
          notifyReq.write(notifMsg);
          notifyReq.end();
        }
      }
    } catch(e) { console.error('Notification error:', e); }

    // Clear cart
    res.clearCookie('cart');

    res.json({ success: true, message: 'سفارش با موفقیت ثبت شد', data: { order_id: order.id, total: order.total } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
