const morgan = require('morgan');
const logger = require('../config/logger');

// morgan token to use pino logger
const stream = {
  write: (message) => logger.info(message.trim()),
};

const requestLogger = morgan('combined', { stream });

module.exports = requestLogger;
