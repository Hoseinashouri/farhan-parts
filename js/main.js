/**
 * Farhan Parts - Main Application Script v2
 * Features: themes, banners, reviews, wishlist, compare, recent products, coupons, live chat
 */

// ===== State =====
let categoriesData = [];
let productsData = { products: [], brands: [], cars: [], categories: [] };
let configData = {};
// Read intended theme from HTML, only override if localStorage has an explicitly chosen valid theme
const htmlTheme = document.documentElement.getAttribute('data-theme') || 'light';
const savedTheme = localStorage.getItem('fp_theme');
const KNOWN_THEMES = ['dark', 'light', 'blue', 'purple'];
let currentTheme = (savedTheme && KNOWN_THEMES.includes(savedTheme)) ? savedTheme : htmlTheme;
let wishlist = JSON.parse(localStorage.getItem('fp_wishlist') || '[]');
let compareList = JSON.parse(localStorage.getItem('fp_compare') || '[]');
let recentlyViewed = JSON.parse(localStorage.getItem('fp_recent') || '[]');
let brandsData = { brands: [] }; // Shared with shop.html

// ===== Init =====
async function initApp() {
  await loadAllData();
  renderRecentlyViewed();
  initChatWidget();
  initBackToTop();
  initMegaMenu();
  
  document.getElementById('wishlistCount')?.textContent === null && document.getElementById('wishlistBadge')?.remove();
}

async function loadAllData() {
  try {
    const [cats, prods] = await Promise.all([
      fetchJSON('data/categories.json'),
      fetchJSON('data/products.json')
    ]);
    
    categoriesData = cats?.categories || [];
    productsData = prods || { products: [], brands: [] };
    
    // Add image field from first image in images array
    if (productsData.products) {
      productsData.products.forEach(p => {
        if (!p.image && p.images && p.images.length > 0) {
          p.image = p.images[0];
        }
      });
    }
    
    renderCategories();
    renderProducts('productsGrid');
    
    // Try loading additional data
    const [cars, brands, cfg] = await Promise.allSettled([
      fetchJSON('data/cars.json'),
      fetchJSON('data/brands.json'),
      fetchJSON('data/config.json')
    ]);
    
    if (cars.status === 'fulfilled' && cars.value?.cars) productsData.cars = cars.value.cars;
    if (brands.status === 'fulfilled' && brands.value?.brands) {
      brandsData = { brands: brands.value.brands };
      renderBrands();
    }
    configData = cfg.status === 'fulfilled' ? cfg.value : {};
    
    initCarFilter();
    initSearch();
    initQuickSearch();
  } catch(e) {
    console.error('loadAllData error:', e);
  }
}

// ===== Theme System =====
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('fp_theme', theme);
  currentTheme = theme;
  document.querySelectorAll('.theme-btn').forEach(b => b.classList.toggle('active', b.dataset.theme === theme));
  updateThemeIcon(theme);
}

function initThemeSwitcher() {
  // Add the floating theme switcher to pages that don't include it in HTML.
  if (!document.querySelector('.theme-switcher')) {
    const sw = document.createElement('div');
    sw.className = 'theme-switcher';
    sw.setAttribute('aria-label', 'انتخاب تم');
    sw.innerHTML = [
      { id: 'light', label: 'تم روشن' },
      { id: 'dark', label: 'تم تیره' },
      { id: 'blue', label: 'تم آبی' },
      { id: 'purple', label: 'تم بنفش' }
    ].map(t => `<button class="theme-btn" data-theme="${t.id}" aria-label="${t.label}" title="${t.label}"></button>`).join('');
    document.body.appendChild(sw);
  }

  document.querySelectorAll('.theme-btn').forEach(btn => {
    if (btn.dataset.themeBound) return;
    btn.dataset.themeBound = '1';
    btn.addEventListener('click', () => applyTheme(btn.dataset.theme));
  });
  
  // Floating toggle button
  const floatBtn = document.getElementById('themeToggleFloat');
  const panel = document.getElementById('themePanel');
  if (floatBtn && panel) {
    floatBtn.addEventListener('click', () => {
      panel.classList.toggle('open');
    });
    document.addEventListener('click', e => {
      if (!panel.contains(e.target) && !floatBtn.contains(e.target)) {
        panel.classList.remove('open');
      }
    });
  }
}

function updateThemeIcon(theme) {
  const icons = { dark: '🌙', light: '☀️', blue: '🌊', purple: '💜' };
  const label = document.getElementById('themeLabel');
  if (label) label.textContent = icons[theme] || '🎨';
}

// ===== Fetch Helper =====
async function fetchJSON(url) {
  try {
    const r = await fetch(url);
    return await r.json();
  } catch { return null; }
}
// Alias for shop.html compatibility
const loadJSON = fetchJSON;

// ===== Render Functions =====
function renderCategories() {
  const grid = document.getElementById('categoriesGrid');
  if (!grid || !categoriesData.length) return;
  grid.innerHTML = categoriesData.map(cat => `
    <a href="shop-full.html?cat=${cat.id}" class="category-card">
      <div class="category-icon">${cat.icon || '📦'}</div>
      <div class="category-name">${cat.name}</div>
      <div class="category-count">${toPersianNum(cat.product_count || cat.count)} قطعه</div>
    </a>
  `).join('');
}

