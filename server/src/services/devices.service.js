const crypto = require('crypto');
const { db } = require('../db');
const config = require('../config');
const audit = require('./audit.service');
const license = require('./license.service');

function now() {
  return new Date().toISOString();
}

function normalizeEnrollmentToken(token) {
  return String(token || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function hashEnrollmentToken(token) {
  return crypto.createHash('sha256').update(normalizeEnrollmentToken(token)).digest('hex');
}

function makeEnrollmentToken() {
  const raw = crypto.randomBytes(16).toString('hex').toUpperCase();
  return `LB-${raw.match(/.{1,4}/g).join('-')}`;
}

function buildAgentConfig(deviceId, agentKey) {
  return {
    deviceId,
    agentKey,
    apiBaseUrl: config.appBaseUrl,
    pollIntervalSeconds: 30,
    agentVersion: '0.1.0'
  };
}

function insertEnrollmentToken(deviceId, companyId = 'default-company') {
  const token = makeEnrollmentToken();
  const timestamp = now();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(`
    INSERT INTO enrollment_tokens (id, device_id, token_hash, expires_at, used_at, created_at)
    VALUES (?, ?, ?, ?, NULL, ?)
  `).run(crypto.randomUUID(), deviceId, hashEnrollmentToken(token), expiresAt, timestamp);
  db.prepare(`
    INSERT INTO enrollment_codes (id, company_id, device_id, token_hash, expires_at, used_at, created_at)
    VALUES (?, ?, ?, ?, ?, NULL, ?)
  `).run(crypto.randomUUID(), companyId || 'default-company', deviceId, hashEnrollmentToken(token), expiresAt, timestamp);
  return { enrollmentToken: token, enrollmentExpiresAt: expiresAt };
}

function computeStatus(device) {
  if (!device.last_seen_at) return 'OFFLINE';
  const ageMs = Date.now() - new Date(device.last_seen_at).getTime();
  return ageMs <= 90 * 1000 ? 'ONLINE' : 'OFFLINE';
}

function normalizeDevice(device) {
  if (!device) return null;
  return { ...device, status: device.enabled === 0 ? 'DISABLED' : computeStatus(device), agent_key: undefined };
}

function getCompany(companyId = 'default-company') {
  return db.prepare('SELECT * FROM companies WHERE id = ?').get(companyId || 'default-company');
}

function assertCanCreateDevice(companyId = 'default-company') {
  license.assertLicenseActive(companyId);
  const company = getCompany(companyId);
  if (!company || company.status !== 'ACTIVE') {
    const err = new Error('Company account is not active.');
    err.status = 403;
    throw err;
  }
  const currentDevices = db.prepare('SELECT COUNT(*) AS count FROM devices WHERE company_id = ?').get(company.id).count;
  if (currentDevices >= company.device_limit) {
    const err = new Error(`Device limit reached for plan ${company.plan}.`);
    err.status = 403;
    throw err;
  }
  return company;
}

function createDevice(name, actorUserId = null, companyId = 'default-company') {
  if (!name || !name.trim()) {
    const err = new Error('Device name is required.');
    err.status = 400;
    throw err;
  }
  const company = assertCanCreateDevice(companyId);
  const deviceId = crypto.randomUUID();
  const policyId = crypto.randomUUID();
  const agentKey = crypto.randomBytes(32).toString('base64url');
  const timestamp = now();

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO devices (id, company_id, name, agent_key, status, enabled, health_status, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'OFFLINE', 1, 'UNKNOWN', ?, ?)
    `).run(deviceId, company.id, name.trim(), agentKey, timestamp, timestamp);
    db.prepare(`
      INSERT INTO policies (id, company_id, device_id, name, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(policyId, company.id, deviceId, `${name.trim()} Policy`, timestamp, timestamp);
    db.prepare(`
      INSERT INTO device_policy_assignments (id, company_id, device_id, policy_id, assigned_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), company.id, deviceId, policyId, timestamp);
  });
  tx();
  const enrollment = insertEnrollmentToken(deviceId, company.id);

  audit.createAuditLog({
    actorUserId,
    companyId: company.id,
    action: 'DEVICE_CREATED',
    targetType: 'DEVICE',
    targetId: deviceId,
    metadata: { name: name.trim(), plan: company.plan, deviceLimit: company.device_limit }
  });

  return {
    device: { id: deviceId, name: name.trim() },
    agentConfig: buildAgentConfig(deviceId, agentKey),
    ...enrollment
  };
}

function createEnrollmentToken(deviceId, actorUserId, companyId = 'default-company') {
  const device = db.prepare('SELECT * FROM devices WHERE id = ? AND company_id = ?').get(deviceId, companyId || 'default-company');
  if (!device) {
    const err = new Error('Device not found.');
    err.status = 404;
    throw err;
  }
  const enrollment = insertEnrollmentToken(deviceId, companyId);
  audit.createAuditLog({
    actorUserId,
    companyId,
    action: 'ENROLLMENT_TOKEN_CREATED',
    targetType: 'DEVICE',
    targetId: deviceId,
    metadata: { expiresAt: enrollment.enrollmentExpiresAt }
  });
  return enrollment;
}

function claimEnrollmentToken(token) {
  const tokenHash = hashEnrollmentToken(token);
  const row = db.prepare(`
    SELECT et.*, d.name, d.agent_key, d.company_id, d.enabled
    FROM enrollment_tokens et
    JOIN devices d ON d.id = et.device_id
    WHERE et.token_hash = ?
  `).get(tokenHash);

  if (!row || row.used_at || row.enabled === 0 || new Date(row.expires_at).getTime() < Date.now()) {
    const err = new Error('Enrollment token is invalid, expired, or already used.');
    err.status = 400;
    throw err;
  }

  const timestamp = now();
  db.prepare('UPDATE enrollment_tokens SET used_at = ? WHERE id = ?').run(timestamp, row.id);
  db.prepare('UPDATE enrollment_codes SET used_at = ? WHERE token_hash = ?').run(timestamp, hashEnrollmentToken(token));
  audit.createAuditLog({
    companyId: row.company_id || 'default-company',
    action: 'DEVICE_ENROLLMENT_TOKEN_CLAIMED',
    targetType: 'DEVICE',
    targetId: row.device_id,
    metadata: { deviceName: row.name }
  });

  return {
    device: { id: row.device_id, name: row.name },
    agentConfig: buildAgentConfig(row.device_id, row.agent_key)
  };
}

function listDevices(companyId = 'default-company') {
  return db.prepare('SELECT * FROM devices WHERE company_id = ? ORDER BY created_at DESC').all(companyId || 'default-company').map(normalizeDevice);
}

function getDevice(id, includeKey = false, companyId = 'default-company') {
  const device = db.prepare('SELECT * FROM devices WHERE id = ? AND company_id = ?').get(id, companyId || 'default-company');
  if (!device) return null;
  const normalized = { ...device, status: device.enabled === 0 ? 'DISABLED' : computeStatus(device) };
  if (!includeKey) delete normalized.agent_key;
  return normalized;
}

function getDeviceForAgent(id) {
  return db.prepare('SELECT * FROM devices WHERE id = ?').get(id);
}

function updateHeartbeat(deviceId, body) {
  const timestamp = now();
  db.prepare(`
    UPDATE devices
    SET hostname = ?, os_name = ?, os_version = ?, agent_version = ?, status = 'ONLINE', health_status = 'HEALTHY', last_seen_at = ?, updated_at = ?
    WHERE id = ?
  `).run(body.hostname || null, body.osName || null, body.osVersion || null, body.agentVersion || null, timestamp, timestamp, deviceId);
}

function disableDevice(id, actorUserId, companyId = 'default-company') {
  const device = db.prepare('SELECT * FROM devices WHERE id = ? AND company_id = ?').get(id, companyId || 'default-company');
  if (!device) {
    const err = new Error('Device not found.');
    err.status = 404;
    throw err;
  }
  const timestamp = now();
  db.prepare("UPDATE devices SET enabled = 0, status = 'DISABLED', health_status = 'DISABLED', updated_at = ? WHERE id = ?").run(timestamp, id);
  audit.createAuditLog({
    actorUserId,
    companyId,
    action: 'DEVICE_DISABLED',
    targetType: 'DEVICE',
    targetId: id,
    metadata: { name: device.name }
  });
  return normalizeDevice({ ...device, enabled: 0, status: 'DISABLED', health_status: 'DISABLED', updated_at: timestamp });
}

function enableDevice(id, actorUserId, companyId = 'default-company') {
  const device = db.prepare('SELECT * FROM devices WHERE id = ? AND company_id = ?').get(id, companyId || 'default-company');
  if (!device) {
    const err = new Error('Device not found.');
    err.status = 404;
    throw err;
  }
  const timestamp = now();
  db.prepare("UPDATE devices SET enabled = 1, status = 'OFFLINE', health_status = 'UNKNOWN', updated_at = ? WHERE id = ?").run(timestamp, id);
  audit.createAuditLog({
    actorUserId,
    companyId,
    action: 'DEVICE_ENABLED',
    targetType: 'DEVICE',
    targetId: id,
    metadata: { name: device.name }
  });
  return normalizeDevice({ ...device, enabled: 1, status: 'OFFLINE', health_status: 'UNKNOWN', updated_at: timestamp });
}

function deleteDevice(id, actorUserId, companyId = 'default-company') {
  const device = db.prepare('SELECT * FROM devices WHERE id = ? AND company_id = ?').get(id, companyId || 'default-company');
  if (!device) {
    const err = new Error('Device not found.');
    err.status = 404;
    throw err;
  }

  // Historical events are intentionally preserved for auditability, so this
  // delete leaves event rows with their original device_id.
  db.pragma('foreign_keys = OFF');
  try {
    db.prepare('DELETE FROM device_policy_assignments WHERE device_id = ?').run(id);
    db.prepare('DELETE FROM policies WHERE device_id = ?').run(id);
    db.prepare('DELETE FROM devices WHERE id = ?').run(id);
  } finally {
    db.pragma('foreign_keys = ON');
  }

  audit.createAuditLog({
    actorUserId,
    companyId,
    action: 'DEVICE_DELETED',
    targetType: 'DEVICE',
    targetId: id,
    metadata: {
      name: device.name,
      hostname: device.hostname,
      lastSeenAt: device.last_seen_at
    }
  });

  return normalizeDevice(device);
}

module.exports = {
  createDevice,
  createEnrollmentToken,
  claimEnrollmentToken,
  listDevices,
  getDevice,
  getDeviceForAgent,
  updateHeartbeat,
  disableDevice,
  enableDevice,
  deleteDevice,
  computeStatus
};
