// ============ Auth Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { generateToken, authRequired, hashPassword, comparePassword } = require('../middleware/auth');

// POST /api/auth/register
router.post('/register', (req, res) => {
  try {
    const { name, phone, password } = req.body;
    if (!name || !phone || !password) {
      return res.status(400).json({ success: false, message: 'تمام فیلدها الزامی است' });
    }
    if (phone.length !== 11 || !phone.startsWith('09')) {
      return res.status(400).json({ success: false, message: 'شماره موبایل معتبر نیست' });
    }

    const db = loadDB();
    const existing = db.users.find(u => u.phone === phone);
    if (existing) {
      return res.status(409).json({ success: false, message: 'این شماره قبلاً ثبت شده است' });
    }

    const user = {
      id: Date.now().toString(),
      name,
      phone,
      password: hashPassword(password),
      role: 'customer',
      created_at: Date.now()
    };
    db.users.push(user);
    saveDB();

    const token = generateToken(user);
    res.json({ success: true, message: 'ثبت‌نام موفق', data: { token, user: { id: user.id, name: user.name, phone: user.phone } } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ success: false, message: 'شماره موبایل و رمز عبور الزامی است' });
    }

    const db = loadDB();
    const user = db.users.find(u => u.phone === phone);
    if (!user || !comparePassword(password, user.password)) {
      return res.status(401).json({ success: false, message: 'شماره موبایل یا رمز عبور اشتباه است' });
    }

    const token = generateToken(user);
    res.json({ success: true, message: 'ورود موفق', data: { token, user: { id: user.id, name: user.name, phone: user.phone, role: user.role } } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/check-exists
router.post('/check-exists', (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ success: false, message: 'شماره موبایل الزامی است' });
    const db = loadDB();
    const user = db.users.find(u => u.phone === phone);
    if (user) {
      return res.json({ success: true, exists: true, name: user.name, role: user.role });
    }
    res.json({ success: true, exists: false });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authRequired, (req, res) => {
  const db = loadDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
  
  res.json({ success: true, data: { id: user.id, name: user.name, phone: user.phone, role: user.role, created_at: user.created_at } });
});

// PUT /api/auth/profile
router.put('/profile', authRequired, (req, res) => {
  const db = loadDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });

  if (req.body.name) user.name = req.body.name;
  if (req.body.address) user.address = req.body.address;
  if (req.body.city) user.city = req.body.city;
  if (req.body.postal_code) user.postal_code = req.body.postal_code;
  if (req.body.phone && req.body.phone !== user.phone) {
    // Verify old password for phone change
    if (!req.body.old_password) {
      return res.status(400).json({ success: false, message: 'رمز عبور فعلی الزامی است' });
    }
    if (!comparePassword(req.body.old_password, user.password)) {
      return res.status(401).json({ success: false, message: 'رمز عبور اشتباه است' });
    }
    user.phone = req.body.phone;
  }
  if (req.body.new_password) {
    user.password = hashPassword(req.body.new_password);
  }

  saveDB();
  res.json({ success: true, message: 'اطلاعات بروزرسانی شد' });
});

module.exports = router;
