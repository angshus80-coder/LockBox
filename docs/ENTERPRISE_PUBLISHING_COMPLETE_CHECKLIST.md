# LockBox Enterprise Publishing Complete Checklist

Date: 2026-05-14

Use this checklist before publishing LockBox as enterprise-level software. LockBox should not be marketed as fully enterprise-ready until every required gate below is implemented, tested, documented, and operational.

## 1. Product Readiness

- Final product name, logo, and public positioning.
- Clear category: lawful endpoint control for company-owned or explicitly authorized Windows devices.
- Public website or enterprise sales page.
- Stable demo environment.
- Written demo script.
- Pricing model.
- Pilot onboarding process.
- Customer success process.
- Clear product boundary statement.
- Public statement that LockBox does not include stealth installation, keylogging, screenshots, webcam/microphone capture, password capture, clipboard content upload, file content upload, or browser history collection.

## 2. Core Product Readiness

- Admin app opens reliably.
- Server runs behind HTTPS.
- Agent installs on Windows.
- Agent runs as a Windows service.
- Agent starts after reboot.
- Device enrollment works without manual JSON editing.
- Device becomes `ONLINE`.
- Policy updates reach the agent.
- Agent applies policy.
- Events return to the admin app.
- Audit logs are created.
- Safe reset policy works:
  - USB = `ALLOW`
  - Clipboard = `ALLOW`
  - Blocked websites = `[]`
  - File monitoring = `OFF`
  - Monitor paths = `[]`

## 3. Paid Beta Validation Gate

- Run `scripts\Invoke-PaidBetaAdminValidation.ps1` from Administrator PowerShell.
- Confirm all critical checks are `PASS`.
- Verify USB block and allow.
- Verify website block and unblock through the Windows hosts file.
- Verify clipboard block and allow.
- Verify file create, modify, rename, and delete events.
- Verify wrong agent key returns `401`.
- Verify disabled device returns `403`.
- Verify Windows service install.
- Reboot the validation device.
- Verify the agent service starts after reboot.
- Verify the device returns `ONLINE` after reboot.
- Run `scripts\Confirm-LockBoxRebootAutostart.ps1`.
- Run `scripts\Test-PublishingReadiness.ps1`.
- Rebuild `dist\LockBox-Paid-Beta.zip` only after readiness passes.

## 4. Trial And Payment Readiness

- 14-day trial starts automatically for each company.
- First admin setup requires email, phone, company name, and strong password.
- Trial expiry blocks protected admin APIs with `402 Payment Required`.
- Expired trial blocks device creation and policy updates.
- Expired trial returns safe reset policy to agents.
- Billing status endpoint is available.
- Payment confirmation webhook is protected by `BILLING_WEBHOOK_SECRET`.
- Payment webhook reactivates paid accounts.
- Payment provider integration is connected.
- Email verification is implemented.
- SMS/phone verification is implemented.
- Payment customer identity is stored.
- Duplicate trial abuse prevention is documented.

## 5. Security Readiness

- Strong production `JWT_SECRET`.
- HTTPS-only production server.
- No default admin credentials in production.
- First-run admin setup or secure seeded admin.
- Passwords are hashed only.
- Password reset tokens are hashed only.
- Password reset tokens expire.
- Password reset tokens are one-time use.
- Login rate limiting.
- Password reset rate limiting.
- Agent keys are random and unique.
- Agent keys are not logged.
- Wrong agent keys are rejected.
- Disabled devices are rejected.
- Role checks protect admin APIs.
- Production errors do not expose stack traces.
- Input validation exists on public, admin, and agent APIs.
- SQL injection protection is verified.
- Secrets are stored outside source code.
- Backup credentials and recovery secrets are stored securely.

## 6. Enterprise Identity And Access

- Multiple admins per organization.
- Owner, Admin, Helpdesk, and Auditor roles.
- Role-based access control enforcement.
- Admin invitation flow.
- Admin disable/remove flow.
- Password reset flow.
- Session management.
- Logout-all-sessions support.
- MFA/2FA.
- Optional SSO support through OIDC or SAML.
- Audit logs for every admin action.

## 7. Multi-Tenant SaaS Readiness

- Organizations/companies table.
- Every customer-owned row has `organization_id` or `company_id`.
- Tenant-scoped middleware.
- Tenant isolation tests.
- Admin from one organization cannot see another organization’s devices, events, policies, users, billing state, or audit logs.
- Organization settings page.
- Organization status values: active, suspended, trial, paid.
- Device limits per plan.
- Billing/license state per organization.
- Tenant-safe exports and reports.

## 8. Fleet Management

- Device search.
- Device filters.
- Device tags.
- Device groups.
- Sites/offices.
- Departments.
- Employee/device assignment.
- Bulk device actions.
- Bulk policy assignment.
- Device health dashboard.
- Offline device list.
- Agent version inventory.
- Device enrollment status tracking.
- Device offboarding workflow.

## 9. Policy Management

- Policy templates.
- Organization default policy.
- Group policy.
- Site/department policy.
- Per-device override.
- Effective policy preview.
- Policy publish flow.
- Affected-device preview before publish.
- Policy version history.
- Policy rollback.
- Policy acknowledgement from agent.
- Alert when policy is not applied.
- Safe reset policy button.
- Approval workflow for high-risk policy changes.

