/**
 * Farhan Parts - Cart Module v2
 */
const CART_KEY = 'farhan_cart';

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartUI();
  syncCartWithServer();
}

// Customers may browse freely, but checkout requires a registered account.
function hasCheckoutAccess() {
  const token = localStorage.getItem('fp_token');
  let user = null;
  try { user = JSON.parse(localStorage.getItem('farhan_auth') || 'null'); } catch {}
  return !!(token && user);
}

function goToCheckout() {
  if (!hasCheckoutAccess()) {
    location.href = 'login.html?next=checkout.html';
    return false;
  }
  location.href = 'checkout.html';
  return true;
}

function gateCheckoutLinks(event) {
  const link = event.target.closest && event.target.closest('a[href$="checkout.html"], .cart-checkout');
  if (!link || hasCheckoutAccess()) return;
  event.preventDefault();
  event.stopPropagation();
  location.href = 'login.html?next=checkout.html';
}

async function syncCartWithServer() {
  try {
    await fetch('/api/cart/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: getCart() })
    });
  } catch {}
}

function addToCart(productId) {
  const p = productsData.products?.find(pr => pr.id === productId);
  if (!p) return;

  const cart = getCart();
  const existing = cart.find(item => item.id === productId);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: productId, name: p.name, sku: p.sku, price: p.price, qty: 1 });
  }

  saveCart(cart);
  showToast(`✓ ${p.name.slice(0, 25)}... به سبد اضافه شد`, 'success');
  
  // GA event
  if (window.gaTrack) gaTrack.addToCart(p.id, p.name, p.price);
}

function removeFromCart(productId) {
  const p = productsData.products?.find(pr => pr.id === productId);
  saveCart(getCart().filter(item => item.id !== productId));
  renderCartItems();
  if (window.gaTrack) gaTrack.removeToCart(p?.id || productId, p?.name || '');
}

function updateQty(productId, delta) {
  const cart = getCart();
  const item = cart.find(i => i.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) { removeFromCart(productId); return; }
  saveCart(cart);
  renderCartItems();
}

function clearCart() {
  localStorage.removeItem(CART_KEY);
  renderCartItems();
}

