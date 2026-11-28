/**
 * Farhan Parts - Payment Gateway (simulation scaffold)
 * ----------------------------------------------------
 * All data is persisted as JSON in localStorage so the current data model
 * stays unchanged. Swap MODE to "live" when the real ZarinPal backend is ready.
 */
(function (global) {
  'use strict';

  var MODE = (global.FP_PAYMENT_MODE || 'simulation');
  var ORDER_KEY = 'farhan_orders';
  var PAYMENT_KEY = 'fp_payments';
  var CART_KEY = 'farhan_cart';
  var COUPON_KEYS = ['fp_coupon_code', 'fp_coupon_data'];

  function readOrders() {
    var raw;
    try { raw = JSON.parse(localStorage.getItem(ORDER_KEY) || '{}'); } catch (e) { raw = {}; }
    if (Array.isArray(raw)) return { orders: raw, order: raw[raw.length - 1] || null };
    return { orders: Array.isArray(raw.orders) ? raw.orders : [], order: raw.order || null };
  }

  function writeOrders(db) {
    localStorage.setItem(ORDER_KEY, JSON.stringify(db));
  }

  function readPayments() {
    try {
      var list = JSON.parse(localStorage.getItem(PAYMENT_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function writePayments(list) {
    localStorage.setItem(PAYMENT_KEY, JSON.stringify(list));
  }

  function toFa(value) {
    return String(value).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; });
  }

  function format(value) {
    return toFa(Number(value || 0).toLocaleString('en-US')) + ' تومان';
  }

  function makeOrderId() {
    return 'FP-' + Date.now().toString().slice(-6) + Math.floor(100 + Math.random() * 900);
  }

  function makeAuthority() {
    return 'SIM' + Math.random().toString(36).slice(2, 10) + Date.now().toString().slice(-6);
  }

  function makeRef() {
    return 'SIM-' + Date.now().toString().slice(-8);
  }

  function createOrder(payload) {
    var db = readOrders();
    var items = (payload.items || []).map(function (item) {
      return {
        product_id: item.id || item.product_id,
        sku: item.sku || '',
        name: item.name || '',
        price: Number(item.price) || 0,
        quantity: Number(item.qty || item.quantity) || 1
      };
    });

    var subtotal = items.reduce(function (sum, item) { return sum + item.price * item.quantity; }, 0);
    var discount = Number(payload.discount) || 0;
    var shipping = Number(payload.shipping) || 0;
    var tax = Number(payload.tax) || Math.round(Math.max(subtotal - discount, 0) * 0.09);
    var total = Number(payload.total) || (subtotal - discount + shipping + tax);

    var order = {
      id: payload.id || makeOrderId(),
      user_name: payload.user_name || '',
      user_phone: payload.user_phone || '',
      items: items,
      subtotal: subtotal,
      discount: discount,
      shipping: shipping,
      tax: tax,
      total: total,
      shipping_address: payload.shipping_address || '',
      city: payload.city || '',
      postal_code: payload.postal_code || '',
      notes: payload.notes || '',
      payment_method: payload.payment_method || 'zarinpal',
      status: 'pending',
      payment_status: 'pending',
      tracking_code: '',
      mode: MODE,
      created_at: Date.now(),
      updated_at: Date.now()
    };

    db.orders.push(order);
    db.order = order;
    writeOrders(db);
    return order;
  }

  function requestPayment(order) {
    var payments = readPayments();
    var payment = {
      id: 'PAY-' + Date.now(),
      authority: makeAuthority(),
      amount: Number(order.total) || 0,
      description: 'سفارش ' + order.id + ' - فرهان پارت',
      order_id: order.id,
      status: 'pending',
      mode: MODE,
      created_at: Date.now(),
      expires_at: Date.now() + 30 * 60 * 1000
    };
    payments.push(payment);
    writePayments(payments);

    var url = new URL('payment-gateway.html', global.location.href);
    url.searchParams.set('authority', payment.authority);
    url.searchParams.set('order_id', order.id);
    return {
      authority: payment.authority,
      payment_id: payment.id,
      mode: MODE,
      start_url: url.toString()
    };
  }

  function verify(options) {
    var authority = options.authority || '';
    var status = options.status || 'failure';
    var payments = readPayments();
    var payment = payments.find(function (p) { return p.authority === authority; });
    if (!payment) return { success: false, message: 'پرداخت یافت نشد' };

    var db = readOrders();
    var order = db.orders.find(function (o) { return o.id === payment.order_id; }) || null;

    payment.status = status === 'success' ? 'completed' : (status === 'cancel' ? 'cancelled' : 'failed');
    payment.updated_at = Date.now();
    if (status === 'success') {
      payment.transaction_id = options.ref || makeRef();
      payment.card_number = options.card || '';
      payment.paid_at = Date.now();
    }

    if (order) {
      if (status === 'success') {
        order.status = 'processing';
        order.payment_status = 'paid';
        order.tracking_code = payment.transaction_id;
      } else {
        order.status = status === 'cancel' ? 'cancelled' : 'payment_failed';
        order.payment_status = payment.status;
      }
      order.updated_at = Date.now();
      db.order = order;
      writeOrders(db);
    }

    writePayments(payments);

    if (status === 'success') {
      localStorage.removeItem(CART_KEY);
      COUPON_KEYS.forEach(function (key) { sessionStorage.removeItem(key); });
      try { if (typeof global.clearCart === 'function') global.clearCart(); } catch (e) {}
    }

    return { success: status === 'success', status: status, order: order, payment: payment };
  }

  function getPayment(authority) {
    return readPayments().find(function (p) { return p.authority === authority; }) || null;
  }

  function getOrder(id) {
    var db = readOrders();
    return db.orders.find(function (o) { return o.id === id; }) || (db.order && db.order.id === id ? db.order : null);
  }

  function getLastOrder() {
    return readOrders().order || null;
  }

  function handleCallback() {
    var params = new URLSearchParams(global.location.search);
    var payStatus = params.get('pay_status');
    if (!payStatus) return null;

    var statusMap = {
      success: 'success',
      failure: 'failure',
      cancel: 'cancel',
      error: 'failure'
    };
    var status = statusMap[payStatus] || 'failure';
    return verify({
      authority: params.get('authority') || '',
      status: status,
      ref: params.get('ref') || '',
      card: params.get('card') || ''
    });
  }

  global.FPPay = {
    mode: MODE,
    createOrder: createOrder,
    requestPayment: requestPayment,
    verify: verify,
    getPayment: getPayment,
    getOrder: getOrder,
    getLastOrder: getLastOrder,
    handleCallback: handleCallback,
    format: format,
    toFa: toFa
  };
})(window);
