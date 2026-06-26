# Contributing

Thanks for helping improve LockBox.

## Development Setup

Server:

```powershell
cd server
npm ci
npm test
```

Agent:

```powershell
cd agent
go test ./...
go build -o lockbox-agent.exe ./cmd/lockbox-agent
```

Admin app:

```powershell
cd admin-app
npm ci
npm start
```

## Contribution Rules

- Keep changes lawful and administrator-visible.
- Do not add stealth, keylogging, screen capture, webcam capture, microphone capture, file-content upload, or clipboard-content storage.
- Keep tenant isolation explicit in every server query touching customer-owned data.
- Update docs when API behavior or setup steps change.
- Add focused tests for security-sensitive behavior.

## Pull Request Checklist

- Tests pass locally.
- New tenant-owned data is scoped by `company_id`.
- New secrets are documented in `.env.example`.
- Public docs do not include real credentials, tokens, IPs, or customer data.
- Windows agent behavior remains visible and auditable.
