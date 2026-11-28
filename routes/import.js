// ============ Product Import Route ============
const express = require('express');
const router = express.Router();
const { loadDB, saveDB } = require('../models/db');
const { authRequired, isAdmin } = require('../middleware/auth');

// POST /api/import - Import products from various formats (CSV, TSV, JSON)
router.post('/', authRequired, isAdmin, (req, res) => {
  try {
    const { data, format, delimiter } = req.body;
    if (!data || typeof data !== 'string') {
      return res.status(400).json({ success: false, message: 'داده‌ای ارسال نشده است' });
    }
    
    const db = loadDB();
    let rows = [];
    
    // Detect format
    if (format === 'json') {
      rows = JSON.parse(data);
    } else {
      // CSV or TSV
      const delim = delimiter || ',';
      const lines = data.trim().split('\n').map(l => l.split(delim));
      if (lines.length < 2) {
        return res.status(400).json({ success: false, message: 'فرمت فایل صحیح نیست' });
      }
      const headers = lines[0].map(h => h.trim().toLowerCase());
      
      // Map common column names
      const colMap = {
        'id': ['id', 'کد', 'کد کالا', 'product_id', 'code', 'sku'],
        'name': ['name', 'نام', 'نام محصول', 'title', 'محصول'],
        'price': ['price', 'قیمت', 'price', 'مبلغ', 'cost'],
        'category': ['category', 'دسته', 'category', 'دسته بندی', 'cat'],
        'brand': ['brand', 'برند', 'brand', 'mark'],
        'sku': ['sku', 'sku', 'کد کالا', 'پلاک'],
        'description': ['description', 'desc', 'توضیحات', 'description', 'شرح'],
        'stock': ['stock', 'stock', 'موجود', 'موجودی', 'availability'],
        'discount': ['discount', 'discount', 'تخفیف', 'درصد تخفیف']
      };
      
      function findCol(name) {
        for (const [key, aliases] of Object.entries(colMap)) {
          if (aliases.some(a => headers.includes(a))) return headers.indexOf(aliases.find(a => headers.includes(a)));
        }
        return -1;
      }
      
      rows = lines.slice(1).filter(r => r.some(c => c.trim())).map(row => {
        const obj = {};
        row.forEach((val, i) => {
          const header = headers[i]?.trim()?.toLowerCase();
          if (header) obj[header] = val.trim();
        });
        
        // Map to product schema
        const p = {
          id: obj.id || `FP-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
          name: obj.name || obj['نام محصول'] || '',
          sku: obj.sku || obj['کد کالا'] || obj.id || '',
          category: obj.category || '',
          brand: obj.brand || '',
          price: parseFloat(obj.price) || 0,
          discount: parseInt(obj.discount) || 0,
          originalPrice: parseFloat(obj.price) || 0,
          stock: (obj.stock === 'false' || obj.stock === '0') ? false : true,
          description: obj.description || '',
          specs: {},
          compatible_cars: [],
          created_at: Date.now(),
          image: ''
        };
        
        // Parse specs if provided as JSON string
        if (obj.specs && typeof obj.specs === 'string') {
          try { p.specs = JSON.parse(obj.specs); } catch {}
        }
        
        // Parse cars if provided
        if (obj.cars && typeof obj.cars === 'string') {
          try { p.compatible_cars = JSON.parse(obj.cars); } catch {}
          if (typeof p.compatible_cars === 'string') {
            p.compatible_cars = p.compatible_cars.split(',').map(c => c.trim());
          }
        }
        
        return p;
      });
    }
    
    // Validate and add products
    let added = 0, skipped = 0;
    for (const p of rows) {
      if (!p.name || !p.price) { skipped++; continue; }
      
      // Check for duplicate SKU
      const existing = db.products.find(x => x.sku === p.sku || x.id === p.id);
      if (existing) {
        // Update existing
        Object.assign(existing, p, { id: existing.id, created_at: existing.created_at });
        skipped++; // Count as updated, not new
        added++;
      } else {
        db.products.push(p);
        added++;
      }
    }
    
    saveDB();
    res.json({ success: true, message: `${added} محصول ${skipped > 0 ? `و ${skipped} به‌روزرسانی شد` : 'افزوده'} شد`, added, total: db.products.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/products/export/csv - Export products as CSV
router.get('/export/csv', authRequired, isAdmin, (req, res) => {
  const db = loadDB();
  const headers = ['id','name','sku','category','brand','price','discount','originalPrice','stock','description'];
  const rows = db.products.map(p => 
    headers.map(h => `"${String(p[h] ?? '').replace(/"/g, '""')}"`).join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename=products.csv');
  // Add BOM for Excel compatibility
  res.send('\uFEFF' + [headers.join(','), ...rows].join('\n'));
});

module.exports = router;