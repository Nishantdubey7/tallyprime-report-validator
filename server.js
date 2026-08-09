require('dotenv').config();
const app = require('./app');
const { port, env } = require('./config');
const logger = require('./config/logger');
const { initDatabase } = require('./database/init');

async function start() {
  try {
    await initDatabase();

    const server = app.listen(port, () => {
      logger.info({ env, port }, 'Server listening');
    });

    process.on('uncaughtException', (err) => {
      logger.error({ err }, 'Uncaught exception');
      process.exit(1);
    });

    process.on('unhandledRejection', (reason) => {
      logger.error({ reason }, 'Unhandled rejection');
    });

    return server;
  } catch (err) {
    logger.error({ err }, 'Failed to initialize database');
    process.exit(1);
  }
}

start();

module.exports = { start };
