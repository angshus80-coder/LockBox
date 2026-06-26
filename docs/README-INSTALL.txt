LockBox Paid Beta Manual Installation

Use LockBox only on company-owned or explicitly authorized Windows devices.

1. Prepare the server
   - Copy server/.env.example to server/.env.
   - Set NODE_ENV=production for paid/customer deployments.
   - Set JWT_SECRET to a long random secret.
   - Set APP_BASE_URL to the HTTPS server URL customers and agents will use.
   - Run npm install, npm run migrate, and npm run seed inside server/.

2. Prepare the admin app
   - Start or package the Electron admin app.
   - In Settings/Login, set Server URL to the HTTPS LockBox server.
   - Login with the seeded/admin account and immediately change/reset the password.

3. Add a device
   - Open Devices -> Add Device.
   - Enter a clear device name.
   - Copy the employee setup token/instructions.

4. Prepare the agent
   - Copy agent/lockbox-agent.exe, LockBox-Employee-Setup.bat, LockBox-Employee-Setup.ps1, run-agent-admin.ps1, install-service.ps1, uninstall-service.ps1, and config.example.json to the managed Windows device.
   - Run LockBox-Employee-Setup.bat.
   - Enter the HTTPS server URL and setup token.
   - Confirm config.json was created.

5. Run the agent
   - For testing, run run-agent-admin.ps1 from Administrator PowerShell.
   - For paid beta, run install-service.ps1 from Administrator PowerShell.
   - The device should become ONLINE in the admin app.

6. Apply a safe test policy
   - Start with USB=ALLOW, Clipboard=ALLOW, empty website list, file monitoring off.
   - Then test one control at a time.
   - Confirm events and audit logs appear.

Emergency restore policy:

USB = ALLOW
Clipboard = ALLOW
Blocked websites = []
File monitoring = OFF
Monitor paths = []

Known limitations:

- USB control may require USB reinsert or restart.
- Website blocking uses the Windows hosts file in beta.
- Clipboard blocking clears clipboard repeatedly while BLOCK is enabled.
- File monitoring collects metadata only.
- Agent needs Administrator permission for USB and website control.

Paid beta validation:

Before charging a customer, run this from an Administrator PowerShell window on a Windows test device:

powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\Invoke-PaidBetaAdminValidation.ps1 -ServerUrl "https://your-lockbox-server" -AdminEmail "admin@example.com" -AdminPassword "temporary-password" -AgentExePath ".\agent\lockbox-agent.exe" -InstallService

After the script passes, reboot the device and confirm the LockBoxAgent service starts automatically and the device returns ONLINE.

For the full manual test procedure, read:

docs\PAID_BETA_TESTING_GUIDE.md