## 10. Agent Lifecycle

- Professional Windows installer.
- Signed agent executable.
- Signed installer.
- Agent runs as Windows service.
- Service install script.
- Service uninstall script.
- Reboot/autostart verification.
- Secure enrollment token flow.
- Agent credential rotation.
- Agent credential revocation.
- Agent version reporting.
- Agent diagnostics bundle.
- Agent offline event queue guard.
- Retry/backoff logic.
- Local last-applied policy cache.
- Clear uninstall/offboarding process.
- Update strategy or auto-update plan.

## 11. Data And Database

- Production database moved from SQLite to PostgreSQL.
- Migration tooling.
- Backup process.
- Restore process.
- Tested restore drill.
- Retention-friendly indexes.
- Event pagination.
- Audit pagination.
- Device pagination.
- Data retention settings.
- Customer data deletion process.
- Export logs.
- Database monitoring.
- Tenant isolation verified at the database/query layer.

## 12. Observability And Operations

- Production logs.
- Error monitoring.
- Health endpoint.
- Readiness endpoint.
- Metrics.
- Uptime monitoring.
- Alerting for server downtime.
- Alerting for failed policy application.
- Alerting for agent offline threshold.
- Alerting for high event volume.
- Process manager or container runtime.
- Deployment rollback process.
- Disaster recovery guide.
- Incident response process.
- On-call/support escalation process.

## 13. Reporting And Exports

- Device inventory report.
- Offline devices report.
- Policy compliance report.
- Events export.
- Audit log export.
- Admin activity report.
- CSV export.
- JSON export.
- Export permission checks.
- Audit log entry for every export.
- Date/device/category filters.
- Report retention rules.

## 14. Legal And Compliance

- Terms of service.
- Enterprise license agreement.
- Privacy policy.
- Acceptable use policy.
- Data processing agreement for business customers.
- Employee/device notice template.
- Consent/authorization template.
- Customer admin responsibility statement.
- Data retention policy.
- Security disclosure policy.
- Support/SLA policy.
- Uninstall/offboarding policy.
- Prohibited-use language.
- Legal review before public enterprise sale.

## 15. Support Readiness

- Support email.
- Support phone or WhatsApp/contact channel.
- Issue tracker.
- Customer/device list.
- Bug status list.
- Emergency restore steps.
- Troubleshooting guide.
- Escalation process.
- Support hours.
- Severity levels.
- Response time targets.
- Internal runbooks.
- Customer onboarding checklist.
- Customer offboarding checklist.

## 16. Packaging And Release

- Versioned release artifacts.
- `LockBox-Paid-Beta.zip` rebuilt after validation.
- Package includes:
  - server
  - admin app
  - agent EXE
  - install service script
  - uninstall service script
  - setup scripts
  - validation scripts
  - install guide
  - troubleshooting guide
  - privacy/employee notice
  - trial/payment guide
  - publishing status document
- Package excludes:
  - local databases
  - test data
  - local `node_modules` unless intentionally bundled
  - secrets
  - development config
  - failed readiness certificate
- Release notes.
- Known limitations.
- Upgrade instructions.
- Rollback instructions.
- Version compatibility notes.

## 17. Infrastructure

- Production HTTPS domain.
- VPS/cloud deployment or managed hosting.
- Nginx/reverse proxy or managed load balancer.
- Node.js runtime pinned.
- PostgreSQL production database.
- Automated backups.
- Secret management.
- Firewall rules.
- Monitoring.
- Log retention.
- CI/CD pipeline.
- Separate environments:
  - development
  - staging
  - production
- Deployment runbook.
- Rollback runbook.

## 18. Sales And Customer Launch

- Enterprise sales deck.
- Product one-pager.
- Demo script.
- Pilot agreement.
- Pricing sheet.
- Customer onboarding checklist.
- Customer success checklist.
- Security FAQ.
- Admin guide.
- Agent deployment guide.
- Procurement-ready company documents.
- Case study/testimonial plan after pilots.
- Support and SLA summary.

## 19. Final Enterprise Go/No-Go Gate

Do not publish LockBox as enterprise-ready until all are true:

- Full admin validation passes.
- Reboot/autostart validation passes.
- Hosted HTTPS deployment works.
- No default credentials exist in production.
- 14-day trial/payment gate works.
- Payment activation works.
- Support contacts are ready.
- Issue tracker is ready.
- Legal docs are drafted and reviewed.
- Privacy/employee notice is ready.
- Production backup is tested.
- Agent package is signed, or beta signing limitations are clearly disclosed.
- Tenant isolation is implemented and tested.
- RBAC is implemented and tested.
- PostgreSQL production deployment is ready.
- Monitoring is active.
- Rollback process is documented and tested.
- Customer onboarding process is documented.

## Current Status Summary

LockBox is close to a controlled paid beta, but it is not yet full enterprise-level publishing-ready. The remaining high-priority enterprise gaps are Administrator validation, hosted HTTPS deployment, support readiness, PostgreSQL production database, multi-tenant isolation, full RBAC, signed installer, observability, legal review, and production operations.
