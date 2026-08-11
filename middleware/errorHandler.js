const logger = require('../config/logger');

function errorHandler(err, req, res, next) { // eslint-disable-line
  logger.error({ err: err?.message || err }, 'Request failed');
  const status = err.statusCode || 400;
  res.status(status).json({
    success: false,
    error: err.message || 'Request failed',
  });
}
module.exports = errorHandler;