function renderProducts(containerId = 'productsGrid', limit = null) {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  
  let items = productsData.products || [];
  if (limit) items = items.slice(0, limit);
  
  // Sort by discount first
  if (!limit && containerId === 'productsGrid') {
    items = [...items].sort((a, b) => (b.discount || 0) - (a.discount || 0));
  }
  
  grid.innerHTML = items.map(p => createProductCard(p)).join('');
}

// Helper to render products on shop page
function renderShopProducts() {
  renderProducts('shopProductsGrid');
}

function createProductCard(p) {
  const priceStr = formatPrice(p.price);
  const origStr = p.originalPrice ? formatPrice(p.originalPrice) : null;
  const discBadge = p.discount > 0 
    ? `<span class="product-badge badge-discount">٪${toPersianNum(p.discount)}</span>` : '';
  const isWished = wishlist.includes(p.id);
  const inCompare = compareList.includes(p.id);
  
  return `
    <article class="product-card" data-id="${p.id}" onclick="addToRecent('${p.id}')" style="cursor:pointer">
      <div class="product-badges">
        ${discBadge}
        ${!p.stock ? '<span class="product-badge" style="background:var(--danger)">ناموجود</span>' : ''}
      </div>
      
      <button class="wishlist-btn ${isWished ? 'active' : ''}" onclick="toggleWishlist('${p.id}', this)" title="افزودن به علاقه‌مندی">
        ${isWished ? '❤️' : '🤍'}
      </button>
      
      <button class="compare-btn ${inCompare ? 'active' : ''}" onclick="toggleCompare('${p.id}', this)" 
        style="position:absolute;top:56px;left:12px;width:34px;height:34px;background:var(--bg-elevated);border:1px solid var(--border-color);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;cursor:pointer;z-index:5;transition:all 0.2s"
        title="مقایسه">⚖️</button>
      
      <div class="product-image" onclick="quickView('${p.id}')">
        ${p.image 
          ? `<img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;display:block;" loading="lazy">`
          : (p.images && p.images.length > 0 ? `<img src="${p.images[0]}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;display:block;" loading="lazy">`
          : `<div class="product-image-placeholder">
               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:48px;height:48px;opacity:0.4"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
               <span>${p.sku}</span>
             </div>`)
        }
      </div>
      
      <div class="product-body">
        <div class="product-brand">${p.brand || ''}</div>
        <h3 class="product-name">${p.name}</h3>
        ${p.average_rating ? `
          <div class="product-rating" style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted)">
            <span style="color:#fbbf24">${'⭐'.repeat(Math.round(parseFloat(p.average_rating)))}</span>
            <span>${p.average_rating} (${p.review_count || 0} نظر)</span>
          </div>
        ` : ''}
        <div class="product-meta">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px;height:12px"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
          <span>کد: ${p.sku}</span>
        </div>
        <div class="product-stock ${p.stock !== false ? 'stock-available' : 'stock-unavailable'}">
          ${p.stock !== false ? ('✓ موجود' + (p.stockQty != null ? ' (' + toPersianNum(p.stockQty) + ' عدد)' : '')) : '✕ ناموجود'}
        </div>
      </div>
      
      <div class="product-footer">
        <div class="product-price">
          <span class="price-current">${priceStr}</span>
          ${origStr ? `<span class="price-original">${origStr}</span>` : ''}
        </div>
        ${p.stock !== false
          ? (Number(p.price || 0) > 0
            ? `<button class="add-to-cart-btn" onclick="addToCart('${p.id}')" title="افزودن به سبد">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" style="width:18px;height:18px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>`
            : `<a class="add-to-cart-btn" href="tel:09150770031" title="تماس برای قیمت" style="text-decoration:none;display:flex;align-items:center;justify-content:center">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" style="width:18px;height:18px"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.15 10.81 19.79 19.79 0 01.12 2.16 2 2 0 012.11 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.92z"/></svg>
          </a>`)
          : `<button class="btn btn-sm btn-outline" onclick="notifyStock(this,'${p.id}')">اطلاع‌رسانی</button>`}
      </div>
      
      <div class="product-actions" style="display:flex;gap:6px;padding:0 16px 12px">
        <button class="btn btn-sm btn-outline" style="flex:1;font-size:11px;padding:6px" onclick="quickView('${p.id}')">مشاهده سریع</button>
        <button class="btn btn-sm btn-outline" style="flex:1;font-size:11px;padding:6px" onclick="window.location.href='product.html?id=${p.id}'">جزئیات</button>
      </div>
    </article>
  `;
}

// ===== Quick View Modal =====
function quickView(productId) {
  const p = productsData.products?.find(pr => pr.id === productId);
  if (!p) return;
  
  // Add to recently viewed
  addToRecentlyViewed(p);
  
  const modal = document.getElementById('quickviewModal');
  if (!modal) return;
  
  const origStr = p.originalPrice ? formatPrice(p.originalPrice) : null;
  modal.innerHTML = `
    <div class="quickview-overlay active" onclick="closeQuickView(event)">
      <div class="quickview-modal" onclick="event.stopPropagation()">
        <button class="quickview-close" onclick="closeQuickView()">✕</button>
        <div class="quickview-image" onclick="this.classList.toggle('zoomed')">
          🔧
          <div style="position:absolute;bottom:12px;left:12px;background:rgba(0,0,0,0.6);padding:4px 10px;border-radius:20px;font-size:11px;color:white">🔍 برای زوم کلیک کنید</div>
        </div>
        <div class="quickview-info">
          <span style="font-size:11px;color:var(--accent-primary);font-weight:700;text-transform:uppercase">${p.brand || ''}</span>
          <h2 style="font-size:22px;font-weight:800;line-height:1.4">${p.name}</h2>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="color:#fbbf24;font-size:16px">${'⭐'.repeat(Math.round(parseFloat(p.average_rating) || 0))}</span>
            <span style="font-size:13px;color:var(--text-muted)">${p.average_rating || '-'} (${p.review_count || 0} نظر)</span>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap">
            <span style="font-size:12px;color:var(--text-muted);background:var(--bg-elevated);padding:4px 10px;border-radius:20px">🏭 ${p.specs?.origin || 'ایران'}</span>
            <span style="font-size:12px;color:var(--text-muted);background:var(--bg-elevated);padding:4px 10px;border-radius:20px">📋 کد: ${p.sku}</span>
            <span style="font-size:12px;color:${p.stock !== false ? 'var(--success)' : 'var(--danger)'};background:${p.stock !== false ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)'};padding:4px 10px;border-radius:20px">${p.stock !== false ? '✓ موجود' : '✕ ناموجود'}</span>
          </div>
          <p style="font-size:14px;color:var(--text-secondary);line-height:1.8">${p.description || ''}</p>
          
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${Object.entries(p.specs || {}).map(([k,v]) => `
              <div style="background:var(--bg-elevated);padding:8px 12px;border-radius:var(--radius-sm);font-size:12px">
                <span style="color:var(--text-muted)">${k}:</span>
                <span style="color:var(--text-primary);margin-right:4px">${v}</span>
              </div>
            `).join('')}
          </div>
          
          ${p.compatible_cars?.length ? `
            <div style="background:var(--bg-elevated);padding:12px;border-radius:var(--radius-md)">
              <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:8px">🚗 خودروهای سازگار:</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${p.compatible_cars.map(c => `<span style="background:var(--bg-card);border:1px solid var(--border-color);padding:4px 10px;border-radius:20px;font-size:11px;color:var(--text-secondary)">${c}</span>`).join('')}
              </div>
            </div>
          ` : ''}
          
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
            <div class="product-price">
              <span style="font-size:24px;font-weight:900;color:var(--accent-primary)">${formatPrice(p.price)}</span>
              ${origStr ? `<span style="font-size:14px;color:var(--text-muted);text-decoration:line-through;margin-right:8px">${origStr}</span>` : ''}
              ${p.discount > 0 ? `<span class="badge badge-discount" style="margin-right:8px">٪${toPersianNum(p.discount)}</span>` : ''}
            </div>
            <button class="btn btn-primary btn-lg" onclick="addToCart('${p.id}');closeQuickView()" ${!p.stock ? 'disabled style="opacity:0.5"' : ''}>
              🛒 افزودن به سبد
            </button>
          </div>
          
          <div style="display:flex;gap:8px;margin-top:12px">
            <button class="btn btn-outline btn-sm" style="flex:1" onclick="toggleWishlist('${p.id}')">❤️ علاقه‌مندی</button>
            <button class="btn btn-outline btn-sm" style="flex:1" onclick="shareProduct('${p.id}')">📤 اشتراک‌گذاری</button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.style.overflow = 'hidden';
}

