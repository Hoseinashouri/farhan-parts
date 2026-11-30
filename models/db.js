// ============ Database Layer ============
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const IS_NETLIFY = process.env.NETLIFY === 'true' || process.env.NETLIFY_SERVER === 'true' || !!process.env.NETLIFY_BLOBS_SITE_ID;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'db.json');
const BLOB_STORE = process.env.DB_BLOB_STORE || 'farhan-parts-db';
const BLOB_KEY = process.env.DB_BLOB_KEY || 'db.json';

let db = null;
let blobStore = null;
let blobEtag = null;
let writeQueue = Promise.resolve();

async function getBlobStore() {
  if (!blobStore) {
    const { getStore } = require('@netlify/blobs');
    blobStore = getStore(BLOB_STORE, { consistency: 'strong' });
  }
  return blobStore;
}

// The only full-access account. All other elevated roles are created by this user.
const SUPER_ADMIN = {
  id: 'admin-001',
  username: 'farhan',
  name: 'فرهان',
  phone: '09150770031',
  password: '465620',
  role: 'admin',
  is_super_admin: true,
};

function ensureSystemUsers(data) {
  if (!Array.isArray(data.users)) data.users = [];
  let changed = false;

  let admin = data.users.find(u => u.id === SUPER_ADMIN.id || u.username === SUPER_ADMIN.username);
  if (!admin) {
    admin = {
      id: SUPER_ADMIN.id,
      username: SUPER_ADMIN.username,
      name: SUPER_ADMIN.name,
      phone: SUPER_ADMIN.phone,
      password: bcrypt.hashSync(SUPER_ADMIN.password, 10),
      role: 'admin',
      is_super_admin: true,
      created_at: Date.now(),
    };
    data.users.push(admin);
    changed = true;
  } else {
    if (admin.username !== SUPER_ADMIN.username) { admin.username = SUPER_ADMIN.username; changed = true; }
    if (admin.role !== 'admin') { admin.role = 'admin'; changed = true; }
    if (!admin.is_super_admin) { admin.is_super_admin = true; changed = true; }
    if (!admin.password || !bcrypt.compareSync(SUPER_ADMIN.password, admin.password)) {
      admin.password = bcrypt.hashSync(SUPER_ADMIN.password, 10);
      changed = true;
    }
  }

  // No other account may keep full admin rights.
  for (const user of data.users) {
    if (user !== admin && user.role === 'admin') {
      user.role = 'editor';
      changed = true;
    }
  }

  if (changed) saveDB();
  return data;
}

// Call once from the Netlify server entry file before the Express app is loaded.
async function initDB() {
  if (!IS_NETLIFY) return loadDB();
  const store = await getBlobStore();
  const entry = await store.getWithMetadata(BLOB_KEY, { type: 'json' });
  if (entry && entry.data) {
    db = entry.data;
    blobEtag = entry.etag || null;
  } else {
    db = getDefaultDB();
    blobEtag = null;
  }
  db = ensureSystemUsers(db);
  return db;
}

function loadDB() {
  if (db) return db;
  try {
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    db = JSON.parse(data);
  } catch {
    db = getDefaultDB();
    saveDB();
  }
  db = ensureSystemUsers(db);
  return db;
}

function saveDB() {
  if (!IS_NETLIFY) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
    return;
  }

  const snapshot = JSON.parse(JSON.stringify(db));
  writeQueue = writeQueue.then(async () => {
    const store = await getBlobStore();
    for (let attempt = 0; attempt < 4; attempt++) {
      const options = blobEtag ? { onlyIfMatch: blobEtag } : { onlyIfNew: true };
      const result = await store.setJSON(BLOB_KEY, snapshot, options);
      if (result.modified) {
        blobEtag = result.etag || blobEtag;
        return;
      }
      const current = await store.getWithMetadata(BLOB_KEY, { type: 'json' });
      blobEtag = current?.etag || null;
    }
    throw new Error('DB blob write conflict after 4 attempts');
  }).catch(err => console.error('DB save failed:', err.message));
}

async function flushDB() {
  await writeQueue;
  writeQueue = Promise.resolve();
}

