const crypto = require('crypto');
const { db } = require('../db');

function now() {
  return new Date().toISOString();
}

function createAuditLog({ actorUserId = null, companyId = 'default-company', action, targetType = null, targetId = null, metadata = {} }) {
  db.prepare(`
    INSERT INTO audit_logs (id, company_id, actor_user_id, action, target_type, target_id, metadata_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(crypto.randomUUID(), companyId || 'default-company', actorUserId, action, targetType, targetId, JSON.stringify(metadata || {}), now());
}

function listAuditLogs({ companyId = 'default-company', limit = 100 } = {}) {
  return db.prepare(`
    SELECT a.*, u.email AS actor_email
    FROM audit_logs a
    LEFT JOIN users u ON u.id = a.actor_user_id
    WHERE a.company_id = ?
    ORDER BY a.created_at DESC
    LIMIT ?
  `).all(companyId || 'default-company', Math.min(Number(limit) || 100, 500));
}

module.exports = { createAuditLog, listAuditLogs };