function closeQuickView(e) {
  if (e && e.target !== e.currentTarget) return;
  const modal = document.getElementById('quickviewModal');
  if (modal) modal.remove();
  document.body.style.overflow = '';
}

// ===== Reviews =====
async function loadReviews(productId) {
  try {
    const r = await fetch(`/api/reviews/product/${productId}`);
    const d = await r.json();
    if (d.success) return d;
  } catch {}
  return null;
}

async function submitReview(productId, data) {
  try {
    const r = await fetch('/api/reviews/product/' + productId, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await r.json();
  } catch (e) { return { success: false, message: e.message }; }
}

// ===== Wishlist =====
function toggleWishlist(productId, btn) {
  const idx = wishlist.indexOf(productId);
  if (idx >= 0) {
    wishlist.splice(idx, 1);
    if (btn) { btn.classList.remove('active'); btn.innerHTML = '🤍'; }
  } else {
    wishlist.push(productId);
    if (btn) { btn.classList.add('active'); btn.innerHTML = '❤️'; }
  }
  localStorage.setItem('fp_wishlist', JSON.stringify(wishlist));
  updateWishlistBadge();
  
  // Show toast
  showToast(idx >= 0 ? 'از علاقه‌مندی‌ها حذف شد' : 'به علاقه‌مندی‌ها اضافه شد ❤️');
}

function updateWishlistBadge() {
  const el = document.getElementById('wishlistBadge');
  if (!el) return;
  el.textContent = wishlist.length > 0 ? toPersianNum(wishlist.length) : '';
  el.style.display = wishlist.length > 0 ? 'flex' : 'none';
}

// ===== Compare =====
function toggleCompare(productId, btn) {
  const idx = compareList.indexOf(productId);
  if (idx >= 0) {
    compareList.splice(idx, 1);
    if (btn) btn.classList.remove('active');
  } else {
    if (compareList.length >= 4) {
      showToast('حداکثر ۴ محصول قابل مقایسه است', 'warning');
      return;
    }
    compareList.push(productId);
    if (btn) btn.classList.add('active');
  }
  localStorage.setItem('fp_compare', JSON.stringify(compareList));
  updateCompareBar();
  showToast(idx >= 0 ? 'از مقایسه حذف شد' : 'به مقایسه اضافه شد ⚖️');
}

function updateCompareBar() {
  const bar = document.getElementById('compareBar');
  if (!bar) return;
  
  if (compareList.length === 0) {
    bar.classList.remove('active');
    return;
  }
  
  bar.classList.add('active');
  bar.querySelector('.compare-count').textContent = toPersianNum(compareList.length);
  
  // Render items
  const itemsEl = bar.querySelector('.compare-items');
  itemsEl.innerHTML = compareList.map(id => {
    const p = productsData.products?.find(pr => pr.id === id);
    if (!p) return '';
    return `
      <div class="compare-item">
        <span>${p.name.slice(0, 15)}...</span>
        <span class="compare-item-remove" onclick="toggleCompare('${id}')">✕</span>
      </div>
    `;
  }).join('');
}

function showCompare() {
  if (compareList.length < 2) {
    showToast('حداقل ۲ محصول برای مقایسه انتخاب کنید', 'warning');
    return;
  }
  
  const items = compareList.map(id => productsData.products?.find(p => p.id === id)).filter(Boolean);
  const overlay = document.createElement('div');
  overlay.className = 'quickview-overlay active';
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); document.body.style.overflow = ''; };
  
  overlay.innerHTML = `
    <div class="quickview-modal" style="max-width:1000px;grid-template-columns:repeat(${items.length},1fr);overflow-x:auto" onclick="event.stopPropagation()">
      <button class="quickview-close" onclick="this.closest('.quickview-overlay').remove();document.body.style.overflow=''">✕</button>
      ${items.map(p => `
        <div style="padding:20px;display:flex;flex-direction:column;gap:12px">
          <div style="aspect-ratio:1;background:var(--bg-elevated);border-radius:var(--radius-lg);display:flex;align-items:center;justify-content:center;font-size:48px">🔧</div>
          <div>
            <div style="font-size:11px;color:var(--accent-primary);font-weight:700">${p.brand}</div>
            <div style="font-size:13px;font-weight:700;line-height:1.5;margin-top:4px">${p.name}</div>
            <div style="font-size:16px;font-weight:900;color:var(--accent-primary);margin-top:8px">${formatPrice(p.price)}</div>
            ${p.discount > 0 ? `<div style="font-size:12px;color:var(--text-muted);text-decoration:line-through">${formatPrice(p.originalPrice)}</div>` : ''}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${Object.entries(p.specs || {}).slice(0, 4).map(([k,v]) => `
              <span style="background:var(--bg-elevated);padding:3px 8px;border-radius:20px;font-size:10px;color:var(--text-muted)">${k}: ${v}</span>
            `).join('')}
          </div>
          <div class="${p.stock !== false ? 'stock-available' : 'stock-unavailable'}" style="font-size:12px;font-weight:700">
            ${p.stock !== false ? '✓ موجود' : '✕ ناموجود'}
          </div>
          <button class="btn btn-primary btn-sm btn-block" onclick="addToCart('${p.id}');document.querySelector('.quickview-overlay.active')?.remove();document.body.style.overflow=''">🛒 خرید</button>
        </div>
      `).join('')}
      <div style="padding:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px">
        <div style="font-size:24px">📊</div>
        <div style="font-size:14px;font-weight:700;color:var(--text-primary)">نتیجه مقایسه</div>
        <button class="btn btn-outline btn-sm" onclick="clearCompare()">پاک کردن</button>
        <button class="btn btn-primary btn-sm" onclick="addAllToCart()">افزودن همه به سبد</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
}

function clearCompare() {
  compareList = [];
  localStorage.setItem('fp_compare', '[]');
  document.querySelectorAll('.compare-btn.active').forEach(b => b.classList.remove('active'));
  updateCompareBar();
}

function addAllToCart() {
  compareList.forEach(id => addToCart(id));
  showToast('همه محصولات به سبد اضافه شدند');
}

// ===== Recently Viewed =====
function addToRecentlyViewed(product) {
  recentlyViewed = recentlyViewed.filter(id => id !== product.id);
  recentlyViewed.unshift(product.id);
  if (recentlyViewed.length > 20) recentlyViewed = recentlyViewed.slice(0, 20);
  localStorage.setItem('fp_recent', JSON.stringify(recentlyViewed));
  
  // GA event - track product view
  if (window.gaTrack && product) {
    gaTrack.viewItem(product.id, product.name);
  }
  
  renderRecentlyViewed();
}
function addToRecent(productId) {
  const p = productsData.products?.find(x => x.id === productId);
  if (p) addToRecentlyViewed(p);
}

function renderRecentlyViewed() {
  const container = document.getElementById('recentProductsGrid');
  if (!container) return;
  
  const items = recentlyViewed
    .map(id => productsData.products?.find(p => p.id === id))
    .filter(Boolean)
    .slice(0, 6);
    
  if (items.length === 0) {
    container.parentElement.style.display = 'none';
    return;
  }
  
  container.parentElement.style.display = '';
  container.innerHTML = items.map(p => createProductCard(p)).join('');
}

// ===== Notify Me (Back in Stock) =====
async function notifyStock(btn, productId) {
  const phone = prompt('شماره موبایل خود را وارد کنید تا هنگام موجود شدن اطلاع دهید:');
  if (!phone) return;
  
  try {
    const r = await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: productId, phone })
    });
    const d = await r.json();
    if (d.success) {
      showToast('✅ با تشکر! هنگام موجود شدن پیامک می‌فرستیم', 'success');
      btn.textContent = '✓ ثبت شد';
      btn.disabled = true;
    } else {
      showToast(d.message || 'خطا در ثبت', 'error');
    }
  } catch {
    showToast('خطا در ارتباط با سرور', 'error');
  }
}

// ===== Share Product =====
function shareProduct(productId) {
  const p = productsData.products?.find(pr => pr.id === productId);
  if (!p) return;
  
  const text = `${p.name} - ${formatPrice(p.price)} | فرهان پارت`;
  const url = window.location.href;
  
  if (navigator.share) {
    navigator.share({ title: p.name, text, url });
  } else {
    navigator.clipboard.writeText(url).then(() => showToast('لینک محصول کپی شد! 📋'));
  }
}

// ===== Coupon =====
async function validateCoupon(code) {
  try {
    const r = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, total: getCartTotal() })
    });
    return await r.json();
  } catch { return { success: false }; }
}

function getCartTotal() {
  const cart = JSON.parse(localStorage.getItem('farhan_cart') || '[]');
  return cart.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
}

// ===== Live Chat Widget =====
function initChatWidget() {
  const widget = document.createElement('div');
  widget.className = 'chat-widget';
  widget.innerHTML = `
    <div class="chat-window" id="chatWindow">
      <div class="chat-header">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:36px;height:36px;background:rgba(255,255,255,0.2);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px">🤖</div>
          <div>
            <div style="font-weight:700;font-size:14px">پشتیبانی فرهان پارت</div>
            <div style="font-size:11px;opacity:0.8">آنلاین • پاسخگویی فوری</div>
          </div>
        </div>
        <button onclick="toggleChat()" style="background:none;border:none;color:white;font-size:18px;cursor:pointer">✕</button>
      </div>
      <div class="chat-body" id="chatBody">
        <div class="chat-message">سلام! 👋 به فرهان پارت خوش آمدید. چطور می‌تونم کمکتون کنم؟</div>
        <div class="chat-quick-replies">
          <button class="quick-reply-btn" onclick="sendQuickReply('پیگیری سفارش')">📦 پیگیری سفارش</button>
          <button class="quick-reply-btn" onclick="sendQuickReply('مشاوره قطعه')">🔧 مشاوره قطعه</button>
          <button class="quick-reply-btn" onclick="sendQuickReply('شرایط بازگشت')">↩️ شرایط بازگشت</button>
          <button class="quick-reply-btn" onclick="sendQuickReply('تماس با ادمین')">📞 تماس با ما</button>
        </div>
      </div>
      <div class="chat-input-area">
        <input type="text" class="chat-input" id="chatInput" placeholder="پیام خود را بنویسید..." onkeypress="if(event.key==='Enter')sendChatMessage()">
        <button class="chat-send" onclick="sendChatMessage()">➤</button>
      </div>
    </div>
    <div class="chat-toggle" onclick="toggleChat()">💬</div>
  `;
  document.body.appendChild(widget);
}

function toggleChat() {
  document.getElementById('chatWindow')?.classList.toggle('active');
}

function sendQuickReply(text) {
  addChatMessage(text, 'user');
  setTimeout(() => {
    const responses = {
      'پیگیری سفارش': 'برای پیگیری سفارش، لطفاً کد سفارش و شماره موبایل خود را وارد کنید.',
      'مشاوره قطعه': 'تیم فنی ما آماده مشاوره رایگان است. لطفاً مدل خودرو و قطعه مورد نظر را بفرمایید.',
      'شرایط بازگشت': 'ضمانت بازگشت ۷ روزه داریم. محصول باید سالم و در بسته‌بندی اصلی باشد.',
      'تماس با ادمین': 'شماره پشتیبانی: 09150770031 — ساعات کاری: شنبه تا پنجشنبه ۹ تا ۲۱'
    };
    addChatMessage(responses[text] || 'پیام شما دریافت شد. کارشناس ما به زودی پاسخ می‌دهد.', 'bot');
  }, 800);
}

function sendChatMessage() {
  const input = document.getElementById('chatInput');
  const text = input?.value.trim();
  if (!text) return;
  
  addChatMessage(text, 'user');
  input.value = '';
  
  setTimeout(() => {
    addChatMessage('پیام شما دریافت شد 🙏\nکارشناس ما در اسرع وقت پاسخ خواهد داد.\n\nبرای تماس مستقیم: 09150770031', 'bot');
  }, 1000);
}

function addChatMessage(text, type) {
  const body = document.getElementById('chatBody');
  if (!body) return;
  
  const msg = document.createElement('div');
  msg.className = 'chat-message';
  msg.style.cssText = type === 'user' ? 'background:var(--accent-primary);color:white;margin-right:40px' : '';
  msg.textContent = text;
  body.appendChild(msg);
  body.scrollTop = body.scrollHeight;
}

// ===== Back to Top =====
function initBackToTop() {
  const btn = document.createElement('div');
  btn.className = 'back-to-top';
  btn.innerHTML = '↑';
  btn.title = 'بازگشت به بالا';
  btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  document.body.appendChild(btn);
  
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  });
}

// ===== Mega Menu =====
function initMegaMenu() {
  // Desktop hover handled by CSS; mobile click toggle
  document.querySelectorAll('.nav-item > .nav-link').forEach(link => {
    link.addEventListener('click', function(e) {
      const parent = this.closest('.nav-item');
      const submenu = parent.querySelector('.mega-menu');
      if (submenu) {
        e.preventDefault();
        parent.classList.toggle('open');
      }
    });
  });
  // Close mega menu on outside click
  document.addEventListener('click', e => {
    if (!e.target.closest('.nav-item')) {
      document.querySelectorAll('.nav-item.open').forEach(n => n.classList.remove('open'));
    }
  });
}

// ===== Tooltips =====
function initTooltips() {
  if (document.getElementById('appTooltip')) return;
  const tip = document.createElement('div');
  tip.id = 'appTooltip';
  tip.className = 'app-tooltip';
  document.body.appendChild(tip);

  const labels = {
    loginBtn: 'ورود / ثبت نام — حساب کاربری',
    adminBtn: 'پنل مدیریت',
    menuToggle: 'باز / بستن منو',
    cartToggle: 'سبد خرید — محصولات و ادامه پرداخت'
  };
  const selector = '.header-btn, .nav-link, .theme-btn, [data-tip]';
  let active = null;

  const labelFor = el => el.dataset.tip || labels[el.id] || el.getAttribute('title') || el.getAttribute('aria-label') || el.textContent.trim();
  const hide = () => {
    tip.classList.remove('show');
    active = null;
  };
  const show = el => {
    const text = labelFor(el);
    if (!text) return;
    active = el;
    tip.textContent = text;
    tip.style.visibility = 'hidden';
    tip.classList.add('show');
    const r = el.getBoundingClientRect();
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let left = r.left + r.width / 2 - tw / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
    let top = r.top - th - 10;
    if (top < 8) top = r.bottom + 10;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    tip.style.visibility = 'visible';
  };

  document.addEventListener('pointerover', e => {
    const el = e.target.closest(selector);
    if (el && el !== active) show(el);
  });
  document.addEventListener('pointerout', e => {
    if (active && !active.contains(e.relatedTarget)) hide();
  });
  document.addEventListener('focusin', e => {
    const el = e.target.closest(selector);
    if (el) show(el);
  });
  document.addEventListener('focusout', hide);
  document.addEventListener('click', hide, true);
  window.addEventListener('scroll', hide, true);
}

// ===== Toast Notification =====
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  const colors = { success: '#22c55e', warning: '#f59e0b', error: '#ef4444', info: 'var(--accent-primary)' };
  toast.style.cssText = `
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
    background: ${colors[type] || colors.info}; color: white; padding: 12px 24px;
    border-radius: var(--radius-md); font-size: 14px; font-weight: 600;
    z-index: 9999; animation: slideUp 0.3s ease;
    box-shadow: 0 8px 24px rgba(0,0,0,0.3); max-width: 90vw; text-align: center;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// ===== Car Filter (same as before) =====
