// ============ Auth Middleware ============
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { loadLocalEnv } = require('../lib/env');
loadLocalEnv();

const JWT_SECRET = process.env.JWT_SECRET || 'frhan-secret-key';

function generateToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username || '', phone: user.phone, name: user.name, role: user.role || 'customer' },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch { return null; }
}

function authRequired(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : req.cookies?.token;
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'لطفاً وارد حساب خود شوید' });
  }
  
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ success: false, message: 'توکن نامعتبر است' });
  }
  
  req.user = decoded;
  next();
}

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function comparePassword(password, hashed) {
  return bcrypt.compareSync(password, hashed);
}

function isAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'دسترسی غیرمجاز' });
  }
  next();
}

function isSuperAdmin(req, res, next) {
  if (req.user?.id !== 'admin-001' && req.user?.username !== 'farhan') {
    return res.status(403).json({ success: false, message: 'فقط مدیر کل می‌تواند کاربران ویژه ایجاد کند' });
  }
  next();
}

function isSuperAdminUser(user) {
  return !!user && (user.id === 'admin-001' || user.username === 'farhan');
}

module.exports = { generateToken, verifyToken, authRequired, hashPassword, comparePassword, isAdmin, isSuperAdmin, isSuperAdminUser };
