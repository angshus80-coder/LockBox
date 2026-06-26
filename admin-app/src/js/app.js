function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

function formatTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString();
}

function showMessage(message, type) {
  const target = document.getElementById('message');
  if (target) target.innerHTML = `<div class="${type}">${escapeHtml(message)}</div>`;
}

function eventsTable(events) {
  return `
    <div class="table-shell">
    <table>
      <thead><tr><th>Time</th><th>Device</th><th>Category</th><th>Type</th><th>Severity</th><th>Message</th><th>Metadata</th></tr></thead>
      <tbody>
        ${(events || []).map((event) => `
          <tr class="${eventRowClass(event)}">
            <td>${formatTime(event.created_at)}</td>
            <td>${escapeHtml(event.device_name || event.device_id || '')}</td>
            <td>${escapeHtml(event.event_category)}</td>
            <td>${escapeHtml(event.event_type)}</td>
            <td>${escapeHtml(event.severity || 'INFO')}</td>
            <td>${escapeHtml(event.message || '')}</td>
            <td><code>${escapeHtml(event.metadata_json || '{}')}</code></td>
          </tr>`).join('') || '<tr><td colspan="7"><div class="empty-state compact"><div><div class="empty-visual">E</div><strong>No events.</strong><span>Endpoint activity will appear here when it is reported.</span></div></div></td></tr>'}
      </tbody>
    </table>
    </div>`;
}

function eventRowClass(event) {
  const type = String(event.event_type || '');
  if (type.endsWith('_FAILED') || type === 'AGENT_PERMISSION_WARNING') return 'event-warning-row';
  if (type.endsWith('_APPLIED') || type.endsWith('_STARTED') || type.endsWith('_ENABLED')) return 'event-success-row';
  return '';
}

(function () {
  const app = document.getElementById('app');
  const navItems = [
    ['dashboard', 'Dashboard'],
    ['devices', 'Devices'],
    ['add-device', 'Add Device'],
    ['events', 'Events'],
    ['audit', 'Audit'],
    ['settings', 'Settings']
  ];

  async function navigate(route, params = {}) {
    try {
      if (!LockBoxApi.getToken() && !['login', 'forgot', 'reset'].includes(route)) route = 'login';
      if (route === 'login') {
        app.innerHTML = AuthViews.loginView();
        await AuthViews.bindAuth();
        return;
      }
      if (route === 'forgot') {
        app.innerHTML = AuthViews.forgotView();
        await AuthViews.bindAuth();
        return;
      }
      if (route === 'reset') {
        app.innerHTML = AuthViews.resetView(params.token || '');
        await AuthViews.bindAuth();
        return;
      }

      const content = await renderRoute(route, params);
      app.innerHTML = shell(route, content);
      bindShell();
      bindRoute(route);
    } catch (err) {
      app.innerHTML = shell(route, `<div class="error">${escapeHtml(err.message)}</div>`);
      bindShell();
    }
  }

  async function renderRoute(route, params) {
    if (route === 'dashboard') return DashboardViews.renderDashboard();
    if (route === 'devices') return DeviceViews.renderDevices();
    if (route === 'add-device') return DeviceViews.renderAddDevice();
    if (route === 'device-detail') return DeviceViews.renderDeviceDetail(params.id);
    if (route === 'policy') return PolicyViews.renderPolicy(params.id);
    if (route === 'events') return EventViews.renderEvents(params);
    if (route === 'audit') return EventViews.renderAudit();
    if (route === 'settings') return settingsView();
    return DashboardViews.renderDashboard();
  }

  function shell(active, content) {
    const activeLabel = navItems.find(([key]) => key === active)?.[1] || 'Dashboard';
    return `
      <div class="app-shell">
        <aside class="sidebar">
          <div class="sidebar-head">
            <div class="brand"><span class="brand-mark">LB</span><span class="brand-text">LockBox</span></div>
            <div class="legal-note">Authorized company-owned or approved employee Windows devices only.</div>
          </div>
          <nav class="nav" aria-label="Primary navigation">
            <div class="nav-section-label">Control Center</div>
            ${navItems.map(([key, label]) => `<button type="button" class="nav-item nav-${key} ${active === key ? 'active' : ''}" data-nav="${key}"><span class="nav-label">${label}</span></button>`).join('')}
            <div class="nav-spacer"></div>
            <div class="nav-divider"></div>
            <button type="button" class="nav-item nav-logout" id="logoutBtn"><span class="nav-label">Logout</span></button>
          </nav>
        </aside>
        <main class="main">
          <div class="main-frame">
            <header class="workspace-chrome">
              <div>
                <div class="workspace-kicker">Workspace</div>
                <div class="workspace-title">${escapeHtml(activeLabel)}</div>
              </div>
              <div class="workspace-pill"><span class="workspace-dot"></span>${escapeHtml(LockBoxApi.getServerUrl())}</div>
            </header>
            <div class="page">${content}</div>
          </div>
        </main>
      </div>`;
  }

  function bindShell() {
    document.querySelectorAll('[data-nav]').forEach((button) => {
      button.addEventListener('click', () => navigate(button.dataset.nav));
    });
    const logout = document.getElementById('logoutBtn');
    if (logout) logout.addEventListener('click', () => {
      LockBoxApi.clearToken();
      navigate('login');
    });
  }

  function bindRoute(route) {
    if (['devices', 'add-device', 'device-detail'].includes(route)) DeviceViews.bindDevices();
    if (route === 'policy') PolicyViews.bindPolicy();
    if (route === 'events') EventViews.bindEvents();
    if (route === 'settings') bindSettings();
  }

  function settingsView() {
    return `
      <div class="page-header">
        <div>
          <div class="page-kicker">Workspace</div>
          <h1>Settings</h1>
          <p class="muted">Configure the API server used by this desktop console.</p>
        </div>
      </div>
      <div class="panel settings-panel">
        <h2>Server Connection</h2>
        <div id="message"></div>
        <form id="settingsForm">
          <label class="form-row">Server URL<input id="settingsServerUrl" value="${escapeHtml(LockBoxApi.getServerUrl())}"></label>
          <button class="primary" type="submit">Save Settings</button>
        </form>
      </div>`;
  }

  function bindSettings() {
    document.getElementById('settingsForm').addEventListener('submit', (event) => {
      event.preventDefault();
      LockBoxApi.setServerUrl(document.getElementById('settingsServerUrl').value);
      showMessage('Settings saved.', 'success');
    });
  }

  window.App = { navigate };
  navigate(LockBoxApi.getToken() ? 'dashboard' : 'login');
})();
