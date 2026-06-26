const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
const config = require('../config');
const audit = require('./audit.service');
const license = require('./license.service');

function now() {
  return new Date().toISOString();
}

function publicUser(user) {
  return { id: user.id, email: user.email, role: user.role, companyId: user.company_id || 'default-company' };
}

function signToken(user) {
  return jwt.sign(publicUser(user), config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

function authenticate(email, password) {
  const user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email || '');
  if (!user || !bcrypt.compareSync(password || '', user.password_hash)) {
    return null;
  }
  const result = { user: publicUser(user), token: signToken(user) };
  audit.createAuditLog({
    actorUserId: user.id,
    companyId: user.company_id || 'default-company',
    action: 'ADMIN_LOGIN',
    targetType: 'USER',
    targetId: user.id,
    metadata: { email: user.email }
  });
  return result;
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 12) return false;
  return /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password);
}

function hasAnyUser() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  return row.count > 0;
}

function createFirstAdmin({ email, password, companyName, phone }) {
  if (hasAnyUser()) {
    const err = new Error('First-run setup is already complete.');
    err.status = 409;
    throw err;
  }
  if (typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    const err = new Error('A valid admin email is required.');
    err.status = 400;
    throw err;
  }
  if (!validatePasswordStrength(password)) {
    const err = new Error('Password must be at least 12 characters and include uppercase, lowercase, number, and symbol.');
    err.status = 400;
    throw err;
  }
  if (!license.isValidPhone(phone)) {
    const err = new Error('A valid billing phone number is required for the 14-day trial.');
    err.status = 400;
    throw err;
  }

  const timestamp = now();
  const userId = crypto.randomUUID();
  const trial = license.buildTrialFields(timestamp);
  const billingEmail = license.normalizeEmail(email);
  const billingPhone = license.normalizePhone(phone);
  const normalizedCompanyName = typeof companyName === 'string' && companyName.trim()
    ? companyName.trim()
    : 'LockBox Customer';

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT OR IGNORE INTO companies (
        id, name, plan, status, device_limit, trial_status,
        support_email, support_phone, trial_started_at, trial_ends_at,
        payment_status, subscription_status, billing_email, billing_phone,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'default-company',
      normalizedCompanyName,
      'TRIAL_14_DAYS',
      'ACTIVE',
      10,
      'TRIAL',
      billingEmail,
      billingPhone,
      trial.trialStartedAt,
      trial.trialEndsAt,
      trial.paymentStatus,
      trial.subscriptionStatus,
      billingEmail,
      billingPhone,
      timestamp,
      timestamp
    );
    db.prepare(`
      UPDATE companies
      SET name = ?,
          plan = 'TRIAL_14_DAYS',
          trial_status = 'TRIAL',
          support_email = ?,
          support_phone = ?,
          trial_started_at = ?,
          trial_ends_at = ?,
          payment_status = ?,
          subscription_status = ?,
          billing_email = ?,
          billing_phone = ?,
          updated_at = ?
      WHERE id = ?
    `).run(
      normalizedCompanyName,
      billingEmail,
      billingPhone,
      trial.trialStartedAt,
      trial.trialEndsAt,
      trial.paymentStatus,
      trial.subscriptionStatus,
      billingEmail,
      billingPhone,
      timestamp,
      'default-company'
    );
    db.prepare(`
      INSERT INTO users (id, company_id, email, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(userId, 'default-company', billingEmail, bcrypt.hashSync(password, 12), 'ADMIN', timestamp, timestamp);
    audit.createAuditLog({
      actorUserId: userId,
      companyId: 'default-company',
      action: 'FIRST_ADMIN_CREATED',
      targetType: 'USER',
      targetId: userId,
      metadata: { email: billingEmail, phone: billingPhone, companyName: normalizedCompanyName, trialEndsAt: trial.trialEndsAt }
    });
  });
  tx();

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  return { user: publicUser(user), token: signToken(user) };
}

function requestPasswordReset(email) {
  const user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email || '');
  if (!user) return null;

  const token = crypto.randomBytes(32).toString('base64url');
  const timestamp = now();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  db.prepare(`
    INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
    VALUES (?, ?, ?, ?, NULL, ?)
  `).run(crypto.randomUUID(), user.id, hashResetToken(token), expiresAt, timestamp);

  if (config.nodeEnv !== 'production') {
    console.log(`LockBox development password reset token for ${user.email}: ${token}`);
    console.log(`Reset URL for Electron screen: lockbox://reset-password?token=${token}`);
  }
  return token;
}

function sendPasswordResetEmailPreparedOnly(email, token) {
  return { prepared: true, email, tokenLength: token ? token.length : 0 };
}

function resetPassword(token, newPassword) {
  if (!validatePasswordStrength(newPassword)) {
    const err = new Error('Password must be at least 12 characters and include uppercase, lowercase, number, and symbol.');
    err.status = 400;
    throw err;
  }

  const tokenHash = hashResetToken(token || '');
  const row = db.prepare(`
    SELECT prt.*, u.email, u.company_id
    FROM password_reset_tokens prt
    JOIN users u ON u.id = prt.user_id
    WHERE prt.token_hash = ?
  `).get(tokenHash);

  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    const err = new Error('Reset token is invalid or expired.');
    err.status = 400;
    throw err;
  }

  const timestamp = now();
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .run(bcrypt.hashSync(newPassword, 12), timestamp, row.user_id);
    db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?').run(timestamp, row.id);
    audit.createAuditLog({
      actorUserId: row.user_id,
      companyId: row.company_id || 'default-company',
      action: 'PASSWORD_RESET_SUCCESS',
      targetType: 'USER',
      targetId: row.user_id,
      metadata: { email: row.email }
    });
  });
  tx();
  return true;
}

module.exports = {
  authenticate,
  verifyToken,
  hasAnyUser,
  createFirstAdmin,
  requestPasswordReset,
  resetPassword,
  sendPasswordResetEmailPreparedOnly,
  validatePasswordStrength
};
