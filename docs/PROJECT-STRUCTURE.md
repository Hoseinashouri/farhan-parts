# 📘 مستندات ساختار پروژه — فرهان پارت (Farhan Parts)

> **نسخه:** 2.1.0  
> **آخرین بروزرسانی:** آبان ۱۴۰۵  
> **مخاطب:** برنامهنویسانی که تازه وارد پروژه شدهاند و میخواهند سریعاً ساختار، تکنولوژیها و دیتابیس را بشناسند.

---

## 1. معرفی کلی

فروشگاه آنلاین لوازم یدکی خودرو **فرهان پارت** یک اپلیکیشن **Full-Stack** ساده است:

- **Backend:** Node.js + Express (REST API)
- **Frontend:** HTML/CSS/JS خالص (بدون فریمورک مانند React)
- **Database:** فایلهای JSON (بدون SQL / MongoDB)

هم سرور و هم فایلهای استاتیک (HTML/CSS/JS/تصاویر) توسط **همان Express** سرو میشوند. نیازی به Nginx جداگانه برای توسعه محلی نیست.

---

## 2. تکنولوژیها و وابستگیها

### 2.1 Backend (`package.json`)

| پکیج | نقش |
|------|-----|
| `express` ^4.21 | سرور HTTP + سرو فایلهای استاتیک + REST API |
| `dotenv` | خواندن متغیرهای محیطی از `.env` |
| `jsonwebtoken` | ساخت و تأیید توکن JWT (احراز هویت) |
| `bcryptjs` | هش کردن رمز عبور کاربران |
| `cookie-parser` | خواندن کوکی `token` از درخواستها |
| `cors` | فعالسازی CORS |
| `multer` | آپلود فایل (تصویر محصولات در پنل ادمین) |
| `sharp` | پردازش/فشردهسازی تصاویر |
| `swiper` ^11 | اسلایدر (کتابخانه JS سمت کلاینت از CDN هم لود میشود) |

**اسکریپتهای npm:**
- `npm run dev` → اجرا با `nodemon` (راهاندازی مجدد خودکار)
- `npm start` → اجرا با `node server.js`
- `npm run compress` → فشردهسازی تصاویر (`utils/compress-images.js`)

### 2.2 Frontend

| تکنولوژی | نحوه استفاده |
|-----------|---------------|
| HTML5 | صفحات multisite (هر صفحه یک فایل `.html`) |
| CSS3 | فایل واحد `css/main.css` + ۴ تم (`dark`, `light`, `blue`, `purple`) |
| JavaScript (ES6+) | ماژولهای سنتی `<script>` (بدون ES Modules / bundler) |
| Swiper 11 | Hero slider (از CDN + پکیج npm) |
| Vazirmatn | فONT فارسی (Google Fonts) |
| Neshan Maps | نقشه صفحه تماس |
| Service Worker | `sw.js` (برای PWA — فعلاً fetch bypass است) |

---

## 3. ساختار پوشهها و فایلها