function initCarFilter() {
  const brandSelect = document.getElementById('carBrandSelect');
  const modelSelect = document.getElementById('carModelSelect');
  if (!brandSelect || !modelSelect) return;
  
  brandSelect.addEventListener('change', () => {
    const val = brandSelect.value;
    modelSelect.innerHTML = '<option value="">انتخاب مدل...</option>';
    const carInfo = productsData.cars?.find(c => c.brand.includes(val) || val.includes(c.brand));
    if (carInfo) carInfo.models.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m; opt.textContent = m;
      modelSelect.appendChild(opt);
    });
  });
}

function filterByCar() {
  const brand = document.getElementById('carBrandSelect').value;
  const model = document.getElementById('carModelSelect').value;
  const params = new URLSearchParams({ brand });
  if (model) params.set('model', model);
  window.location.href = `shop-full.html?${params.toString()}`;
}

function initQuickSearch() {
  const form = document.getElementById('quickSearchForm');
  if (!form || form.dataset.ready) return;
  form.dataset.ready = '1';

  const catSel = document.getElementById('qsCategory');
  const carSel = document.getElementById('qsCar');

  const cats = Array.isArray(productsData?.categories) ? productsData.categories : [];
  const catSource = cats.length ? cats : [
    { id: 'brakes', name: 'ترمز' }, { id: 'suspension', name: 'جلوبندی و تعلیق' },
    { id: 'engine', name: 'موتوری' }, { id: 'electric', name: 'قطعات برقی' },
    { id: 'filters', name: 'فیلترها' }, { id: 'cooling', name: 'خنک کننده' }
  ];
  catSource.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id || '';
    opt.textContent = c.name || c.id;
    catSel.appendChild(opt);
  });

  const cars = [...new Set((productsData?.products || []).flatMap(p => p.compatible_cars || []).filter(Boolean))]
    .sort((a, b) => String(a).localeCompare(String(b), 'fa'));
  cars.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    carSel.appendChild(opt);
  });
}

