const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { parseXml } = require('../services/xmlParser');
const { extractReportValues } = require('../services/reportExtractor');

function loadProfitAndLossXml() {
  // Historical fixture captured from TallyPrime for Venkateshwara Traders
  // showing an earlier/different set of transactions (Sales Accounts,
  // Cost of Sales breakdown, Direct/Indirect Expenses all populated).
  // NOTE: this fixture does NOT match the live TallyPrime Profit & Loss
  // A/c screen for 1-Aug-26 to 31-Aug-26 as currently reported by the user
  // (see tally-pl-response-stock-only.xml for that exact scenario, and
  // test/profit-loss-page-ordering.test.js for the corresponding
  // regression test). This fixture is kept because it is still a valid,
  // real TallyPrime P&L response shape and is useful for proving the
  // extractor/classification logic is generic rather than tuned to one
  // specific dataset.
  const xmlPath = path.resolve(__dirname, '..', 'tally-pl-response.xml');
  return fs.readFileSync(xmlPath, 'utf8');
}

test('extractReportValues should return the expected Profit & Loss rows with Tally sign convention', () => {
  const xml = loadProfitAndLossXml();
  const parsed = parseXml(xml);
  const values = extractReportValues(parsed, 'Profit and Loss');

  assert.equal(values['Sales Accounts'], 686764.4);
  assert.equal(values['Cost of Sales :'], -703974.27);
  assert.equal(values['Opening Stock'], 58349.28);
  assert.equal(values['Add: Purchase Accounts'], -85975.81);
  assert.equal(values['Less: Closing Stock'], 626347.74);
  assert.equal(values['Direct Expenses'], -50000);
  assert.equal(values['Indirect Expenses'], -6850);
});

test('extractReportValues preserves a row with a present name but blank amount, instead of dropping it', () => {
  // Regression guard: TallyPrime's own P&L screen still shows a row's
  // label even when the period has no value for it (e.g. "Indirect
  // Incomes" appears with a blank amount). Previously the extractor
  // silently skipped such rows entirely, so they never reached the UI at
  // all. They must now be present with a null value, distinct from a row
  // that is genuinely absent from the XML (which the validation engine
  // reports as a missing account).
  const xml = loadProfitAndLossXml();
  const parsed = parseXml(xml);
  const values = extractReportValues(parsed, 'Profit and Loss');

  assert.ok(Object.prototype.hasOwnProperty.call(values, 'Indirect Incomes'));
  assert.equal(values['Indirect Incomes'], null);

  // A row that never appears in the XML at all must remain genuinely
  // absent (not coerced to null), so missing-account detection still
  // works in the validation engine.
  assert.equal(Object.prototype.hasOwnProperty.call(values, 'Direct Incomes'), false);
});
