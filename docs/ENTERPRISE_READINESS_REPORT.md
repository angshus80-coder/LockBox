# LockBox Enterprise Readiness Report

Date: 2026-05-02

## Executive Summary

LockBox is currently a working MVP for lawful endpoint control on authorized Windows devices. It includes:

- An Electron admin console for login, dashboard, device management, policy editing, event review, audit logs, and settings.
- A Node.js/Express API server with JWT admin authentication, SQLite persistence, device enrollment, per-device policy, events, audit logging, and agent endpoints.
- A visible Go Windows agent that polls the server, applies policy, sends heartbeat data, queues events offline, and reports control outcomes.
- Demo packaging and documentation for local, LAN, and worldwide deployment.

The MVP is functional for one organization, one main admin role, and per-device policy management. It is not yet enterprise-grade for multi-tenant SaaS, large fleets, multiple admin teams, fine-grained RBAC, policy groups, centralized identity, high availability, compliance reporting, or hardened endpoint security.

To reach enterprise level, the project needs a major second phase around tenancy, identity, authorization, fleet-scale policy management, secure agent lifecycle, production database, observability, deployment automation, compliance controls, and operational support.

## Current System Design

### Components

The system has three main runtime roles:

- Admin app: Electron desktop application in `admin-app/`.
- Server: Express API in `server/`.
- Agent: Go Windows endpoint agent in `agent/`.

The current flow is:

1. Admin opens the Electron app and points it at a server URL.
2. Admin logs in using email/password.
3. Admin creates a device in the UI.
4. Server creates a device ID, agent key, default policy, and generated agent config.
5. Admin copies config into the Windows agent's `config.json`.
6. Agent polls the server using `X-Device-Id` and `X-Agent-Key`.
7. Agent sends heartbeat data, fetches policy, applies controls, and uploads queued events.
8. Admin monitors device status, events, policy state, and audit logs from the Electron app.

### Remote Control Model

LockBox uses outbound polling, not inbound remote control. This is the correct foundation for remote business use because employee devices do not need open inbound ports.

Remote operation works like this:

- Server is hosted on a reachable domain, for example `https://lockbox.company.com`.
- Admin app connects to the same domain.
- Agents connect outward to the server every configured interval.
- Admin policy changes are stored on the server.
- Agents fetch the latest policy on their next poll and apply it locally.
- Offline agents retain local behavior and queue events until the server is reachable again.

This is suitable for worldwide deployment, but enterprise use should add stronger transport security, agent identity rotation, command delivery guarantees, device grouping, and real operational monitoring.

## What Has Been Completed

### Admin Console

Completed:

- Electron desktop app with local server URL configuration.
- Login, forgot password, and reset password screens.
- Dashboard with device and event counters.
- Devices list with view, edit policy, events, and delete actions.
- Add Device screen with generated agent config and copy action.
- Device detail screen with inventory, current policy, and recent events.
- Policy editor for USB, clipboard, website lists, and file monitoring.
- Events screen with device/category/type filtering and CSV/JSON export.
- Audit logs screen.
- Settings screen.
- Recent UI/UX redesign into a more polished admin-console style.

Current limitations:

- No user-management UI.
- No organization/team selection.
- No role administration.
- No bulk policy actions.
- No device groups, departments, offices, tags, or ownership model.
- No live notifications or alerting.
- No pagination beyond server-side limits.
- No advanced search, saved filters, or compliance reports.

### Backend API

Completed:

- Express server with Helmet, CORS, JSON parsing, cookie parsing, logging, and health endpoint.
- JWT authentication for admin APIs.
- Role middleware exists and protects create/update/delete operations for `ADMIN`.
- Device CRUD basics.
- Per-device policy fetch and update.
- Agent policy, heartbeat, and event upload APIs.
- Event listing with filters.
- Dashboard stats.
- Audit log listing.
- Password reset token hashing and expiration.

Current limitations:

- Only one role is practically used: `ADMIN`.
- No APIs for creating or managing admins.
- No organization or tenant scoping.
- No refresh tokens, session management, MFA, SSO, or password policy administration.
- No rate limiting or brute-force protection.
- No API versioning.
- No OpenAPI contract.
- No automated integration test suite.
- Agent auth uses static per-device shared keys.
- Agent events are trusted with limited validation.
- No background jobs for cleanup, retention, alerting, or reporting.