```
farhan-parts/
│
├── server.js                 # نقطه ورود سرور (Express) — تمام Routeها و تنظیمات اصلی
├── package.json              # وابستگیها و اسکریپتها
├── .env / .env.example       # متغیرهای محیطی (پورت، JWT_SECRET، درگاه پرداخت)
│
├── data/                     # ── دیتابیس (فایلهای JSON) ──
│   ├── db.json               # دیتابیس اصلی ( کاربران، سفارشات، محصولات، ...)
│   ├── products.json         # لیست محصولات + برندها (خوانده شده توسط main.js)
│   ├── categories.json       # دسته بندیها
│   ├── brands.json           # برندها
│   ├── cars.json             # برندها و مدلهای خودرو
│   └── config.json           # تنظیمات اضافی (trust_badges, features, steps)
│
├── models/
│   └── db.js                 # لایه دسترسی به دیتابیس (loadDB / saveDB / getDB)
│
├── routes/                   # ── API Endpoints (Express Router) ──
│   ├── auth.js               # ثبت نام، ورود، پروفایل
│   ├── products.js           # محصولات (CRUD + جستجو + محصولات مرتبط)
│   ├── cart.js               # سبد خرید + تسویه
│   ├── shop.js               # دسته بندی، برند، خودرو، تنظیمات، سفارشات
│   ├── payments.js           # زرینپال، IDPay، کیف پول
│   ├── reviews.js            # نظرات محصول
│   ├── coupons.js            # کوپن تخفیف
│   ├── import.js             # ایمپورت/اکسپورت محصولات (CSV)
│   ├── admin-users.js        # مدیریت کاربران (ادمین)
│   └── notifications.js      # نوتیفیکیشن سفارشات
│
├── middleware/
│   ├── auth.js               # authRequired, isAdmin, generateToken, hashPassword
│   └── upload.js             # تنظیمات multer для آپلود تصاویر
│
├── utils/                    # اسکریپتهای ابزاری (فشردهسازی تصاویر، آپدیت مسیر تصاویر)
│
├── js/                       # ── اسکریپتهای سمت کلاینت ──
│   ├── main.js               # اسکریپت اصلی: State، تم، محصولات، سبد، علاقهمندیها، مقایسه، Swiper
│   ├── auth.js               # احراز هویت سمت کلاینت + منوی کاربری + نقشها
│   ├── cart.js               # منطق سبد خرید (localStorage + API)
│   ├── header.js             # رفتار هدر (مگا منو، منوی موبایل)
│   ├── analytics.js          # آنالیتیکس
│   ├── lazy-load.js          #lazy load تصاویر
│   ├── numbers.js            # تبدیل اعداد به فارسی
│   └── leaves.js             # افکت برگ (تزئینی)
│
├── css/
│   └── main.css              # تمام استایلها (تمها، هدر، مگا منو، محصولات، ریسپانسیو)
│
├── admin/
│   └── index.html            # پنل مدیریت (داشبورد، محصولات، سفارشات، کاربران)
│
├── assets/
│   ├── fonts/                # فونتهای محلی
│   └── images/               # تصاویر ثابت (بنرها، آیکونها)
│
├── images/                   # تصاویر محصولات
├── uploads/                  # تصاویر آپلودشده توسط ادمین
│
├── *.html                    # ── صفحات سایت ──
│   ├── index.html            # صفحه اصلی (هیرو اسلایدر + محصولات ویژه)
│   ├── shop-full.html        # ✅ صفحه فروشگاه اصلی (فیلتر، مرتبسازی، جستجو)
│   ├── product.html          # جزئیات محصول
│   ├── checkout.html         # سبد خرید و تسویه
│   ├── login.html            # ورود / ثبت نام
│   ├── account.html          # حساب کاربری
│   ├── wishlist.html         # علاقهمندیها
│   ├── track-order.html      # پیگیری سفارش
│   ├── credit.html           # خرید اعتباری (اقساط)
│   ├── blog.html             # مجله
│   ├── contact.html          # تماس + نقشه
│   ├── about.html            # درباره ما
│   ├── faq.html              # سوالات متداول
│   └── (shop-*.html, test.html) # ⚠️ فایلهای آزمایشی/پیشنویس قدیمی — استفاده نشوند
│
├── sw.js                     # Service Worker
├── manifest.json             # PWA manifest
├── robots.txt / sitemap.xml  # SEO
└── docs/
    └── PROJECT-STRUCTURE.md  # همین فایل
```

> ⚠️ **نکته مهم:** فایلهای `shop-v2.html`، `shop-final.html`، `shop-working.html` و ... پیشنویسهای قدیمی هستند. **تنها صفحه فروشگاه معتبر `shop-full.html` است.**

---

## 4. دیتابیس

### 4.1 مدل کلی

دیتابیس **فایل محور (JSON)** است. دو منبع داده وجود دارد:

1. **`data/db.json`** — دیتابیس «زنده»: کاربران، سفارشات، پرداختها، نظرات، کوپنها و **کپی** محصولات/دستهبندیها. تمام Routeها روی این فایل مینویسند.
2. **`data/products.json` + `data/categories.json` + `data/brands.json` + `data/cars.json`** — فایلهای «کاتالوگ» که توسط `js/main.js` مستقیماً (via `fetch`) خوانده میشوند و رندر.first-page را تشکیل میدهند.

> نکته: هنگامیکه ادمین محصولی را اضافه/ویرایش میکند، `db.json` آپدیت میشود. هماهنگ نگه داشتن `products.json` با `db.json` بر عهده اسکریپتهای `utils/` یا ایمپورت است.

### 4.2 ساختار `db.json`

| کلید | نوع | توضیح |
|------|-----|-------|
| `users` | Array | کاربران (شامل ادمین) — فیلدها: `id, name, phone, password (hashed), role, created_at` |
| `orders` | Array | سفارشات — `id, user_phone, items, total, status, created_at` |
| `payments` | Array | تراکنشها |
| `reviews` | Array | نظرات کاربران |
| `coupons` | Array | کوپنها (`code, type, value, min_order, max_discount, active, usages`) |
| `products` | Array | محصولات — `id, sku, name, category, brand, price, discount, originalPrice, stock, images, specs, compatible_cars` |
| `categories` | Array | ۹ دستهبندی (`brakes, suspension, engine, ...`) |
| `brands` | Array | ۱۶ برند |
| `cars` | Array | ۱۲ برند خودرو + مدلها |
| `settings` | Object | تنظیمات سایت (نام، واحد پول، مالیات، هزینه ارسال، تلفن، آدرس، ...) |
| `banners` | Array | بنرهای تبلیغاتی صفحه اصلی |