function submitQuickSearch(e) {
  e.preventDefault();
  const params = new URLSearchParams();
  const q = document.getElementById('qsQuery')?.value.trim();
  const cat = document.getElementById('qsCategory')?.value;
  const car = document.getElementById('qsCar')?.value;
  if (q) params.set('q', q);
  if (cat) params.set('cat', cat);
  if (car) params.set('car', car);
  window.location.href = 'shop-full.html' + (params.toString() ? '?' + params.toString() : '');
  return false;
}

// ===== Search Autocomplete (anchored dropdown panel) =====
function initSearch() {
  const input = document.getElementById('searchInput');
  if (!input || input.dataset.searchInit) return;
  input.dataset.searchInit = '1';

  const bar = input.closest('.search-bar') || input.parentElement;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');

  let panel = document.getElementById('searchSuggestions');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'searchSuggestions';
    panel.className = 'search-suggestions';
    panel.setAttribute('role', 'listbox');
    panel.hidden = true;
    bar.appendChild(panel);
  }
  input.setAttribute('aria-controls', panel.id);

  let currentResults = [];
  let activeIndex = -1;

  const norm = s => String(s || '').toLowerCase()
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function openPanel() {
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }
  function closePanel() {
    panel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    activeIndex = -1;
    currentResults = [];
  }
  function goToResults(q) {
    window.location.href = `shop-full.html?q=${encodeURIComponent(q || input.value.trim())}`;
  }
  function setActive(i) {
    const items = [...panel.querySelectorAll('.search-suggest-item')];
    if (!items.length) return;
    activeIndex = (i + items.length) % items.length;
    items.forEach((el, idx) => el.classList.toggle('active', idx === activeIndex));
    items[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  function render() {
    const q = input.value.trim();
    const nq = norm(q);
    if (nq.length < 2) { closePanel(); return; }

    currentResults = (productsData.products || []).filter(p =>
      norm(`${p.name || ''} ${p.sku || ''} ${p.brand || ''} ${p.description || ''}`).includes(nq)
    ).slice(0, 6);
    activeIndex = -1;

    if (!currentResults.length) {
      panel.innerHTML = `
        <div class="search-suggest-empty">نتیجهای برای «${esc(q)}» پیدا نشد</div>
        <div class="search-suggest-footer" data-all="1" role="button" tabindex="0">مشاهده همه محصولات ←</div>`;
      openPanel();
      return;
    }

    panel.innerHTML = currentResults.map((p, i) => {
      const price = Number(p.price) || 0;
      const discount = Number(p.discount) || 0;
      const finalPrice = discount ? Math.round(price * (1 - discount / 100)) : price;
      const img = p.image
        ? `<img src="${esc(p.image)}" alt="" class="search-suggest-img" loading="lazy">`
        : `<div class="search-suggest-img">🔧</div>`;
      return `
        <div class="search-suggest-item" role="option" data-index="${i}" data-href="product.html?id=${encodeURIComponent(p.id)}">
          ${img}
          <div class="search-suggest-info">
            <div class="search-suggest-name">${esc(p.name)}</div>
            <div class="search-suggest-meta">${esc(p.brand || '')}${p.sku ? ' · ' + esc(p.sku) : ''}</div>
          </div>
          <div class="search-suggest-price">${formatPrice(finalPrice)}</div>
        </div>`;
    }).join('') + `<div class="search-suggest-footer" data-all="1" role="button" tabindex="0">مشاهده همه نتایج ←</div>`;
    openPanel();
  }

  input.addEventListener('input', render);
  input.addEventListener('focus', () => { if (input.value.trim().length >= 2) render(); });
  input.addEventListener('keydown', e => {
    const items = [...panel.querySelectorAll('.search-suggest-item')];
    if (e.key === 'Escape') { closePanel(); return; }
    if (!items.length) {
      if (e.key === 'Enter' && input.value.trim()) { e.preventDefault(); goToResults(input.value.trim()); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIndex + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(activeIndex - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0) window.location.href = items[activeIndex].dataset.href;
      else goToResults(input.value.trim());
    }
  });

  panel.addEventListener('pointerover', e => {
    const item = e.target.closest('.search-suggest-item');
    if (item) setActive(Number(item.dataset.index));
  });
  panel.addEventListener('click', e => {
    const item = e.target.closest('.search-suggest-item');
    if (item) { window.location.href = item.dataset.href; return; }
    if (e.target.closest('[data-all]')) goToResults(input.value.trim());
  });
  panel.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-all]')) {
      e.preventDefault();
      goToResults(input.value.trim());
    }
  });

  bar.querySelector('button')?.addEventListener('click', e => {
    e.preventDefault();
    goToResults(input.value.trim());
  });

  document.addEventListener('pointerdown', e => {
    if (!bar.contains(e.target)) closePanel();
  });

  // Render immediately only when the user is actively typing (avoid opening on ?q= result pages)
  if (input.value.trim() && document.activeElement === input) render();
}

