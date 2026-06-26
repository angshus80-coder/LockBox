# LockBox Deployment Guide

## Local Mode

Use `http://localhost:3000`.

The server, admin app, and agent can all run on the same development machine.

## LAN Mode

Run the server on a machine reachable by other devices on the network, for example:

```text
http://192.168.x.x:3000
```

Set the admin app server URL and agent `apiBaseUrl` to that LAN URL.

## Worldwide Mode

For worldwide control:

1. Rent a VPS running Ubuntu.
2. Install Node.js 24 LTS.
3. Upload the `server/` folder.
4. Run migrations and seed.
5. Use PM2 to keep the server running.
6. Put Nginx in front as a reverse proxy.
7. Point a domain name to the VPS.
8. Enable HTTPS with Let's Encrypt.
9. Set agent `apiBaseUrl` to `https://your-domain.com`.

Admins open the Electron app and connect to `https://your-domain.com`. Employee devices do not accept inbound connections. The Go agent connects outward to the server every 30 seconds, receives policy updates, and queues events locally while offline.

For production, later upgrade SQLite to PostgreSQL and require HTTPS.

