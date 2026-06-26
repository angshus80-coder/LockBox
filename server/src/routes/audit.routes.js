const express = require('express');
const audit = require('../services/audit.service');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({ auditLogs: audit.listAuditLogs({ ...req.query, companyId: req.user.companyId }) });
});

module.exports = router;
