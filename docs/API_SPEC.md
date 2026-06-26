# LockBox API Spec

Base URL for local development: `http://localhost:3000`

## Admin Authentication

`POST /api/auth/login`

```json
{
  "email": "admin@lockbox.local",
  "password": "admin123"
}
```

Response includes `token`; send it as `Authorization: Bearer <token>`.

`POST /api/auth/forgot-password`

```json
{ "email": "admin@company.com" }
```

Always returns a generic success message.

`POST /api/auth/reset-password`

```json
{
  "token": "reset-token",
  "newPassword": "NewStrongPassword123!"
}
```

## Admin APIs

- `GET /api/dashboard/stats`
- `GET /api/devices`
- `POST /api/devices`
- `GET /api/devices/:id`
- `GET /api/devices/:id/policy`
- `PUT /api/devices/:id/policy`
- `GET /api/events`
- `GET /api/audit`

Policy update body:

```json
{
  "usbMode": "BLOCK",
  "clipboardMode": "ALLOW",
  "blockedWebsites": ["facebook.com", "youtube.com"],
  "allowedWebsites": [],
  "fileMonitoringEnabled": true,
  "monitorPaths": ["C:\\LockBoxTest"]
}
```

## Agent APIs

Every agent request requires:

- `X-Device-Id`
- `X-Agent-Key`

`GET /api/agent/policy`

Returns:

```json
{
  "deviceId": "device-id",
  "policyVersion": 1,
  "usb": { "mode": "ALLOW" },
  "web": { "blockedWebsites": [], "allowedWebsites": [] },
  "clipboard": { "mode": "ALLOW" },
  "fileMonitoring": { "enabled": false, "paths": [] }
}
```

`POST /api/agent/heartbeat`

`POST /api/agent/events`