// ===== Brands =====
function renderBrands() {
  const grid = document.getElementById('brandsGrid');
  if (!grid || !productsData.brands) return;
  grid.innerHTML = productsData.brands.map(b => `
    <a href="shop-full.html?brand=${b.slug || b.id}" class="brand-card">
      <div class="brand-logo" style="background:${b.color || 'var(--bg-elevated)'}">${b.name.charAt(0)}</div>
      <div class="brand-name">${b.name}</div>
    </a>
  `).join('');
}

// ===== Utility =====
function toPersianNum(n) { return String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]); }
function formatPrice(price) { const n = Number(price || 0); if (!n) return 'تماس بگیرید'; return toPersianNum(n.toLocaleString('en-US')) + ' تومان'; }

// ===== Swiper Init (for banners) =====
function initSwiper() {
  if (typeof Swiper === 'undefined') return;
  
  const el = document.getElementById('heroSwiper');
  if (!el) return;
  
  new Swiper(el, {
    loop: true,
    speed: 800,
    autoplay: { delay: 5000, disableOnInteraction: false },
    pagination: { el: '.swiper-pagination', clickable: true },
    navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
    effect: 'fade',
    fadeEffect: { crossFade: true },
  });
}

// ===== PWA Service Worker Registration =====
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js?v=20')
      .then(reg => console.log('SW registered:', reg.scope))
      .catch(err => console.log('SW registration failed:', err));
  });
}

