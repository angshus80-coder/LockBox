(function () {
  async function renderPolicy(id) {
    const data = await LockBoxApi.request(`/api/devices/${id}/policy`);
    const policy = data.policy;
    return `
      <div class="page-header">
        <div>
          <div class="page-kicker">Controls</div>
          <h1>Device Policy</h1>
          <p class="muted">Configure USB, website, clipboard, and file monitoring controls.</p>
        </div>
      </div>
      <div class="panel elevated">
        <div class="notice info">
          USB control and website blocking require the Windows agent to run as Administrator. Start it with <code>agent\\run-agent-admin.bat</code> for full local testing.
        </div>
        <div id="message"></div>
        <form id="policyForm" data-id="${id}">
          <div class="form-section">
            <h2>Access Modes</h2>
            <div class="form-grid">
              <label class="form-row">USB Mode
                <select id="usbMode">
                  <option ${policy.usbMode === 'ALLOW' ? 'selected' : ''}>ALLOW</option>
                  <option ${policy.usbMode === 'BLOCK' ? 'selected' : ''}>BLOCK</option>
                </select>
              </label>
              <label class="form-row">Clipboard Mode
                <select id="clipboardMode">
                  <option ${policy.clipboardMode === 'ALLOW' ? 'selected' : ''}>ALLOW</option>
                  <option ${policy.clipboardMode === 'BLOCK' ? 'selected' : ''}>BLOCK</option>
                </select>
              </label>
            </div>
          </div>
          <div class="form-section">
            <h2>Website Controls</h2>
            <div class="form-grid">
              <label class="form-row wide">Blocked Websites<textarea id="blockedWebsites" placeholder="malware.example.com">${escapeHtml(policy.blockedWebsites.join('\n'))}</textarea></label>
              <label class="form-row wide">Allowed Websites<textarea id="allowedWebsites" placeholder="intranet.example.com">${escapeHtml(policy.allowedWebsites.join('\n'))}</textarea></label>
            </div>
          </div>
          <div class="form-section">
            <h2>File Monitoring</h2>
            <div class="form-grid">
              <label class="form-row wide"><span><input id="fileMonitoringEnabled" type="checkbox" ${policy.fileMonitoringEnabled ? 'checked' : ''}> File Monitoring Enabled</span></label>
              <label class="form-row wide">Monitor Paths<textarea id="monitorPaths" placeholder="C:\\Sensitive">${escapeHtml(policy.monitorPaths.join('\n'))}</textarea></label>
            </div>
          </div>
          <button class="primary" type="submit">Save Policy</button>
        </form>
      </div>`;
  }

  function bindPolicy() {
    const form = document.getElementById('policyForm');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        const id = form.dataset.id;
        const body = {
          usbMode: document.getElementById('usbMode').value,
          clipboardMode: document.getElementById('clipboardMode').value,
          blockedWebsites: lines('blockedWebsites'),
          allowedWebsites: lines('allowedWebsites'),
          fileMonitoringEnabled: document.getElementById('fileMonitoringEnabled').checked,
          monitorPaths: lines('monitorPaths')
        };
        const result = await LockBoxApi.request(`/api/devices/${id}/policy`, {
          method: 'PUT',
          body: JSON.stringify(body)
        });
        showMessage(`Policy saved. Version ${result.policyVersion}.`, 'success');
      } catch (err) {
        showMessage(err.message, 'error');
      }
    });
  }

  function lines(id) {
    return document.getElementById(id).value.split('\n').map((line) => line.trim()).filter(Boolean);
  }

  window.PolicyViews = { renderPolicy, bindPolicy };
})();
