const express = require('express');
const devices = require('../services/devices.service');
const policies = require('../services/policies.service');
const events = require('../services/events.service');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({ devices: devices.listDevices(req.user.companyId) });
});

router.post('/', requireRole('ADMIN'), (req, res, next) => {
  try {
    res.status(201).json(devices.createDevice(req.body.name, req.user.id, req.user.companyId));
  } catch (err) {
    next(err);
  }
});

router.post('/:id/enrollment-token', requireRole('ADMIN'), (req, res, next) => {
  try {
    res.status(201).json(devices.createEnrollmentToken(req.params.id, req.user.id, req.user.companyId));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req, res) => {
  const device = devices.getDevice(req.params.id, false, req.user.companyId);
  if (!device) return res.status(404).json({ error: 'Device not found.' });
  res.json({
    device,
    policy: policies.getPolicy(req.params.id, req.user.companyId),
    recentEvents: events.listEvents({ companyId: req.user.companyId, deviceId: req.params.id, limit: 20 })
  });
});

router.get('/:id/policy', (req, res) => {
  const policy = policies.getPolicy(req.params.id, req.user.companyId);
  if (!policy) return res.status(404).json({ error: 'Policy not found.' });
  res.json({ policy });
});

router.put('/:id/policy', requireRole('ADMIN'), (req, res, next) => {
  try {
    const policyVersion = policies.updatePolicy(req.params.id, req.body, req.user.id, req.user.companyId);
    res.json({ success: true, policyVersion });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/disable', requireRole('ADMIN'), (req, res, next) => {
  try {
    res.json({ success: true, device: devices.disableDevice(req.params.id, req.user.id, req.user.companyId) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/enable', requireRole('ADMIN'), (req, res, next) => {
  try {
    res.json({ success: true, device: devices.enableDevice(req.params.id, req.user.id, req.user.companyId) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireRole('ADMIN'), (req, res, next) => {
  try {
    const device = devices.deleteDevice(req.params.id, req.user.id, req.user.companyId);
    res.json({ success: true, device });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
