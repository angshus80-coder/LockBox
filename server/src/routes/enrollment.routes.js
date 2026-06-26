const express = require('express');
const devices = require('../services/devices.service');

const router = express.Router();

router.post('/claim', (req, res, next) => {
  try {
    const result = devices.claimEnrollmentToken(req.body.token);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
