# LockBox Enterprise Completion Plan

Date: 2026-05-02

## Purpose

This document converts `ENTERPRISE_READINESS_REPORT.md` into an actionable plan for turning LockBox from a working MVP into a sellable enterprise business product.

The goal is to reach a version that can be confidently sold to businesses for lawful control and monitoring of authorized Windows devices, with professional admin management, secure agent enrollment, multi-device fleet policy, reliable remote operation, auditability, and production deployment.

This plan is written as a working roadmap for continued implementation with Codex.

## Product Positioning

LockBox should be positioned as a lawful endpoint control and policy enforcement platform for company-owned or explicitly authorized Windows devices.

Core product promise:

- Admins can enroll office or employee Windows devices.
- Admins can remotely apply endpoint policies without direct inbound access to employee machines.
- Agents visibly run on managed devices and poll outward to the LockBox server.
- Businesses can monitor device health, policy application, and security/control events.
- LockBox does not implement stealth surveillance, keylogging, screenshots, webcam/microphone capture, clipboard content collection, or file content upload.

This positioning is important for trust, legal safety, and sales.

## Sellable Enterprise Target

LockBox becomes enterprise-sellable when it supports:

- Multiple business customers or organizations.
- Multiple admins per organization.
- Role-based access control.
- Secure device enrollment.
- Device groups, sites, departments, and tags.
- Policy templates and bulk policy assignment.
- Reliable agent polling, policy acknowledgement, and event upload.
- Production database and deployment model.
- Audit logs, reports, retention settings, and export governance.
- Signed installer or professional deployment package.
- Clear documentation for admins, IT teams, and customers.
- Basic support, backup, upgrade, and recovery workflows.

## Current Foundation

Already completed:

- Electron admin app.
- Express API server.
- SQLite MVP database.
- Go Windows agent.
- Login and password reset foundation.
- Device enrollment.
- Per-device policy editing.
- USB allow/block.
- Website blocking through hosts file.
- Clipboard blocking without content upload.
- File activity monitoring without content upload.
- Heartbeat and online/offline status.
- Agent event queue.
- Events and audit screens.
- Demo packaging.
- Local, LAN, and remote deployment documentation.

This is enough for demos and controlled pilot testing, but not enough for full enterprise sale.

## Enterprise Architecture Target

### Runtime Architecture

Target architecture:

```text
Admin Users
   |
   | HTTPS
   v
Admin Console / Web Portal
   |
   | HTTPS + JWT/session
   v
API Server
   |
   | relational queries / jobs / event ingestion
   v
PostgreSQL + Job Queue + Object/Report Storage
   ^
   |
   | HTTPS outbound polling
   |
Windows Agents on Authorized Devices
```

The agent should continue using outbound communication. This avoids inbound firewall complexity and supports remote employees and branch offices.

### Deployment Architecture

Minimum sellable deployment:

- HTTPS domain.
- API server behind Nginx or managed load balancer.
- PostgreSQL database.
- Encrypted secrets.
- Backups.
- Process manager or container runtime.
- Central logs.
- Error monitoring.
- Release versioning.

Later SaaS deployment:

- Multi-tenant API.
- Managed PostgreSQL.
- Queue worker.
- Object storage for reports/exports.
- Infrastructure as code.
- CI/CD.
- Regional deployment if needed.

## Enterprise Roles

### Human Roles

Owner:

- Manages organization settings.
- Manages billing or license.
- Manages all admins and devices.
- Can delete organization data subject to policy.

Super Admin:

- Full security and device control inside one organization.
- Can create admins, groups, policies, and assignments.

Security Admin:

- Creates and edits policies.
- Reviews high-risk events.
- Responds to control failures.

Helpdesk Admin:

- Views devices.
- Helps enroll devices.
- Can restart enrollment or view agent status.
- Cannot edit high-risk policies unless granted.

Site Admin:

- Manages devices only for assigned office/site.

Auditor:

- Read-only access to events, audit logs, exports, and reports.

Employee/User:

- Optional future role.
- Can see that a device is managed and view disclosure/consent information.

### Machine Roles

Agent:

- A machine identity, not a human role.
- Authenticates using secure enrollment credentials.
- Fetches compiled policy.
- Sends heartbeat and events.
- Receives no admin UI privileges.

## Core Enterprise Data Model

Move from the current single-tenant SQLite schema to PostgreSQL with tenant-aware tables.

Required tables:

