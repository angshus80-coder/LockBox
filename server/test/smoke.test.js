const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lockbox-server-smoke-'));
process.env.DATABASE_PATH = path.join(tempDir, 'lockbox.sqlite');
process.env.JWT_SECRET = 'x'.repeat(32);
process.env.APP_BASE_URL = 'http://127.0.0.1:3000';

const { seed } = require('../src/seed');
const app = require('../src/app');

seed();

function startServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => resolve(server));
  });
}

test('api health, login, and device listing work', async () => {
  const server = await startServer();
  try {
    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;

    const health = await fetch(`${baseUrl}/health`).then((response) => response.json());
    assert.equal(health.ok, true);
    assert.equal(health.name, 'LockBox API');

    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@lockbox.local', password: 'admin123' })
    }).then((response) => response.json());
    assert.ok(loginResponse.token, 'login should return a JWT token');

    const deviceList = await fetch(`${baseUrl}/api/devices`, {
      headers: { Authorization: `Bearer ${loginResponse.token}` }
    }).then((response) => response.json());
    assert.ok(Array.isArray(deviceList.devices), 'devices endpoint should return a device array');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