### Database

Completed:

- SQLite schema with tables:
  - `users`
  - `devices`
  - `policies`
  - `events`
  - `audit_logs`
  - `password_reset_tokens`
- JSON string storage for policy arrays:
  - blocked websites
  - allowed websites
  - monitor paths
- Indexes for event and audit lookup.
- Password reset tokens stored as SHA-256 hashes.

Current limitations:

- SQLite is suitable for MVP and demo, not enterprise fleet scale.
- No tenant or organization tables.
- No admin membership, teams, permissions, or scoped access.
- No policy templates or policy groups.
- No device tags, sites, departments, employee ownership, or assignment history.
- No policy history table beyond audit metadata.
- No event retention, archival, partitioning, or analytics model.
- No migrations beyond initial schema.
- No backup/restore strategy in code.

### Windows Agent

Completed:

- Visible console agent.
- Loads `config.json`.
- Checks administrator privilege.
- Sends warning event when not elevated.
- Sends heartbeat with hostname, OS, and agent version.
- Fetches and applies policies.
- Queues events locally in `events.jsonl` when offline.
- Flushes queued events to server.
- Applies four controls:
  - USB storage allow/block through `USBSTOR`.
  - Website blocking through the LockBox section in the Windows hosts file.
  - Clipboard blocking by clearing clipboard without uploading content.
  - File monitoring through filesystem events, reporting metadata only.

Current limitations:

- No signed installer or service installation.
- No automatic startup service.
- No tamper resistance.
- No secure config storage.
- No key rotation.
- No certificate pinning or mTLS.
- No agent self-update.
- No uninstall workflow.
- No local policy cache file beyond in-memory last applied version behavior.
- No command acknowledgement model beyond events.
- No deep EDR-style telemetry, which is acceptable for the stated lawful MVP scope.

### Packaging And Documentation

Completed:

- Root README.
- Product, API, database, agent, deployment, and testing specs.
- Client demo packaging scripts.
- Plain-English client test guide.
- Start scripts for demo and elevated agent run.

Current limitations:

- No production installer.
- No code signing.
- No release channels.
- No automatic update pipeline.
- No CI/CD.
- No cloud infrastructure templates.
- No SOC/compliance documentation.

## Business Logic: How Admins Control And Monitor Devices

### Current Admin Control Flow

An admin can manage multiple devices today in a basic way:

1. Log into the admin app.
2. Create one device per employee or office machine.
3. Copy each generated agent config to the correct Windows device.
4. Run the agent on each device.
5. Use the Devices screen to see device status, hostname, OS, agent version, and last seen time.
6. Use Edit Policy on a device to change:
   - USB mode: `ALLOW` or `BLOCK`.
   - Clipboard mode: `ALLOW` or `BLOCK`.
   - Blocked websites.
   - Allowed websites.
   - File monitoring enabled/disabled.
   - File monitor paths.
7. Wait for agent polling to pick up the new policy.
8. Review Events and Audit Logs for policy results and admin changes.

### Current Monitoring Flow

Monitoring is event-based and metadata-only:

- Heartbeat updates status and inventory fields.
- Policy application results appear as events.
- USB, website, clipboard, and file monitoring events appear in the Events table.
- File monitoring reports path and operation metadata, not file contents.
- Clipboard blocking does not collect clipboard contents.
- Audit logs track admin policy and device deletion actions.

### Multiple Employees Or Office Devices

The current system supports many devices technically because every device has its own row, agent key, policy row, events, and heartbeat data.

However, management is still per-device. There is no fleet-level grouping, bulk editing, policy inheritance, department scoping, or office hierarchy. For enterprise use, the system should add:

- Organizations.
- Sites or offices.
- Departments.
- Device groups.
- Device tags.
- Employee assignment.
- Policy templates.
- Policy inheritance and override rules.
- Bulk policy rollout.
- Rollback and staged deployment.

## Multiple Business Admins

### Current State

The database supports multiple users in the `users` table, and JWT tokens include a `role`. The role middleware checks for `ADMIN`.

