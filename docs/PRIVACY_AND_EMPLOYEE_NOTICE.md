# LockBox Privacy And Employee Notice

LockBox is used only on company-owned or explicitly authorized Windows devices.

## What LockBox Controls

- USB storage allow/block.
- Website block/unblock through the Windows hosts file.
- Clipboard blocking by clearing clipboard while the policy is set to `BLOCK`.
- File activity monitoring for configured folders.

## What LockBox Collects

LockBox collects operational metadata only:

- Device name and ID.
- Hostname, OS name/version, and agent version.
- Device online/offline status.
- Policy apply results.
- File event metadata: path, file name, operation, timestamp, and device ID.
- Admin audit actions.

## What LockBox Does Not Collect

LockBox does not collect:

- Passwords.
- Keystrokes.
- Screenshots.
- Webcam or microphone data.
- Clipboard text.
- File contents.
- Private document text.
- Browser history.

## Employee Notice Template

Your organization uses LockBox on this Windows device to apply endpoint policies and record policy/activity metadata. LockBox may block USB storage, block configured websites, clear the clipboard while clipboard blocking is enabled, and record file create/modify/rename/delete metadata for configured folders.

LockBox does not capture passwords, keystrokes, screenshots, webcam/microphone data, clipboard text, file contents, private document text, or browser history.

For support or questions, contact your organization administrator.

## Known Limitations

- USB control may require USB reinsert or restart in some Windows cases.
- Website blocking uses the Windows hosts file in beta.
- Clipboard blocking clears clipboard repeatedly while enabled.
- File monitoring collects metadata only.
- Administrator permission is required for USB and website control.
