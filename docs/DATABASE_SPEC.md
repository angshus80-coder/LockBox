# LockBox Database Spec

SQLite is used for the MVP. The database file defaults to `server/data/lockbox.sqlite`.

Tables:

- `users`
- `devices`
- `policies`
- `events`
- `audit_logs`
- `password_reset_tokens`

Policy arrays are stored as JSON strings:

- `blocked_websites_json`
- `allowed_websites_json`
- `monitor_paths_json`

Password reset tokens store only SHA-256 hashes and expire after 15 minutes.

