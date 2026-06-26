# LockBox Server

Express JSON API server for LockBox.

## Setup

```powershell
copy .env.example .env
npm install
npm run migrate
npm run seed
npm run dev
```

Server URL: `http://localhost:3000`

Default admin:

- Email: `admin@lockbox.local`
- Password: `admin123`

## Scripts

- `npm run dev`: start with nodemon
- `npm run start`: start with Node
- `npm run migrate`: apply SQLite migrations
- `npm run seed`: create the default admin user

## Authentication

Electron admins authenticate through `POST /api/auth/login` and use the returned JWT as `Authorization: Bearer <token>`.

Agents authenticate with:

- `X-Device-Id`
- `X-Agent-Key`

## Password Reset

`POST /api/auth/forgot-password` creates a reset token only when the email exists, stores only the token hash, and always returns a generic response. In development, the raw reset token is printed to the server console.

