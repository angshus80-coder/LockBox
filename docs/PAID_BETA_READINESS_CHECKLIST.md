# LockBox Paid Users Readiness Checklist

Use this before charging any customer.

## Ready To Charge Gate

You are ready for paid beta only when this full chain works:

- [ ] Admin App -> Server -> Go Agent -> Policy Applied -> Event Visible

And these are true:

- [ ] All four features work.
- [ ] Agent does not crash.
- [ ] Events and audit logs work.
- [ ] Password reset works.
- [ ] Wrong keys are rejected.
- [ ] Disabled devices are rejected.
- [ ] Setup guide exists.
- [ ] Known limitations are documented.
- [ ] Support contact is ready.

Minimum paid flow:

```text
Login -> Add Device -> Install Agent -> Device Online -> Apply Policy -> See Logs
```

## 1. Product Chain Checklist

- [ ] Admin App opens successfully.
- [ ] Server runs online.
- [ ] Database stores data correctly.
- [ ] Go Agent runs on Windows.
- [ ] Admin can login.
- [ ] Admin can add device.
- [ ] Agent config is generated.
- [ ] Agent connects to server.
- [ ] Device shows `ONLINE`.
- [ ] Admin can update policy.
- [ ] Agent receives policy.
- [ ] Agent applies policy.
- [ ] Events return to Admin App.
- [ ] Audit logs are created.

## 2. Admin App Checklist

- [ ] Login screen.
- [ ] Forgot password screen.
- [ ] Reset password screen.
- [ ] Dashboard screen.
- [ ] Device list screen.
- [ ] Add device screen.
- [ ] Device detail screen.
- [ ] Policy editor screen.
- [ ] Events screen.
- [ ] Audit logs screen.
- [ ] Settings screen.
- [ ] Logout button.
- [ ] Server URL setting.
- [ ] Copy agent config button.
- [ ] Server offline error message.
- [ ] Wrong login error message.
- [ ] Expired token handling.
- [ ] Empty state for no devices.
- [ ] Empty state for no events.

## 3. Server Checklist

- [ ] Express server starts without error.
- [ ] Environment variables work.
- [ ] Database migration works.
- [ ] Seed admin user works.
- [ ] Password hashing works.
- [ ] JWT login works.
- [ ] Password reset works.
- [ ] Agent authentication works.
- [ ] Role middleware works.
- [ ] Input validation works.
- [ ] Rate limiting works for login/reset.
- [ ] Error handler works.
- [ ] Health check endpoint works.
- [ ] Audit logging works.

Required APIs:

- [ ] `POST /api/auth/login`
- [ ] `POST /api/auth/logout`
- [ ] `POST /api/auth/forgot-password`
- [ ] `POST /api/auth/reset-password`
- [ ] `GET /api/auth/me`
- [ ] `GET /api/dashboard/stats`
- [ ] `GET /api/devices`
- [ ] `POST /api/devices`
- [ ] `GET /api/devices/:id`
- [ ] `GET /api/devices/:id/policy`
- [ ] `PUT /api/devices/:id/policy`
- [ ] `POST /api/devices/:id/disable`
- [ ] `POST /api/devices/:id/enable`
- [ ] `GET /api/events`
- [ ] `GET /api/audit`
- [ ] `GET /api/agent/policy`
- [ ] `POST /api/agent/heartbeat`
- [ ] `POST /api/agent/events`

## 4. Database Checklist

Required tables:

- [ ] `companies`
- [ ] `users`
- [ ] `password_reset_tokens`
- [ ] `devices`
- [ ] `policies`
- [ ] `device_policy_assignments`
- [ ] `events`
- [ ] `audit_logs`
- [ ] `enrollment_codes`

Important data rules:

- [ ] Passwords stored as hashes only.
- [ ] Password reset tokens stored as hashes only.
- [ ] Agent keys are unique.
- [ ] Agent keys are not exposed after setup unless necessary.
- [ ] Policy version increments on every update.
- [ ] Events store metadata only.
- [ ] Audit logs record admin changes.
- [ ] Device has `last_seen_at` field.
- [ ] Device has `last_policy_version_applied` field.
- [ ] Company has device limit field.