### 4.3 نقشهای کاربری (Roles)

| نقش | دسترسی |
|-----|--------|
| `customer` | کاربر عادی |
| `viewer` | مشاهده سفارشات |
| `editor` | ویرایش محصولات/قیمتها + مشاهده سفارشات |
| `admin` | دسترسی کامل به پنل مدیریت |

بررسی نقشها در `js/auth.js` (`canEditPrices`, `canViewOrders`, `isAdmin`) و `middleware/auth.js` (`isAdmin`) انجام میشود.

### 4.4 احراز هویت

- **Backend:** JWT با `JWT_SECRET` (از `.env`) — توکن در `Authorization: Bearer <token>` یا کوکی `token` ارسال میشود.
- **Frontend:** توکن و اطلاعات کاربر در `localStorage` با کلید `farhan_auth` ذخیره میشود.
- **/admin/login** با شماره `09120000000` و رمز `admin123` (در `server.js` → `ensureAdmin()` ایجاد میشود).
- سایر کلیدهای localStorage: `fp_token`, `admin_token`, `fp_theme`, `fp_wishlist`, `fp_compare`, `fp_recent`.

---

## 5. API Endpoints

همه Endpointها با prefix `/api` شروع میشوند. الگوی پاسخ: `{ success: boolean, data: ..., message?: string }`.

| Method | Endpoint | توضیح | احراز هویت |
|--------|----------|-------|------------|
| GET | `/api/health` | چک سلامت سرور | ❌ |
| POST | `/api/auth/register` | ثبت نام | ❌ |
| POST | `/api/auth/login` | ورود | ❌ |
| POST | `/api/auth/check-exists` | بر وجود حساب | ❌ |
| GET | `/api/auth/me` | اطلاعات کاربر فعلی | ✅ |
| PUT | `/api/auth/profile` | ویرایش پروفایل | ✅ |
| GET | `/api/products` | لیست محصولات (فیلتر، page، limit) | ❌ |
| GET | `/api/products/:id` | جزئیات محصول | ❌ |
| GET | `/api/products/search/q/:query` | جستجو | ❌ |
| GET | `/api/products/related/:id` | محصولات مرتبط | ❌ |
| POST | `/api/products` | ایجاد محصول | ✅ ادمین |
| PUT | `/api/products/:id` | ویرایش محصول | ✅ ادمین |
| DELETE | `/api/products/:id` | حذف محصول | ✅ ادمین |
| POST | `/api/cart/add` | اضافه به سبد | ❌ |
| GET | `/api/cart` | سبد خرید | ❌ |
| POST | `/api/cart/checkout` | نهایی سازی سفارش | ✅ |
| GET | `/api/categories` / `/brands` / `/cars` / `/settings` / `/banners` | کاتالوگ و تنظیمات | ❌ |
| GET | `/api/orders` / `/api/orders/:id` | سفارشات | ✅ |
| PUT | `/api/orders/:id/status` | تغییر وضعیت سفارش | ✅ ادمین |
| POST | `/api/orders/track` | پیگیری سفارش (کد + تلفن) | ❌ |
| GET | `/api/reviews/product/:productId` | نظرات محصول | ❌ |
| POST | `/api/reviews/product/:productId` | ثبت نظر | ✅ |
| GET | `/api/coupons` / POST `/api/coupons/validate` | کوپنها | ❌ |
| POST | `/api/payments/zarinpal/request` | شروع پرداخت زرینپال | ✅ |
| POST | `/api/payments/zarinpal/verify` | تأیید پرداخت | ❌ |
| POST | `/api/payments/idpay/request` | پرداخت IDPay | ✅ |
| GET | `/api/payments/wallet/balance` | موجودی کیف پول | ✅ |
| POST | `/api/import` | ایمپورت CSV | ✅ ادمین |
| GET | `/api/import/export/csv` | اکسپورت CSV | ✅ ادمین |
| GET | `/api/admin/users` | لیست کاربران | ✅ ادمین |
| PUT | `/api/admin/users/:id/role` | تغییر نقش | ✅ ادمین |
| DELETE | `/api/admin/users/:id` | حذف کاربر | ✅ ادمین |

> لیست کامل و دقیق Routeها را در پوشه `routes/` ببینید.

---

## 6. معماری Frontend

### 6.1 نحوه لود شدن صفحات

هر صفحه HTML شامل:

