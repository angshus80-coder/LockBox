const devices = require('../services/devices.service');
const license = require('../services/license.service');

function agentAuthMiddleware(req, res, next) {
  const deviceId = req.get('X-Device-Id');
  const agentKey = req.get('X-Agent-Key');
  if (!deviceId || !agentKey) {
    return res.status(401).json({ success: false, error: 'Agent credentials required.' });
  }

  const device = devices.getDeviceForAgent(deviceId);
  if (!device || device.agent_key !== agentKey) {
    return res.status(401).json({ success: false, error: 'Invalid agent credentials.' });
  }
  if (device.enabled === 0) {
    return res.status(403).json({ success: false, error: 'Device is disabled.' });
  }

  req.device = device;
  req.license = license.ensurePaymentRequiredRecorded(device.company_id || 'default-company');
  return next();
}

module.exports = agentAuthMiddleware;
