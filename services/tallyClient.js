const axios = require('axios');
const { tallyBaseUrl } = require('../config');
const { extractReportValues } = require('./reportExtractor');

const client = axios.create({
  baseURL: tallyBaseUrl,
  headers: { 'Content-Type': 'text/xml; charset=utf-8' },
  timeout: 15000,
  responseType: 'text',
  validateStatus: () => true,
});

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function tallyDate(value) {
  const s = String(value).trim();
  if (/^\d{8}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.replace(/-/g, '');
  const d = new Date(`${s}T00:00:00`);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${value}`);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

function buildReportXml(reportType, company, fromDate, toDate) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <VERSION>1</VERSION>
    <TALLYREQUEST>Export</TALLYREQUEST>
    <TYPE>Data</TYPE>
    <ID>${escapeXml(reportType)}</ID>
  </HEADER>
  <BODY>
    <DESC>
      <STATICVARIABLES>
        <SVCurrentCompany>${escapeXml(company)}</SVCurrentCompany>
        <SVFROMDATE TYPE="Date">${tallyDate(fromDate)}</SVFROMDATE>
        <SVTODATE TYPE="Date">${tallyDate(toDate)}</SVTODATE>
        <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
        <EXPLODEFLAG>Yes</EXPLODEFLAG>
      </STATICVARIABLES>
    </DESC>
  </BODY>
</ENVELOPE>`;
}

async function fetchReport(reportType, company, fromDate, toDate) {
  const response = await client.post('/', buildReportXml(reportType, company, fromDate, toDate));
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Tally HTTP error ${response.status}: ${String(response.data).slice(0, 300)}`);
  }
  return String(response.data);
}

async function fetchAndExtract(reportType, company, fromDate, toDate, parseXml) {
  const rawXml = await fetchReport(reportType, company, fromDate, toDate);
  const parsed = parseXml(rawXml);
  const values = extractReportValues(parsed, reportType);
  return { rawXml, parsed, values };
}

module.exports = { buildReportXml, fetchReport, fetchAndExtract };