- `organizations`
- `users`
- `organization_memberships`
- `roles`
- `permissions`
- `role_assignments`
- `sites`
- `departments`
- `employees`
- `devices`
- `device_groups`
- `device_group_members`
- `device_tags`
- `policies`
- `policy_versions`
- `policy_assignments`
- `compiled_device_policies`
- `agent_enrollment_tokens`
- `agent_credentials`
- `agent_key_rotations`
- `events`
- `audit_logs`
- `alerts`
- `reports`
- `retention_policies`
- `exports`
- `integration_settings`

Every organization-owned row must include `organization_id`.

Every API query must enforce tenant scope based on the authenticated user's organization membership.

## Policy Model

### Current Model

Current LockBox uses one policy row per device.

This works for small demos, but does not scale for offices with many employees.

### Enterprise Model

Enterprise policy should support:

- Organization default policy.
- Site policy.
- Department policy.
- Device group policy.
- Per-device override.
- Policy templates.
- Policy version history.
- Policy assignment priority.
- Policy preview before publish.
- Policy rollback.
- Staged rollout.
- Approval workflow for risky changes.

### Effective Policy Compilation

The server should compile one final policy per device.

Compiled policy includes:

- `deviceId`
- `organizationId`
- `compiledPolicyVersion`
- `sourcePolicyVersionIds`
- `usb.mode`
- `web.blockedWebsites`
- `web.allowedWebsites`
- `clipboard.mode`
- `fileMonitoring.enabled`
- `fileMonitoring.paths`
- `validFrom`
- `generatedAt`
- optional `signature`

The agent should only apply compiled policies.

### Policy Conflict Rules

Recommended default precedence:

1. Per-device override.
2. Device group policy.
3. Department policy.
4. Site policy.
5. Organization default policy.

If multiple groups apply, use explicit policy priority. If priorities match, fail closed by requiring admin resolution before publishing.

## Remote Control And Monitoring Logic

Remote control should remain polling-based:

1. Admin changes policy in the admin console.
2. API validates permissions and policy body.
3. API saves a new policy version.
4. Policy compiler calculates effective policies for affected devices.
5. Agent polls `/api/agent/policy`.
6. Agent sees a newer compiled policy version.
7. Agent applies local controls.
8. Agent queues policy application result events.
9. Agent flushes events to server.
10. Admin views status, events, and alerts.

For faster enterprise response, add:

- Configurable poll interval.
- Immediate "check now" command queued for the agent.
- Policy acknowledgement IDs.
- Alert when a policy is not acknowledged within expected time.

Avoid requiring inbound connections to employee devices.

## Enterprise Implementation Phases

## Phase 1: Harden The Current MVP

Goal: Make the current single-tenant product reliable, safer, and more professional.

Backend:

- Add request body validation using schemas.
- Add consistent API error shape.
- Add rate limiting for auth and agent endpoints.
- Add pagination to devices, events, and audit logs.
- Add API tests for auth, devices, policies, events, dashboard, and audit.
- Add richer audit logs for login, failed login, export, device creation, policy before/after values, and device deletion.
- Enforce production secret checks.
- Add first-run admin setup instead of relying on default credentials.

Database:

- Add migrations for improved audit metadata.
- Add `created_by`, `updated_by`, and `deleted_at` where appropriate.
- Add soft-delete for devices.
- Add retention-friendly event indexes.

Admin app:

- Add pagination UI.
- Add better loading, empty, and error states.
- Add first-run setup screen.
- Add confirmation screens for risky policy edits.
- Add export audit notice.

Agent:

- Store last applied policy on disk.
- Include policy acknowledgement event with policy version.
- Add event queue size guard.
- Add retry backoff.
- Improve logs for support.

Acceptance criteria:

- All existing MVP flows still work.
- API integration tests pass.
- UI works with empty and populated data.
- New admin setup does not ship default credentials.
- Events and audit logs are paginated.
- Agent can restart and remember last applied policy version.

## Phase 2: Multi-Admin And RBAC

Goal: Allow a real company to have multiple admins with controlled permissions.

Backend:

- Add admin user management APIs.
- Add invitations.
- Add organization membership table.
- Add role and permission checks.
- Scope all admin APIs through membership.
- Add audit logs for admin invite, role change, disable user, password reset, and login.

Admin app:

- Add Admins screen.
- Add invite admin flow.
- Add role assignment UI.
- Add current-user profile view.
- Add read-only handling for Auditor and Helpdesk roles.

Security:

- Add MFA foundation.
- Add session list and logout-all.
- Add password policy settings.

Acceptance criteria:

- Owner can invite another admin.
- Super Admin can manage devices and policies.
- Auditor can view but cannot edit.
- Helpdesk can view/enroll but cannot change high-risk policies unless permitted.
- All restricted actions return `403`.
- Audit logs show every admin management action.

## Phase 3: Fleet Management

Goal: Make LockBox usable for dozens, hundreds, or thousands of devices.

Backend:

- Add sites/offices.
- Add departments.
- Add device groups and tags.
- Add employee/device assignment.
- Add bulk device actions.
- Add search and filtering.

Admin app:

- Add Devices filters for status, site, department, group, tag, OS, and last seen.
- Add bulk selection.
- Add group management UI.
- Add device assignment UI.
- Add fleet health dashboard.

Policy:

- Add policy templates.
- Add policy assignment to groups/sites/departments.
- Add effective policy preview.
- Add policy publish flow.
- Add rollback.

Acceptance criteria:

- Admin can create a policy template once and apply it to a group.
- Admin can assign devices to a site, department, and group.
- Policy changes apply to all matching devices.
- Admin can preview affected devices before publishing.
- Admin can rollback to a prior policy version.

## Phase 4: PostgreSQL And Multi-Tenant Platform

Goal: Prepare LockBox for SaaS or multiple business customers.

Backend:

- Replace SQLite with PostgreSQL.
- Add organization IDs to tenant-owned tables.
- Add tenant-scoped middleware.
- Add migration tooling.
- Add seed/setup workflow for production.
- Add query indexes for fleet scale.

Operations:

- Add backup/restore process.
- Add environment-specific config.
- Add production logging.
- Add health/readiness endpoints.
- Add metrics.

Acceptance criteria:

- Two organizations can exist in the same database.
- Admin from one organization cannot see another organization's devices, events, policies, or audit logs.
- Tenant isolation tests pass.
- PostgreSQL migrations run cleanly from empty database.
- Backup and restore process is documented and tested.

## Phase 5: Enterprise Agent Lifecycle

Goal: Make the Windows agent professional enough for customer deployment.

Agent:

- Convert agent into a Windows service.
- Add signed installer.
- Add secure enrollment token flow.
- Store credentials securely using Windows-protected storage where practical.
- Add key rotation and revocation.
- Add self-update or managed update path.
- Add uninstall flow.
- Add tamper-aware health events.
- Add local support diagnostics bundle.

Server:

- Add enrollment-token APIs.
- Add device approval workflow.
- Add agent credential rotation APIs.
- Add agent version inventory and update status.

Admin app:

- Add enrollment package download.
- Add pending devices screen.
- Add agent health panel.
- Add rotate credentials action.
- Add revoke/uninstall guidance.

Acceptance criteria:

- Admin can generate an enrollment package for a site/group.
- Device can enroll without manually editing JSON.
- Agent runs after reboot.
- Agent credentials can be rotated.
- Revoked agent can no longer access policy.
- Admin can see agent version and health.

## Phase 6: Alerts, Reports, And Compliance

Goal: Make LockBox useful for business reporting and security operations.

Alerts:

- Policy apply failed.
- Agent offline beyond threshold.
- USB blocked event.
- Website policy failed.
- File monitor path missing.
- Agent not running as administrator.
- Event volume anomaly.

Reports:

- Device inventory report.
- Policy compliance report.
- Offline devices report.
- Admin activity report.
- Events export by date, device, category, and site.

Compliance:

- Retention settings.
- Tamper-evident audit trail.
- Export logs.
- Privacy/legal disclosure templates.
- Customer data deletion workflow.

Acceptance criteria:

- Admin can configure alert thresholds.
- Alerts appear in dashboard and can be marked resolved.
- Reports export to CSV/JSON.
- Audit log records every export.
- Retention policy can be configured per organization.

## Phase 7: Production Deployment And Sales Readiness

Goal: Package LockBox so it can be sold, deployed, supported, and upgraded.

Engineering:

- CI/CD pipeline.
- Automated tests on every change.
- Release versioning.
- Build artifacts for server, admin app, and agent.
- Code signing for Windows agent and installer.
- Crash/error reporting.

Infrastructure:

- HTTPS-only deployment.
- Managed PostgreSQL.
- Backups.
- Secrets manager.
- Monitoring and alerts.
- Disaster recovery guide.

Business:

- Pricing model.
- License terms.
- Privacy policy.
- Admin guide.
- Deployment guide.
- Support guide.
- Demo script.
- Sales one-pager.
- Pilot onboarding checklist.

Acceptance criteria:

- Fresh customer deployment can be completed from docs.
- Admin and agent installers are versioned.
- Rollback process exists.
- Support can diagnose common customer issues.
- Customer-facing legal and privacy docs are ready for review.

## Recommended Build Order With Codex

Work in this order:

1. Stabilize current MVP and add tests.
2. Add first-run setup and remove default credential dependency.
3. Add pagination and validation.
4. Add multi-admin user management.
5. Add RBAC.
6. Add device groups, sites, departments, and tags.
7. Add policy templates and policy assignment.
8. Add PostgreSQL and tenant scoping.
9. Add secure agent enrollment and Windows service installer.
10. Add reporting, alerts, and retention.
11. Add production deployment automation.
12. Prepare sales, support, and compliance documentation.

Each step should include:

- Database migration.
- API implementation.
- Admin UI changes.
- Agent changes if needed.
- Automated tests.
- Manual verification checklist.
- Documentation update.

## Minimum Sellable Version

The first sellable business version does not need every enterprise feature. It should include:

- HTTPS server deployment.
- First-run setup.
- Multiple admins.
- Role-based permissions for Owner, Admin, Helpdesk, and Auditor.
- Device groups and tags.
- Policy templates and bulk assignment.
- Signed or professionally packaged agent.
- Agent runs after reboot.
- Events, audit logs, dashboard, and exports.
- Production database.
- Backups.
- Basic reports.
- Customer deployment guide.
- Admin user guide.
- Support troubleshooting guide.

This version can be sold as a controlled pilot or small-business endpoint control product.

## Full Enterprise Version

The full enterprise version should add:

- Multi-tenant SaaS.
- SSO/SAML/OIDC.
- MFA.
- Advanced RBAC.
- Sites, departments, and policy inheritance.
- Staged rollout and rollback.
- Alerting and incident workflow.
- Data retention and compliance reporting.
- Agent key rotation and tamper-aware health.
- CI/CD and high-availability infrastructure.
- Enterprise support model.

## Sales And Business Readiness Checklist

Before selling:

- Product name, logo, and positioning are finalized.
- Website or landing page exists.
- Demo environment is stable.
- Demo script is written.
- Pricing model is defined.
- License agreement is drafted.
- Privacy policy is drafted.
- Acceptable-use policy is drafted.
- Admin guide is complete.
- Agent deployment guide is complete.
- Support contact/process is defined.
- Backup and restore process is tested.
- Security boundaries are clearly documented.
- Pilot customer onboarding checklist is ready.

## Customer Pilot Plan

Recommended pilot structure:

1. Select 5 to 20 authorized Windows devices.
2. Deploy server with HTTPS.
3. Create customer admins.
4. Enroll devices.
5. Apply conservative policies first:
   - Monitor-only file activity.
   - Allow USB initially.
   - Test website blocking on non-critical domains.
   - Test clipboard blocking on selected device only.
6. Review events and audit logs for one week.
7. Adjust policies.
8. Expand to more devices.
9. Collect customer feedback.
10. Convert pilot to paid contract.

## Legal And Ethical Product Boundaries

LockBox should continue to avoid:

- Stealth installation.
- Keylogging.
- Screen capture.
- Webcam or microphone capture.
- Password collection.
- Clipboard content upload.
- File content upload.
- Browser history collection.

Every sale should require:

- Business authorization.
- Clear employee/device owner disclosure.
- Written agreement about acceptable use.
- Defined data retention.
- Support for uninstalling or offboarding devices.

## Working Agreement For Future Implementation

When continuing with Codex, each implementation cycle should follow this pattern:

1. Pick one phase or feature slice.
2. Inspect current code and database impact.
3. Produce a small implementation plan.
4. Implement backend, database, UI, and agent changes as needed.
5. Add tests.
6. Run verification.
7. Update documentation.
8. Summarize what is now enterprise-complete and what remains.

Avoid building too many enterprise features at once. The safest route is incremental hardening with working software after every slice.

## Immediate Next Recommended Task

Start with Phase 1:

- Add backend request validation.
- Add API pagination.
- Add first-run admin setup.
- Add integration tests for the current API.
- Add stronger audit records.

This gives LockBox a much safer foundation before adding multi-admin and multi-tenant business logic.