But the product currently lacks:

- Admin creation UI.
- Admin invitation flow.
- Admin management APIs.
- Multiple roles beyond the simple `ADMIN` string.
- Organization scoping.
- Per-admin permissions.
- Team-level ownership.
- Approval workflows.

So multiple business admins are possible at the database/authentication level if users are inserted manually, but not yet productized.

### Enterprise Approach

To support multiple business admins managing multiple devices, add:

- `organizations` table.
- `organization_memberships` table.
- `roles` and `permissions` model.
- Admin invitation and onboarding.
- MFA and SSO.
- Scoped access controls.
- Audit logs that include organization, actor, IP, user agent, and before/after metadata.

Suggested enterprise roles:

- Owner: manages billing, organization settings, all admins, all devices.
- Super Admin: manages all devices, policies, users, and reports.
- Security Admin: manages policies and responds to alerts.
- Helpdesk Admin: views devices and performs limited actions.
- Auditor: read-only access to events, audit logs, and reports.
- Site Admin: manages devices for assigned office/site.
- Employee/User: optional portal role for consent, status, and support info.
- Agent: machine identity, not a human user.

## Enterprise System Architecture Target

### Recommended Architecture

For enterprise readiness:

- Admin frontend:
  - Keep Electron if desktop app is required.
  - Also consider a web admin portal for easier enterprise rollout.
- API gateway:
  - HTTPS-only.
  - Rate limiting.
  - Request logging.
  - Versioned APIs.
- Backend:
  - Modular service layer.
  - Strong validation.
  - Background workers.
  - Policy compiler.
  - Event ingestion pipeline.
- Database:
  - PostgreSQL for primary relational data.
  - Partitioned event tables or analytics store for large telemetry.
  - Redis or queue system for jobs and alerting.
- Agent:
  - Signed Windows service.
  - Secure enrollment.
  - Key rotation.
  - Local policy cache.
  - Tamper-aware health events.
- Observability:
  - Metrics, logs, traces, error tracking.
  - Admin activity dashboards.
  - Agent fleet health dashboards.

### Enterprise Data Model Additions

Add tables or equivalent models for:

- Organizations and tenants.
- Admin users and organization memberships.
- Roles, permissions, and role assignments.
- Sites/offices.
- Departments.
- Employees or device assignees.
- Device groups and tags.
- Policy templates.
- Policy assignments.
- Policy versions and policy history.
- Agent enrollment tokens.
- Agent key rotation history.
- Alerts and incidents.
- Event retention policies.
- Reports and exports.
- Integration settings.

### Policy Model Upgrade

Current policy is one policy row per device. Enterprise policy should support:

- Global default policy.
- Organization policy.
- Site policy.
- Department policy.
- Device group policy.
- Per-device override.
- Policy priority and conflict resolution.
- Staged rollouts.
- Rollback to previous version.
- Approval workflow for high-risk changes.

The agent should receive a compiled policy with:

- Final effective settings.
- Source policy version IDs.
- Expiration or validity window.
- Policy signature or integrity proof.
- Required acknowledgement behavior.

## API And Security Gaps To Close

High-priority gaps:

- Replace default credentials and require first-run admin setup.
- Enforce strong production secrets.
- Add rate limiting to login and agent endpoints.
- Add MFA and SSO/SAML/OIDC support.
- Add refresh token/session management.
- Add RBAC and tenant scoping to every query.
- Validate all request bodies with schemas.
- Add OpenAPI documentation.
- Add audit trails for login, failed login, export, create device, delete device, policy before/after changes, admin changes.
- Hash or encrypt agent keys at rest.
- Add agent key rotation and revocation.
- Require HTTPS in production.
- Consider mTLS or signed agent requests for higher assurance.
- Add event size limits, event type allowlists, and ingestion validation.

Medium-priority gaps:

- Pagination and cursor APIs.
- Search and sort APIs.
- Bulk operations.
- Export governance.
- Retention and deletion policies.
- Alerts and notifications.
- Webhook integrations.

## Database And Scalability Gaps

SQLite is fine for local MVP but should be replaced for enterprise.

Recommended path:

