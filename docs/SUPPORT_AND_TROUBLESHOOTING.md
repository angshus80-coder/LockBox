# LockBox Support And Troubleshooting

## Support Contacts

- Support email: set `LOCKBOX_SUPPORT_EMAIL` before running publishing readiness.
- WhatsApp/contact number: set `LOCKBOX_SUPPORT_PHONE` before running publishing readiness.
- Issue tracker: set `LOCKBOX_ISSUE_TRACKER_PATH` to the customer/device/issue sheet before publishing.

Run `scripts\Test-PublishingReadiness.ps1` before giving a package to a paid customer. The script fails the release if support contact or issue tracking is missing.

## Issue Tracker Columns

- Customer
- Device
- Issue
- Severity
- Date
- Status
- Fix

## Common Issues

### Device stays OFFLINE

- Confirm the agent has `config.json`.
- Confirm the server URL is reachable from the device.
- Confirm the agent key is correct.
- Confirm the device is not disabled in the admin app.
- Check `events.jsonl` for queued offline events.

### USB policy fails

- Run the agent as Administrator.
- Confirm the event `USB_POLICY_FAILED` appears in the admin app.
- USB changes may require USB reinsert or restart.

### Website policy fails

- Run the agent as Administrator.
- Confirm the hosts file is not locked by another security product.
- LockBox only edits the `# LOCKBOX_START` / `# LOCKBOX_END` section.

### Clipboard does not clear

- Confirm Clipboard Mode is `BLOCK`.
- Restart the agent if another clipboard tool is interfering.
- LockBox does not read or upload clipboard text.

### File events do not appear

- Confirm file monitoring is enabled.
- Confirm each monitor path exists and is a folder.
- LockBox reports metadata only and does not upload file contents.

## Emergency Restore

Apply this safe reset policy:

```text
USB = ALLOW
Clipboard = ALLOW
Blocked websites = []
File monitoring = OFF
Monitor paths = []
```

If needed, stop the agent service:

```powershell
Stop-Service LockBoxAgent
```

To remove the service:

```powershell
.\agent\uninstall-service.ps1
```
