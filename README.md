# LockBox Go Node

LockBox is a lawful endpoint-control MVP for company-owned or explicitly authorized Windows devices. It has an Electron admin app, an Express/SQLite API server, and a visible Go Windows agent.

LockBox only implements four controls in this MVP: USB storage control, website block/unblock through the Windows hosts file, clipboard blocking without collecting clipboard content, and file activity monitoring without reading or uploading file contents.

## Legal and Safety Notice

Use LockBox only on devices your organization owns or where employees have clearly authorized management. The MVP does not include stealth installation, keylogging, screenshots, webcam or microphone access, password collection, browser history collection, clipboard content collection, or file content upload.

## Paid Beta Gate

Before charging customers, use `docs/PAID_BETA_READINESS_CHECKLIST.md` as the required go/no-go checklist. The paid beta must prove the full flow: Login -> Add Device -> Install Agent -> Device Online -> Apply Policy -> See Logs.

Use `docs/PAID_BETA_TESTING_GUIDE.md` for the exact test procedure, including the Administrator-only USB, hosts-file, Windows service, reboot, and safe-reset checks.

## Tech Stack

- Admin app: Electron, HTML, CSS, JavaScript
- Server: Node.js 24 LTS, Express, SQLite, JWT
- Agent: Go 1.26.x for Windows 10/11

## Run the Server

```powershell
cd server
copy .env.example .env
npm install
npm run migrate
npm run seed
npm run dev
```

Default login:

- Email: `admin@lockbox.local`
- Password: `admin123`

For paid/customer deployments, set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and a strong `JWT_SECRET` in `server/.env` before seeding. Never use the development password for a customer.

For hosted paid beta deployments, you can skip seeding the default admin and create the first admin through:

```text
GET /api/auth/setup/status
POST /api/auth/setup/first-admin
```

The first-admin endpoint only works while the user table is empty.

LockBox starts every new company on a 14-day trial. The first admin setup requires an email and phone number, and the server stores them on the company billing record. After the trial expires, protected admin APIs return `402 Payment Required` until payment is recorded by the billing/subscription system.

Payment activation is server-side only. Set `BILLING_WEBHOOK_SECRET`, then have your payment system call:

```text
POST /api/billing/webhook/payment-confirmed
X-LockBox-Billing-Secret: <secret>
```

with `companyId`, `billingEmail`, `billingPhone`, and optional `paidUntil`.

## Run the Admin App

```powershell
cd admin-app
npm install
npm run start
```

Set the server URL to `http://localhost:3000`, then log in.

## Create a Device

Open the admin app, go to Add Device, enter a device name, and create it. Copy the generated employee setup token instructions.

On the managed Windows device, run:

```text
agent\LockBox-Employee-Setup.bat
```

Paste the server URL and setup token, then click Activate Device. LockBox writes `agent/config.json` automatically.

## Run the Agent

```powershell
cd agent
go mod tidy
go run ./cmd/lockbox-agent
```

For full USB and hosts-file control, run the terminal as Administrator.

Build a Windows executable:

```powershell
go build -o lockbox-agent.exe ./cmd/lockbox-agent
```

Install the agent as an auto-starting Windows service from an Administrator PowerShell window:

```powershell
cd agent
.\install-service.ps1
```

## Test the Four Features

- USB: set USB Mode to `BLOCK` or `ALLOW` and verify `USBSTOR Start` changes.
- Website blocking: add domains like `facebook.com` and verify the LockBox hosts section appears.
- Clipboard: set Clipboard Mode to `BLOCK` and pasted text should become empty.
- File monitoring: add a folder like `C:\LockBoxTest`, enable monitoring, and create/edit/rename/delete files.

## Worldwide Deployment

Admins use the Electron app pointed at `https://your-domain.com`. Agents connect outward to that same API URL and poll every 30 seconds. The boss/admin never connects directly to employee devices. Offline agents keep the latest local policy and queue events until internet access returns.

## Client Demo Package

To prepare a simple Windows demo package for a non-technical client:

```powershell
.\Build-Client-Demo-Package.bat
```

This creates:

```text
dist\LockBox-Client-Demo.zip
```

Send that zip to the client. They extract it and double-click:

```text
Start-LockBox-Demo.bat
```

For endpoint controls that need Windows Administrator rights, they double-click:

```text
Start-Agent-Admin.bat
```

The package includes a plain-English `README_CLIENT_TEST.md`.
