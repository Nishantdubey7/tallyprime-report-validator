const db = require('../database/db');

function saveReport({ reportType, company, periodKey, fromDate, toDate, values, rawXml }) {
  const now = Date.now();
  db.run(`
    INSERT INTO reports
      (report_type, company, period_key, from_date, to_date, values_json, raw_xml, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(report_type, company, from_date, to_date)
    DO UPDATE SET
      period_key = excluded.period_key,
      values_json = excluded.values_json,
      raw_xml = excluded.raw_xml,
      updated_at = excluded.updated_at
  `, [reportType, company, periodKey, fromDate, toDate, JSON.stringify(values), rawXml, now, now]);
}

function getReport({ reportType, company, fromDate, toDate }) {
  const row = db.prepare(`
    SELECT * FROM reports
    WHERE report_type = ? AND company = ? AND from_date = ? AND to_date = ?
  `).get(reportType, company, fromDate, toDate);
  if (!row) return null;
  return { ...row, values: JSON.parse(row.values_json) };
}

function listReports() {
  return db.prepare(`
    SELECT report_type, company, period_key, from_date, to_date, updated_at
    FROM reports ORDER BY updated_at DESC
  `).all();
}

module.exports = { saveReport, getReport, listReports };
