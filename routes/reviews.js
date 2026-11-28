// ============ Reviews & Ratings Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired } = require('../middleware/auth');

function listReviews(productId, res) {
  const db = loadDB();
  const reviews = db.reviews?.filter(r => r.product_id === productId) || [];
  const avgRating = reviews.length > 0 
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length 
    : 0;
  
  res.json({ success: true, data: reviews.reverse(), stats: { total: reviews.length, average: avgRating.toFixed(1) } });
}

// GET /api/reviews?product_id=... (used by product.html)
router.get('/', (req, res) => listReviews(req.query.product_id || '', res));

// GET /api/reviews/product/:productId
router.get('/product/:productId', (req, res) => listReviews(req.params.productId, res));

// POST /api/reviews/product/:productId
router.post('/product/:productId', authRequired, (req, res) => {
  const { rating, title, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: 'امتیاز باید بین ۱ تا ۵ باشد' });
  }
  
  const db = loadDB();
  db.reviews = db.reviews || [];
  
  // Check if user already reviewed this product
  const existing = db.reviews.find(r => r.product_id === req.params.productId && r.user_id === req.user.id);
  if (existing) {
    return res.status(409).json({ success: false, message: 'شما قبلاً این محصول را نقد و بررسی کرده‌اید' });
  }
  
  const review = {
    id: 'REV-' + Date.now(),
    product_id: req.params.productId,
    user_id: req.user.id,
    user_name: req.user.name,
    rating: parseInt(rating),
    title: title || '',
    comment: comment || '',
    helpful: 0,
    created_at: Date.now()
  };
  
  db.reviews.push(review);
  
  // Update product average rating
  const product = db.products.find(p => p.id === req.params.productId);
  if (product) {
    const productReviews = db.reviews.filter(r => r.product_id === req.params.productId);
    product.average_rating = (productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length).toFixed(1);
    product.review_count = productReviews.length;
  }
  
  saveDB();
  res.json({ success: true, data: review });
});

// POST /api/reviews/:reviewId/helpful
router.post('/:reviewId/helpful', authRequired, (req, res) => {
  const db = loadDB();
  const idx = db.reviews?.findIndex(r => r.id === req.params.reviewId);
  if (idx === -1) return res.status(404).json({ success: false, message: 'نظر یافت نشد' });
  
  db.reviews[idx].helpful = (db.reviews[idx].helpful || 0) + 1;
  saveDB();
  res.json({ success: true, data: { helpful: db.reviews[idx].helpful } });
});

module.exports = router;
