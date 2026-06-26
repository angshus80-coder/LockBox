# LockBox Testing Guide

## Test 1: Device Creation

1. Login as admin.
2. Add device.
3. Copy generated config to `agent/config.json`.
4. Run agent.

Expected:

- Device status becomes `ONLINE`.

## Test 2: USB Control

Run the agent as Administrator first:

```powershell
cd G:\LockBox\agent
.\run-agent-admin.bat
```

1. Set USB Mode = `BLOCK`.
2. Wait for agent poll.

Expected:

- Registry `USBSTOR Start` becomes `4`.
- Event `USB_POLICY_APPLIED` appears.

3. Set USB Mode = `ALLOW`.

Expected:

- Registry `USBSTOR Start` becomes `3`.

## Test 3: Website Block

Run the agent as Administrator first:

```powershell
cd G:\LockBox\agent
.\run-agent-admin.bat
```

1. Add `facebook.com` and `youtube.com` to blocked websites.
2. Wait for agent poll.

Expected:

- Hosts file includes the LockBox section.
- Browser cannot open those domains normally.
- Event `WEB_POLICY_APPLIED` appears.

If you see `WEB_POLICY_FAILED` with `Access is denied`, the agent is not running as Administrator.

## Test 4: Clipboard Block

1. Set Clipboard Mode = `BLOCK`.
2. Copy text and try to paste.

Expected:

- Clipboard becomes empty.
- Event `CLIPBOARD_BLOCK_ENABLED` appears.

3. Set Clipboard Mode = `ALLOW`.

Expected:

- Clipboard works again.

## Test 5: File Monitoring

1. Create `C:\LockBoxTest`.
2. Add path in policy.
3. Enable file monitoring.
4. Create, edit, rename, and delete files.

Expected:

- `FILE_CREATED`, `FILE_MODIFIED`, `FILE_RENAMED`, and `FILE_DELETED` events appear.
