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

function updateAuthUI() {
  const user = getAuthUser();
  const loginBtn = document.getElementById('loginBtn');
  const adminBtn = document.getElementById('adminBtn');
  
  // Show/hide admin button
  if (adminBtn) {
    adminBtn.style.display = isSuperAdmin() ? 'flex' : 'none';
  }

  if (!loginBtn) return;

  // Always remove any old inline onclick first
  loginBtn.removeAttribute('onclick');

  if (user) {
    // User dropdown menu
    let dropdown = document.getElementById('userDropdown');
    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.id = 'userDropdown';
      dropdown.style.cssText = 'display:none;position:absolute;top:calc(100% + 8px);left:0;background:var(--bg-card);border:1px solid var(--border-color);border-radius:16px;padding:8px;min-width:200px;z-index:9999;box-shadow:0 10px 40px rgba(0,0,0,0.15)';

      const roleLabels = { admin:'👑 مدیر کل', editor:'✏️ ویرایشگر', viewer:'👁️ ناظر', customer:'👤 مشتری' };
      const roleColor = { admin:'#7c3aed', editor:'#0ea5e9', viewer:'#10b981', customer:'#f59e0b' };

      dropdown.innerHTML = `
        <div style="padding:10px 12px;border-bottom:1px solid var(--border-color);margin-bottom:6px">
          <div style="font-size:14px;font-weight:800;color:var(--text-primary)">${user.name || 'کاربر'}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${user.phone || ''}</div>
        </div>
        <div style="padding:4px 12px 8px">
          <span style="display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;background:${roleColor[user.role] || '#f59e0b'}20;color:${roleColor[user.role] || '#f59e0b'}">${roleLabels[user.role] || 'مشتری'}</span>
        </div>
        <a href="account.html" data-dd-link style="display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:13px;color:var(--text-secondary);text-decoration:none;border-radius:8px;transition:all 0.2s">👤 حساب کاربری</a>
        ${isSuperAdmin() ? '<a href="admin/" data-dd-link style="display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:13px;color:var(--text-secondary);text-decoration:none;border-radius:8px;margin-top:2px">⚙️ پنل مدیریت</a>' : ''}
        <button onclick="handleLogout()" style="display:flex;align-items:center;gap:8px;width:100%;padding:8px 12px;font-size:13px;color:#ef4444;border:none;background:none;cursor:pointer;border-radius:8px;text-align:right;margin-top:4px">🚪 خروج از حساب</button>
      `;
      document.body.appendChild(dropdown);
    }

    loginBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:20px;height:20px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
    loginBtn.title = `${user.name || 'حساب کاربری'}`;
    loginBtn.style.position = 'relative';
    loginBtn.onclick = (e) => { e.stopPropagation(); dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block'; };
    dropdown.querySelectorAll('[data-dd-link]').forEach(a => {
      a.onmouseenter = () => a.style.background = 'var(--bg-elevated)';
      a.onmouseleave = () => a.style.background = '';
    });
    document.addEventListener('click', (e) => {
      if (!loginBtn.contains(e.target) && !dropdown.contains(e.target)) dropdown.style.display = 'none';
    }, true);
  } else {
    loginBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:20px;height:20px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
    loginBtn.title = 'ورود / ثبت‌نام';
    loginBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); window.location.href = 'login.html'; };
  }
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
