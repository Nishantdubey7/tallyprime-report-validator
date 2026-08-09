const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const { databaseFile } = require('../config');

let database = null;
let SQL = null;

function assertReady() {
  if (!database) {
    throw new Error('Database is not initialized. Call initDatabase() before using the repository.');
  }
}

function persist() {
  assertReady();
  const outputPath = path.resolve(databaseFile);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, Buffer.from(database.export()));
}

function run(sql, params = []) {
  assertReady();
  database.run(sql, params);
  persist();
}

function prepare(sql) {
  assertReady();

  return {
    get(...params) {
      const stmt = database.prepare(sql);
      try {
        stmt.bind(params);
        if (!stmt.step()) return undefined;
        return stmt.getAsObject();
      } finally {
        stmt.free();
      }
    },

    all(...params) {
      const stmt = database.prepare(sql);
      const rows = [];
      try {
        stmt.bind(params);
        while (stmt.step()) {
          rows.push(stmt.getAsObject());
        }
        return rows;
      } finally {
        stmt.free();
      }
    },

    run(...params) {
      database.run(sql, params);
      persist();
    }
  };
}

async function initialize() {
  if (database) return database;

  SQL = await initSqlJs({
    locateFile: file => path.join(path.dirname(require.resolve('sql.js')), file)
  });

  const filePath = path.resolve(databaseFile);

  if (fs.existsSync(filePath)) {
    const file = fs.readFileSync(filePath);
    database = new SQL.Database(file);
  } else {
    database = new SQL.Database();
  }

  return database;
}

function getDatabase() {
  assertReady();
  return database;
}

module.exports = {
  initialize,
  getDatabase,
  run,
  prepare,
  persist
};
