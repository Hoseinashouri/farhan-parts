// ============ Payment Gateway Routes ============
const express = require('express');
const router = express.Router();
const https = require('https');
const { loadDB, saveDB } = require('../models/db');
const { authRequired, isAdmin } = require('../middleware/auth');

// =====================================================
// ZarinPal Payment Gateway
// =====================================================

// Request payment - create authority code
router.post('/zarinpal/request', authRequired, (req, res) => {
  try {
    const { amount, description = 'پرداخت فروشگاه فرهان پارت', order_id, callback_url } = req.body;
    if (!amount || amount < 10000) {
      return res.status(400).json({ success: false, message: 'مبلغ باید حداقل ۱۰,۰۰۰ تومان باشد' });
    }

    const merchantId = process.env.ZARINPAL_MERCHANT_ID || 'sandbox';
    const baseurl = process.env.BASE_URL || 'http://localhost:3000';
    const cbUrl = callback_url || `${baseurl}/api/payments/zarinpal/verify`;

    // Prepare payment data in database
    const db = loadDB();
    db.payments = db.payments || [];
    
    const paymentId = 'PAY-' + Date.now();
    const authority = generateAuthority();
    
    // Save pending payment
    db.payments.push({
      id: paymentId,
      authority,
      amount,
      description,
      callback_url: cbUrl,
      user_id: req.user.id,
      order_id,
      status: 'pending',
      created_at: Date.now(),
      expires_at: Date.now() + 30 * 60 * 1000 // 30 minutes expiry
    });
    saveDB();

    // If sandbox mode (no real merchant ID), return mock
    if (merchantId === 'sandbox' || !merchantId || merchantId.includes('YOUR')) {
      return res.json({
        success: true,
        data: {
          authority,
          start_url: `https://www.zarinpal.com/pg/start/${merchantId}/${authority}`,
          payment_id: paymentId,
          mode: 'sandbox',
          message: 'حالت تست — درگاه شبیه‌سازی شده است'
        }
      });
    }

    // Production: call ZarinPal API
    callZarinPalRequest(amount, description, cbUrl, merchantId, (err, result) => {
      if (err) {
        console.error('ZarinPal request error:', err);
        return res.status(500).json({ success: false, message: 'خطا در ارتباط با درگاه پرداخت' });
      }
      
      if (result.codes === 100) {
        // Update payment with ZarinPal authority
        const p = db.payments.find(x => x.authority === authority);
        if (p) p.zarinpal_authority = result.authority;
        saveDB();
        
        res.json({
          success: true,
          data: {
            authority: result.authority,
            start_url: `https://www.zarinpal.com/pg/start/${merchantId}/${result.authority}`,
            payment_id: paymentId
          }
        });
      } else {
        res.status(400).json({ success: false, message: `خطای درگاه: ${result.messages}` });
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Verify payment after redirect from ZarinPal (POST from gateway, GET for local simulation)
function handleZarinpalVerify(req, res) {
  try {
    const { authority, status, amount, fee, card_number } = Object.assign({}, req.query, req.body);
    const db = loadDB();
    const payment = db.payments?.find(p => p.authority === authority);
    
    if (!payment) {
      return res.redirect(`${process.env.BASE_URL || 'http://localhost:3000'}/checkout?pay_status=error`);
    }

    if (status === 'OK') {
      const merchantId = process.env.ZARINPAL_MERCHANT_ID || 'sandbox';
      
      // In sandbox mode, just mark as completed
      if (merchantId === 'sandbox' || !merchantId || merchantId.includes('YOUR')) {
        payment.status = 'completed';
        payment.transaction_id = 'SANDBOX-' + Date.now();
        payment.paid_at = Date.now();
        markOrderPaid(db, payment, payment.transaction_id, '');
      } else {
        // Production: verify with ZarinPal
        verifyWithZarinPal(authority, amount, (err, result) => {
          if (err || result.ref_id !== '0000') {
            payment.status = 'failed';
            saveDB();
            return res.redirect(`${process.env.BASE_URL || 'http://localhost:3000'}/checkout?pay_status=failure`);
          }
          
          payment.status = 'completed';
          payment.transaction_id = result.ref_id;
          payment.card_number = card_number || result.masked_card;
          payment.paid_at = Date.now();
          
          // Update linked order
          markOrderPaid(db, payment, result.ref_id, card_number || result.masked_card);
          
          saveDB();
          res.redirect(`${process.env.BASE_URL || 'http://localhost:3000'}/checkout?pay_status=success&ref=${result.ref_id}`);
        });
        return;
      }
    } else {
      payment.status = 'cancelled';
    }
    
    saveDB();
    res.redirect(`${process.env.BASE_URL || 'http://localhost:3000'}/checkout?pay_status=${payment.status === 'completed' ? 'success' : 'failure'}`);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
router.post('/zarinpal/verify', handleZarinpalVerify);
router.get('/zarinpal/verify', handleZarinpalVerify);

// Get payment status
router.get('/zarinpal/status/:authority', (req, res) => {
  const db = loadDB();
  const payment = db.payments?.find(p => p.authority === req.params.authority);
  if (!payment) {
    return res.status(404).json({ success: false, message: 'پرداخت یافت نشد' });
  }
  res.json({ success: true, data: payment });
});

// =====================================================
// Helper Functions for ZarinPal
// =====================================================

function markOrderPaid(db, payment, transactionId, cardNumber) {
  if (!payment.order_id) return;
  const order = db.orders.find(o => o.id === payment.order_id);
  if (!order) return;
  order.payment_status = 'paid';
  order.tracking_code = transactionId;
  order.status = 'processing';
  order.updated_at = Date.now();
  if (cardNumber) order.card_number = cardNumber;
}

function generateAuthority() {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

function callZarinPalRequest(amount, description, callbackUrl, merchantId, callback) {
  const postData = JSON.stringify({
    MerchantID: merchantId,
    Amount: amount,
    CallbackURL: callbackUrl,
    Description: description,
    OrderId: 'ORD-' + Date.now()
  });

  const options = {
    hostname: 'api.zarinpal.com',
    port: 443,
    path: '/pg/v4/payment/request.json',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const req = https.request(options, (response) => {
    let data = '';
    response.on('data', chunk => data += chunk);
    response.on('end', () => {
      try {
        const result = JSON.parse(data);
        callback(null, result);
      } catch(e) {
        callback(new Error('Invalid response from ZarinPal'));
      }
    });
  });

  req.on('error', (e) => callback(e));
  req.write(postData);
  req.end();
}

function verifyWithZarinPal(authority, amount, callback) {
  const postData = JSON.stringify({
    MerchantID: process.env.ZARINPAL_MERCHANT_ID,
    Authority: authority,
    Amount: amount
  });

  const options = {
    hostname: 'api.zarinpal.com',
    port: 443,
    path: '/pg/v4/payment/verify.json',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const req = https.request(options, (response) => {
    let data = '';
    response.on('data', chunk => data += chunk);
    response.on('end', () => {
      try {
        const result = JSON.parse(data);
        callback(null, result.data);
      } catch(e) {
        callback(new Error('Invalid response from ZarinPal'));
      }
    });
  });

  req.on('error', (e) => callback(e));
  req.write(postData);
  req.end();
}

// =====================================================
// IDPay Payment Gateway
// =====================================================

router.post('/idpay/request', authRequired, (req, res) => {
  const { amount, description = 'پرداخت', mobile = '', email = '' } = req.body;
  const sandbox = process.env.IDPAY_SANDBOX !== 'false';
  
  // Mock response for now
  res.json({
    success: true,
    data: {
      link: `https://${sandbox ? 'sandbox.' : ''}idpay.ir/link/${Date.now()}`,
      id: 'IDPAY-' + Date.now()
    }
  });
});

// =====================================================
// QR Code payment
// =====================================================

router.get('/qr/:amount', (req, res) => {
  const amount = parseInt(req.params.amount) || 0;
  res.json({
    success: true,
    data: {
      type: 'qr',
      amount,
      url: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=farhanparts:${amount}`
    }
  });
});

// =====================================================
// Wallet / Balance
// =====================================================

router.get('/wallet/balance', authRequired, (req, res) => {
  const db = loadDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'کاربر یافت نشد' });
  
  res.json({ success: true, data: { balance: user.wallet_balance || 0, points: user.points || 0 } });
});

router.post('/wallet/topup', authRequired, (req, res) => {
  const { amount, method } = req.body;
  if (!amount || amount < 50000) {
    return res.status(400).json({ success: false, message: 'حداقل مبلغ شارژ ۵۰,۰۰۰ تومان است' });
  }
  
  const db = loadDB();
  const user = db.users.find(u => u.id === req.user.id);
  user.wallet_balance = (user.wallet_balance || 0) + amount;
  user.points = (user.points || 0) + Math.floor(amount / 1000);
  saveDB();
  
  res.json({ success: true, data: { balance: user.wallet_balance, points: user.points } });
});

// =====================================================
// Admin: Payment history
// =====================================================

router.get('/history', isAdmin, (req, res) => {
  const db = loadDB();
  const payments = (db.payments || []).sort((a, b) => b.created_at - a.created_at).slice(0, 50);
  res.json({ success: true, data: payments });
});

module.exports = router;
