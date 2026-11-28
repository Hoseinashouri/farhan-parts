# استقرار موقت روی Render (تا زمان تهیه VPS)

## هدف
اجرای سایت روی `https://farhanparts.ir` بدون نیاز به هاست Node داخل ایران، تا زمانی که VPS مناسب تهیه شود.

## فایلهای آماده
- `render.yaml` — تنظیمات سرویس Render
- `deploy-farhanparts.zip` — بسته کامل پروژه (بدون `node_modules`)
- `config/seo.json` — `baseUrl` برابر `https://farhanparts.ir`

## مراحل

### ۱) ساخت سرویس
1. وارد https://dashboard.render.com شوید.
2. `New` ← `Web Service` را بزنید.
3. مخزن GitHub را متصل کنید (یا گزینه Blueprint را انتخاب و فایل `render.yaml` را از مخزن بخوانید).
4. اگر Blueprint شناخته شد، تنظیمات زیر خودکار میشود:
   - Runtime: Node
   - Plan: Free
   - Region: Frankfurt
   - Build: `npm install`
   - Start: `node server.js`
   - Health check: `/api/health`
   - Custom domain: `farhanparts.ir`

### ۲) متغیرهای محیطی
در تب Environment مقادیر زیر را بذارید:

| کلید | مقدار |
|---|---|
| `NODE_ENV` | `production` |
| `BASE_URL` | `https://farhanparts.ir` |
| `JWT_SECRET` | رمز قوی تصادفی |
| `SESSION_SECRET` | رمز قوی تصادفی |
| `ADMIN_PASSWORD` | پسورد ادمین دلخواه |
| `ZARINPAL_MERCHANT_ID` | فعلاً همان مقدار پیشفرض |

> `JWT_SECRET` و `SESSION_SECRET` در Blueprint با `generateValue` ساخته میشوند؛ نیازی به وارد کردن دستی نیست.

### ۳) DNS در DirectAdmin حساب `farhanp2`
وارد پنل شوید ← `DNS Management` ← دامنه `farhanparts.ir`:

| Type | Name | Value |
|---|---|---|
| A | farhanparts.ir | `216.24.57.1` |
| CNAME | www | `SERVICE_NAME.onrender.com` |

- `SERVICE_NAME.onrender.com` را از صفحه سرویس Render کپی کنید.
- رکورد `AAAA` اگر هست حذف کنید (Render فقط IPv4 است).
- TTL را 300 ثانیه کنید.

پس ازPropagation، در Render کنار دامنه دکمه `Verify` را بزنید تا گواهی SSL صادر شود.

### ۴) تست
```bash
curl -I https://farhanparts.ir/
curl https://farhanparts.ir/api/health
curl https://farhanparts.ir/robots.txt
curl https://farhanparts.ir/sitemap.xml
```

سپس در مرورگر: فیلترها، تمها، سبد، پرداخت شبیهسازی و ورود ادمین را تست کنید.

## هشدار مهم درباره پلن رایگان
پلن `free` Render:
- بعد از حدود ۱۵ دقیقه عدم فعالیت سرویس میخوابد و اولین درخواست بعدی ۲۰–۶۰ ثانیه طول میکشد تا بیدار شود.
- فایل سیستم **موقتی** است: سفارشها، کاربران و پرداختهای ذخیرهشده در `data/db.json` موقع ریستارت یا redeploy پاک میشوند.
- برای ذخیره دائمی باید پلن پولی + Persistent Disk تهیه کنید، یا به VPS بروید.

برای همین، این استقرار **موقت** است و نباید آن را production نهایی در نظر گرفت.

## انتقال نهایی به VPS
وقتی VPS تهیه شد:
1. رکورد A دامنه را به IP سرور ایران بزنید.
2. `BASE_URL` همان `https://farhanparts.ir` میماند.
3. بسته `deploy-farhanparts.zip` را آپلود و `npm install --production` را اجرا کنید.
4. از PM2 استفاده کنید و بکاپ منظم از `data/db.json` بگیرید.
