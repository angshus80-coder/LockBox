const express = require('express');
const license = require('../services/license.service');

const router = express.Router();

router.get('/status', (req, res) => {
  const status = license.ensurePaymentRequiredRecorded(req.user.companyId);
  res.json({ success: true, license: status });
});

module.exports = router;
