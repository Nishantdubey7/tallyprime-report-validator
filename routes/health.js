const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({ data: { status: 'ok', uptime: process.uptime(), timestamp: Date.now() }, meta: {} });
});

module.exports = router;