function getDefaultDB() {
  return {
    users: [],
    orders: [],
    payments: [],
    reviews: [],
    coupons: [
      { id: 'CPN-WELCOME', code: 'WELCOME10', name: 'تخفیف خوش‌آمدگویی', type: 'percent', value: 10, min_order: 500000, max_discount: 50000, active: true, expires_at: Date.now() + 365*24*60*60*1000, usages: 0, max_uses: null },
      { id: 'CPN-SALE', code: 'SALE20', name: 'فروش ویژه ۲۰ درصد', type: 'percent', value: 20, min_order: 1000000, max_discount: 200000, active: true, expires_at: Date.now() + 30*24*60*60*1000, usages: 0, max_uses: 100 },
      { id: 'CPN-FREESHIP', code: 'FREESHIP', name: 'ارسال رایگان', type: 'fixed', value: 35000, min_order: 0, max_discount: 35000, active: true, expires_at: Date.now() + 90*24*60*60*1000, usages: 0, max_uses: null }
    ],
    products: [
      { id: "FP-001", name: "لنت ترمز جلو دیسکی ایساکو مدل 1620100797", sku: "FP-001", category: "brakes", brand: "ایساکو", price: 16900000, discount: 5, originalPrice: 17800000, stock: true, description: "لنت ترمز جلو دیسکی شرکتی ایساکو مناسب پژو 405، پارس و سمند.", specs: { weight: "0.5kg", origin: "ایران", warranty: "6 ماه" }, compatible_cars: ["پژو 405", "پژو پارس", "سمند"], created_at: Date.now() },
      { id: "FP-002", name: "کمک فنر عقب ایساکو مدل 1500200999", sku: "FP-002", category: "suspension", brand: "ایساکو", price: 36500000, discount: 5, originalPrice: 38400000, stock: true, description: "کمک فنر عقب شرکتی ایساکو مناسب پژو 206 تیپ 2.", specs: { weight: "2.1kg", origin: "ایران", warranty: "12 ماه" }, compatible_cars: ["پژو 206 تیپ 2", "پژو 206 تیپ 5"], created_at: Date.now() },
      { id: "FP-003", name: "تسمه تایم MotoPower سایپا مدل 502242-POU", sku: "FP-003", category: "engine", brand: "سایپا یدک", price: 18900000, discount: 5, originalPrice: 19900000, stock: true, description: "تسمه تایم شرکتی سایپا یدک مناسب انواع پراید.", specs: { length: "1.2m", teeth: 136, origin: "ایران" }, compatible_cars: ["پراید صبا", "پراید صندوق‌دار"], created_at: Date.now() },
      { id: "FP-004", name: "وایر شمع یورو 4 سایپا مدل 102014", sku: "FP-004", category: "consumable", brand: "سایپا یدک", price: 15400000, discount: 5, originalPrice: 16200000, stock: true, description: "وایر شمع یورو 4 شرکتی سایپا یدک مناسب تیبا 1.", specs: { wire_length: "35cm", resistance: "5 kohm", origin: "ایران" }, compatible_cars: ["تیبا 1", "تیبا 2", "ساینا"], created_at: Date.now() },
      { id: "FP-005", name: "توپی سرکمک سایپا مدل 502538", sku: "FP-005", category: "suspension", brand: "سایپا یدک", price: 9800000, discount: 5, originalPrice: 10300000, stock: true, description: "توپی سرکمک شرکتی سایپا یدک مناسب پراید صبا.", specs: { material: "فولاد سخت‌کاری شده", weight: "0.8kg", origin: "ایران" }, compatible_cars: ["پراید صبا", "پراید 131"], created_at: Date.now() },
      { id: "FP-006", name: "مجموعه جلوبندی کامل 10 تکه امیرنیا", sku: "FP-006", category: "suspension", brand: "امیرنیا", price: 93000000, discount: 5, originalPrice: 98000000, stock: true, description: "مجموعه کامل جلوبندی 10 تکه امیرنیا مناسب کوییک.", specs: { pieces: 10, origin: "ایران", warranty: "18 ماه" }, compatible_cars: ["کوییک", "کوییک R", "ساینا اس"], created_at: Date.now() },
      { id: "FP-007", name: "فیلتر روغن سرکان مدل SF 7241 پایه کوتاه", sku: "FP-007", category: "consumable", brand: "سرکان", price: 750000, discount: 0, originalPrice: 750000, stock: true, description: "فیلتر روغن موتور سرکان مدل پایه کوتاه مناسب پژو 206.", specs: { type: "کاغذی", base: "کوتاه", origin: "ایران" }, compatible_cars: ["پژو 206", "پژو 405"], created_at: Date.now() },
      { id: "FP-008", name: "دیسک ترمز جلو ایساکو مدل 0670204501", sku: "FP-008", category: "brakes", brand: "ایساکو", price: 6300000, discount: 0, originalPrice: 6300000, stock: true, description: "دیسک ترمز جلو ایساکو مناسب سورن EF7.", specs: { diameter: "243mm", thickness: "19mm", origin: "ایران" }, compatible_cars: ["سورن", "دنا", "دنا پلاس"], created_at: Date.now() },
      { id: "FP-009", name: "شمع موتور NGK مدل LZKR6AGP-E پلاتینیوم", sku: "FP-009", category: "consumable", brand: "NGK", price: 6000000, discount: 0, originalPrice: 6000000, stock: true, description: "شمع موتور NGK پلاتینیوم مناسب کیا پیکانتو (بسته 4 عددی).", specs: { count: 4, electrode: "پلاتینیوم", origin: "ژاپن" }, compatible_cars: ["پیکانتو", "kia Picanto"], created_at: Date.now() },
      { id: "FP-010", name: "پمپ هیدرولیک فرمان هارینگتون", sku: "FP-010", category: "suspension", brand: "هارینگتون", price: 17200000, discount: 0, originalPrice: 17200000, stock: true, description: "پمپ هیدرولیک فرمان هرینگتون مناسب رنو تندر 90.", specs: { pressure: "100 bar", volume: "1.5L", origin: "آلمان" }, compatible_cars: ["تندر 90", "لوگان", "ساندیرو"], created_at: Date.now() },
      { id: "FP-011", name: "شیشه بالابر جلو زانتیایی پراید", sku: "FP-011", category: "interior", brand: "اِزم", price: 29850000, discount: 5, originalPrice: 31400000, stock: true, description: "شیشه بالابر جلو زانتیایی مناسب پراید صبا.", specs: { type: "برقی", position: "جلو چپ", origin: "ایران" }, compatible_cars: ["پراید صبا", "پراید 131"], created_at: Date.now() },
      { id: "FP-012", name: "واتر پمپ ایساکو مناسب پژو 206", sku: "FP-012", category: "engine", brand: "ایساکو", price: 4200000, discount: 0, originalPrice: 4200000, stock: false, description: "واتر پمپ شرکتی ایساکو مناسب پژو 206.", specs: { impeller: "فلزی", seal: "مهره‌ای", origin: "ایران" }, compatible_cars: ["پژو 206", "پژو 405"], created_at: Date.now() },
      { id: "FP-013", name: "فیلتر هوا موتور سرکان مدل SF 1342", sku: "FP-013", category: "consumable", brand: "سرکان", price: 950000, discount: 0, originalPrice: 950000, stock: true, description: "فیلتر هوای موتور سرکان مناسب کوییک.", specs: { type: "کاغذی", inlet_diameter: "120mm", origin: "ایران" }, compatible_cars: ["کوییک", "ساینا", "تیبا"], created_at: Date.now() },
      { id: "FP-014", name: "لنت ترمز جلو امکو مدل 95511128", sku: "FP-014", category: "brakes", brand: "اتحاد موتور", price: 4300000, discount: 0, originalPrice: 4300000, stock: true, description: "لنت ترمز جلو امکو مناسب برلیانس H320 و H330.", specs: { type: "نیم‌فلزی", weight: "0.6kg", origin: "کره جنوبی" }, compatible_cars: ["برلیانس H320", "برلیانس H330"], created_at: Date.now() },
      { id: "FP-015", name: "تسمه دینام فانتوم مدل 4PK885", sku: "FP-015", category: "engine", brand: "فانتوم", price: 1200000, discount: 0, originalPrice: 1200000, stock: true, description: "تسمه دینام فانتوم مناسب ساینا یورو 4.", specs: { length: "885mm", profile: "4PK", origin: "ترکیه" }, compatible_cars: ["ساینا", "تیبا", "پراید"], created_at: Date.now() }
    ],
    categories: [
      { id: "body", name: "بدنه", slug: "بدنه", icon: "🚪", count: 12, subcategories: ["آینه", "درب", "کاپوت", "چراغ", "گلگیر"] },
      { id: "brakes", name: "ترمز", slug: "ترمز", icon: "⚙️", count: 18, subcategories: ["لنت ترمز", "دیسک ترمز", "کاسه ترمز", "سیال ترمز"] },
      { id: "suspension", name: "جلوبندی و تعلیق", slug: "جلوبندی", icon: "🔧", count: 24, subcategories: ["کمک فنر", "فنر", "سیبک", "طبق", "موجگیر", "پلوس", "دسته موتور"] },
      { id: "engine", name: "موتوری", slug: "موتوری", icon: "🚗", count: 32, subcategories: ["تسمه تایم", "واتر پمپ", "ترموستات", "سرسیلندر"] },
      { id: "consumable", name: "لوازم مصرفی", slug: "لوازم-مصرفی", icon: "🛢️", count: 15, subcategories: ["فیلتر روغن", "فیلتر هوا", "فیلتر کابین", "صافی بنزین", "شمع موتور"] },
      { id: "electrical", name: "قطعات برقی", slug: "قطعات-برقی", icon: "⚡", count: 20, subcategories: ["استارت", "دینام", "کوئل", "سنسور", "رله"] },
      { id: "interior", name: "قطعات داخل اتاق", slug: "قطعات-داخل-اتاق", icon: "💺", count: 10, subcategories: ["شیشه بالابر", "دستگیره درب", "آفتابگیر"] },
      { id: "cleaning", name: "نظافت و نگهداری", slug: "نظافت-نگهداری", icon: "🧹", count: 14, subcategories: ["شامپو بدنه", "واکس و پولیش", "اسپری موتورشوی"] },
      { id: "oil", name: "روغن و روان‌کننده", slug: "روغن-روان‌کننده", icon: "🛢️", count: 8, subcategories: ["روغن موتور", "روغن ترز", "ضد یخ", "گریس"] }
    ],
    brands: [
      { id: "isaco", name: "ایساکو", logo: "", color: "#3b82f6" },
      { id: "saipa-yadak", name: "سایپا یدک", logo: "", color: "#22c55e" },
      { id: "ezam", name: "اِزم (عظام)", logo: "", color: "#f59e0b" },
      { id: "amirnia", name: "امیرنیا", logo: "", color: "#ef4444" },
      { id: "serkan", name: "سرکان", logo: "", color: "#8b5cf6" },
      { id: "behran", name: "بهران فیلتر", logo: "", color: "#06b6d4" },
      { id: "harrington", name: "هارینگتون", logo: "", color: "#ec4899" },
      { id: "ngk", name: "NGK", logo: "", color: "#f97316" },
      { id: "bosch", name: "بوش BOSCH", logo: "", color: "#6366f1" },
      { id: "iran-carb", name: "ایران کاربراتور", logo: "", color: "#14b8a6" },
      { id: "azin", name: "آذین پارت", logo: "", color: "#a855f7" },
      { id: "telda", name: "تلدا", logo: "", color: "#22d3ee" },
      { id: "elyas", name: "الیاس", logo: "", color: "#fb923c" },
      { id: "pars-lent", name: "پارس لنت", logo: "", color: "#4ade80" },
      { id: "libero", name: "لیبرو LIBERO", logo: "", color: "#f472b6" },
      { id: "fag", name: "FAG", logo: "", color: "#38bdf8" }
    ],
    cars: [
      { brand: "ایران خودرو", models: ["پژو 206 تیپ 2", "پژو 206 تیپ 5", "پژو 206 تیپ 6", "پژو 405", "پژو پارس", "سمند", "سمند LX", "سمند EF7", "پارس TX", "دنا", "دنا پلاس", "رایکا"] },
      { brand: "سایپا", models: ["پراید صبا", "پراید صندوق‌دار", "پراید 131", "پراید 132", "تیبا 1", "تیبا 2", "ساینا", "ساینا اس", "کوییک", "کوییک R", "کوییک رعد", "شاهین"] },
      { brand: "برلیانس", models: ["برلیانس H330", "برلیانس H330 Cross", "برلیانس H530"] },
      { brand: "هیوندای", models: ["النترا", "سوناتا", "توسی", "سانتافه", "پراتو", "کرنا", "اکسنت", "کونا", "Venue"] },
      { brand: "کیا", models: ["پیکانتو", "ریو", "سراتو", "اپتیما", "Sportage", "Sorento", "K5"] },
      { brand: "رنو", models: ["تندر 90 (لوگان)", "ساندیرو", "لاگونا", "مگان"] },
      { brand: "چری", models: ["تیگو 7", "تیگو 8", "آریزو 5", "آریزو 6"] },
      { brand: "ام وی ام", models: ["X22", "X33", "X55", "S5"] },
      { brand: "جاک", models: ["J3", "J4", "J5", "J7", "S5"] },
      { brand: "تویوتا", models: ["کمری", "COROLLA", "RAV4"] },
      { brand: "نیسان", models: ["مراتی", "پاترول", "التیما"] },
      { brand: "فونیکس", models: ["تارا", "اِی+", "جیان", "کاو"] }
    ],
    settings: {
      site_name: "فرهان پارت",
      site_slug: "farhan-parts",
      currency: "تومان",
      tax_percent: 9,
      free_shipping_min: 5000000,
      shipping_cost: 35000,
      contact_phone: "09150770031",
      contact_address: "مشهد، اقدسیه ۲۲، رزم ۵",
      return_days: 7,
      announcement_bar: true,
      credit_purchase_active: true
    },
    banners: [
      { id: 1, title: "خرید اعتباری با نوپی بانک ملی", subtitle: "الان بخر، ۴ قسطه پرداخت کن", color: "#f97316", link: "/credit.html", active: true },
      { id: 2, title: "۴ قسطه با اسنپ پی", subtitle: "پرداخت آسان و بدون بهره", color: "#3b82f6", link: "/credit.html", active: true },
      { id: 3, title: "خرید اعتباری با باجت بانک تجارت", subtitle: "شرایط ویژه برای خریداران فرهان پارت", color: "#f59e0b", link: "/credit.html", active: true }
    ]
  };
}

module.exports = { initDB, loadDB, saveDB, flushDB, getDB: loadDB };
