/**
 * Farhan Parts - Mobile Menu
 */
document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.createElement('div');
  mobileNav.className = 'mobile-nav-overlay';
  document.body.appendChild(mobileNav);

  const navPanel = document.createElement('div');
  navPanel.className = 'mobile-nav';
  navPanel.innerHTML = `
    <div class="mobile-nav-header">
      <a href="index.html" class="logo">
        <div class="logo-icon">F</div>
        <div class="logo-text">
          <span class="brand-name">فرهان پارت</span>
          <span class="brand-sub">FARHAN PART</span>
        </div>
      </a>
      <button class="mobile-nav-close" aria-label="بستن">✕</button>
    </div>
    <nav class="mobile-nav-links">
      <a href="index.html" class="mobile-nav-link">🏠 خانه</a>
      <a href="shop-full.html" class="mobile-nav-link">🛒 محصولات</a>
      <a href="shop-full.html?cat=brakes" class="mobile-nav-link">⚙️ ترمز</a>
      <a href="shop-full.html?cat=suspension" class="mobile-nav-link">🔧 جلوبندی و تعلیق</a>
      <a href="shop-full.html?cat=engine" class="mobile-nav-link">🚗 موتوری</a>
      <a href="shop-full.html?cat=consumable" class="mobile-nav-link">🛢️ لوازم مصرفی</a>
      <a href="shop-full.html?cat=electrical" class="mobile-nav-link">⚡ قطعات برقی</a>
      <a href="shop-full.html?sale=1" class="mobile-nav-link" style="color:var(--accent-primary)">🔥 فروش ویژه</a>
      <a href="credit.html" class="mobile-nav-link">💳 خرید اعتباری</a>
      <a href="blog.html" class="mobile-nav-link">📖 مجله</a>
      <a href="contact.html" class="mobile-nav-link">📞 تماس با ما</a>
      <hr style="border-color:var(--border-color);margin:12px 0">
      <a href="#" class="mobile-nav-link" id="mobileLoginBtn">👤 ورود / ثبت‌نام</a>
    </nav>
  `;
  document.body.appendChild(navPanel);

  const closeBtn = navPanel.querySelector('.mobile-nav-close');
  const loginBtn = navPanel.querySelector('#mobileLoginBtn');

  function openMenu() {
    mobileNav.classList.add('active');
    navPanel.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    mobileNav.classList.remove('active');
    navPanel.classList.remove('active');
    document.body.style.overflow = '';
  }

  menuToggle?.addEventListener('click', openMenu);
  closeBtn?.addEventListener('click', closeMenu);
  mobileNav?.addEventListener('click', e => { if (e.target === mobileNav) closeMenu(); });

  loginBtn?.addEventListener('click', e => {
    e.preventDefault();
    closeMenu();
    openAuthModal?.('login');
  });
});
