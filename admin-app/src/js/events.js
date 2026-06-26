(function () {
  async function renderEvents(filters = {}) {
    const devicesData = await LockBoxApi.request('/api/devices');
    const query = buildEventQuery(filters);
    const eventData = await LockBoxApi.request(`/api/events?${query.toString()}`);
    return `
      <div class="page-header">
        <div>
          <div class="page-kicker">Telemetry</div>
          <h1>Events</h1>
          <p class="muted">Review policy actions and endpoint control events without collecting file or clipboard contents.</p>
        </div>
      </div>
      <div class="panel filter-panel">
        <h2>Filter</h2>
        <form id="eventFilter" class="filter-grid">
          <select id="filterDevice" aria-label="Device"><option value="">All Devices</option>${devicesData.devices.map((d) => `<option value="${d.id}" ${filters.deviceId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}</select>
          <select id="filterCategory" aria-label="Category"><option value="">All Categories</option><option ${filters.eventCategory === 'USB' ? 'selected' : ''}>USB</option><option ${filters.eventCategory === 'WEB' ? 'selected' : ''}>WEB</option><option ${filters.eventCategory === 'CLIPBOARD' ? 'selected' : ''}>CLIPBOARD</option><option ${filters.eventCategory === 'FILE' ? 'selected' : ''}>FILE</option><option ${filters.eventCategory === 'SYSTEM' ? 'selected' : ''}>SYSTEM</option></select>
          <input id="filterType" aria-label="Event type" placeholder="Search event type" value="${escapeHtml(filters.eventType || '')}">
          <button class="primary" type="submit">Apply</button>
          <button class="secondary" type="button" id="resetFilters">Reset</button>
          <button class="secondary" type="button" id="downloadCsv">Download CSV</button>
          <button class="secondary" type="button" id="downloadJson">Download JSON</button>
        </form>
      </div>
      ${eventsTable(eventData.events)}`;
  }

  async function renderAudit() {
    const data = await LockBoxApi.request('/api/audit');
    return `
      <div class="page-header">
        <div>
          <div class="page-kicker">Governance</div>
          <h1>Audit Logs</h1>
          <p class="muted">Track admin actions and policy changes.</p>
        </div>
      </div>
      <div class="table-shell">
        <table>
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target Type</th><th>Target ID</th><th>Metadata</th></tr></thead>
          <tbody>
            ${data.auditLogs.map((row) => `
              <tr>
                <td>${formatTime(row.created_at)}</td>
                <td>${escapeHtml(row.actor_email || row.actor_user_id || '')}</td>
                <td>${escapeHtml(row.action)}</td>
                <td>${escapeHtml(row.target_type || '')}</td>
                <td>${escapeHtml(row.target_id || '')}</td>
                <td><code>${escapeHtml(row.metadata_json || '{}')}</code></td>
              </tr>`).join('') || '<tr><td colspan="6"><div class="empty-state"><div><div class="empty-visual">A</div><strong>No audit logs</strong><span>Admin actions and policy changes will appear here.</span></div></div></td></tr>'}
          </tbody>
        </table>
      </div>`;
  }

  function bindEvents() {
    const form = document.getElementById('eventFilter');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const params = {
        deviceId: document.getElementById('filterDevice').value,
        eventCategory: document.getElementById('filterCategory').value,
        eventType: document.getElementById('filterType').value
      };
      const query = buildEventQuery(params);
      const data = await LockBoxApi.request(`/api/events?${query.toString()}`);
      form.closest('.panel').nextElementSibling.outerHTML = eventsTable(data.events);
    });
    const downloadCsv = document.getElementById('downloadCsv');
    if (downloadCsv) downloadCsv.addEventListener('click', () => downloadCurrentEvents('csv'));
    const downloadJson = document.getElementById('downloadJson');
    if (downloadJson) downloadJson.addEventListener('click', () => downloadCurrentEvents('json'));
    const resetFilters = document.getElementById('resetFilters');
    if (resetFilters) resetFilters.addEventListener('click', () => window.App.navigate('events'));
  }

  function buildEventQuery(filters = {}) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    return query;
  }

  function currentFilters() {
    return {
      deviceId: document.getElementById('filterDevice').value,
      eventCategory: document.getElementById('filterCategory').value,
      eventType: document.getElementById('filterType').value
    };
  }

  async function downloadCurrentEvents(format) {
    const query = buildEventQuery({ ...currentFilters(), limit: 500 });
    const data = await LockBoxApi.request(`/api/events?${query.toString()}`);
    const events = data.events || [];
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    if (format === 'json') {
      downloadBlob(JSON.stringify(events, null, 2), `lockbox-events-${stamp}.json`, 'application/json');
      return;
    }
    downloadBlob(toCsv(events), `lockbox-events-${stamp}.csv`, 'text/csv');
  }

  function toCsv(events) {
    const columns = ['created_at', 'device_name', 'device_id', 'event_category', 'event_type', 'severity', 'message', 'metadata_json'];
    const rows = [columns.join(',')];
    events.forEach((event) => {
      rows.push(columns.map((column) => csvCell(event[column])).join(','));
    });
    return rows.join('\r\n');
  }

  function csvCell(value) {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
  }

  function downloadBlob(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  window.EventViews = { renderEvents, renderAudit, bindEvents };
})();
