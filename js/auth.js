/**
 * Farhan Parts - Enhanced Auth Module with Role-Based Access
 */

const AUTH_KEY = 'farhan_auth';

function getAuthUser() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || null; }
  catch { return null; }
}

function setAuthUser(user) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  updateAuthUI();
}

function logoutUser() {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem('fp_token');
  localStorage.removeItem('admin_token');
  updateAuthUI();
  window.location.reload();
}

function getUserRole() {
  const user = getAuthUser();
  return user?.role || 'customer';
}

function getAuthToken() {
  return localStorage.getItem('fp_token') || '';
}

function isLoggedIn() {
  return !!(getAuthToken() && getAuthUser());
}

function isSuperAdmin() {
  const user = getAuthUser();
  return !!user && (user.role === 'admin' || user.username === 'farhan');
}

function requireAuth(next) {
  if (isLoggedIn()) return true;
  const target = next || (location.pathname.endsWith('checkout.html') ? 'checkout.html' : location.pathname.split('/').pop() || 'index.html');
  location.href = 'login.html?next=' + encodeURIComponent(target);
  return false;
}

function isAdmin() {
  return getUserRole() === 'admin';
}

function canEditPrices() {
  const role = getUserRole();
  return ['editor', 'admin'].includes(role);
}

function canViewOrders() {
  const role = getUserRole();
  return ['viewer', 'editor', 'admin'].includes(role);
}

function getViewMode() {
  return localStorage.getItem('fp_view_mode') === 'user' ? 'user' : 'admin';
}

function setViewMode(mode, silent) {
  const next = mode === 'user' ? 'user' : 'admin';
  localStorage.setItem('fp_view_mode', next);
  document.body.dataset.viewMode = next;
  document.body.classList.toggle('view-as-user', next === 'user');

  if (next === 'user' && /\/admin\//.test(location.pathname)) {
    location.href = '../index.html';
    return;
  }


  document.querySelectorAll('[data-admin-only]').forEach(el => {
    el.style.display = next === 'user' ? 'none' : '';
  });

  const switcher = document.getElementById('fpViewSwitch');
  if (switcher) {
    switcher.querySelectorAll('[data-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === next);
    });
  }

  if (!silent && typeof showToast === 'function') {
    showToast(next === 'admin' ? 'حالتمدیر فعال شد' : 'حالت کاربر فعال شد', 'success');
  }
}

function initViewSwitch() {
  if (!isSuperAdmin()) return;
  let switcher = document.getElementById('fpViewSwitch');
  if (!switcher) {
    switcher = document.createElement('div');
    switcher.id = 'fpViewSwitch';
    switcher.className = 'fp-view-switch';
    switcher.innerHTML = `
      <span class="fp-view-label">حالت نمایش:</span>
      <button type="button" data-mode="admin" onclick="setViewMode('admin')">👑 مشاهده به عنوان مدیر</button>
      <button type="button" data-mode="user" onclick="setViewMode('user')">👤 مشاهده به عنوان کاربر</button>
    `;
    document.body.appendChild(switcher);
  }
  setViewMode(getViewMode(), true);
}

function updateAuthUI() {
  const user = getAuthUser();
  const loginBtn = document.getElementById('loginBtn');

  document.getElementById('userDropdown')?.remove();

  const adminHeaderBtn = document.getElementById('adminHeaderBtn');
  if (adminHeaderBtn) {
    adminHeaderBtn.style.display = isSuperAdmin() ? 'flex' : 'none';
  } else if (isSuperAdmin()) {
    const actions = document.querySelector('.header-actions');
    if (actions) {
      const btn = document.createElement('a');
      btn.href = 'admin/login.html';
      btn.id = 'adminHeaderBtn';
      btn.className = 'header-btn admin-header-btn';
      btn.title = 'ورود مدیر';
      btn.style.display = 'flex';
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`;
      actions.appendChild(btn);
    }
  }

  if (loginBtn) {
    loginBtn.removeAttribute('onclick');
    loginBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:20px;height:20px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
    loginBtn.title = user ? 'تنظیمات پروفایل' : 'ورود / ثبت نام';
    loginBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      window.location.href = user ? 'account.html' : 'login.html';
    };
  }

  initViewSwitch();
}

function handleLogout() {
  const dd = document.getElementById('userDropdown');
  if (dd) dd.style.display = 'none';
  if (confirm('آیا از خروج مطمئن هستید؟')) logoutUser();
}

// API functions
async function apiLogin(payload) {
  const r = await fetch('/api/auth/login', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload)
  });
  return await r.json();
}

async function apiRegister(national_id, phone, email) {
  const r = await fetch('/api/auth/register', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ national_id, phone, email })
  });
  return await r.json();
}

async function checkExistingAccount(phone) {
  const r = await fetch('/api/auth/check-exists', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ phone })
  });
  return await r.json();
}

// Init on page load
document.addEventListener('DOMContentLoaded', () => {
  updateAuthUI();
});