## 5. Go Agent Checklist

- [ ] `config.json` loader works.
- [ ] API client works.
- [ ] Heartbeat sender works.
- [ ] Policy fetcher works.
- [ ] Policy version comparison works.
- [ ] USB engine works.
- [ ] Website/hosts engine works.
- [ ] Clipboard engine works.
- [ ] File monitoring engine works.
- [ ] Local offline event queue works.
- [ ] Admin permission check works.
- [ ] Diagnostic logs work.
- [ ] Agent does not expose agent key in logs.
- [ ] Agent does not crash if server is offline.
- [ ] Agent does not crash if one feature fails.
- [ ] Agent continues after permission denied.
- [ ] Agent handles wrong policy format.
- [ ] Agent handles missing monitor path.
- [ ] Agent handles wrong agent key.
- [ ] Agent handles disabled device response.

Should-have for paid beta:

- [ ] Windows Service support.
- [ ] `install-service.ps1`.
- [ ] `uninstall-service.ps1`.
- [ ] `run-agent-admin.ps1`.
- [ ] Auto-start after reboot.

## 6. USB Control Checklist

- [ ] USB `ALLOW` works.
- [ ] USB `BLOCK` works.
- [ ] Registry changes correctly.
- [ ] `BLOCK` sets `USBSTOR Start = 4`.
- [ ] `ALLOW` sets `USBSTOR Start = 3`.
- [ ] Permission failure is logged.
- [ ] `USB_POLICY_APPLIED` event appears.
- [ ] `USB_POLICY_FAILED` event appears when needed.
- [ ] Agent does not crash if USB control fails.
- [ ] Known limitation documented: may require USB reinsert/restart.

## 7. Website Control Checklist

- [ ] Website blocklist works.
- [ ] Website unblock works.
- [ ] Hosts file is modified safely.
- [ ] Only LockBox section is changed.
- [ ] Existing hosts file content is preserved.
- [ ] `# LOCKBOX_START` is used.
- [ ] `# LOCKBOX_END` is used.
- [ ] Duplicate domains are removed.
- [ ] `www.domain` entry is handled correctly.
- [ ] `www.www.domain` is not created.
- [ ] DNS flush runs after update.
- [ ] Invalid domains are rejected or normalized.
- [ ] `WEB_POLICY_APPLIED` event appears.
- [ ] `WEB_POLICY_FAILED` event appears when needed.
- [ ] Agent does not crash if hosts file update fails.

## 8. Clipboard Control Checklist

- [ ] Clipboard `ALLOW` works.
- [ ] Clipboard `BLOCK` works.
- [ ] Clipboard clears when blocked.
- [ ] Clipboard blocker stops when allowed.
- [ ] Duplicate blocker loops are not created.
- [ ] Clipboard content is never stored.
- [ ] Clipboard content is never sent to server.
- [ ] `CLIPBOARD_BLOCK_ENABLED` event appears.
- [ ] `CLIPBOARD_BLOCK_DISABLED` event appears.
- [ ] `CLIPBOARD_POLICY_FAILED` event appears when needed.

## 9. File Monitoring Checklist

- [ ] File monitoring can be enabled.
- [ ] File monitoring can be disabled.
- [ ] Monitor path can be changed.
- [ ] File create event works.
- [ ] File modify event works.
- [ ] File rename event works.
- [ ] File delete event works.
- [ ] Missing path is handled.
- [ ] Permission denied path is handled.
- [ ] Large event volume does not crash agent.
- [ ] Duplicate watchers are not created.
- [ ] File contents are never uploaded.
- [ ] Only metadata is sent.
- [ ] `FILE_CREATED` event appears.
- [ ] `FILE_MODIFIED` event appears.
- [ ] `FILE_RENAMED` event appears.
- [ ] `FILE_DELETED` event appears.
- [ ] `FILE_MONITOR_FAILED` event appears when needed.

Allowed metadata:

- [ ] File path.
- [ ] File name.
- [ ] Operation.
- [ ] Timestamp.
- [ ] Device ID.

Forbidden:

- [ ] File content.
- [ ] Private document text.
- [ ] Password text.
- [ ] Screenshots.

