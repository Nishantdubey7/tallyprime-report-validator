const express = require('express');
const router = express.Router();
const controller = require('../controllers/tallyController');

router.post('/sync', controller.sync);
router.post('/validate', controller.validate);
router.get('/reports', controller.reports);

module.exports = router;
