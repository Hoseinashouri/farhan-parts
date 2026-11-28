# 🚗 فرهان پارت — فروشگاه لوازم یدکی خودرو

> نسخه کامل با بک‌اند Node.js + Express | آخرین بروزرسانی: آبان ۱۴۰۵

---

## 📋 فهرست صفحات

| صفحه | آدرس | توضیح |
|------|------|--------|
| خانه | `/` | هیرو اسلایدر + محصولات ویژه |
| فروشگاه | `/shop-full.html` | لیست محصولات + فیلتر دسته‌بندی/برند |
| محصول | `/product.html?id=FP-001` | جزئیات محصول + گالری تصاویر |
| سبد خرید | `/checkout.html` | تسویه حساب + درگاه پرداخت |
| علاقه‌مندی | `/wishlist.html` | لیست دلخواه‌ها |
| پیگیری سفارش | `/track-order.html` | جستجوی سفارش با کد + تلفن |
| خرید اعتباری | `/credit.html` | اسنپ‌پی و دیجی‌پی |
| مجله | `/blog.html` | ۸ مقاله تخصصی خودرو |
| تماس | `/contact.html` | آدرس، نقشه نشان، تماس |
| درباره ما | `/about.html` | معرفی فروشگاه |
| حساب کاربری | `/account.html` | سفارشات + اطلاعات شخصی |
| پنل مدیریت | `/admin/` | داشبورد + مدیریت محصولات/سفارشات |

---

## 🚀 راه‌اندازی سریع

### پیش‌نیازها
- Node.js 18+
- npm (همراه Node.js)

### نصب و اجرا
```bash
cd D:\Site\farhan-parts
npm install
npm run dev
```
یا برای اجرای مستقیم:
```bash
node server.js
```

### دسترسی‌ها
- **لوکال:** http://localhost:3000
- **شبکه LAN:** http://192.168.70.20:3000

---

## 🔑 اطلاعات ورود

### ادمین
| فیلد | مقدار |
|------|-------|
| شماره موبایل | `09120000000` |
| رمز عبور | `admin123` |
| آدرس | http://localhost:3000/admin/ |

### مشتری نمونه (برای تست)
| فیلد | مقدار |
|------|-------|
| شماره موبایل | `09123456789` |
| رمز عبور | `123456789` |

### تست پیگیری سفارش
```
کد سفارش: FP-938305
شماره تماس: 09123456789
وضعیت: pending
```

---

## ✅ ویژگی‌های پیاده‌سازی شده

### فروشگاه
- ✅ ۱۵ محصول با تصویر واقعی
- ✅ ۹ دسته‌بندی تصویری
- ✅ ۱۶ برند
- ✅ فیلتر دسته‌بندی و برند
- ✅ جستجوی لحظه‌ای
- ✅ کارت محصول با قیمت و تخفیف
- ✅ افزودن به سبد خرید
- ✅ نوار تخفیف پله‌ای (۲ قلم ۵٪ / ۳+ ۸٪ / ۵+ ۱۲٪)

### صفحات تکمیلی
- ✅ صفحه جزئیات محصول با تب‌ها (توضیحات / مشخصات / خودروهای سازگار / نظرات)
- ✅ سبد خرید با localStorage
- ✅ صفحه تسویه حساب با فرم کامل
- ✅ صفحه علاقه‌مندی‌ها
- ✅ پیگیری سفارش با timeline
- ✅ مجله با ۸ مقاله کامل

### طراحی و UX
- ✅ تم تاریک/روشن + ۴ رنگ قالب
- ✅ ریسپانسیو کامل
- ✅ نوار تماس بالای سایت
- ✅ فونت Vazirmatn فارسی
- ✅ انیمیشن‌های روان
- ✅ Lazy Loading تصاویر

### PWA
- ✅ manifest.json
- ✅ service worker (sw.js v4)
- ✅ قابل نصب روی موبایل

### پرداخت
- ✅ درگاه زرین‌پال (حالت sandbox فعال)
- ✅ API کامل request + verify

### سئو
- ✅ sitemap.xml
- ✅ robots.txt
- ✅ Open Graph tags
- ✅ Twitter Cards
- ✅ متاتگ description

### نظارت
- ✅ Google Analytics 4 (GA4)
- ✅ رویدادهای خودکار (view_item, add_to_cart, purchase و...)

### بهینه‌سازی تصاویر
- ✅ Hero images: 94% کاهش حجم (8.6MB → 531KB)
- ✅ Product images: 70% کاهش حجم (2.4MB → 735KB)

---

## 📁 ساختار فایل‌ها

```
farhan-parts/
├── index.html              # صفحه اصلی
├── shop-full.html          # فروشگاه
├── product.html            # جزئیات محصول
├── wishlist.html           # علاقه‌مندی‌ها
├── track-order.html        # پیگیری سفارش
├── blog.html               # مجله (۸ مقاله)
├── credit.html             # خرید اعتباری
├── account.html            # حساب کاربری
├── checkout.html           # تسویه حساب
├── contact.html            # تماس
├── about.html              # درباره ما
├── login.html              # ورود/ثبت‌نام
├── test.html               # تست نهایی
│
├── admin/
│   └── index.html          # پنل مدیریت
│
├── js/
│   ├── main.js             # منطق اصلی
│   ├── cart.js             # سبد خرید
│   ├── auth.js             # احراز هویت
│   ├── header.js           # منوی موبایل
│   ├── ga-inline.js        # Google Analytics 4
│   └── lazy-load.js        # Lazy loading
│
├── routes/
│   ├── payments.js         # درگاه زرین‌پال
│   ├── shop.js             # API دسته‌بندی/برند/سفارش
│   ├── auth.js             # ورود/ثبت‌نام
│   ├── products.js         # CRUD محصولات
│   ├── coupons.js          # کوپن‌ها
│   └── reviews.js          # نظرات
│
├── data/
│   ├── db.json             # دیتابیس (محصولات، کاربران، سفارشات)
│   ├── products.json       # JSON محصولات
│   ├── categories.json     # دسته‌بندی‌ها
│   └── brands.json         # برندها
│
├── uploads/
│   ├── hero-compressed/    # تصاویر هیرو فشرده
│   └── products-compressed/ # تصاویر محصول فشرده
│
├── utils/
│   ├── compress-images.js  # ابزار فشرده‌سازی
│   └── run-compress.js     # اجرای فشرده‌سازی
│
├── css/main.css            # استایل‌ها
├── manifest.json           # PWA manifest
├── sw.js                   # Service Worker
├── ecosystem.config.js     # پیکربندی PM2
├── .env                    # تنظیمات سرور
└── .env.example            # نمونه تنظیمات
```

