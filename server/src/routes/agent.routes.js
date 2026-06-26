const express = require('express');
const agentAuth = require('../middleware/agentAuthMiddleware');
const devices = require('../services/devices.service');
const policies = require('../services/policies.service');
const events = require('../services/events.service');

const router = express.Router();

router.use(agentAuth);

router.get('/policy', (req, res) => {
  if (req.license && !req.license.allowed) {
    return res.json({
      deviceId: req.device.id,
      policyVersion: 0,
      usb: { mode: 'ALLOW' },
      web: { blockedWebsites: [], allowedWebsites: [] },
      clipboard: { mode: 'ALLOW' },
      fileMonitoring: { enabled: false, paths: [] },
      paymentRequired: true,
      code: req.license.reason,
      message: req.license.message
    });
  }
  const policy = policies.toAgentPolicy(req.device.id);
  if (!policy) return res.status(404).json({ error: 'Policy not found.' });
  res.json(policy);
});

router.post('/heartbeat', (req, res) => {
  devices.updateHeartbeat(req.device.id, req.body || {});
  res.json({
    success: true,
    serverTime: new Date().toISOString(),
    paymentRequired: Boolean(req.license && !req.license.allowed),
    license: req.license
  });
});

router.post('/events', (req, res, next) => {
  try {
    const received = events.insertAgentEvents(req.device.id, req.body.events);
    res.json({ success: true, received });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
