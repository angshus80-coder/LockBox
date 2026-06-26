# Security Policy

## Supported Status

LockBox is currently a developer-preview MVP. Security reports are welcome, but
the project should not be treated as production-hardened SaaS until the items in
[docs/ENTERPRISE_PUBLISHING_COMPLETE_CHECKLIST.md](/G:/LockBox/docs/ENTERPRISE_PUBLISHING_COMPLETE_CHECKLIST.md) are complete.

## Reporting a Vulnerability

Please do not open a public issue for vulnerabilities.

Send a private report to the project maintainer with:

- affected component: server, dashboard, agent, installer, docs, or CI
- reproduction steps
- expected impact
- logs, screenshots, or proof-of-concept details where safe to share
- suggested fix, if available

## Scope

High-priority reports include:

- tenant isolation bypass
- authentication or session bypass
- registration-token abuse
- agent credential disclosure
- remote code execution
- sensitive data exposure
- unsafe endpoint enforcement behavior

## Safety Boundary

LockBox is for authorized device administration only. Reports or feature requests
that enable stealth, keylogging, credential theft, covert capture, or unauthorized
deployment are out of scope and will not be accepted.
