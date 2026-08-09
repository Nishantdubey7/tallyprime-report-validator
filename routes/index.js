const express = require('express');
const router = express.Router();

router.use('/health', require('./health'));
router.use('/tally', require('./tally'));

module.exports = router;
