// ============ Coupons Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired, isAdmin } = require('../middleware/auth');

// GET /api/coupons - List active coupons
router.get('/', (req, res) => {
  const db = loadDB();
  const coupons = (db.coupons || []).filter(c => c.active && new Date(c.expires_at) > Date.now());
  res.json({ success: true, data: coupons });
});

// POST /api/coupons/validate - Validate coupon code
router.post('/validate', (req, res) => {
  const { code, product_id } = req.body;
  if (!code) return res.status(400).json({ success: false, message: 'کد تخفیف الزامی است' });
  
  const db = loadDB();
  const coupon = db.coupons?.find(c => c.code.toLowerCase() === code.toLowerCase());
  
  if (!coupon) {
    return res.status(404).json({ success: false, message: 'کد تخفیف معتبر نیست' });
  }
  if (!coupon.active) {
    return res.status(400).json({ success: false, message: 'این کد غیرفعال شده است' });
  }
  if (coupon.expires_at && coupon.expires_at < Date.now()) {
    return res.status(400).json({ success: false, message: 'کد تخفیف منقضی شده است' });
  }
  if (coupon.min_order && coupon.min_order > (req.body.total || 0)) {
    return res.status(400).json({ success: false, message: `حداقل سفارش ${coupon.min_order.toLocaleString()} تومان است` });
  }
  if (coupon.max_uses && coupon.usages >= coupon.max_uses) {
    return res.status(400).json({ success: false, message: 'حداکثر استفاده از این کد فرا رسیده' });
  }
  
  let discount = 0;
  if (coupon.type === 'percent') {
    discount = Math.round((req.body.total || 0) * coupon.value / 100);
  } else {
    discount = coupon.value;
  }
  if (coupon.max_discount && discount > coupon.max_discount) {
    discount = coupon.max_discount;
  }
  
  coupon.usages = (coupon.usages || 0) + 1;
  if (req.user) coupon.used_by = [...(coupon.used_by || []), req.user.id];
  saveDB();
  
  res.json({ success: true, data: { code: coupon.code, discount, discount_type: coupon.type, remaining: coupon.value - discount } });
});

// Admin: CRUD
router.post('/', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  db.coupons = db.coupons || [];
  const coupon = { id: 'CPN-' + Date.now(), usages: 0, used_by: [], ...req.body };
  db.coupons.push(coupon);
  saveDB();
  res.json({ success: true, data: coupon });
});

router.put('/coupon/:id', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.coupons?.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'یافت نشد' });
  Object.assign(db.coupons[idx], req.body);
  saveDB();
  res.json({ success: true, data: db.coupons[idx] });
});

router.delete('/coupon/:id', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  db.coupons = db.coupons?.filter(c => c.id !== req.params.id) || [];
  saveDB();
  res.json({ success: true });
});

module.exports = router;
