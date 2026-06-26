# LockBox Paid Beta Testing Guide

Use this guide before charging any customer.

## Pass Rule

LockBox is paid-beta ready only when this chain passes:

```text
Admin App -> Server -> Go Agent -> Policy Applied -> Event Visible
```

Minimum customer flow:

```text
Login -> Add Device -> Install Agent -> Device Online -> Apply Policy -> See Logs
```

## 1. Test Environment

Use a real Windows 10/11 test device.

Required:

- Administrator PowerShell.
- LockBox server running locally or on HTTPS.
- LockBox admin app available.
- Built `agent\lockbox-agent.exe`.
- `agent\install-service.ps1`.
- `agent\uninstall-service.ps1`.
- `scripts\Invoke-PaidBetaAdminValidation.ps1`.

Recommended test folder:

```text
C:\LockBoxTest
```

## 2. Non-Admin Smoke Tests

Run these from `G:\LockBox`.

### Server Syntax Check

```powershell
cd server
node -c src\app.js
node -c src\services\devices.service.js
node -c src\services\events.service.js
node -c src\routes\auth.routes.js
node -c src\routes\devices.routes.js
```

Expected:

- No syntax errors.

### Agent Build/Test

```powershell
cd agent
go test ./...
go build -o lockbox-agent.exe ./cmd/lockbox-agent
```

Expected:

- Go packages compile.
- `lockbox-agent.exe` is created.

### Paid Beta Package Build

```powershell
cd G:\LockBox
.\Build-Paid-Beta-Package.bat
```

Expected:

```text
dist\LockBox-Paid-Beta.zip
```

## 3. Server Setup Test

In `server\.env`, set:

```text
NODE_ENV=production
PORT=3000
DATABASE_PATH=./data/lockbox.sqlite
JWT_SECRET=<strong random secret>
APP_BASE_URL=http://127.0.0.1:3000
SEED_ADMIN_EMAIL=admin@lockbox.local
SEED_ADMIN_PASSWORD=<strong temporary password>
```

Run:

```powershell
cd server
npm install
npm run migrate
npm run seed
npm run start
```

Expected:

- Server starts.
- `GET http://127.0.0.1:3000/health` returns `ok`.
- Admin user can log in.

## 4. Admin App Test

Run:

```powershell
cd admin-app
npm install
npm run start
```

Check:

- [ ] Login screen opens.
- [ ] Server URL can be set.
- [ ] Wrong login shows readable error.
- [ ] Correct login works.
- [ ] Dashboard loads.
- [ ] Device list loads.
- [ ] Add Device screen works.
- [ ] Generated setup/config can be copied.
- [ ] Device detail screen opens.
- [ ] Policy editor opens.
- [ ] Events screen opens.
- [ ] Audit logs screen opens.
- [ ] Settings screen opens.
- [ ] Logout works.

## 5. Elevated Windows Validation

Run this from **Administrator PowerShell**:

```powershell
cd G:\LockBox
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\Invoke-PaidBetaAdminValidation.ps1 -ServerUrl "http://127.0.0.1:3000" -AdminEmail "admin@lockbox.local" -AdminPassword "<your-admin-password>" -AgentExePath ".\agent\lockbox-agent.exe" -InstallService
```

Expected:

- Device is created.
- Agent config is generated.
- Agent connects.
- Device becomes `ONLINE`.
- USB block is applied.
- Website block is applied.
- Clipboard block is applied.
- File monitor events are generated.
- Safe reset policy is applied.
- Wrong agent key is rejected.
- Disabled device is rejected.
- Service is installed if `-InstallService` is used.

Report path:

```text
.test-tools\paid-beta-admin-validation\paid-beta-admin-validation-results.json
```

Every critical item should be `PASS`.

## 6. USB Control Manual Check

Run as Administrator.

Set USB mode to `BLOCK` in the admin app.

Check:

```powershell
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\USBSTOR" -Name Start
```

Expected:

```text
Start = 4
```

Set USB mode to `ALLOW`.

Expected:

```text
Start = 3
```

Events expected:

- `USB_POLICY_APPLIED`
- `USB_POLICY_FAILED` if permission is denied or registry update fails.

Known limitation:

- USB control may require USB reinsert or restart.

## 7. Website Control Manual Check

Run agent as Administrator.

Add this blocked website:

```text
lockbox-paid-beta-test.local
```

Open:

```text
C:\Windows\System32\drivers\etc\hosts
```

Expected:

```text
# LOCKBOX_START
127.0.0.1 lockbox-paid-beta-test.local
127.0.0.1 www.lockbox-paid-beta-test.local
# LOCKBOX_END
```

Rules:

- Existing hosts content must remain.
- Only the LockBox section should change.
- Duplicate domains should not appear.
- `www.www.domain` should not appear.
- DNS flush should run after update.

Remove all blocked websites.

Expected:

- Test domain is removed from hosts file.
- Existing hosts content remains.

