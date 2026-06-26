# LockBox Agent

Visible Go console agent for authorized Windows 10/11 devices.

## Setup

Recommended GUI setup for non-technical users:

1. Admin creates a device in LockBox Admin.
2. Admin sends the Server URL and Employee Setup Token.
3. Employee runs:

```powershell
.\LockBox-Employee-Setup.bat
```

4. Employee pastes the Server URL and token, then clicks Activate Device.

Advanced manual setup: create `config.json` from the device config generated in the admin app:

```json
{
  "deviceId": "device-id",
  "agentKey": "agent-key",
  "apiBaseUrl": "http://localhost:3000",
  "pollIntervalSeconds": 30,
  "agentVersion": "0.1.0"
}
```

## Run

```powershell
go mod tidy
go run ./cmd/lockbox-agent
```

For full USB and hosts-file website blocking, run as Administrator.

To launch with a visible Administrator prompt on Windows:

```powershell
.\run-agent-admin.bat
```

or:

```powershell
.\run-agent-admin.ps1
```

## Build

```powershell
go build -o lockbox-agent.exe ./cmd/lockbox-agent
```

## Feature Notes

- USB storage control writes `HKLM\SYSTEM\CurrentControlSet\Services\USBSTOR\Start`. Existing mounted devices may require reinsert or restart before Windows fully applies the change.
- Website blocking edits only the `# LOCKBOX_START` / `# LOCKBOX_END` section in the Windows hosts file.
- Clipboard blocking clears the clipboard periodically and does not read or send clipboard content.
- File monitoring sends file path and operation metadata only. It does not read or upload file contents.
- Events are queued in `events.jsonl` when offline and flushed later.
- USB and website blocking require Administrator rights because Windows protects `HKLM\SYSTEM\CurrentControlSet\Services\USBSTOR` and `C:\Windows\System32\drivers\etc\hosts`.
