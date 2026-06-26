# LockBox Client Test Guide

This package is for testing LockBox locally on a Windows device.

## What to Click

1. Double-click `Start-LockBox-Demo.bat`.
2. Wait for the LockBox Admin window to open.
3. Login with:

```text
Server URL: http://localhost:3000
Email: admin@lockbox.local
Password: admin123
```

## Test Agent Controls

To test USB blocking and website blocking, the agent must run as Administrator.

1. Double-click `Start-Agent-Admin.bat`.
2. Approve the Windows UAC prompt.
3. Keep the blue PowerShell window open.

## In the LockBox Admin App

1. Go to `Add Device`.
2. Create a device named `Client Test PC`.
3. Copy the generated employee setup instructions.
4. Open this file:

```text
agent\LockBox-Employee-Setup.bat
```

5. Paste the Server URL and setup token.
6. Click `Activate Device`.
7. Click `Start Agent as Admin`.
8. Approve the Windows UAC prompt.
9. Go to `Devices`.
10. The device should show `ONLINE`.

If the setup token expires or is lost, click `Token` on the device row in the admin app to generate a new one.

## Feature Tests

### Website Blocking

In `Edit Policy`, add:

```text
facebook.com
```

Save policy and wait up to 30 seconds.

Expected:

- Events shows `WEB_POLICY_APPLIED`.
- `facebook.com` stops opening normally after browser restart or DNS flush.

### USB Control

Set USB mode to `BLOCK`, save policy, wait up to 30 seconds.

Expected:

- Events shows `USB_POLICY_APPLIED`.

Set USB mode back to `ALLOW` after testing.

### Clipboard Control

Set Clipboard mode to `BLOCK`, save policy, then copy and paste test text.

Expected:

- Pasted content is empty.
- Events shows `CLIPBOARD_BLOCK_ENABLED`.

### File Monitoring

Create this folder:

```text
C:\LockBoxTest
```

Enable File Monitoring and set monitor path:

```text
C:\LockBoxTest
```

Create, edit, rename, and delete files in that folder.

Expected:

- Events shows `FILE_CREATED`, `FILE_MODIFIED`, `FILE_RENAMED`, and `FILE_DELETED`.

## Stop LockBox

Close the LockBox Admin window and close any PowerShell windows opened by the package.

## Important

LockBox is for company-owned or explicitly authorized devices only. The agent is visible and does not run in stealth mode.
