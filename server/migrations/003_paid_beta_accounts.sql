CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'BETA_10_DEVICES',
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  device_limit INTEGER NOT NULL DEFAULT 10,
  trial_status TEXT NOT NULL DEFAULT 'BETA',
  support_email TEXT,
  support_phone TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO companies (
  id, name, plan, status, device_limit, trial_status, support_email, support_phone, created_at, updated_at
) VALUES (
  'default-company',
  'LockBox Beta Company',
  'BETA_10_DEVICES',
  'ACTIVE',
  10,
  'BETA',
  NULL,
  NULL,
  datetime('now'),
  datetime('now')
);

ALTER TABLE users ADD COLUMN company_id TEXT DEFAULT 'default-company';
ALTER TABLE devices ADD COLUMN company_id TEXT DEFAULT 'default-company';
ALTER TABLE devices ADD COLUMN enabled INTEGER NOT NULL DEFAULT 1;
ALTER TABLE devices ADD COLUMN health_status TEXT NOT NULL DEFAULT 'UNKNOWN';
ALTER TABLE devices ADD COLUMN last_policy_version_applied INTEGER;
ALTER TABLE policies ADD COLUMN company_id TEXT DEFAULT 'default-company';
ALTER TABLE policies ADD COLUMN name TEXT NOT NULL DEFAULT 'Default Device Policy';
ALTER TABLE events ADD COLUMN company_id TEXT DEFAULT 'default-company';
ALTER TABLE events ADD COLUMN policy_id TEXT;
ALTER TABLE events ADD COLUMN severity TEXT NOT NULL DEFAULT 'INFO';
ALTER TABLE audit_logs ADD COLUMN company_id TEXT DEFAULT 'default-company';

UPDATE users SET company_id = COALESCE(company_id, 'default-company');
UPDATE devices SET company_id = COALESCE(company_id, 'default-company');
UPDATE devices SET enabled = COALESCE(enabled, 1);
UPDATE devices SET health_status = COALESCE(health_status, 'UNKNOWN');
UPDATE policies SET company_id = COALESCE(company_id, 'default-company');
UPDATE policies SET name = COALESCE(name, 'Default Device Policy');
UPDATE events SET company_id = COALESCE(company_id, 'default-company');
UPDATE audit_logs SET company_id = COALESCE(company_id, 'default-company');

CREATE TABLE IF NOT EXISTS device_policy_assignments (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'default-company',
  device_id TEXT NOT NULL,
  policy_id TEXT NOT NULL,
  assigned_at TEXT NOT NULL,
  FOREIGN KEY(company_id) REFERENCES companies(id),
  FOREIGN KEY(device_id) REFERENCES devices(id),
  FOREIGN KEY(policy_id) REFERENCES policies(id)
);

INSERT OR IGNORE INTO device_policy_assignments (id, company_id, device_id, policy_id, assigned_at)
SELECT device_id, COALESCE(company_id, 'default-company'), device_id, id, datetime('now')
FROM policies;

CREATE TABLE IF NOT EXISTS enrollment_codes (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL DEFAULT 'default-company',
  device_id TEXT NOT NULL,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY(company_id) REFERENCES companies(id),
  FOREIGN KEY(device_id) REFERENCES devices(id)
);

CREATE INDEX IF NOT EXISTS idx_users_company ON users(company_id);
CREATE INDEX IF NOT EXISTS idx_devices_company ON devices(company_id);
CREATE INDEX IF NOT EXISTS idx_policies_company ON policies(company_id);
CREATE INDEX IF NOT EXISTS idx_events_company_created ON events(company_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_company_created ON audit_logs(company_id, created_at);
