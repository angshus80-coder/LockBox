# LockBox Paid Beta Manual Test Results

Date: 2026-05-03

Environment:

- Workspace: `G:\LockBox`
- Test server: temporary local API on `http://127.0.0.1:3132`
- Test database: temporary SQLite database, removed after test
- Agent: freshly built Go Windows executable
- Shell elevation: not Administrator

## Result Summary

The non-admin end-to-end product chain passed:

- Admin login/JWT.
- `GET /api/auth/me`.
- Device creation.
- Agent config generation.
- Policy update.
- Agent connects to server.
- Agent stays running with server online.
- Clipboard `BLOCK`.
- Clipboard `ALLOW` after safe reset.
- File create/modify/rename/delete events.
- Events visible through Admin Events API.
- Audit logs visible through Audit API.
- Agent survives server offline.
- Wrong agent key rejected with `401`.
- Disabled device rejected with `403`.

The Administrator-only checks were blocked in this shell:

- USB registry `BLOCK` / `ALLOW`.
- Hosts-file website block/unblock.
- Windows service install/autostart after reboot.

These must still be run from an Administrator PowerShell window before charging a customer.

## Passed Checks

- [x] Agent EXE build.
- [x] Database migration and seed.
- [x] Server starts and health check.
- [x] Admin login/JWT.
- [x] `GET /api/auth/me`.
- [x] Add device and config generation.
- [x] Policy update.
- [x] Agent stays running.
- [x] Clipboard `BLOCK`.
- [x] Clipboard `ALLOW` / safe reset.
- [x] Event `AGENT_STARTED`.
- [x] Event `AGENT_PERMISSION_WARNING`.
- [x] Event `USB_POLICY_FAILED`.
- [x] Event `WEB_POLICY_FAILED`.
- [x] Event `CLIPBOARD_BLOCK_ENABLED`.
- [x] Event `CLIPBOARD_BLOCK_DISABLED`.
- [x] Event `FILE_MONITOR_STARTED`.
- [x] Event `FILE_CREATED`.
- [x] Event `FILE_MODIFIED`.
- [x] Event `FILE_RENAMED`.
- [x] Event `FILE_DELETED`.
- [x] Event `POLICY_APPLY_FAILED`.
- [x] Agent survives server offline.
- [x] Wrong agent key rejected.
- [x] Disabled device rejected.
- [x] Audit `ADMIN_LOGIN`.
- [x] Audit `DEVICE_CREATED`.
- [x] Audit `POLICY_UPDATED`.
- [x] Audit `DEVICE_DISABLED`.
- [x] Audit `DEVICE_ENABLED`.

## Blocked Checks

- [ ] USB registry `BLOCK` / `ALLOW`: blocked because the shell was not Administrator.
- [ ] Hosts block/unblock: blocked because the shell was not Administrator.
- [ ] Windows service install/autostart: blocked because service install and reboot verification require Administrator rights.

## Required Admin-Rights Follow-Up

Run from an Administrator PowerShell window:

1. Start server and admin app.
2. Add a test device.
3. Install or run the agent as Administrator.
4. Set USB to `BLOCK` and verify `HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR Start = 4`.
5. Set USB to `ALLOW` and verify `USBSTOR Start = 3`.
6. Add a test website and verify the hosts file contains only the LockBox section.
7. Remove the website and verify the LockBox section is removed or emptied without changing other hosts content.
8. Run `install-service.ps1`.
9. Reboot.
10. Verify `LockBoxAgent` starts automatically and device returns `ONLINE`.
11. Apply safe reset policy:

```text
USB = ALLOW
Clipboard = ALLOW
Blocked websites = []
File monitoring = OFF
Monitor paths = []
```

