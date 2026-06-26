# LockBox GUI Token Enrollment Guide

## Purpose

This guide describes the simple business-friendly enrollment flow for customers who do not have technical knowledge.

The admin generates a device setup token. The employee opens a setup screen, pastes the token, and clicks Activate Device. LockBox writes the agent configuration automatically.

## Roles

Admin:

- Creates devices.
- Generates employee setup tokens.
- Sends the token and server URL to employees.
- Monitors devices and edits policies.

Employee:

- Opens the LockBox employee setup app.
- Pastes the setup token.
- Clicks Activate Device.
- Starts the LockBox Agent when instructed.

Server:

- Stores devices and policies.
- Issues one-time enrollment tokens.
- Exchanges a valid token for agent configuration.
- Receives heartbeat and events from enrolled devices.

Agent:

- Runs visibly on the employee device.
- Polls the server for policy.
- Applies policy and sends events.

## Admin Workflow

1. Open LockBox Admin.
2. Set the server URL, for example:

```text
https://your-lockbox-domain.com
```

3. Login as admin.
4. Go to `Add Device`.
5. Enter a friendly device name:

```text
Finance Laptop 01
```

6. Click `Create Device`.
7. Copy the generated employee setup instructions.
8. Send the employee:

- Server URL.
- Employee setup token.
- The LockBox employee setup package.

The token is one-time use and expires after 7 days.

## Employee Workflow

1. Open:

```text
LockBox-Employee-Setup.bat
```

2. Paste the Server URL from the admin.
3. Paste the Employee Setup Token from the admin.
4. Click `Activate Device`.
5. When activation succeeds, click `Start Agent as Admin`.
6. Approve the Windows UAC prompt.
7. Keep the LockBox Agent running.

After this, the admin should see the device become online in the Devices screen.

## Existing Device Token Regeneration

If the token expires or the employee loses it:

1. Admin opens `Devices`.
2. Admin clicks `Token` on the device row.
3. LockBox copies a fresh setup token and instructions.
4. Admin sends the new instructions to the employee.

## Policy Control After Enrollment

After the employee device is enrolled:

- Admin can open `Devices`.
- Admin can click `Edit Policy`.
- Admin can configure:
  - USB mode.
  - Clipboard mode.
  - Blocked websites.
  - Allowed websites.
  - File monitoring.
  - Monitor paths.
- Agent receives changes on its next poll.
- Admin can review results in `Events`.

## Remote Testing

For remote employee devices:

- Host the server on HTTPS.
- Admin app and employee setup app must use the same public server URL.
- Employee devices do not need port forwarding.
- Agent connects outward to the LockBox server.

## Safety Requirements

Use this only on company-owned or clearly authorized devices.

LockBox must remain visible to the employee. It must not be used for stealth monitoring, keylogging, screenshots, webcam or microphone access, clipboard content collection, or file content upload.

