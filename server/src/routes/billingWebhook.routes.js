const express = require('express');
const config = require('../config');
const license = require('../services/license.service');

const router = express.Router();

router.post('/payment-confirmed', (req, res, next) => {
  try {
    const secret = req.get('X-LockBox-Billing-Secret');
    if (!config.billingWebhookSecret || secret !== config.billingWebhookSecret) {
      return res.status(401).json({ success: false, error: 'Invalid billing webhook secret.' });
    }
    const status = license.markCompanyPaid({
      companyId: req.body.companyId || 'default-company',
      billingEmail: req.body.billingEmail,
      billingPhone: req.body.billingPhone,
      paidUntil: req.body.paidUntil
    });
    res.json({ success: true, license: status });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
