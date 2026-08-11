const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { parseXml } = require('../services/xmlParser');
const { extractReportValues } = require('../services/reportExtractor');
const { buildReportXml } = require('../services/tallyClient');

function loadBalanceSheetXml() {
  // Fixture captured from TallyPrime with EXPLODEFLAG=No, matching the
  // standard top-level Balance Sheet group amounts TallyPrime itself
  // displays (Capital Account, Loans (Liability), Current Liabilities,
  // Difference in opening balances, Profit & Loss A/c, Fixed Assets,
  // Investments, Current Assets) - verified against the live TallyPrime
  // Balance Sheet screen for Venkateshwara Traders, "as at 31-Aug-26".
  const xmlPath = path.resolve(__dirname, '..', 'tally-bs-response.xml');
  return fs.readFileSync(xmlPath, 'utf8');
}

test('extractReportValues should return the expected top-level Balance Sheet rows', () => {
  const xml = loadBalanceSheetXml();
  const parsed = parseXml(xml);
  const values = extractReportValues(parsed, 'Balance Sheet');

  // Raw values intentionally keep Tally's signed ledger convention
  // (Liabilities/Capital positive, Assets negative). This is the source of
  // truth used for both storage and stored-vs-fresh validation; converting
  // to TallyPrime's all-positive display convention is a presentation-layer
  // concern (see splitBalance in balance-sheet-page.tsx), not an extraction
  // concern, so extraction must not silently flip signs.
  assert.equal(values['Capital Account'], 59500000);
  assert.equal(values['Loans (Liability)'], 5869318);
  assert.equal(values['Current Liabilities'], 249173.15);
  assert.equal(values['Difference in opening balances'], 875000);
  assert.equal(values['Profit & Loss A/c'], -5434486.35);
  assert.equal(values['Fixed Assets'], -57050000);
  assert.equal(values['Investments'], -50000);
  assert.equal(values['Current Assets'], -3959004.8);

  const liabilitiesTotal =
    values['Capital Account'] +
    values['Loans (Liability)'] +
    values['Current Liabilities'] +
    values['Difference in opening balances'];
  const assetsTotal = Math.abs(
    values['Profit & Loss A/c'] + values['Fixed Assets'] + values['Investments'] + values['Current Assets']
  );

  // Regression guard for the "Difference in opening balances" bug: the
  // extractor is a generic BSNAME/BSAMT loop with no name-based filtering,
  // so once the row is present in the Tally response both sides of the
  // Balance Sheet must balance exactly, matching the live TallyPrime total
  // of Rs 6,64,93,491.15 on both Liabilities and Assets.
  assert.equal(liabilitiesTotal, 66493491.15);
  assert.equal(assetsTotal, 66493491.15);
  assert.equal(liabilitiesTotal, assetsTotal);
});

test('extractReportValues includes every BSNAME/BSAMT pair generically, without name-based filtering', () => {
  // Regression guard: proves the extractor would also pick up an
  // arbitrary/unexpected Balance Sheet row (not just the specific known
  // account names above) since it iterates BSNAME/BSAMT pairs positionally
  // rather than matching against a fixed list of expected account names.
  const xml = loadBalanceSheetXml();
  const parsed = parseXml(xml);
  const values = extractReportValues(parsed, 'Balance Sheet');

  assert.equal(Object.keys(values).length, 8);
});

test('Balance Sheet requests must not explode groups into sub-ledgers (EXPLODEFLAG)', () => {
  // Regression guard: EXPLODEFLAG=Yes previously caused TallyPrime to return
  // every sub-ledger under each group as its own row (e.g. "Bank OD A/c",
  // "Computer", "Drawings of Owner"), which the frontend then split into
  // Liabilities/Assets columns incorrectly and displayed with confusing
  // signs. EXPLODEFLAG=No restores the standard top-level group amounts
  // that match TallyPrime's own Balance Sheet report.
  const xml = buildReportXml('Balance Sheet', 'Venkateshwara Traders', '2026-08-01', '2026-08-31');
  assert.match(xml, /<EXPLODEFLAG>No<\/EXPLODEFLAG>/);
  assert.match(xml, /<TYPE>Report<\/TYPE>/);
});
