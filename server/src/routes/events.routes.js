const express = require('express');
const events = require('../services/events.service');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({ events: events.listEvents({ ...req.query, companyId: req.user.companyId }) });
});

module.exports = router;
