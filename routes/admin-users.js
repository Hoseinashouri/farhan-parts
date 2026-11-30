// ============ User Management Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired, isSuperAdmin, isSuperAdminUser, hashPassword } = require('../middleware/auth');

function publicUser(u, db) {
  return {
    id: u.id,
    username: u.username || '',
    name: u.name,
    phone: u.phone,
    national_id: u.national_id || '',
    email: u.email || '',
    role: u.role || 'customer',
    address: u.address || '',
    city: u.city || '',
    postal_code: u.postal_code || '',
    created_at: u.created_at,
    order_count: (db.orders || []).filter(o => o.user_id === u.id).length,
  };
}

// GET /api/admin/users — super admin only
router.get('/', authRequired, isSuperAdmin, (req, res) => {
  try {
    const db = loadDB();
    res.json({ success: true, data: (db.users || []).map(u => publicUser(u, db)) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/users — only the super admin can create special users.
router.post('/', authRequired, isSuperAdmin, (req, res) => {
  try {
    const { username, password, role, name, phone } = req.body;
    if (!['viewer', 'editor'].includes(role)) {
      return res.status(400).json({ success: false, message: 'فقط نقش ناظر یا ویرایشگر قابل ایجاد است' });
    }
    if (!username || !password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'نام کاربری و رمز حداقل ۶ کاراکتر الزامی است' });
    }

    const db = loadDB();
    if (db.users.some(u => u.username === username || u.phone === phone)) {
      return res.status(409).json({ success: false, message: 'نام کاربری یا شماره موبایل تکراری است' });
    }

    const user = {
      id: 'STAFF-' + Date.now().toString(),
      username,
      name: name || username,
      phone: phone || '',
      password: hashPassword(password),
      role,
      created_at: Date.now(),
    };
    db.users.push(user);
    saveDB();
    res.json({ success: true, message: 'کاربر ویژه ایجاد شد', data: publicUser(user, db) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/admin/users/:id/role — super admin only, cannot change the super admin.
router.put('/:id/role', authRequired, isSuperAdmin, (req, res) => {
  try {
    const db = loadDB();
    const user = db.users.find(u => u.id === req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    if (isSuperAdminUser(user) || user.phone === '09150770031') {
      return res.status(400).json({ success: false, message: 'نقش مدیر کل قابل تغییر نیست' });
    }

    const { role } = req.body;
    if (!['customer', 'viewer', 'editor'].includes(role)) {
      return res.status(400).json({ success: false, message: 'نقش نامعتبر است' });
    }

    user.role = role;
    saveDB();
    res.json({ success: true, message: 'نقش کاربر بروزرسانی شد' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/admin/users/:id — super admin only, cannot delete the super admin.
router.delete('/:id', authRequired, isSuperAdmin, (req, res) => {
  try {
    const db = loadDB();
    const idx = db.users.findIndex(u => u.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    if (isSuperAdminUser(db.users[idx]) || db.users[idx].phone === '09150770031') {
      return res.status(400).json({ success: false, message: 'حساب مدیر کل قابل حذف نیست' });
    }

    db.users.splice(idx, 1);
    saveDB();
    res.json({ success: true, message: 'کاربر حذف شد' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
