const fs = require('fs');
const path = require('path');
const db = require('./db');
const { databaseFile } = require('../config');

async function initDatabase() {
  await db.initialize();

  const migrationDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationDir)
    .filter(file => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationDir, file), 'utf8');
    db.run(sql);
  }

  db.persist();
  return db.getDatabase();
}

module.exports = { initDatabase };
