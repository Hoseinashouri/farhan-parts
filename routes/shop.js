// ============ Category & Brand Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired, isAdmin } = require('../middleware/auth');

// GET /api/categories
router.get('/categories', (req, res) => {
  const db = loadDB();
  const categories = db.categories.map(cat => ({
    ...cat,
    product_count: db.products.filter(p => p.category === cat.id).length
  }));
  res.json({ success: true, data: categories });
});

// GET /api/brands
router.get('/brands', (req, res) => {
  const db = loadDB();
  const brands = db.brands.map(b => ({
    ...b,
    product_count: db.products.filter(p => p.brand?.toLowerCase() === b.id).length
  }));
  res.json({ success: true, data: brands });
});

// GET /api/cars
router.get('/cars', (req, res) => {
  const db = loadDB();
  res.json({ success: true, data: db.cars });
});

// GET /api/settings
router.get('/settings', (req, res) => {
  const db = loadDB();
  res.json({ success: true, data: db.settings });
});

// GET /api/banners
router.get('/banners', (req, res) => {
  const db = loadDB();
  res.json({ success: true, data: db.banners.filter(b => b.active) });
});

// Admin: CRUD operations
router.post('/categories', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  const cat = { id: Date.now().toString(), ...req.body, product_count: 0 };
  db.categories.push(cat);
  saveDB();
  res.json({ success: true, data: cat });
});

router.put('/categories/:id', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.categories.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'دسته‌بندی یافت نشد' });
  Object.assign(db.categories[idx], req.body);
  saveDB();
  res.json({ success: true, data: db.categories[idx] });
});

router.delete('/categories/:id', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.categories.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'یافت نشد' });
  db.categories.splice(idx, 1);
  saveDB();
  res.json({ success: true, message: 'حذف شد' });
});

// Orders API
router.get('/orders', authRequired, async (req, res) => {
  const db = loadDB();
  if (req.user.role === 'admin') {
    res.json({ success: true, data: db.orders.reverse() });
  } else {
    const myOrders = db.orders.filter(o => o.user_id === req.user.id).reverse();
    res.json({ success: true, data: myOrders });
  }
});

router.get('/orders/:id', authRequired, (req, res) => {
  const db = loadDB();
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order || (order.user_id !== req.user.id && req.user.role !== 'admin')) {
    return res.status(404).json({ success: false, message: 'سفارش یافت نشد' });
  }
  res.json({ success: true, data: order });
});

router.put('/orders/:id/status', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.orders.findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'سفارش یافت نشد' });
  
  db.orders[idx].status = req.body.status;
  db.orders[idx].tracking_code = req.body.tracking_code || '';
  db.orders[idx].updated_at = Date.now();
  saveDB();
  res.json({ success: true, data: db.orders[idx] });
});

module.exports = router;
