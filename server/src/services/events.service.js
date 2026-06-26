const crypto = require('crypto');
const { db } = require('../db');
const license = require('./license.service');

function listEvents(filters = {}) {
  const clauses = [];
  const params = [];
  clauses.push('e.company_id = ?');
  params.push(filters.companyId || 'default-company');
  if (filters.deviceId) {
    clauses.push('e.device_id = ?');
    params.push(filters.deviceId);
  }
  if (filters.eventCategory) {
    clauses.push('e.event_category = ?');
    params.push(filters.eventCategory);
  }
  if (filters.eventType) {
    clauses.push('e.event_type = ?');
    params.push(filters.eventType);
  }
  if (filters.from) {
    clauses.push('e.created_at >= ?');
    params.push(filters.from);
  }
  if (filters.to) {
    clauses.push('e.created_at <= ?');
    params.push(filters.to);
  }

  const limit = Math.min(Number(filters.limit) || 100, 500);
  params.push(limit);
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`
    SELECT e.*, COALESCE(d.name, 'Deleted device') AS device_name
    FROM events e
    LEFT JOIN devices d ON d.id = e.device_id
    ${where}
    ORDER BY e.created_at DESC
    LIMIT ?
  `).all(...params);
}

function insertAgentEvents(deviceId, events) {
  if (!Array.isArray(events)) {
    const err = new Error('events must be an array.');
    err.status = 400;
    throw err;
  }
  const insert = db.prepare(`
    INSERT OR IGNORE INTO events (id, company_id, device_id, policy_id, event_type, event_category, severity, message, metadata_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const device = db.prepare('SELECT company_id FROM devices WHERE id = ?').get(deviceId);
  const companyId = device ? device.company_id || 'default-company' : 'default-company';
  const tx = db.transaction((items) => {
    for (const item of items) {
      const metadata = item.metadata || {};
      const eventType = String(item.eventType || 'UNKNOWN');
      insert.run(
        item.id || crypto.randomUUID(),
        companyId,
        deviceId,
        metadata.policyId || null,
        eventType,
        String(item.eventCategory || 'SYSTEM'),
        item.severity || (eventType.endsWith('_FAILED') ? 'ERROR' : 'INFO'),
        item.message || '',
        JSON.stringify(metadata),
        item.createdAt || new Date().toISOString()
      );
      if (eventType === 'POLICY_APPLIED' && Number(metadata.policyVersion)) {
        db.prepare('UPDATE devices SET last_policy_version_applied = ?, health_status = ? WHERE id = ?')
          .run(Number(metadata.policyVersion), 'HEALTHY', deviceId);
      }
      if (eventType === 'POLICY_APPLY_FAILED') {
        db.prepare('UPDATE devices SET health_status = ? WHERE id = ?').run('DEGRADED', deviceId);
      }
    }
  });
  tx(events);
  return events.length;
}

function dashboardStats(companyId = 'default-company') {
  const devices = db.prepare('SELECT last_seen_at, enabled FROM devices WHERE company_id = ?').all(companyId || 'default-company');
  const company = db.prepare('SELECT plan, status, device_limit FROM companies WHERE id = ?').get(companyId || 'default-company');
  const licenseStatus = license.getLicenseStatus(companyId || 'default-company');
  const totalDevices = devices.length;
  const onlineDevices = devices.filter((d) => d.enabled !== 0 && d.last_seen_at && Date.now() - new Date(d.last_seen_at).getTime() <= 90 * 1000).length;
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const today = since.toISOString();
  const countByCategory = db.prepare('SELECT COUNT(*) AS count FROM events WHERE company_id = ? AND event_category = ? AND created_at >= ?');
  return {
    totalDevices,
    plan: company ? company.plan : 'UNKNOWN',
    companyStatus: company ? company.status : 'UNKNOWN',
    paymentStatus: licenseStatus.paymentStatus,
    subscriptionStatus: licenseStatus.subscriptionStatus,
    trialEndsAt: licenseStatus.trialEndsAt,
    trialDaysRemaining: licenseStatus.daysRemaining,
    licenseAllowed: licenseStatus.allowed,
    deviceLimit: company ? company.device_limit : 0,
    onlineDevices,
    offlineDevices: totalDevices - onlineDevices,
    usbEventsToday: countByCategory.get(companyId || 'default-company', 'USB', today).count,
    websiteEventsToday: countByCategory.get(companyId || 'default-company', 'WEB', today).count,
    clipboardEventsToday: countByCategory.get(companyId || 'default-company', 'CLIPBOARD', today).count,
    fileEventsToday: countByCategory.get(companyId || 'default-company', 'FILE', today).count
  };
}

module.exports = { listEvents, insertAgentEvents, dashboardStats };
