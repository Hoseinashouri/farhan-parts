const CACHE_NAME = 'farhan-parts-v23';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/shop-full.html',
  '/product.html?id=FP-001',
  '/about.html',
  '/contact.html',
  '/blog.html',
  '/checkout.html',
  '/payment-gateway.html',
  '/faq.html',
  '/login.html',
  '/account.html',
  '/credit.html',
  '/wishlist.html',
  '/track-order.html',
  '/css/main.css?v=40',
  '/css/swiper-bundle.min.css',
  '/css/vazirmatn.css',
  '/css/fonts/vazirmatn-arabic.woff2',
  '/css/fonts/vazirmatn-latin.woff2',
  '/images/hero-compressed/brake.jpg',
  '/js/main.js?v=24',
  '/js/swiper-bundle.min.js',
  '/js/menu-toggle.js',
  '/js/cart.js?v=11',
  '/js/payment.js?v=1',
  '/js/auth.js?v=10',
  '/data/products.json',
  '/data/categories.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => Promise.allSettled(STATIC_ASSETS.map(url => cache.add(url)))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Always fetch fresh (bypass cache entirely)
  event.respondWith(fetch(event.request).catch(() => caches.match('/index.html')));
});

self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'فرهان پارت', {
      body: data.body || 'تخفیف ویژه!',
      icon: 'images/icons/icon-192.png',
      badge: 'images/icons/icon-96.png',
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/'));
});
