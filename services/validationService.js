const reportRepository = require('../repositories/reportRepository');
const { parseXml } = require('./xmlParser');
const tallyClient = require('./tallyClient');
const { normalize } = require('./reportService');

function compareValues(stored, fresh, tolerance = 0.01) {
  const keys = new Set([...Object.keys(stored), ...Object.keys(fresh)]);
  const differences = [];
  for (const key of keys) {
    const expected = stored[key];
    const actual = fresh[key];
    if (expected === undefined || actual === undefined ||
        Math.abs(Number(expected) - Number(actual)) > tolerance) {
      differences.push({ key, stored: expected ?? null, tally: actual ?? null });
    }
  }
  return differences;
}

async function validateReports(body) {
  const input = normalize(body);
  if (input.reportTypes.length !== 1) {
    throw new Error('Validation requires exactly one reportType');
  }
  const reportType = input.reportTypes[0];

  const stored = reportRepository.getReport({
    reportType, company: input.company,
    fromDate: input.fromDate, toDate: input.toDate,
  });
  if (!stored) {
    return {
      valid: false,
      reportType,
      period: input.periodKey,
      reason: 'No stored report exists for this company and period. Run /sync first.',
    };
  }

  const { values: freshValues } = await tallyClient.fetchAndExtract(
    reportType, input.company, input.fromDate, input.toDate, parseXml
  );
  const differences = compareValues(stored.values, freshValues);

  return {
    valid: differences.length === 0,
    reportType,
    company: input.company,
    period: input.periodKey,
    fromDate: input.fromDate,
    toDate: input.toDate,
    storedValues: stored.values,
    tallyValues: freshValues,
    differences,
  };
}

module.exports = { validateReports, compareValues };