1. Move to PostgreSQL.
2. Add tenant IDs to all tenant-owned tables.
3. Add foreign keys and indexes around organization, device, group, policy, and event queries.
4. Add event retention and partitioning.
5. Add backup, restore, and migration procedures.
6. Add query performance tests for large fleets.

For very high event volume, consider:

- PostgreSQL partitioning for initial enterprise scale.
- Separate analytics/event store later.
- Queue-based ingestion for agent events.

## Deployment And Remote Operations

Current remote deployment is documented as:

- Host server on VPS.
- Put Nginx in front.
- Enable HTTPS.
- Point admin app and agents to the domain.
- Agents poll outward.

Enterprise deployment should add:

- Infrastructure as code.
- CI/CD pipeline.
- Managed database.
- Secrets manager.
- Centralized logs.
- Metrics and uptime monitoring.
- Backup automation.
- Blue/green or rolling deployments.
- Disaster recovery plan.
- Regional deployment strategy if needed.

## Compliance And Legal Considerations

The current product has a strong safety boundary:

- Visible agent.
- Authorized devices only.
- No stealth mode.
- No keylogging.
- No screenshots.
- No webcam/microphone access.
- No clipboard content collection.
- No file content upload.

For enterprise, add:

- Employee consent and policy disclosure screens.
- Admin terms and acceptable use controls.
- Data retention configuration.
- Data export logs.
- Privacy impact assessment documentation.
- Compliance report generation.
- Tamper-evident audit logs.
- Customer-specific data residency controls if SaaS.

## Testing Status And Needed Test Strategy

Completed verification:

- Admin JavaScript syntax checks passed.
- Server JavaScript syntax checks passed.
- Agent `go test ./...` passed compile checks.
- API smoke test verified login, device creation, policy update, agent policy fetch, heartbeat, event upload, filtering, dashboard stats, and audit reads.
- Electron launch smoke test passed.

Needed for enterprise:

- Unit tests for services and policy normalization.
- Integration tests for all API routes.
- UI automation tests for admin workflows.
- Agent unit tests for hosts-file section building, queueing, policy application decisions, and file monitoring.
- Windows admin integration tests for USB and hosts-file changes.
- Load tests for events ingestion and dashboard queries.
- Security tests for auth, authorization, tenant isolation, and input validation.
- Upgrade/migration tests.

## Roadmap To Enterprise Level

### Phase 1: Harden The MVP

- Replace default admin setup with first-run setup.
- Add request validation and error consistency.
- Add rate limiting.
- Add fuller audit logs.
- Add automated tests.
- Add pagination to devices/events/audit.
- Hash/encrypt agent keys at rest.
- Improve agent local policy cache and command acknowledgements.
- Add production build scripts and code signing plan.

### Phase 2: Multi-Admin And Fleet Management

- Add admin user management.
- Add roles and permissions.
- Add device groups, tags, offices, and departments.
- Add policy templates and bulk assignment.
- Add policy history and rollback.
- Add search, filters, and reports.
- Add alerting for failures and high-risk events.

### Phase 3: Multi-Tenant Enterprise Platform

- Add organizations and tenant scoping.
- Move from SQLite to PostgreSQL.
- Add SSO/OIDC/SAML and MFA.
- Add org-level RBAC.
- Add managed cloud deployment model.
- Add observability and support tooling.
- Add retention, compliance, and export controls.

### Phase 4: Enterprise Agent Lifecycle

- Create signed Windows installer.
- Run agent as managed Windows service.
- Add secure enrollment tokens.
- Add key rotation and revocation.
- Add self-update mechanism.
- Add tamper-aware health reporting.
- Add enterprise uninstall/recovery workflow.

## Conclusion

LockBox is a credible MVP foundation for authorized Windows endpoint control. The core admin-server-agent loop is present and working: admins can enroll devices, edit per-device policies, agents can poll remotely, apply controls, report heartbeat data, and upload events for monitoring.

The main path to enterprise level is not adding more surveillance features. It is building enterprise management infrastructure around the current lawful control model: multi-tenant identity, RBAC, device grouping, policy inheritance, secure agent lifecycle, production database, auditing, reporting, observability, and deployment operations.

