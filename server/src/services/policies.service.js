const { db } = require('../db');
const audit = require('./audit.service');
const license = require('./license.service');

function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizePolicy(row) {
  if (!row) return null;
  return {
    id: row.id,
    deviceId: row.device_id,
    usbMode: row.usb_mode,
    clipboardMode: row.clipboard_mode,
    blockedWebsites: parseJsonArray(row.blocked_websites_json),
    allowedWebsites: parseJsonArray(row.allowed_websites_json),
    fileMonitoringEnabled: Boolean(row.file_monitoring_enabled),
    monitorPaths: parseJsonArray(row.monitor_paths_json),
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function getPolicy(deviceId, companyId = null) {
  if (companyId) {
    return normalizePolicy(db.prepare('SELECT * FROM policies WHERE device_id = ? AND company_id = ?').get(deviceId, companyId));
  }
  return normalizePolicy(db.prepare('SELECT * FROM policies WHERE device_id = ?').get(deviceId));
}

function toAgentPolicy(deviceId) {
  const policy = getPolicy(deviceId);
  if (!policy) return null;
  return {
    deviceId,
    policyVersion: policy.version,
    usb: { mode: policy.usbMode },
    web: {
      blockedWebsites: policy.blockedWebsites,
      allowedWebsites: policy.allowedWebsites
    },
    clipboard: { mode: policy.clipboardMode },
    fileMonitoring: {
      enabled: policy.fileMonitoringEnabled,
      paths: policy.monitorPaths
    }
  };
}

function cleanStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || '').trim()).filter(Boolean);
}

function updatePolicy(deviceId, input, actorUserId, companyId = 'default-company') {
  license.assertLicenseActive(companyId);
  const usbMode = input.usbMode;
  const clipboardMode = input.clipboardMode;
  if (!['ALLOW', 'BLOCK'].includes(usbMode)) {
    const err = new Error('usbMode must be ALLOW or BLOCK.');
    err.status = 400;
    throw err;
  }
  if (!['ALLOW', 'BLOCK'].includes(clipboardMode)) {
    const err = new Error('clipboardMode must be ALLOW or BLOCK.');
    err.status = 400;
    throw err;
  }

  const existing = getPolicy(deviceId, companyId);
  if (!existing) {
    const err = new Error('Policy not found.');
    err.status = 404;
    throw err;
  }

  const timestamp = new Date().toISOString();
  const version = existing.version + 1;
  db.prepare(`
    UPDATE policies
    SET usb_mode = ?,
        clipboard_mode = ?,
        blocked_websites_json = ?,
        allowed_websites_json = ?,
        file_monitoring_enabled = ?,
        monitor_paths_json = ?,
        version = ?,
        updated_at = ?
    WHERE device_id = ?
  `).run(
    usbMode,
    clipboardMode,
    JSON.stringify(cleanStringArray(input.blockedWebsites)),
    JSON.stringify(cleanStringArray(input.allowedWebsites)),
    input.fileMonitoringEnabled ? 1 : 0,
    JSON.stringify(cleanStringArray(input.monitorPaths)),
    version,
    timestamp,
    deviceId
  );

  audit.createAuditLog({
    actorUserId,
    companyId,
    action: 'POLICY_UPDATED',
    targetType: 'DEVICE',
    targetId: deviceId,
    metadata: {
      policyVersion: version,
      oldUsbMode: existing.usbMode,
      newUsbMode: usbMode,
      oldClipboardMode: existing.clipboardMode,
      newClipboardMode: clipboardMode,
      oldBlockedWebsites: existing.blockedWebsites,
      newBlockedWebsites: cleanStringArray(input.blockedWebsites),
      oldFileMonitoringEnabled: existing.fileMonitoringEnabled,
      newFileMonitoringEnabled: Boolean(input.fileMonitoringEnabled),
      oldMonitorPaths: existing.monitorPaths,
      newMonitorPaths: cleanStringArray(input.monitorPaths)
    }
  });

  return version;
}

module.exports = { getPolicy, toAgentPolicy, updatePolicy };
