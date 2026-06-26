const { db } = require('../db');

const TRIAL_DAYS = 14;
const PAYMENT_ACTIVE_STATUSES = new Set(['PAID', 'ACTIVE']);

function now() {
  return new Date().toISOString();
}

function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString();
}

function normalizePhone(phone) {
  return String(phone || '').trim().replace(/[^\d+]/g, '');
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidPhone(phone) {
  const normalized = normalizePhone(phone);
  return /^\+?\d{8,15}$/.test(normalized);
}

function getCompany(companyId = 'default-company') {
  return db.prepare('SELECT * FROM companies WHERE id = ?').get(companyId || 'default-company');
}

function buildTrialFields(startDate = now()) {
  const trialStartedAt = new Date(startDate).toISOString();
  return {
    trialStartedAt,
    trialEndsAt: addDays(trialStartedAt, TRIAL_DAYS),
    paymentStatus: 'TRIAL',
    subscriptionStatus: 'TRIALING'
  };
}

function getLicenseStatus(companyId = 'default-company') {
  const company = getCompany(companyId);
  if (!company) {
    return {
      allowed: false,
      reason: 'COMPANY_NOT_FOUND',
      message: 'Company account was not found.',
      trialDays: TRIAL_DAYS
    };
  }

  const trialStartedAt = company.trial_started_at || company.created_at || now();
  const trialEndsAt = company.trial_ends_at || addDays(trialStartedAt, TRIAL_DAYS);
  const nowMs = Date.now();
  const trialEndsMs = new Date(trialEndsAt).getTime();
  const paidUntilMs = company.paid_until ? new Date(company.paid_until).getTime() : 0;
  const paymentActive = PAYMENT_ACTIVE_STATUSES.has(String(company.payment_status || '').toUpperCase());
  const paidAllowed = paymentActive && (!paidUntilMs || paidUntilMs > nowMs);
  const trialAllowed = trialEndsMs > nowMs && String(company.subscription_status || '').toUpperCase() !== 'EXPIRED';
  const allowed = company.status === 'ACTIVE' && (paidAllowed || trialAllowed);
  const daysRemaining = Math.max(0, Math.ceil((trialEndsMs - nowMs) / (24 * 60 * 60 * 1000)));

  return {
    allowed,
    reason: allowed ? 'ACTIVE' : 'PAYMENT_REQUIRED',
    message: allowed ? 'License active.' : 'Trial expired. Payment is required to continue using LockBox.',
    companyId: company.id,
    plan: company.plan,
    companyStatus: company.status,
    paymentStatus: company.payment_status || 'TRIAL',
    subscriptionStatus: company.subscription_status || 'TRIALING',
    trialDays: TRIAL_DAYS,
    trialStartedAt,
    trialEndsAt,
    daysRemaining,
    paymentRequiredAt: company.payment_required_at,
    paidUntil: company.paid_until,
    billingEmail: company.billing_email,
    billingPhone: company.billing_phone,
    deviceLimit: company.device_limit
  };
}

function assertLicenseActive(companyId = 'default-company') {
  const status = getLicenseStatus(companyId);
  if (!status.allowed) {
    const err = new Error(status.message);
    err.status = 402;
    err.code = status.reason;
    err.license = status;
    throw err;
  }
  return status;
}

function ensurePaymentRequiredRecorded(companyId = 'default-company') {
  const status = getLicenseStatus(companyId);
  if (!status.allowed && !status.paymentRequiredAt) {
    db.prepare(`
      UPDATE companies
      SET subscription_status = 'EXPIRED',
          payment_status = 'PAYMENT_REQUIRED',
          payment_required_at = ?,
          updated_at = ?
      WHERE id = ?
    `).run(now(), now(), companyId || 'default-company');
    return getLicenseStatus(companyId);
  }
  return status;
}

function markCompanyPaid({ companyId = 'default-company', billingEmail, billingPhone, paidUntil }) {
  const timestamp = now();
  const normalizedEmail = billingEmail ? normalizeEmail(billingEmail) : null;
  const normalizedPhone = billingPhone ? normalizePhone(billingPhone) : null;
  const paidUntilValue = paidUntil || addDays(timestamp, 30);
  const result = db.prepare(`
    UPDATE companies
    SET payment_status = 'PAID',
        subscription_status = 'ACTIVE',
        payment_required_at = NULL,
        paid_until = ?,
        billing_email = COALESCE(?, billing_email),
        billing_phone = COALESCE(?, billing_phone),
        updated_at = ?
    WHERE id = ?
  `).run(paidUntilValue, normalizedEmail, normalizedPhone, timestamp, companyId || 'default-company');
  if (result.changes === 0) {
    const err = new Error('Company account was not found.');
    err.status = 404;
    throw err;
  }
  return getLicenseStatus(companyId);
}

module.exports = {
  TRIAL_DAYS,
  normalizeEmail,
  normalizePhone,
  isValidPhone,
  buildTrialFields,
  getLicenseStatus,
  assertLicenseActive,
  ensurePaymentRequiredRecorded,
  markCompanyPaid
};
