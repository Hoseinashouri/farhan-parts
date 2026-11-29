// ============ Product Routes ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired, isAdmin } = require('../middleware/auth');
const staticProducts = require('../data/products.json').products || [];

// The live DB stores catalogue data without image paths. Fill them from the
// static catalogue so every API response can render a real product photo.
function decorateProduct(product) {
  if (!product) return product;
  const staticProduct = staticProducts.find(
    p => p.id === product.id || p.sku === product.sku
  );
  const image =
    product.image ||
    staticProduct?.image ||
    (product.images || [])[0] ||
    (staticProduct?.images || [])[0] ||
    'uploads/products/brake-pad.jpg';
  return { ...product, image };
}

function decorateProducts(products) {
  return products.map(decorateProduct);
}

// GET /api/products - List products with filters
router.get('/', (req, res) => {
  try {
    const db = loadDB();
    let { category, brand, q, sort, min_price, max_price, stock, limit = 20, page = 1 } = req.query;
    
    let products = [...db.products];

    // Filters
    if (category) products = products.filter(p => p.category === category);
    if (brand) products = products.filter(p => p.brand?.toLowerCase().includes(brand.toLowerCase()));
    if (q) {
      const query = q.toLowerCase();
      products = products.filter(p => 
        p.name.includes(q) || p.sku.toLowerCase().includes(query) || 
        p.brand?.includes(q) || p.description?.includes(q)
      );
    }
    if (stock === 'true') products = products.filter(p => p.stock !== false);
    if (min_price) products = products.filter(p => p.price >= parseInt(min_price));
    if (max_price) products = products.filter(p => p.price <= parseInt(max_price));

    // Sort
    switch(sort) {
      case 'price-asc': products.sort((a,b) => a.price - b.price); break;
      case 'price-desc': products.sort((a,b) => b.price - a.price); break;
      case 'discount': products.sort((a,b) => (b.discount||0) - (a.discount||0)); break;
      case 'newest': products.sort((a,b) => (b.created_at||0) - (a.created_at||0)); break;
      case 'bestseller': products.sort((a,b) => (b.sales||0) - (a.sales||0)); break;
      default: products.sort((a,b) => (b.featured||0) - (a.featured||0));
    }

    // Pagination
    const total = products.length;
    const perPage = Math.min(parseInt(limit) || 20, 50);
    const totalPages = Math.ceil(total / perPage);
    const skip = (parseInt(page) - 1) * perPage;
    products = products.slice(skip, skip + perPage);

    res.json({ success: true, data: decorateProducts(products), pagination: { total, page: parseInt(page), pages: totalPages, perPage } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const db = loadDB();
  const product = db.products.find(p => p.id === req.params.id || p.sku === req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'محصول یافت نشد' });
  
  // Increment views
  product.views = (product.views || 0) + 1;
  saveDB();
  
  res.json({ success: true, data: decorateProduct(product) });
});

// POST /api/products - Create (admin)
router.post('/', authRequired, isAdmin, (req, res) => {
  try {
    const db = loadDB();
    const { name, sku, category, brand, price, discount, stock, description, specs, compatible_cars } = req.body;
    
    if (!name || !sku || !price) {
      return res.status(400).json({ success: false, message: 'نام، کد کالا و قیمت الزامی است' });
    }

    const product = {
      id: SKU.generate(sku),
      name, sku, category, brand, price: parseFloat(price),
      discount: parseInt(discount) || 0,
      originalPrice: req.body.originalPrice || price,
      stock: stock !== false,
      description: description || '',
      specs: specs || {},
      compatible_cars: compatible_cars || [],
      images: req.body.images || [],
      featured: false,
      sales: 0,
      views: 0,
      created_at: Date.now()
    };

    db.products.push(product);
    saveDB();
    res.json({ success: true, message: 'محصول اضافه شد', data: decorateProduct(product) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/products/:id - Update (admin)
router.put('/:id', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'محصول یافت نشد' });

  Object.assign(db.products[idx], req.body, { updated_at: Date.now() });
  saveDB();
  res.json({ success: true, message: 'محصول بروزرسانی شد', data: decorateProduct(db.products[idx]) });
});

// DELETE /api/products/:id - Delete (admin)
router.delete('/:id', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'محصول یافت نشد' });
  
  db.products.splice(idx, 1);
  saveDB();
  res.json({ success: true, message: 'محصول حذف شد' });
});

// GET /api/products/search/q/:query
router.get('/search/q/:query', (req, res) => {
  const db = loadDB();
  const query = req.params.query.toLowerCase();
  const results = db.products.filter(p => 
    p.name.includes(query) || p.sku.toLowerCase().includes(query) ||
    p.brand?.includes(query)
  ).slice(0, 10);
  res.json({ success: true, data: decorateProducts(results) });
});

// GET /api/products/related/:id
router.get('/related/:id', (req, res) => {
  const db = loadDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'محصول یافت نشد' });

  const related = db.products
    .filter(p => p.id !== product.id && p.category === product.category)
    .slice(0, 8);
  
  res.json({ success: true, data: decorateProducts(related) });
});

module.exports = router;