// ===== Tiered Discount System =====
const TIERED_DISCOUNTS = [
  { qty: 5, percent: 12, label: 'خرید ۵+ قطعه — ۱۲٪ تخفیف' },
  { qty: 3, percent: 8,  label: 'خرید ۳+ قطعه — ۸٪ تخفیف' },
  { qty: 2, percent: 5,  label: 'خرید ۲+ قطعه — ۵٪ تخفیف' },
];
let tieredDiscountApplied = false;
window.TIERED_DISCOUNTS = TIERED_DISCOUNTS;

function getTieredDiscount(cartQty) {
  for (const t of TIERED_DISCOUNTS) { if (cartQty >= t.qty) return t; }
  return null;
}

function showTieredProgress(cartQty) {
  const el = document.getElementById('tieredProgress');
  if (!el) return;
  const next = TIERED_DISCOUNTS.find(t => cartQty < t.qty);
  if (next) {
    el.style.display = '';
    el.innerHTML = `🎉 <strong>${toPersianNum(next.qty - cartQty)}</strong> قلم دیگه بخر — <strong>${toPersianNum(next.percent)}٪</strong> تخفیف بگیر!`;
  } else {
    el.style.display = '';
    const best = TIERED_DISCOUNTS[TIERED_DISCOUNTS.length-1];
    el.innerHTML = `✅ <strong>بیشترین تخفیف پلکانی (${best.percent}٪)</strong> فعال شد!`;
  }
}

