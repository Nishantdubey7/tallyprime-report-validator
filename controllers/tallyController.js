const reportService = require('../services/reportService');
const validationService = require('../services/validationService');
const reportRepository = require('../repositories/reportRepository');

async function sync(req, res, next) {
  try { return res.json(await reportService.syncReports(req.body)); }
  catch (err) { return next(err); }
}

async function validate(req, res, next) {
  try { return res.json(await validationService.validateReports(req.body)); }
  catch (err) { return next(err); }
}

function reports(req, res) {
  return res.json({ reports: reportRepository.listReports() });
}

module.exports = { sync, validate, reports };
