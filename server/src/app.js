const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const config = require('./config');
const authMiddleware = require('./middleware/authMiddleware');
const licenseMiddleware = require('./middleware/licenseMiddleware');

const authRoutes = require('./routes/auth.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const deviceRoutes = require('./routes/devices.routes');
const eventRoutes = require('./routes/events.routes');
const auditRoutes = require('./routes/audit.routes');
const agentRoutes = require('./routes/agent.routes');
const enrollmentRoutes = require('./routes/enrollment.routes');
const billingRoutes = require('./routes/billing.routes');
const billingWebhookRoutes = require('./routes/billingWebhook.routes');

const app = express();

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(morgan('dev'));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.json({ ok: true, name: 'LockBox API', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/enrollment', enrollmentRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/billing/webhook', billingWebhookRoutes);
app.use('/api/billing', authMiddleware, billingRoutes);
app.use('/api/dashboard', authMiddleware, licenseMiddleware, dashboardRoutes);
app.use('/api/devices', authMiddleware, licenseMiddleware, deviceRoutes);
app.use('/api/events', authMiddleware, licenseMiddleware, eventRoutes);
app.use('/api/audit', authMiddleware, licenseMiddleware, auditRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not found.' });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  const message = status >= 500 && config.nodeEnv === 'production'
    ? 'Internal server error.'
    : err.message || 'Internal server error.';
  const body = { success: false, error: message };
  if (err.code) body.code = err.code;
  if (err.license) body.license = err.license;
  res.status(status).json(body);
});

if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`LockBox API server running at http://localhost:${config.port}`);
  });
}

module.exports = app;
