// ============ Auth Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { generateToken, authRequired, hashPassword, comparePassword } = require('../middleware/auth');

function validPhone(phone) {
  return /^09\d{9}$/.test(String(phone || ''));
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

function validNationalId(code) {
  const value = code === undefined || code === null ? '' : String(code);
  if (!/^\d{10}$/.test(value)) return false;
  const digits = value.split('').map(Number);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += digits[i] * (10 - i);
  const remainder = sum % 11;
  const check = remainder < 2 ? remainder : 11 - remainder;
  return check === digits[9];
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username || '',
    name: user.name || '',
    phone: user.phone || '',
    national_id: user.national_id || '',
    email: user.email || '',
    province: user.province || '',
    address: user.address || '',
    city: user.city || '',
    postal_code: user.postal_code || '',
    role: user.role || 'customer',
  };
}

// POST /api/auth/register — customers register with their details and a password.
router.post('/register', (req, res) => {
  try {
    const { name, national_id, phone, email, province, address, postal_code, password } = req.body;
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'نام و نام خانوادگی الزامی است' });
    }
    if (!validNationalId(national_id)) {
      return res.status(400).json({ success: false, message: 'کد ملی معتبر نیست' });
    }
    if (!validPhone(phone)) {
      return res.status(400).json({ success: false, message: 'شماره موبایل معتبر نیست' });
    }
    if (!validEmail(email)) {
      return res.status(400).json({ success: false, message: 'ایمیل معتبر نیست' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'رمز عبور حداقل ۶ کاراکتر است' });
    }

    const db = loadDB();
    const duplicate = db.users.find(u =>
      u.phone === phone || u.national_id === national_id || (u.email || '').toLowerCase() === String(email).toLowerCase()
    );
    if (duplicate) {
      return res.status(409).json({ success: false, message: 'این مشخصات قبلاً ثبت شده است' });
    }

    const user = {
      id: 'CUST-' + Date.now().toString(),
      username: '',
      name: String(name).trim(),
      phone,
      national_id,
      email,
      province: province || '',
      address: address || '',
      postal_code: postal_code || '',
      password: hashPassword(String(password)),
      role: 'customer',
      created_at: Date.now(),
    };
    db.users.push(user);
    saveDB();

    const token = generateToken(user);
    res.json({ success: true, message: 'ثبت نام موفق', data: { token, user: publicUser(user) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login
// - main form: { phone, password }
// - admin button: { username, password }
// - legacy customer: { national_id, phone, email }
router.post('/login', (req, res) => {
  try {
    const db = loadDB();
    const { username, phone, password, national_id, email } = req.body;

    if (username || (phone && password)) {
      const loginName = username || phone;
      const user = db.users.find(u =>
        (username && u.username === username) || (!username && u.phone === phone)
      );
      if (!user || !user.password || !comparePassword(password, user.password)) {
        return res.status(401).json({ success: false, message: 'شماره همراه یا رمز عبور اشتباه است' });
      }
      const token = generateToken(user);
      return res.json({ success: true, message: 'ورود موفق', data: { token, user: publicUser(user), login: String(loginName) } });
    }

    if (national_id && phone && email) {
      const user = db.users.find(u =>
        u.role === 'customer' && u.national_id === national_id && u.phone === phone &&
        (u.email || '').toLowerCase() === String(email).toLowerCase()
      );
      if (!user) return res.status(401).json({ success: false, message: 'مشخصات وارد شده مطابقت ندارد' });
      const token = generateToken(user);
      return res.json({ success: true, message: 'ورود موفق', data: { token, user: publicUser(user) } });
    }

    return res.status(400).json({ success: false, message: 'اطلاعات ورود ناقص است' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/check-exists
router.post('/check-exists', (req, res) => {
  try {
    const { phone, national_id } = req.body;
    if (!phone && !national_id) {
      return res.status(400).json({ success: false, message: 'شماره موبایل یا کد ملی الزامی است' });
    }
    const db = loadDB();
    const user = db.users.find(u =>
      (phone && u.phone === phone) || (national_id && u.national_id === national_id)
    );
    if (user) return res.json({ success: true, exists: true, name: user.name, role: user.role });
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
  res.json({ success: true, data: publicUser(user) });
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

  saveDB();
  res.json({ success: true, message: 'اطلاعات بروزرسانی شد', data: publicUser(user) });
});

module.exports = router;