Events expected:

- `WEB_POLICY_APPLIED`
- `WEB_POLICY_FAILED` if hosts update fails.

## 8. Clipboard Control Manual Check

Set Clipboard mode to `BLOCK`.

Test:

```powershell
Set-Clipboard "LOCKBOX_TEST"
Start-Sleep -Seconds 2
Get-Clipboard
```

Expected:

- Clipboard is empty.
- `CLIPBOARD_BLOCK_ENABLED` appears.

Set Clipboard mode to `ALLOW`.

Test:

```powershell
Set-Clipboard "LOCKBOX_ALLOW_TEST"
Start-Sleep -Seconds 2
Get-Clipboard
```

Expected:

- Clipboard still contains `LOCKBOX_ALLOW_TEST`.
- `CLIPBOARD_BLOCK_DISABLED` appears.

Privacy rule:

- Clipboard text must never be stored or sent to server.

## 9. File Monitoring Manual Check

Create:

```powershell
New-Item -ItemType Directory -Force C:\LockBoxTest
```

Enable file monitoring and add:

```text
C:\LockBoxTest
```

Run:

```powershell
Set-Content C:\LockBoxTest\alpha.txt "create"
Add-Content C:\LockBoxTest\alpha.txt "modify"
Rename-Item C:\LockBoxTest\alpha.txt beta.txt
Remove-Item C:\LockBoxTest\beta.txt
```

Expected events:

- `FILE_MONITOR_STARTED`
- `FILE_CREATED`
- `FILE_MODIFIED`
- `FILE_RENAMED`
- `FILE_DELETED`

Allowed metadata:

- File path.
- File name.
- Operation.
- Timestamp.
- Device ID.

Forbidden:

- File content.
- Private document text.
- Password text.
- Screenshots.

## 10. Offline/Reconnect Test

1. Start server.
2. Start agent.
3. Confirm device is `ONLINE`.
4. Stop server.
5. Keep agent running for 1 to 2 minutes.
6. Restart server.
7. Wait for agent reconnect.

Expected:

- Agent does not crash.
- Current policy remains active.
- Events are saved locally in `events.jsonl`.
- Events upload after reconnect.
- Queue clears only after successful upload.
- Device returns `ONLINE`.

Expected events:

- `AGENT_HEARTBEAT_FAILED`
- `AGENT_POLICY_FETCH_FAILED`
- `AGENT_EVENT_FLUSH_FAILED`

## 11. Wrong Agent Key Test

Use a wrong key against the agent API:

```powershell
Invoke-RestMethod -Method GET "http://127.0.0.1:3000/api/agent/policy" -Headers @{
  "X-Device-Id" = "<device-id>"
  "X-Agent-Key" = "wrong-key"
}
```

Expected:

- Request is rejected with `401`.

## 12. Disabled Device Test

Disable a device in the admin app or API:

```powershell
Invoke-RestMethod -Method POST "http://127.0.0.1:3000/api/devices/<device-id>/disable" -Headers @{
  Authorization = "Bearer <admin-token>"
}
```

Then try agent policy fetch with the correct key.

Expected:

- Request is rejected with `403`.
- Device cannot fetch policy while disabled.

## 13. Windows Service Test

Run as Administrator:

```powershell
cd agent
.\install-service.ps1
```

Expected:

- `LockBoxAgent` service exists.
- Startup type is `Automatic`.
- Service is running.

Check:

```powershell
Get-Service LockBoxAgent
```

Reboot the device.

Expected after reboot:

- `LockBoxAgent` starts automatically.
- Device becomes `ONLINE`.

Uninstall:

```powershell
cd agent
.\uninstall-service.ps1
```

## 14. Safe Reset Test

Apply this policy:

```text
USB = ALLOW
Clipboard = ALLOW
Blocked websites = []
File monitoring = OFF
Monitor paths = []
```

Expected:

- USB registry is `Start = 3`.
- Clipboard works normally.
- Test website is removed from hosts file.
- File monitor stops.
- Device remains online.

## 15. Final Paid Beta Sign-Off

Do not charge until all are true:

- [ ] Admin app opens and login works.
- [ ] Server runs online.
- [ ] Database migration and seed work.
- [ ] Add device works.
- [ ] Agent connects.
- [ ] Device becomes `ONLINE`.
- [ ] USB `BLOCK` and `ALLOW` work.
- [ ] Website block and unblock work.
- [ ] Clipboard `BLOCK` and `ALLOW` work.
- [ ] File create/modify/rename/delete events work.
- [ ] Events appear in admin app.
- [ ] Audit logs appear.
- [ ] Server offline does not crash agent.
- [ ] Wrong agent key is rejected.
- [ ] Disabled device is rejected.
- [ ] Windows service auto-starts after reboot.
- [ ] Safe reset policy restores normal state.
- [ ] Support contact is ready.
- [ ] Known limitations are documented.

