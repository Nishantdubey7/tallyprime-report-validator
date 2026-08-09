CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_type TEXT NOT NULL,
  company TEXT NOT NULL,
  period_key TEXT NOT NULL,
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,
  values_json TEXT NOT NULL,
  raw_xml TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(report_type, company, from_date, to_date)
);

CREATE INDEX IF NOT EXISTS idx_reports_lookup
ON reports(report_type, company, from_date, to_date);
