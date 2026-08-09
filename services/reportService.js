const reportRepository = require('../repositories/reportRepository');
const { parseXml } = require('./xmlParser');
const tallyClient = require('./tallyClient');
const { resolvePeriod } = require('../utils/dateRanges');

const REPORT_TYPES = ['Profit and Loss', 'Balance Sheet'];

function validateDates(fromDate, toDate) {
  if (!fromDate || !toDate) throw new Error('fromDate and toDate are required');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
    throw new Error('Dates must use YYYY-MM-DD');
  }
  if (fromDate > toDate) throw new Error('fromDate cannot be after toDate');
}

function normalize(body = {}) {
  let fromDate = body.fromDate;
  let toDate = body.toDate;
  if (body.period) ({ fromDate, toDate } = resolvePeriod(body.period));
  validateDates(fromDate, toDate);

  const reportTypes = body.reportType || body.reportTypes || REPORT_TYPES;
  const list = Array.isArray(reportTypes) ? reportTypes : [reportTypes];
  const invalid = list.filter(r => !REPORT_TYPES.includes(r));
  if (invalid.length) throw new Error(`Unsupported report type(s): ${invalid.join(', ')}`);

  return {
    company: String(body.company || '').trim(),
    fromDate,
    toDate,
    periodKey: body.period || `${fromDate}_${toDate}`,
    reportTypes: list,
  };
}

async function syncReports(body) {
  const input = normalize(body);
  if (!input.company) throw new Error('company is required');

  const synced = [];
  for (const reportType of input.reportTypes) {
    const { rawXml, values } = await tallyClient.fetchAndExtract(
      reportType, input.company, input.fromDate, input.toDate, parseXml
    );
    reportRepository.saveReport({
      reportType, company: input.company, periodKey: input.periodKey,
      fromDate: input.fromDate, toDate: input.toDate, values, rawXml,
    });
    synced.push({ reportType, period: input.periodKey, fromDate: input.fromDate, toDate: input.toDate, values });
  }
  return { syncedReports: synced };
}

module.exports = { syncReports, normalize, REPORT_TYPES };
