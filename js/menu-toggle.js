/**
 * Robust mobile menu for every page.
 * Creates the hamburger button when missing and replaces any existing button
 * so duplicate listeners from older inline scripts cannot double-toggle.
 */
(function () {
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    const nav = document.getElementById('mainNav') || document.querySelector('.main-nav');
    if (!nav) return;

    let button = document.getElementById('menuToggle');
    if (!button) {
      button = document.createElement('button');
      button.className = 'menu-toggle';
      button.id = 'menuToggle';
      button.setAttribute('aria-label', 'باز / بستن منو');
      button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
      const headerTop = document.querySelector('.header-top') || document.querySelector('header');
      if (headerTop) headerTop.insertBefore(button, headerTop.firstChild);
      else document.body.insertBefore(button, nav);
    } else {
      // Remove listeners attached by older inline scripts.
      const fresh = button.cloneNode(true);
      button.replaceWith(fresh);
      button = fresh;
    }

    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', nav.id || 'mainNav');

    function close() {
      nav.classList.remove('open');
      button.setAttribute('aria-expanded', 'false');
    }

    button.addEventListener('click', function (event) {
      event.stopPropagation();
      const willOpen = !nav.classList.contains('open');
      nav.classList.toggle('open', willOpen);
      button.setAttribute('aria-expanded', String(willOpen));
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) close();
    });

    document.addEventListener('click', function (event) {
      if (nav.classList.contains('open') && !nav.contains(event.target) && !button.contains(event.target)) close();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 768) close();
    });
  });
})();