---

## 🔌 API Endpoints

### احراز هویت
```
POST /api/auth/register    ثبت‌نام
POST /api/auth/login       ورود
GET  /api/auth/me          اطلاعات کاربر جاری
PUT  /api/auth/profile     بروزرسانی پروفایل
```

### محصولات
```
GET    /api/products              لیست محصولات
GET    /api/products/:id          جزئیات محصول
POST   /api/products              ایجاد محصول (ادمین)
PUT    /api/products/:id          ویرایش (ادمین)
DELETE /api/products/:id          حذف (ادمین)
```

### سفارشات
```
POST /api/orders/track      پیگیری سفارش
GET  /api/orders            لیست سفارشات (ادمین/کاربر)
GET  /api/orders/:id        جزئیات سفارش
PUT  /api/orders/:id/status تغییر وضعیت (ادمین)
```

### پرداخت
```
POST /api/payments/zarinpal/request   درخواست پرداخت
POST /api/payments/zarinpal/verify    تأیید پرداخت
GET  /api/payments/history            تاریخچه پرداخت‌ها (ادمین)
```

### سایر
```
GET /api/categories  لیست دسته‌بندی‌ها
GET /api/brands      لیست برندها
GET /api/cars        لیست خودروها
```

---

## ⚙️ تنظیمات قبل از انتشار

### ۱. گوگل آنالیتیکس
```javascript
// js/ga-inline.js line 4
var GA_ID = 'G-XXXXXXXXXX'; // ← Measurement ID خودتان
```
دریافت ID: https://analytics.google.com

### ۲. درگاه زرین‌پال
```env
# .env
ZARINPAL_MERCHANT_ID=your-real-merchant-id
NODE_ENV=production
BASE_URL=https://farhanparts.ir
```
دریافت Merchant ID: https://my.zarinpal.com

### ۳. فشرده‌سازی تصاویر (اختیاری)
```bash
npm install sharp
node utils/run-compress.js
```

---

## 🚢 دیپلوی روی سرور (VPS Linux)

```bash
# ۱. آپلود فایل‌ها
scp -r farhan-parts/ user@vps-ip:~/

# ۲. نصب وابستگی‌ها
ssh user@vps-ip
cd ~/farhan-parts
npm install --production

# ۳. تنظیم متغیرها
nano .env  # ZARINPAL_MERCHANT_ID را وارد کنید

# ۴. راه‌اندازی با PM2
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup systemd

# ۵. Nginx + SSL رایگان
sudo apt install nginx certbot python3-certbot-nginx
certbot --nginx -d farhanparts.ir
```

**دستورات مفید PM2:**
```bash
pm2 status      # وضعیت سرویس
pm2 logs        # مشاهده لاگ‌ها
pm2 restart all # ریستارت
pm2 monit       # مانیتورینگ زنده
```

---

## 🐛 رفع اشکال

### حروف سوال‌دار (?)
مشکل encoding — service worker cache را پاک کنید:
```
Ctrl + Shift + R  (hard refresh)
یا DevTools → Application → Clear storage → Clear site data
```

### سرور قطع شد
فایل `run-server.bat` را دابل‌کلیک کنید یا:
```bash
npm run dev
```

### خطای 404 در API‌ها
اطمینان حاصل کنید سرور روی پورت 3000 اجرا می‌شود.

### مشکلات PWA
`sw.js` را در DevTools → Application → Service Workers غیرفعال و دوباره فعال کنید.

---

## 📊 آمار پروژه

| معیار | مقدار |
|-------|--------|
| صفحات | ۱۱ صفحه |
| محصولات | ۱۵ محصول |
| دسته‌بندی‌ها | ۹ دسته |
| برندها | ۱۶ برند |
| مقالات بلاگ | ۸ مقاله |
| کاهش حجم تصاویر | ~۸۸٪ |
| امتیاز Lighthouse (تخمینی) | ۹۰+ |

---

## 🎯 مراحل بعدی پیشنهادی

1. **ثبت دامنه** → farhanparts.ir
2. **خرید VPS** → ایران‌سرور / لیمو‌وز
3. **تنظیم DNS** → pointing to VPS IP
4. **فعال‌سازی SSL** → Certbot
5. **تنظیم GA4** → جایگزینی Measurement ID
6. **دریافت Merchant ID** → zarinpal.com
7. **بارگذاری اولیه** → upload files + import data
8. **تست کامل** → order flow + payment
9. **ارسال به Google Search Console** → sitemap.xml
10. **تنظیم پیامک سفارش** → متصل کردن به کاله‌نگار/ملی‌پیامک

---

**پروژه آماده تحویل است! 🎉**