function getCartTotals() {
  const cart = getCart();
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  // Apply coupon if exists
  const couponCode = sessionStorage.getItem('fp_coupon_code');
  let discount = 0;
  if (couponCode) {
    const coupon = JSON.parse(sessionStorage.getItem('fp_coupon_data') || '{}');
    if (coupon.discount) discount = coupon.discount;
  }
  const shipping = subtotal >= 5000000 ? 0 : 35000;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

function getCartTotal() {
  return getCartTotals().total;
}

function updateCartUI() {
  const cart = getCart();
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const cc = document.getElementById('cartCount');
  const ci = document.getElementById('cartItemCount');
  if (cc) cc.textContent = toPersianNum(count);
  if (ci) ci.textContent = toPersianNum(count);
  updateTieredTip();
}

function renderCartItems() {
  const cart = getCart();
  const body = document.getElementById('cartBody');
  const emptyEl = document.getElementById('cartEmpty');
  const footer = document.getElementById('cartFooter');
  if (!body) return;

  if (cart.length === 0) {
    body.innerHTML = '';
    if (emptyEl) emptyEl.style.display = '';
    if (footer) footer.style.display = 'none';
    updateTieredTip();
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (footer) footer.style.display = '';

  body.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">🔧</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-sku">کد: ${item.sku}</div>
        <div class="cart-item-price">${formatPrice(item.price)}</div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="updateQty('${item.id}', -1)">−</button>
          <div class="qty-value">${toPersianNum(item.qty)}</div>
          <button class="qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart('${item.id}')">✕</button>
    </div>
  `).join('');

  const totals = getCartTotals();
  const elSubtotal = document.getElementById('cartSubtotal');
  const elDiscount = document.getElementById('cartDiscount');
  const elShipping = document.getElementById('cartShipping');
  const elTotal = document.getElementById('cartTotal');
  if (elSubtotal) elSubtotal.textContent = formatPrice(totals.subtotal);
  if (elDiscount) elDiscount.textContent = totals.discount > 0 ? '-' + formatPrice(totals.discount) : '۰ تومان';
  if (elShipping) elShipping.textContent = totals.shipping === 0 ? 'رایگان ✓' : formatPrice(totals.shipping);
  if (elTotal) elTotal.textContent = formatPrice(totals.total);
  updateTieredTip();
}

// ===== Mini Cart Popover (native Popover API + light-dismiss) =====
let cartAnchorBtn = null;

function isCartButton(btn) {
  const html = btn.innerHTML || '';
  const text = btn.textContent || '';
  return btn.id === 'cartToggle' || (btn.title || '').includes('سبد') ||
    text.includes('🛒') || html.includes('M1 1h4l2.68') || html.includes('circle cx="9" cy="21"');
}

function popoverIsOpen(pop) {
  try { return pop.matches(':popover-open'); }
  catch { return pop.classList.contains('open'); }
}

// A compact popover anchored directly beneath the cart icon
function ensureCartPopover() {
  const existing = document.getElementById('miniCartPopover');
  if (existing) return existing;

  // Retire the old full-height drawer if a page still ships one
  document.getElementById('cartSidebar')?.remove();
  document.getElementById('cartOverlay')?.remove();

  const pop = document.createElement('div');
  pop.id = 'miniCartPopover';
  pop.className = 'cart-popover';
  pop.setAttribute('popover', 'auto');
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'سبد خرید');
  pop.innerHTML = `
    <div class="cart-pop-head">
      <h3 class="cart-pop-title">🛒 سبد خرید</h3>
      <button class="cart-pop-close" data-cart-close aria-label="بستن سبد خرید">✕</button>
    </div>
    <div class="cart-pop-body" id="cartBody">
      <div class="cart-empty" id="cartEmpty">
        <div class="cart-empty-icon">🛒</div>
        <div class="cart-empty-title">سبد خرید خالی است</div>
        <div>محصولی را انتخاب کنید تا اینجا نمایش داده شود.</div>
      </div>
    </div>
    <div class="cart-pop-footer" id="cartFooter" style="display:none">
      <div class="cart-tiered-tip" id="cartTieredTip" style="display:none"></div>
      <div class="cart-row"><span>جمع کالاها</span><span id="cartSubtotal">۰ تومان</span></div>
      <div class="cart-row"><span>تخفیف</span><span id="cartDiscount">۰ تومان</span></div>
      <div class="cart-row"><span>ارسال</span><span id="cartShipping">۰ تومان</span></div>
      <div class="cart-row total"><span>قابل پرداخت</span><span id="cartTotal">۰ تومان</span></div>
      <a href="checkout.html" class="btn btn-primary cart-checkout" onclick="return goToCheckout()">ادامه خرید و پرداخت ←</a>
    </div>
  `;
  document.body.appendChild(pop);

  pop.addEventListener('beforetoggle', e => {
    if (e.newState === 'open') {
      renderCartItems();
      positionCartPopover();
      syncCartAria(true);
    } else {
      syncCartAria(false);
    }
  });
  return pop;
}

function positionCartPopover() {
  const pop = document.getElementById('miniCartPopover');
  const btn = cartAnchorBtn || [...document.querySelectorAll('.header-btn')].find(isCartButton);
  if (!pop || !btn) return;
  const r = btn.getBoundingClientRect();
  const w = pop.offsetWidth || Math.min(360, window.innerWidth - 24);
  const h = pop.offsetHeight || 320;
  const left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12));
  const top = Math.max(12, Math.min(r.bottom + 10, window.innerHeight - h - 12));
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
}

function syncCartAria(open) {
  document.querySelectorAll('.header-btn[data-cart-bound]').forEach(btn => {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
}

// Toggle the popover. Passing no argument flips its current state.
function toggleCart(open) {
  const pop = ensureCartPopover();
  const isOpen = popoverIsOpen(pop);
  const shouldOpen = typeof open === 'boolean' ? open : !isOpen;

  if (shouldOpen) {
    if (!cartAnchorBtn || !document.contains(cartAnchorBtn)) {
      cartAnchorBtn = [...document.querySelectorAll('.header-btn')].find(isCartButton) || null;
    }
    renderCartItems();
    positionCartPopover();
    if (typeof pop.showPopover === 'function' && !isOpen) pop.showPopover();
    else pop.classList.add('open');
    requestAnimationFrame(positionCartPopover);
    syncCartAria(true);
  } else {
    if (typeof pop.hidePopover === 'function' && isOpen) pop.hidePopover();
    pop.classList.remove('open');
    syncCartAria(false);
  }
}

// Turn every cart icon into a popover opener, even if it had inline navigation
function bindCartToggles() {
  ensureCartPopover();
  document.querySelectorAll('.header-btn').forEach(btn => {
    if (!isCartButton(btn) || btn.dataset.cartBound) return;
    btn.removeAttribute('onclick');
    btn.onclick = null;
    btn.dataset.cartBound = '1';
    btn.title = 'سبد خرید';
    btn.dataset.tip = 'سبد خرید — محصولات و ادامه پرداخت';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      cartAnchorBtn = btn;
      toggleCart();
    });
  });
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  updateCartUI();
  bindCartToggles();
  document.addEventListener('click', gateCheckoutLinks, true);
  if (location.hash === '#cart') {
    const target = document.querySelector('.header-btn[data-cart-bound]');
    if (target) cartAnchorBtn = target;
    setTimeout(() => toggleCart(true), 250);
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-cart-close]')) toggleCart(false);
  });
  // Fallback for browsers without the native Popover API
  document.addEventListener('click', e => {
    const pop = document.getElementById('miniCartPopover');
    if (!pop || !pop.classList.contains('open')) return;
    if (!pop.contains(e.target) && !e.target.closest('.header-btn[data-cart-bound]')) toggleCart(false);
  });
  window.addEventListener('scroll', () => {
    const pop = document.getElementById('miniCartPopover');
    if (pop && popoverIsOpen(pop)) positionCartPopover();
  }, true);
  window.addEventListener('resize', () => {
    const pop = document.getElementById('miniCartPopover');
    if (pop && popoverIsOpen(pop)) positionCartPopover();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') toggleCart(false);
  });
});

// ===== Tiered Discount (uses TIERED_DISCOUNTS from main.js) =====
function getTieredDiscount(cartQty) {
  for (const t of window.TIERED_DISCOUNTS || []) { if (cartQty >= t.qty) return t; }
  return null;
}

function updateTieredTip() {
  const tip = document.getElementById('cartTieredTip');
  if (!tip) return;
  const cart = getCart();
  const totalQty = cart.reduce((s, i) => s + (i.qty||1), 0);
  const tiers = window.TIERED_DISCOUNTS || [];
  const tier = getTieredDiscount(totalQty);
  const next = tiers.find(t => totalQty < t.qty);
  
  if (tier) {
    tip.style.display = '';
    tip.textContent = '🏷️ ' + tier.label + ' فعال شد!';
  } else if (next) {
    tip.style.display = '';
    tip.textContent = '🎉 ' + toPersianNum(next.qty - totalQty) + ' قلم دیگه بخر — ' + toPersianNum(next.percent) + '٪ تخفیف بگیر!';
  } else {
    tip.style.display = 'none';
  }
}
