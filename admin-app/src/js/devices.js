(function () {
  async function renderDevices() {
    const data = await LockBoxApi.request('/api/devices');
    return `
      <div class="page-header">
        <div>
          <div class="page-kicker">Endpoints</div>
          <h1>Devices</h1>
          <p class="muted">Manage authorized Windows devices and inspect their policy status.</p>
        </div>
        <div class="actions"><button type="button" class="primary" data-route="add-device">+ Add Device</button></div>
      </div>
      <div class="table-shell">
        <table>
          <thead><tr><th>Name</th><th>Hostname</th><th>OS</th><th>Agent</th><th>Status</th><th>Last Seen</th><th>Actions</th></tr></thead>
          <tbody>
            ${data.devices.map(deviceRow).join('') || '<tr><td colspan="7"><div class="empty-state"><div><div class="empty-visual">+</div><strong>No devices yet.</strong><span>Create the first managed Windows endpoint to begin enrollment.</span><p><button type="button" class="link" data-route="add-device">Add Device</button></p></div></div></td></tr>'}
          </tbody>
        </table>
      </div>`;
  }

  function deviceRow(device) {
    const os = [device.os_name, device.os_version].filter(Boolean).join(' ');
    return `
      <tr>
        <td>${escapeHtml(device.name)}</td>
        <td>${escapeHtml(device.hostname || '')}</td>
        <td>${escapeHtml(os)}</td>
        <td>${escapeHtml(device.agent_version || '')}</td>
        <td><span class="badge ${device.status === 'ONLINE' ? 'online' : 'offline'}">${device.status}</span></td>
        <td>${formatTime(device.last_seen_at)}</td>
        <td class="actions table-actions">
          <button type="button" data-device-view="${device.id}">View</button>
          <button type="button" data-device-token="${device.id}">Token</button>
          <button type="button" data-policy="${device.id}">Edit Policy</button>
          <button type="button" data-events="${device.id}">Events</button>
          ${device.enabled === 0 ? `<button type="button" data-device-enable="${device.id}">Enable</button>` : `<button type="button" data-device-disable="${device.id}">Disable</button>`}
          <button type="button" class="danger" data-device-delete="${device.id}" data-device-name="${escapeHtml(device.name)}">Delete</button>
        </td>
      </tr>`;
  }

  function renderAddDevice() {
    return `
      <div class="page-header">
        <div>
          <div class="page-kicker">Enrollment</div>
          <h1>Add Device</h1>
          <p class="muted">Create an employee setup token. The employee pastes this token into the LockBox setup screen on their device.</p>
        </div>
      </div>
      <div class="panel centered-panel elevated">
        <div id="message"></div>
        <form id="addDeviceForm">
          <label class="form-row">Device Name<input id="deviceName" placeholder="Finance Laptop 01"></label>
          <button class="primary" type="submit">Create Device</button>
        </form>
      </div>
      <div class="centered-panel" id="generatedConfig"></div>`;
  }

  async function renderDeviceDetail(id) {
    const data = await LockBoxApi.request(`/api/devices/${id}`);
    const device = data.device;
    const policy = data.policy;
    const actionNotice = recentPolicyNotice(data.recentEvents || []);
    return `
      <div class="page-header compact">
        <div>
          <div class="page-kicker">Device Detail</div>
          <div class="device-title"><h1>${escapeHtml(device.name)}</h1><span class="badge ${device.status === 'ONLINE' ? 'online' : 'offline'}">${device.status}</span></div>
          <p class="muted">Endpoint inventory, applied policy, and recent events.</p>
        </div>
        <div class="actions"><button type="button" data-policy="${device.id}">Edit Policy</button><button type="button" data-events="${device.id}">Events</button>${device.enabled === 0 ? `<button type="button" data-device-enable="${device.id}">Enable</button>` : `<button type="button" data-device-disable="${device.id}">Disable</button>`}<button type="button" class="danger" data-device-delete="${device.id}" data-device-name="${escapeHtml(device.name)}">Delete</button></div>
      </div>
      ${actionNotice}
      <div class="two-col">
        <div class="panel">
          <h2>Device Information</h2>
          <div class="detail-list">
            <div class="detail-row"><div class="detail-label">Hostname</div><div class="detail-value">${escapeHtml(device.hostname || '')}</div></div>
            <div class="detail-row"><div class="detail-label">OS</div><div class="detail-value">${escapeHtml([device.os_name, device.os_version].filter(Boolean).join(' '))}</div></div>
            <div class="detail-row"><div class="detail-label">Agent Version</div><div class="detail-value">${escapeHtml(device.agent_version || '')}</div></div>
            <div class="detail-row"><div class="detail-label">Status</div><div class="detail-value"><span class="badge ${device.status === 'ONLINE' ? 'online' : 'offline'}">${device.status}</span></div></div>
            <div class="detail-row"><div class="detail-label">Health</div><div class="detail-value">${escapeHtml(device.health_status || 'UNKNOWN')}</div></div>
            <div class="detail-row"><div class="detail-label">Last Seen</div><div class="detail-value">${formatTime(device.last_seen_at)}</div></div>
          </div>
        </div>
        <div class="panel">
          <h2>Current Policy</h2>
          <div class="detail-list">
            <div class="detail-row"><div class="detail-label">Version</div><div class="detail-value">${policy.version}</div></div>
            <div class="detail-row"><div class="detail-label">Last Applied</div><div class="detail-value">${escapeHtml(device.last_policy_version_applied || 'Not reported')}</div></div>
            <div class="detail-row"><div class="detail-label">USB</div><div class="detail-value">${policy.usbMode}</div></div>
            <div class="detail-row"><div class="detail-label">Clipboard</div><div class="detail-value">${policy.clipboardMode}</div></div>
            <div class="detail-row"><div class="detail-label">Blocked Websites</div><div class="detail-value">${escapeHtml(policy.blockedWebsites.join(', ') || 'None')}</div></div>
            <div class="detail-row"><div class="detail-label">File Monitoring</div><div class="detail-value">${policy.fileMonitoringEnabled ? 'Enabled' : 'Disabled'}</div></div>
            <div class="detail-row"><div class="detail-label">Monitor Paths</div><div class="detail-value">${escapeHtml(policy.monitorPaths.join(', ') || 'None')}</div></div>
          </div>
        </div>
      </div>
      <div class="section-block">
        <h2 class="section-heading">Recent Events</h2>
        ${eventsTable(data.recentEvents)}
      </div>`;
  }

  function recentPolicyNotice(events) {
    const hasPermissionWarning = events.some((event) => event.event_type === 'AGENT_PERMISSION_WARNING');
    const hasAdminFailure = events.some((event) => ['USB_POLICY_FAILED', 'WEB_POLICY_FAILED'].includes(event.event_type));
    if (!hasPermissionWarning && !hasAdminFailure) return '';
    return `
      <div class="notice warning">
        USB control and website blocking require the Windows agent to run as Administrator. Use <code>agent\\run-agent-admin.bat</code> on the managed device, then approve the UAC prompt.
      </div>`;
  }

  function bindDevices() {
    document.querySelectorAll('[data-route]').forEach((button) => {
      button.addEventListener('click', () => window.App.navigate(button.dataset.route));
    });
    document.querySelectorAll('[data-device-view]').forEach((button) => {
      button.addEventListener('click', () => window.App.navigate('device-detail', { id: button.dataset.deviceView }));
    });
    document.querySelectorAll('[data-policy]').forEach((button) => {
      button.addEventListener('click', () => window.App.navigate('policy', { id: button.dataset.policy }));
    });
    document.querySelectorAll('[data-events]').forEach((button) => {
      button.addEventListener('click', () => window.App.navigate('events', { deviceId: button.dataset.events }));
    });
    document.querySelectorAll('[data-device-delete]').forEach((button) => {
      button.addEventListener('click', async () => {
        const deviceId = button.dataset.deviceDelete;
        const deviceName = button.dataset.deviceName || 'this device';
        const confirmed = window.confirm(`Delete "${deviceName}"?\n\nThe device and policy will be removed. Historical events will be kept for audit history.`);
        if (!confirmed) return;
        try {
          await LockBoxApi.request(`/api/devices/${deviceId}`, { method: 'DELETE' });
          window.App.navigate('devices');
        } catch (err) {
          showMessage(err.message, 'error');
        }
      });
    });
    document.querySelectorAll('[data-device-disable]').forEach((button) => {
      button.addEventListener('click', async () => {
        if (!window.confirm('Disable this device? The agent will no longer be allowed to fetch policy or send heartbeat/events.')) return;
        try {
          await LockBoxApi.request(`/api/devices/${button.dataset.deviceDisable}/disable`, { method: 'POST' });
          window.App.navigate('devices');
        } catch (err) {
          showMessage(err.message, 'error');
        }
      });
    });
    document.querySelectorAll('[data-device-enable]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          await LockBoxApi.request(`/api/devices/${button.dataset.deviceEnable}/enable`, { method: 'POST' });
          window.App.navigate('devices');
        } catch (err) {
          showMessage(err.message, 'error');
        }
      });
    });
    const form = document.getElementById('addDeviceForm');
    if (form) {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        try {
          const data = await LockBoxApi.request('/api/devices', {
            method: 'POST',
            body: JSON.stringify({ name: document.getElementById('deviceName').value })
          });
          const setupText = enrollmentInstructions(data.enrollmentToken, data.enrollmentExpiresAt);
          document.getElementById('generatedConfig').innerHTML = `
            <div class="panel">
              <h2>Employee Setup Token</h2>
              <p class="muted">Send this token to the employee. They open <code>LockBox-Employee-Setup.bat</code>, paste the token, and click Activate Device.</p>
              <div class="token-box" id="enrollmentToken">${escapeHtml(data.enrollmentToken)}</div>
              <p class="muted">Expires: ${formatTime(data.enrollmentExpiresAt)}</p>
              <div class="actions">
                <button type="button" class="primary" id="copyConfig">Copy Setup Instructions</button>
                <button type="button" id="copyTokenOnly">Copy Token Only</button>
              </div>
              <details class="advanced-config">
                <summary>Advanced: raw agent config</summary>
                <pre>${escapeHtml(JSON.stringify(data.agentConfig, null, 2))}</pre>
              </details>
            </div>`;
          document.getElementById('copyConfig').addEventListener('click', () => window.lockbox.copyText(setupText));
          document.getElementById('copyTokenOnly').addEventListener('click', () => window.lockbox.copyText(data.enrollmentToken));
        } catch (err) {
          showMessage(err.message, 'error');
        }
      });
    }
    document.querySelectorAll('[data-device-token]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          const data = await LockBoxApi.request(`/api/devices/${button.dataset.deviceToken}/enrollment-token`, { method: 'POST' });
          window.lockbox.copyText(enrollmentInstructions(data.enrollmentToken, data.enrollmentExpiresAt));
          window.alert(`New employee setup token copied.\n\nToken: ${data.enrollmentToken}\nExpires: ${formatTime(data.enrollmentExpiresAt)}`);
        } catch (err) {
          window.alert(err.message);
        }
      });
    });
  }

  function enrollmentInstructions(token, expiresAt) {
    return [
      'LockBox employee device setup',
      '',
      '1. Open LockBox-Employee-Setup.bat on your computer.',
      '2. Enter this Server URL:',
      LockBoxApi.getServerUrl(),
      '',
      '3. Paste this setup token:',
      token,
      '',
      `This token expires: ${formatTime(expiresAt)}`,
      '',
      'If setup fails or the token expires, ask your administrator for a new token.'
    ].join('\n');
  }

  window.DeviceViews = { renderDevices, renderAddDevice, renderDeviceDetail, bindDevices };
})();
