const axios = require('axios');
const fs = require('fs');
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
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function tallyDate(value) {
  const s = String(value).trim();

  if (/^\d{8}$/.test(s)) return s;

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return s.replace(/-/g, '');
  }

  const d = new Date(`${s}T00:00:00`);

  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid date: ${value}`);
  }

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
        <EXPLODEFLAG>No</EXPLODEFLAG>
      </STATICVARIABLES>
    </DESC>
  </BODY>
</ENVELOPE>`;
}

async function fetchReport(reportType, company, fromDate, toDate) {
  let response;

  try {
    const requestXml = buildReportXml(reportType, company, fromDate, toDate);
console.log("===== TALLY REQUEST =====");
console.log(requestXml);
console.log("=========================");

response = await client.post('/', requestXml);

    response = await client.post(
      '/',
      buildReportXml(reportType, company, fromDate, toDate)
    );
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET') {
      throw new Error(
        `Could not connect to TallyPrime at ${tallyBaseUrl}. Make sure TallyPrime is running with the HTTP/XML server enabled and the company is open.`
      );
    }

    if (err.code === 'ENOTFOUND' || err.code === 'EAI_AGAIN') {
      throw new Error(
        `Could not resolve TallyPrime host at ${tallyBaseUrl}. Check TALLY_BASE_URL.`
      );
    }

    if (
      err.code === 'ECONNABORTED' ||
      /timeout/i.test(err.message || '')
    ) {
      throw new Error(
        'TallyPrime did not respond within the timeout window. Confirm TallyPrime is running and responsive.'
      );
    }

    throw new Error(`Failed to reach TallyPrime: ${err.message}`);
  }

  if (response.status < 200 || response.status >= 300) {
    throw new Error(
      `Tally HTTP error ${response.status}: ${String(response.data).slice(0, 300)}`
    );
  }

  if (!response.data || !String(response.data).trim()) {
    throw new Error(
      'TallyPrime returned an empty response. Verify the company name and reporting period are valid.'
    );
  }

  const rawXml = String(response.data);

  if (reportType === 'Balance Sheet') {
    try {
      fs.writeFileSync(
        'tally-live-bs-response.xml',
        rawXml,
        'utf8'
      );
    } catch (writeErr) {
      // Temporary diagnostic file only.
    }
  }

  return rawXml;
}

async function fetchAndExtract(
  reportType,
  company,
  fromDate,
  toDate,
  parseXml
) {
  const rawXml = await fetchReport(
    reportType,
    company,
    fromDate,
    toDate
  );

  const parsed = parseXml(rawXml);

  const values = extractReportValues(
    parsed,
    reportType
  );

  return {
    rawXml,
    parsed,
    values,
  };
}

module.exports = {
  buildReportXml,
  fetchReport,
  fetchAndExtract,
};