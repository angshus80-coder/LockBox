const express = require('express');
const events = require('../services/events.service');

const router = express.Router();

router.get('/stats', (req, res) => {
  res.json(events.dashboardStats(req.user.companyId));
});

module.exports = router;
