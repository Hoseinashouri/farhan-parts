// ============ User Management Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired, isAdmin } = require('../middleware/auth');

// GET /api/admin/users - List all users (admin only)
router.get('/', authRequired, isAdmin, (req, res) => {
  try {
    const db = loadDB();
    const users = (db.users || []).map(u => ({
      id: u.id,
      name: u.name,
      phone: u.phone,
      role: u.role || 'customer',
      address: u.address || '',
      city: u.city || '',
      postal_code: u.postal_code || '',
      created_at: u.created_at,
      order_count: (db.orders || []).filter(o => o.user_id === u.id).length
    }));
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/admin/users/:id/role - Change user role (admin only)
router.put('/:id/role', authRequired, isAdmin, (req, res) => {
  try {
    const db = loadDB();
    const user = db.users.find(u => u.id === req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    
    const { role } = req.body;
    if (!['customer', 'viewer', 'editor', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'نقش نامعتبر است' });
    }
    
    user.role = role;
    saveDB();
    res.json({ success: true, message: 'نقش کاربر بروزرسانی شد' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/admin/users/:id - Delete user (admin only)
router.delete('/:id', authRequired, isAdmin, (req, res) => {
  try {
    const db = loadDB();
    const idx = db.users.findIndex(u => u.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
    
    // Prevent deleting yourself
    if (db.users[idx].phone === req.user.phone) {
      return res.status(400).json({ success: false, message: 'نمی‌توانید حساب خود را حذف کنید' });
    }
    
    db.users.splice(idx, 1);
    saveDB();
    res.json({ success: true, message: 'کاربر حذف شد' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
