(function () {
  async function renderDashboard() {
    const stats = await LockBoxApi.request('/api/dashboard/stats');
    const licenseTone = stats.licenseAllowed ? 'positive' : 'warning';
    const licenseHeadline = stats.licenseAllowed
      ? 'System ready for managed endpoints.'
      : 'Trial expired. Payment is required before protected admin actions.';
    const licenseBody = stats.licenseAllowed
      ? `Trial has ${Number(stats.trialDaysRemaining || 0)} day(s) remaining.`
      : 'Until billing is confirmed, protected admin APIs will remain blocked.';
    return `
      <div class="page-header">
        <div>
          <div class="page-kicker">Overview</div>
          <h1>Dashboard</h1>
          <p class="muted">Current device posture and policy activity across managed endpoints.</p>
        </div>
        <div class="actions dashboard-actions">
          <button type="button" class="primary" data-nav="add-device">+ Add Device</button>
          <button type="button" class="secondary" data-nav="devices">View Devices</button>
        </div>
      </div>
      <div class="notice ${licenseTone} dashboard-banner">
        <strong>${escapeHtml(licenseHeadline)}</strong>
        <span>${escapeHtml(licenseBody)}</span>
      </div>
      <div class="stats-grid">
        ${stat('Plan', stats.plan || 'UNKNOWN', 'PLN', 'stat-teal')}
        ${stat('Trial Days Left', stats.trialDaysRemaining, 'DAY', stats.licenseAllowed ? 'stat-blue' : 'stat-orange')}
        ${stat('Payment', stats.paymentStatus || 'UNKNOWN', 'PAY', stats.licenseAllowed ? 'stat-teal' : 'stat-orange')}
        ${stat('Device Limit', stats.deviceLimit, 'MAX', 'stat-gold')}
        ${stat('Total Devices', stats.totalDevices, 'PC', 'stat-teal')}
        ${stat('Online Devices', stats.onlineDevices, 'ON', 'stat-blue')}
        ${stat('Offline Devices', stats.offlineDevices, 'OFF', 'stat-slate')}
        ${stat('USB Events Today', stats.usbEventsToday, 'USB', 'stat-blue')}
        ${stat('Website Events Today', stats.websiteEventsToday, 'WEB', 'stat-orange')}
        ${stat('Clipboard Events Today', stats.clipboardEventsToday, 'CLP', 'stat-teal')}
        ${stat('File Events Today', stats.fileEventsToday, 'FILE', 'stat-gold')}
      </div>`;
  }

  function stat(label, value, icon, tone) {
    return `
      <div class="panel stat ${tone}">
        <div class="stat-top">
          <div>
            <div class="stat-value">${escapeHtml(typeof value === 'number' ? Number(value || 0) : value)}</div>
            <div class="stat-label">${label}</div>
          </div>
          <div class="stat-icon">${icon}</div>
        </div>
        <div class="sparkline"></div>
      </div>`;
  }

  window.DashboardViews = { renderDashboard };
})();
