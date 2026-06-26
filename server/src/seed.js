const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { db, migrate } = require('./db');
const license = require('./services/license.service');

const DEFAULT_ADMIN_EMAIL = 'admin@lockbox.local';
const DEFAULT_ADMIN_PASSWORD = 'admin123';

function now() {
  return new Date().toISOString();
}

function seed() {
  migrate();
  const isProduction = process.env.NODE_ENV === 'production';
  const adminEmail = process.env.SEED_ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
  const adminPhone = process.env.SEED_ADMIN_PHONE || '';
  const companyName = process.env.SEED_COMPANY_NAME || 'LockBox Beta Company';

  if (isProduction) {
    if (!process.env.SEED_ADMIN_EMAIL || adminEmail === DEFAULT_ADMIN_EMAIL) {
      throw new Error('SEED_ADMIN_EMAIL must be set to a real customer/admin email in production.');
    }
    if (!process.env.SEED_ADMIN_PASSWORD || adminPassword === DEFAULT_ADMIN_PASSWORD) {
      throw new Error('SEED_ADMIN_PASSWORD must be set to a strong temporary password in production.');
    }
    if (!/[a-z]/.test(adminPassword) || !/[A-Z]/.test(adminPassword) || !/\d/.test(adminPassword) || !/[^A-Za-z0-9]/.test(adminPassword) || adminPassword.length < 12) {
      throw new Error('SEED_ADMIN_PASSWORD must be at least 12 characters and include uppercase, lowercase, number, and symbol in production.');
    }
    if (!license.isValidPhone(adminPhone)) {
      throw new Error('SEED_ADMIN_PHONE must be set to a valid phone number in production.');
    }
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (existing) {
    console.log('Default admin already exists.');
    return;
  }

  const timestamp = now();
  const trial = license.buildTrialFields(timestamp);
  const billingEmail = license.normalizeEmail(adminEmail);
  const billingPhone = adminPhone ? license.normalizePhone(adminPhone) : null;
  db.prepare(`
    UPDATE companies
    SET name = ?,
        plan = CASE WHEN plan = 'BETA_10_DEVICES' THEN 'TRIAL_14_DAYS' ELSE plan END,
        trial_status = 'TRIAL',
        support_email = COALESCE(?, support_email),
        support_phone = COALESCE(?, support_phone),
        trial_started_at = COALESCE(trial_started_at, ?),
        trial_ends_at = COALESCE(trial_ends_at, ?),
        payment_status = COALESCE(payment_status, ?),
        subscription_status = COALESCE(subscription_status, ?),
        billing_email = COALESCE(billing_email, ?),
        billing_phone = COALESCE(billing_phone, ?),
        updated_at = ?
    WHERE id = 'default-company'
  `).run(
    companyName,
    billingEmail,
    billingPhone,
    trial.trialStartedAt,
    trial.trialEndsAt,
    trial.paymentStatus,
    trial.subscriptionStatus,
    billingEmail,
    billingPhone,
    timestamp
  );
  db.prepare(`
    INSERT INTO users (id, company_id, email, password_hash, role, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(crypto.randomUUID(), 'default-company', billingEmail, bcrypt.hashSync(adminPassword, 12), 'ADMIN', timestamp, timestamp);

  console.log(`Seeded admin user: ${billingEmail}`);
  if (adminPassword === DEFAULT_ADMIN_PASSWORD) {
    console.log('Development password: admin123. Change this before any paid/customer deployment.');
  }
}

if (require.main === module) {
  seed();
}

module.exports = { seed };