1. `<link href="css/main.css?v=24">`
2. اسکریپتها: `js/main.js?v=15`، `js/auth.js?v=5`، `js/cart.js?v=4`
3. (اختیاری) اسکریپت inline مخصوص همان صفحه (مثلاً `shop-full.html`)

> عدد `?v=` یک cache-buster است. هنگام ویرایش CSS/JS **حتماً آن را افزایش دهید** تا مرورگر نسخه قدیمی را از کش نخواند.

### 6.2 State در `main.js`

```js
let categoriesData = [];
let productsData = { products: [], brands: [], cars: [], categories: [] };
let configData = {};
let currentTheme = ...;   // dark | light | blue | purple
let wishlist = ...;       // localStorage fp_wishlist
let compareList = ...;    // localStorage fp_compare
let recentlyViewed = ...; // localStorage fp_recent
```

### 6.3 جریان راهاندازی (`initApp`)

```
applyTheme() → loadAllData() → renderRecentlyViewed()
→ initThemeSwitcher() → initChatWidget() → initBackToTop() → initMegaMenu()
```

`loadAllData()` فایلهای `data/categories.json` و `data/products.json` را fetch میکند، سپس `renderCategories()` و `renderProducts()` و سایر رندرها را صدا میزند و در نهایت `initCarFilter()` + `initSearch()` را فراخوانی میکند.

### 6.4 تمها

تمها با `[data-theme="..."]` روی `<html>` اعمال میشوند. رنگها به صورت CSS Variables در `:root` و `[data-theme]` تعریف شدهاند.

### 6.5 Service Worker

`sw.js` ثبت میشود (در `main.js`) ولی **fetch را bypass میکند** (برای جلوگیری از سرو فایلهای کهنه). در صورت بروز مشکل کش، حذف ثبت SW یا increase `?v=` راه حل است.

---

## 7. راهاندازی و توسعه

### 7.1 پیشنیازها
- Node.js 18+
- npm

### 7.2 نصب و اجرا

```bash
cd D:\Site\farhan-parts
npm install
npm run dev        # یا: npm start
```

آدرسها:
- سایت: http://localhost:3000
- API: http://localhost:3000/api
- پنل ادمین: http://localhost:3000/admin/
- سلامت: http://localhost:3000/api/health

### 7.3 متغیرهای محیطی (`.env`)

از `.env.example` کپی کنید و مقادیر را تنظیم نمایید:

| کلید | توضیح |
|------|-------|
| `PORT` | پورت سرور (پیشفرض 3000) |
| `JWT_SECRET` | کلید امضای توکن |
| `JWT_EXPIRES_IN` | مدت اعتبار توکن (پیشفرض 7d) |
| `ZARINPAL_MERCHANT_ID` | شناسه درگاه زرینپال |
| `BASE_URL` | آدرس سایت در محیط production |
| `SMS_API_KEY` | (اختیاری) ارسال پیامک نوتیفیکیشن |

---

## 8. نکات مهم برای برنامهنویسان تازهوارد

1. **فایلهای پیشنویس را حذف/ویرایش نکنید** مگر مطمئن شوید (`shop-*.html` قدیمیاند). صفحه فروشگاه فقط `shop-full.html` است.
2. **پس از ویرایش JS/CSS، `?v=` را increase دهید** در تمام فایلهای HTML مربوطه.
3. **دیتابیس JSON است** — همزمانی نویسندهها (concurrent writes) میتواند مشکل ایجاد کند؛ فعلاً تکسروره است.
4. **رمز ادمین در `server.js` → `ensureAdmin()` هاردکد شده** — در محیط production حتماً تغییر دهید.
5. **جستجوی لحظهای فعلاً ساده است** (`initSearch` در `main.js`)؛ فیلتر اصلی در `shop-full.html` انجام میشود.
6. **تصاویر محصولات** در `images/` و آپلودیها در `uploads/` قرار دارند. اسکریپتهای `utils/` برای فشردهسازی و آپدیت مسیرها وجود دارند.
7. **پنل ادمین** یک فایل HTML واحد (`admin/index.html`) است که مستقیماً APIها را صدا میزند.

---

## 9. عیبیابی سریع

| مشکل | راه حل |
|------|--------|
| صفحه سفید / ناو خراب | بررسی کنید `<ul class="nav-list">` در HTML سالم باشد |
| استایل قدیمی لود میشود | `Ctrl+Shift+R` + بررسی `?v=` |
| API 401 | توکن منقضی شده → دوباره وارد شوید |
| سرور بالا نمیآید | پورت 3000 را چک کنید (`netstat -ano | findstr :3000`) |
| محصولات لود نمیشوند | `/api/products` و `data/products.json` را چک کنید |
| Service Worker کش میکند | ثبت SW را موقتاً حذف یا `sw.js?v=` را bump کنید |

---

**پایان مستندات.**
