# راه‌اندازی در سرور (Production Deployment)

## پیش‌نیازها
- Node.js 18+
- دسترسی SSH به سرور (VPS/Linux)

## مراحل نصب

### ۱. آپلود فایل‌ها
```bash
scp -r farhan-parts/ user@your-server:~/farhan-parts
```

### ۲. نصب وابستگی‌ها
```bash
cd ~/farhan-parts
npm install --production
```

### ۳. تنظیم متغیرهای محیطی
```bash
cp .env.example .env
nano .env
```
مقادیر لازم:
```
PORT=3000
NODE_ENV=production
JWT_SECRET=یک-رمز-قوی-و-تصادفی
ZARINPAL_MERCHANT_ID=merchant-id-shoma
BASE_URL=https://farhanparts.ir
```

### ۴. نصب PM2 (مدیریت فرآیند)
```bash
npm install -g pm2
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup systemd
```

### ۵. تنظیم Nginx (Reverse Proxy + SSL)
```nginx
server {
    listen 80;
    server_name farhanparts.ir www.farhanparts.ir;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name farhanparts.ir www.farhanparts.ir;

    ssl_certificate /etc/letsencrypt/live/farhanparts.ir/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/farhanparts.ir/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### ۶. گواهی SSL رایگان (Let's Encrypt)
```bash
certbot --nginx -d farhanparts.ir -d www.farhanparts.ir
```

## دستورات مفید PM2
```bash
pm2 status          # وضعیت سرویس
pm2 logs            # مشاهده لاگ‌ها
pm2 restart all     # ریستارت
pm2 delete all      # حذف کامل
pm2 monit           # مانیتورینگ زنده
```

## نکات امنیتی
- رمز JWT را حتماً تغییر دهید
- پورت 3000 را مستقیم باز نگذارید
- از فایروال (UFW) استفاده کنید
- backups منظم از data/db.json بگیرید
