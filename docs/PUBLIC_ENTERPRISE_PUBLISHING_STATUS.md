# LockBox Public And Enterprise Publishing Status

Date: 2026-05-14

## Current Release Status

LockBox can be packaged for a controlled hosted paid beta, but it must not be treated as public/enterprise complete until publishing readiness passes.

The required gate is:

```text
Login -> Add Device -> Install Agent -> Device Online -> Apply Policy -> See Logs
```

## Required Public Paid Beta Gate

Run these in order:

1. Deploy the server behind HTTPS with production environment variables.
2. Run database migration and either seed with real admin credentials or create the first admin through `/api/auth/setup/first-admin`.
3. Run `scripts\Invoke-PaidBetaAdminValidation.ps1` from Administrator PowerShell with `-InstallService`.
4. Reboot the Windows validation device.
5. Run `scripts\Confirm-LockBoxRebootAutostart.ps1`.
6. Set `LOCKBOX_SUPPORT_EMAIL`, `LOCKBOX_SUPPORT_PHONE`, and `LOCKBOX_ISSUE_TRACKER_PATH`.
7. Run `scripts\Test-PublishingReadiness.ps1`.
8. Rebuild `dist\LockBox-Paid-Beta.zip`.

Every readiness item must be `PASS` before charging a customer.

## Enterprise Status

The product is not full enterprise SaaS yet. Enterprise publishing still requires multi-tenant isolation, PostgreSQL production deployment, advanced RBAC, fleet policy management, signed installer, observability, reporting, compliance workflows, CI/CD, and production operations.
