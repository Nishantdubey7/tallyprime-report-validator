const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { parseXml } = require('../services/xmlParser');
const { extractReportValues } = require('../services/reportExtractor');

/**
 * Mirrors splitBalance() in frontend/src/pages/balance-sheet-page.tsx.
 * There is no frontend test runner in this project (see
 * frontend/package.json), so this backend test locks down the same
 * sign-based split + "Profit & Loss A/c sinks to the end of its column"
 * rule as a plain function, verified against the real Balance Sheet
 * fixture for Venkateshwara Traders (as at 31-Aug-26). If splitBalance in
 * balance-sheet-page.tsx ever changes, this copy must be updated to match.
 */
function splitBalance(values) {
  const left = [];
  const right = [];

  const isLeftSideException = (name) =>
    name.trim().toLowerCase() === 'difference in opening balances';

  Object.keys(values).forEach((k) => {
    const raw = values[k];
    if (raw === null || raw === undefined) return;
    const v = Number(raw);
    if (v < 0 && !isLeftSideException(k)) right.push({ name: k, value: Math.abs(v) });
    else left.push({ name: k, value: Math.abs(v) });
  });

  const sinkProfitAndLossLast = (rows) => {
    const idx = rows.findIndex((r) => r.name.trim().toLowerCase() === 'profit & loss a/c');
    if (idx === -1 || idx === rows.length - 1) return rows;
    const [row] = rows.splice(idx, 1);
    rows.push(row);
    return rows;
  };

  return { left: sinkProfitAndLossLast(left), right: sinkProfitAndLossLast(right) };
}

function loadBalanceSheetValues() {
  const xmlPath = path.resolve(__dirname, '..', 'tally-bs-response.xml');
  const xml = fs.readFileSync(xmlPath, 'utf8');
  return extractReportValues(parseXml(xml), 'Balance Sheet');
}

test('Balance Sheet split places "Difference in opening balances" on the Liabilities side', () => {
  const values = loadBalanceSheetValues();
  const { left } = splitBalance(values);

  const names = left.map((r) => r.name);
  assert.ok(
    names.includes('Difference in opening balances'),
    'Difference in opening balances must not be lost when splitting into Liabilities/Assets'
  );
});

test('Difference in opening balances remains on the Liabilities side even if the raw sign is negative', () => {
  const values = loadBalanceSheetValues();
  values['Difference in opening balances'] = -875000;
  const { left, right } = splitBalance(values);

  assert.deepEqual(
    left.map((r) => r.name),
    ['Capital Account', 'Loans (Liability)', 'Current Liabilities', 'Difference in opening balances']
  );
  assert.equal(
    right.find((r) => r.name === 'Difference in opening balances'),
    undefined,
    'Difference in opening balances should never be classified as an Asset'
  );
});

test('Difference in opening balances is recognized even with odd whitespace/case', () => {
  const values = loadBalanceSheetValues();
  values[' Difference in  Opening Balances '] = -875000;
  const { left, right } = splitBalance(values);

  assert.ok(
    left.some((r) => r.name.trim().toLowerCase().includes('difference in opening balances')),
    'The special Balance Sheet row should be classified as Liabilities even when the raw label varies'
  );
  assert.equal(
    right.find((r) => r.name.trim().toLowerCase().includes('difference in opening balances')),
    undefined
  );
});

test('Balance Sheet split matches TallyPrime\'s exact row order on both columns', () => {
  const values = loadBalanceSheetValues();
  const { left, right } = splitBalance(values);

  assert.deepEqual(
    left.map((r) => r.name),
    ['Capital Account', 'Loans (Liability)', 'Current Liabilities', 'Difference in opening balances']
  );

  // TallyPrime always renders "Profit & Loss A/c" as the LAST row of the
  // Assets column, even though it appears earlier in the raw XML sequence
  // (right after the Liabilities rows, before Fixed Assets).
  assert.deepEqual(
    right.map((r) => r.name),
    ['Fixed Assets', 'Investments', 'Current Assets', 'Profit & Loss A/c']
  );
});

test('Balance Sheet split totals match the live TallyPrime totals on both sides', () => {
  const values = loadBalanceSheetValues();
  const { left, right } = splitBalance(values);

  const leftTotal = left.reduce((s, r) => s + Math.abs(Number(r.value)), 0);
  const rightTotal = right.reduce((s, r) => s + Math.abs(Number(r.value)), 0);

  assert.equal(leftTotal, 66493491.15);
  assert.equal(rightTotal, 66493491.15);
  assert.equal(leftTotal, rightTotal);
});
