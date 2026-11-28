// ============ Order Notification Route ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired, isAdmin } = require('../middleware/auth');
const http = require('http');

let notificationConfig = {
  enabled: true,
  webhook_url: '',
  browser_notification: true
};

// Load config from db if exists
try {
  const db = loadDB();
  if (db.config?.notifications) {
    Object.assign(notificationConfig, db.config.notifications);
  }
} catch {}

// POST /api/admin/orders/notification - Get notifications for admin (admin only)
router.get('/orders/notifications', authRequired, isAdmin, (req, res) => {
  try {
    const db = loadDB();
    const recentOrders = (db.orders || [])
      .filter(o => Date.now() - o.created_at < 24 * 60 * 60 * 1000) // Last 24h
      .sort((a, b) => b.created_at - a.created_at)
      .slice(0, 10)
      .map(o => ({
        id: o.id,
        customer: o.user_name,
        phone: o.user_phone,
        amount: o.total,
        status: o.status,
        time: o.created_at,
        items_count: o.items?.length || 0
      }));
    
    const unreadCount = recentOrders.filter(o => o.status === 'pending').length;
    
    res.json({ 
      success: true, 
      data: { 
        notifications: recentOrders,
        unread: unreadCount,
        config: notificationConfig
      } 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/orders/notification/send - Test notification (admin only)
router.post('/orders/notifications/test', authRequired, isAdmin, async (req, res) => {
  try {
    // Try sending webhook if configured
    if (notificationConfig.webhook_url) {
      await sendWebhookNotification('🔔 تست نوتیفیکیشن | فرهان پارت', notificationConfig.webhook_url);
    }
    res.json({ success: true, message: 'اطلاع‌رسانی ارسال شد' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/admin/config/notifications - Update notification settings (admin only)
router.patch('/config/notifications', authRequired, isAdmin, (req, res) => {
  try {
    const db = loadDB();
    if (!db.config) db.config = {};
    if (!db.config.notifications) db.config.notifications = {};
    
    if (typeof req.body.enabled === 'boolean') db.config.notifications.enabled = req.body.enabled;
    if (typeof req.body.webhook_url === 'string') db.config.notifications.webhook_url = req.body.webhook_url;
    
    saveDB();
    res.json({ success: true, message: 'تنظیمات ذخیره شد' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Helper: Send webhook notification
async function sendWebhookNotification(message, url) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({ text: message });
    const reqOpts = new URL(url);
    
    const options = {
      hostname: reqOpts.hostname,
      port: reqOpts.port,
      path: reqOpts.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };
    
    const request = http.request(options, (response) => {
      let data = '';
      response.on('data', chunk => data += chunk);
      response.on('end', () => resolve({ ok: response.statusCode < 400 }));
    });
    
    request.on('error', reject);
    request.write(payload);
    request.end();
  });
}

module.exports = router;