## 10. Event Logs Checklist

Required event types:

- [ ] `USB_POLICY_APPLIED`
- [ ] `USB_POLICY_FAILED`
- [ ] `WEB_POLICY_APPLIED`
- [ ] `WEB_POLICY_FAILED`
- [ ] `CLIPBOARD_BLOCK_ENABLED`
- [ ] `CLIPBOARD_BLOCK_DISABLED`
- [ ] `CLIPBOARD_POLICY_FAILED`
- [ ] `FILE_MONITOR_STARTED`
- [ ] `FILE_MONITOR_STOPPED`
- [ ] `FILE_CREATED`
- [ ] `FILE_MODIFIED`
- [ ] `FILE_RENAMED`
- [ ] `FILE_DELETED`
- [ ] `FILE_MONITOR_FAILED`
- [ ] `AGENT_STARTED`
- [ ] `AGENT_PERMISSION_WARNING`
- [ ] `AGENT_HEARTBEAT_FAILED`
- [ ] `AGENT_POLICY_FETCH_FAILED`
- [ ] `AGENT_EVENT_FLUSH_FAILED`
- [ ] `POLICY_APPLIED`
- [ ] `POLICY_APPLY_FAILED`
- [ ] `POLICY_INVALID`

Event log must show:

- [ ] Time.
- [ ] Device.
- [ ] Category.
- [ ] Event type.
- [ ] Severity.
- [ ] Message.
- [ ] Metadata.

## 11. Audit Logs Checklist

Audit these admin actions:

- [ ] Admin login.
- [ ] Password reset.
- [ ] Device created.
- [ ] Device disabled.
- [ ] Device enabled.
- [ ] Device removed.
- [ ] Policy changed.
- [ ] USB mode changed.
- [ ] Website list changed.
- [ ] Clipboard mode changed.
- [ ] File monitoring changed.
- [ ] User created.
- [ ] User role changed.
- [ ] User disabled.

Audit log must show:

- [ ] Time.
- [ ] Actor.
- [ ] Action.
- [ ] Target type.
- [ ] Target ID.
- [ ] Metadata.

## 12. Security Checklist

- [ ] Passwords are hashed.
- [ ] JWT secret comes from `.env`.
- [ ] No hardcoded secrets.
- [ ] Agent keys are random.
- [ ] Agent keys are unique.
- [ ] Agent key is never printed in logs.
- [ ] Wrong agent key is rejected.
- [ ] Disabled device cannot fetch policy.
- [ ] Password reset token is hashed.
- [ ] Password reset token expires.
- [ ] Password reset token is one-time use.
- [ ] Login rate limit exists.
- [ ] Password reset rate limit exists.
- [ ] Input validation exists.
- [ ] SQL injection protection exists.
- [ ] Role checks exist.
- [ ] Audit logs exist for admin changes.
- [ ] Server errors do not expose sensitive stack traces.

Must not collect:

- [ ] Passwords.
- [ ] Keystrokes.
- [ ] Screenshots.
- [ ] Webcam data.
- [ ] Microphone data.
- [ ] Clipboard text.
- [ ] File contents.
- [ ] Browser history.

## 13. Paid Account / Plan Checklist

- [ ] Company account exists.
- [ ] Owner/admin account exists.
- [ ] Company status field exists.
- [ ] Device limit field exists.
- [ ] Manual plan field exists.
- [ ] Trial/beta status exists.
- [ ] Device creation checks device limit.
- [ ] Disabled company cannot create new devices.
- [ ] Admin can see current plan/device limit.

Simple fields:

- [ ] `company.plan`
- [ ] `company.status`
- [ ] `company.device_limit`

## 14. Error Handling Checklist

Server errors:

- [ ] Return `success:false`.
- [ ] Return readable error message.
- [ ] Do not crash server.
- [ ] Do not leak stack traces in production.

Agent errors:

- [ ] Queue failure event.
- [ ] Continue running.
- [ ] Retry later if server offline.
- [ ] Keep current policy if new policy cannot be fetched.

Admin app errors:

- [ ] Server offline message.
- [ ] Login failed message.
- [ ] Invalid policy message.
- [ ] Device not found message.
- [ ] Agent not connected message.
- [ ] Save failed message.

