ALTER TABLE companies ADD COLUMN trial_started_at TEXT;
ALTER TABLE companies ADD COLUMN trial_ends_at TEXT;
ALTER TABLE companies ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'TRIAL';
ALTER TABLE companies ADD COLUMN subscription_status TEXT NOT NULL DEFAULT 'TRIALING';
ALTER TABLE companies ADD COLUMN payment_required_at TEXT;
ALTER TABLE companies ADD COLUMN paid_until TEXT;
ALTER TABLE companies ADD COLUMN billing_email TEXT;
ALTER TABLE companies ADD COLUMN billing_phone TEXT;

UPDATE companies
SET trial_started_at = COALESCE(trial_started_at, created_at, datetime('now')),
    trial_ends_at = COALESCE(trial_ends_at, datetime(COALESCE(created_at, datetime('now')), '+14 days')),
    payment_status = COALESCE(payment_status, 'TRIAL'),
    subscription_status = COALESCE(subscription_status, 'TRIALING'),
    billing_email = COALESCE(billing_email, support_email),
    billing_phone = COALESCE(billing_phone, support_phone);

CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_billing_email_unique
ON companies(lower(billing_email))
WHERE billing_email IS NOT NULL AND billing_email != '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_billing_phone_unique
ON companies(billing_phone)
WHERE billing_phone IS NOT NULL AND billing_phone != '';
