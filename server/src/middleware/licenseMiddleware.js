const license = require('../services/license.service');

function licenseMiddleware(req, res, next) {
  const companyId = req.user && req.user.companyId ? req.user.companyId : 'default-company';
  const status = license.ensurePaymentRequiredRecorded(companyId);
  if (status.allowed) {
    req.license = status;
    return next();
  }
  return res.status(402).json({
    success: false,
    error: status.message,
    code: status.reason,
    license: status
  });
}

module.exports = licenseMiddleware;