## 15. Offline / Reconnect Checklist

- [ ] Agent keeps running when server is offline.
- [ ] Current policy remains active.
- [ ] Events are saved locally.
- [ ] `events.jsonl` or local queue works.
- [ ] Events upload after reconnect.
- [ ] Queue clears only after successful upload.
- [ ] No duplicate uploads after reconnect.
- [ ] Agent heartbeat resumes.
- [ ] Admin sees latest events after reconnect.

## 16. Install / Setup Checklist

Minimum files for paid beta:

- [ ] LockBox Admin App EXE.
- [ ] LockBox Agent EXE.
- [ ] `config.example.json`.
- [ ] `README-INSTALL.txt`.
- [ ] `run-agent-admin.ps1`.
- [ ] `install-service.ps1`.
- [ ] `uninstall-service.ps1`.

Setup flow:

- [ ] Install/open Admin App.
- [ ] Login.
- [ ] Add Device.
- [ ] Copy generated config.
- [ ] Place `config.json` beside agent.
- [ ] Run agent as Administrator.
- [ ] Device becomes `ONLINE`.
- [ ] Apply test policy.
- [ ] Confirm events.

## 17. Documentation Checklist

- [ ] Installation Guide.
- [ ] Admin User Guide.
- [ ] Agent Setup Guide.
- [ ] Local Testing Guide.
- [ ] Troubleshooting Guide.
- [ ] Known Limitations.
- [ ] Employee Notice Template.
- [ ] Privacy/Data Collection Explanation.
- [ ] Safe Reset Guide.
- [ ] Uninstall Guide.

Known limitations must include:

- [ ] USB control may require USB reinsert/restart.
- [ ] Website blocking uses hosts file in beta.
- [ ] Clipboard blocking clears clipboard repeatedly.
- [ ] File monitoring collects metadata only.
- [ ] Agent needs admin permission for USB/website control.

## 18. Support Checklist

- [ ] Support email ready.
- [ ] WhatsApp/contact number ready.
- [ ] Issue tracking sheet ready.
- [ ] Customer/device list ready.
- [ ] Bug status list ready.
- [ ] Emergency restore steps ready.

Emergency restore steps:

- [ ] How to allow USB again.
- [ ] How to remove LockBox hosts section.
- [ ] How to stop clipboard blocker.
- [ ] How to stop file monitoring.
- [ ] How to uninstall agent.
- [ ] How to reset admin password.

## 19. Final Paid Beta Test Checklist

Do not charge before this passes.

- [ ] Login works.
- [ ] Password reset works.
- [ ] Add device works.
- [ ] Agent connects.
- [ ] Device becomes `ONLINE`.
- [ ] USB `BLOCK` works.
- [ ] USB `ALLOW` works.
- [ ] Website block works.
- [ ] Website unblock works.
- [ ] Clipboard `BLOCK` works.
- [ ] Clipboard `ALLOW` works.
- [ ] File create event works.
- [ ] File modify event works.
- [ ] File rename event works.
- [ ] File delete event works.
- [ ] Events appear in Admin App.
- [ ] Audit logs appear.
- [ ] Server offline does not crash agent.
- [ ] Wrong agent key is rejected.
- [ ] Disabled device is rejected.
- [ ] Safe reset policy restores normal state.

Safe reset policy:

- [ ] USB = `ALLOW`.
- [ ] Clipboard = `ALLOW`.
- [ ] Blocked websites = `[]`.
- [ ] File monitoring = `OFF`.
- [ ] Monitor paths = `[]`.

## 20. Should-Have After First Paid Users

- [ ] Better installer UI.
- [ ] Tray/status app.
- [ ] Auto-start agent on boot.
- [ ] CSV export.
- [ ] Search/filter devices.
- [ ] Search/filter events.
- [ ] Policy history.
- [ ] Policy rollback.
- [ ] Device groups.
- [ ] MFA/2FA.
- [ ] Email notifications.
- [ ] Health dashboard.
- [ ] Better website blocking later.
- [ ] USB whitelist later.
- [ ] Auto-update later.
