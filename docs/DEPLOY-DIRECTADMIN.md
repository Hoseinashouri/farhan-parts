# استقرار روی هاست DirectAdmin (irwebspace / E2)

## اطلاعات هاست
- دامنه: `farhanparts.ir`
- کنترل پنل: `https://server121c.irwebspace.com:2223/evo/login`
- کاربر: `farhanp2`
- IP سرور: `195.28.10.52`
- IP اعلامی به درگاه بانک: `195.28.10.49`
- Nameserverها: `irns1.netafraz.com` / `irns2.netafraz.com`

> پسورد را در چت ارسال نکنید. خودتان وارد پنل شوید یا از قابلیت handoff مرورگر استفاده کنید.

## شرط اصلی
پروژه یک اپلیکیشن **Node.js / Express** است. فقط در صورتی روی این هاست اجرا میشود که در پنل DirectAdmin گزینه **Node.js Selector** (یا Node.js Apps) فعال باشد.

برای بررسی:
`Advanced Features` یا `Account Manager` ← `Node.js Selector`

اگر این گزینه نبود:
- هاست E2 فعلی نمیتواند اپلیکیشن را اجرا کند.
- راهحل: ارتقا به پلنی که Node.js دارد یا VPS، یا اجرای اپ در سرویس دیگری مانند Render و رجوع DNS به آن آدرس.

## مراحل استقرار (در صورت وجود Node.js Selector)

### ۱) آپلود فایلها
در `File Manager`:
1. وارد پوشه `domains/farhanparts.ir/` شوید.
2. پوشه `farhan-parts` بسازید.
3. تمام فایلهای پروژه را آپلود کنید (یا فایل zip آپلود کرده و Extract کنید).

مسیر نهایی باید شبیه این باشد:
`/home/farhanp2/domains/farhanparts.ir/farhan-parts/server.js`

### ۲) تنظیم Node.js Selector
```
Create Application
Domain:           farhanparts.ir
Application URL:  /
Application Root: farhan-parts
Startup File:     server.js
Node Version:     20 (یا 18)
```
سپس `Create` و بعد `Start` را بزنید.

اپلیکیشن از `process.env.PORT` استفاده میکند، پس با پروکسی DirectAdmin سازگار است.

### ۳) نصب وابستگیها
در ترمینال Node.js Selector یا SSH:
```bash
cd ~/domains/farhanparts.ir/farhan-parts
npm install --production
```

### ۴) تنظیم فایلها
- `.env` را بسازید و `NODE_ENV=production`, `BASE_URL=https://farhanparts.ir`, `JWT_SECRET` قوی را بذارید.
- `config/seo.json` ← `baseUrl` برابر `https://farhanparts.ir`.
- `data/` و `uploads/` قابل نوشتن باشند (`chmod 755` یا `775`).
- محصول تست `FP-X` را از `data/db.json` حذف کنید.
- پسورد ادمین پیشفرض (`admin123`) را حتماً عوض کنید.

### ۵) DNS
چون Nameserverها متعلق به هاست است، رکوردها را در DirectAdmin ← `DNS Management` ویرایش کنید:

| Type | Name | Value |
|---|---|---|
| A | farhanparts.ir | 195.28.10.52 |
| A | www | 195.28.10.52 |

TTL را قبل از جابهجایی به 300 ثانیه کاهش دهید.

### ۶) SSL
`SSL Certificates` ← `Let's Encrypt` ← درخواست گواهی برای `farhanparts.ir` و `www.farhanparts.ir`.

### ۷) پاکسازی سایت قدیمی
فایلهای سایت قبلی داخل `public_html` را حذف یا به پوشه دیگری منتقل کنید تا با پروکسی اپلیکیشن تداخل نکنند.

## تست
```bash
curl -I https://farhanparts.ir/
curl https://farhanparts.ir/api/health
curl https://farhanparts.ir/robots.txt
curl https://farhanparts.ir/sitemap.xml
```

سپس در مرورگر: فیلترها، تمها، سبد، پرداخت شبیهسازی و ورود ادمین را تست کنید.

## نکته درباره IPها
- `195.28.10.52` IP واقعی سرور و مقصد رکورد A است.
- `195.28.10.49` احتمالاً IPای است که باید به درگاه بانک معرفی شود. چون پرداخت فعلاً شبیهسازی است فعلاً مهم نیست؛ برای اتصال واقعی زرینپال، callback آدرس `https://farhanparts.ir/api/payments/zarinpal/verify` خواهد بود و IP خروجی سرور ممکن است همان `.49` باشد.
