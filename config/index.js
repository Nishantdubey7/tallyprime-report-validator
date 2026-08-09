const path = require('path');
require('dotenv').config();

const env = process.env.NODE_ENV || 'development';
const port = Number.parseInt(process.env.PORT, 10) || 3000;
const databaseFile = process.env.DATABASE_PATH || path.resolve(__dirname, '..', 'database.db');
const tallyBaseUrl = (process.env.TALLY_BASE_URL || 'http://localhost:9000').replace(/\/$/, '');

module.exports = { env, port, databaseFile, tallyBaseUrl };