function updateTieredCart() {
  const cart = JSON.parse(localStorage.getItem('farhan_cart') || '[]');
  const totalQty = cart.reduce((s, i) => s + (i.qty||1), 0);
  const tier = getTieredDiscount(totalQty);
  const badge = document.getElementById('tieredBadge');
  if (badge) {
    if (tier) {
      badge.style.display = '';
      badge.textContent = '🏷️ ' + tier.label;
    } else {
      badge.style.display = 'none';
    }
  }
  showTieredProgress(totalQty);
}

// Update cart UI periodically
setInterval(updateTieredCart, 2000);
document.addEventListener('storage', () => setTimeout(updateTieredCart, 100));

// ===== Enhanced Search with Quick View =====
function enhancedSearch(q) {
  const results = (productsData.products || []).filter(p =>
    p.name.includes(q) || p.sku.toLowerCase().includes(q.toLowerCase()) || p.brand?.includes(q)
  ).slice(0, 8);
  return results;
}

// ===== Invoice / Print Helper =====
function generateInvoiceHTML(order) {
  return `
    <div style="direction:rtl;font-family:Vazirmatn,sans-serif;padding:40px;max-width:700px;margin:0 auto">
      <div style="text-align:center;border-bottom:2px solid #f59e0b;padding-bottom:20px;margin-bottom:24px">
        <h1 style="color:#f59e0b;margin:0">فرهان پارت</h1>
        <p style="color:#666;font-size:13px">فاکتور رسمی خرید | ${order.id}</p>
      </div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
        <tr style="background:#f9fafb"><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">ردیف</td><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">نام محصول</td><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">تعداد</td><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">فی (تومان)</td><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">مبلغ کل</td></tr>
        ${order.items.map((it,i)=>`<tr><td style="padding:8px 12px;border:1px solid #e5e7eb">${i+1}</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${it.name}</td><td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:center">${it.quantity}</td><td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:left">${(it.price).toLocaleString()}</td><td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:left">${(it.price*it.quantity).toLocaleString()}</td></tr>`).join('')}
      </table>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-size:14px">
        <span>جمع جزء: <strong>${order.subtotal.toLocaleString()} تومان</strong></span>
        <span>مالیات ۹٪: <strong>${order.tax?.toLocaleString() ?? '0'} تومان</strong></span>
        <span>هزینه ارسال: <strong>${order.shipping ?? '0'} تومان</strong></span>
        <span style="font-size:18px;color:#f59e0b">مبلغ قابل پرداخت: <strong>${order.total.toLocaleString()} تومان</strong></span>
      </div>
      <div style="margin-top:32px;padding-top:16px;border-top:1px dashed #ccc;font-size:11px;color:#999;text-align:center">کد پیگیری: ${order.id} | تاریخ: ${new Date(order.created_at).toLocaleDateString('fa-IR')}</div>
    </div>`;
}

function printInvoice(orderId) {
  const db = JSON.parse(localStorage.getItem('farhan_orders') || '{}');
  const order = db.orders?.find(o => o.id === orderId) || db.order;
  if (!order) { showToast('سفارش یافت نشد', 'error'); return; }
  const win = window.open('', '_blank');
  win.document.write(generateInvoiceHTML(order));
  win.document.close();
  win.print();
}


// Init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initTooltips();
  // Theme must work on every page, including shop-full.html
  initThemeSwitcher();
  applyTheme(currentTheme);
  // Skip full app init on shop page (shop.html handles its own loading)
  if (!window.location.pathname.includes('shop-full.html')) {
    initApp();
    updateWishlistBadge();
    updateCompareBar();
    renderRecentlyViewed();
  }
});
