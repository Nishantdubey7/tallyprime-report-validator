const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { parseXml } = require('../services/xmlParser');
const { extractReportValues } = require('../services/reportExtractor');

/**
 * Mirrors LEFT_PARTICULARS/RIGHT_PARTICULARS and splitPL() in
 * frontend/src/pages/profit-loss-page.tsx. There is no frontend test
 * runner in this project, so this backend test locks down the canonical
 * row ORDER (not just side membership, which
 * profit-loss-classification.test.js already covers) as a plain function.
 * If splitPL/LEFT_PARTICULARS/RIGHT_PARTICULARS in profit-loss-page.tsx
 * ever change, this copy must be updated to match.
 */
const LEFT_PARTICULARS = [
  'purchase accounts',
  'direct expenses',
  'closing stock',
  'cost of sales',
  'gross profit c/o',
  'gross loss b/f',
  'indirect expenses',
  'nett profit',
  'net profit',
];
const RIGHT_PARTICULARS = [
  'opening stock',
  'sales accounts',
  'direct incomes',
  'gross profit b/f',
  'gross loss c/o',
  'indirect incomes',
  'nett loss',
  'net loss',
];

function stripPrefix(name) {
  return String(name).replace(/^(add|less)\s*:\s*/i, '').replace(/\s*:\s*$/, '').trim();
}

function splitPL(values) {
  const consumed = new Set();
  const byCanonicalOrder = (particulars) => {
    const rows = [];
    for (const canonical of particulars) {
      for (const k of Object.keys(values)) {
        if (consumed.has(k)) continue;
        if (stripPrefix(k).toLowerCase() !== canonical) continue;
        rows.push({ name: stripPrefix(k), value: values[k] });
        consumed.add(k);
      }
    }
    return rows;
  };

  const left = byCanonicalOrder(LEFT_PARTICULARS);
  const right = byCanonicalOrder(RIGHT_PARTICULARS);

  Object.keys(values).forEach((k) => {
    if (consumed.has(k)) return;
    const item = { name: stripPrefix(k), value: values[k] };
    if (Number(values[k]) < 0) left.push(item);
    else right.push(item);
  });

  return { left, right };
}

function loadValues(fixture) {
  const xmlPath = path.resolve(__dirname, '..', fixture);
  const xml = fs.readFileSync(xmlPath, 'utf8');
  return extractReportValues(parseXml(xml), 'Profit and Loss');
}

test('P&L split orders rows by TallyPrime\'s canonical group sequence, not raw XML order', () => {
  // tally-pl-response.xml lists rows in this raw order: Sales Accounts,
  // Cost of Sales, Opening Stock, Purchase Accounts, Closing Stock, Direct
  // Expenses, Indirect Incomes, Indirect Expenses. TallyPrime's own screen
  // never renders them in that sequence - it always groups Purchase
  // Accounts, Direct Expenses, Closing Stock (then Cost of Sales /
  // Indirect Expenses) on the left and Opening Stock, Sales Accounts
  // (then Indirect Incomes) on the right, in that fixed order.
  const values = loadValues('tally-pl-response.xml');
  const { left, right } = splitPL(values);

  assert.deepEqual(
    left.map((r) => r.name),
    ['Purchase Accounts', 'Direct Expenses', 'Closing Stock', 'Cost of Sales', 'Indirect Expenses']
  );
  assert.deepEqual(
    right.map((r) => r.name),
    ['Opening Stock', 'Sales Accounts', 'Indirect Incomes']
  );
});

/**
 * tally-pl-response-stock-only.xml is a reconstruction (not a literal
 * captured Tally payload - this project has no live network/Tally access
 * in this environment) built to match the exact row set and blank-vs-set
 * amounts shown on the user-supplied live TallyPrime screenshot for
 * Venkateshwara Traders, 1-Aug-2026 to 31-Aug-2026: only Opening Stock and
 * Closing Stock carry an amount (626347.73 each); Purchase Accounts,
 * Direct Expenses, Sales Accounts, Gross Profit c/o, Gross Profit b/f,
 * Indirect Incomes, Indirect Expenses and Nett Profit are present as
 * labelled rows with a blank amount; there is no "Cost of Sales" row at
 * all for this period. Re-capture this fixture from a live TallyPrime
 * HTTP/XML response for this company/period if one becomes available.
 */
test('P&L split matches the live screenshot structure exactly: no Cost of Sales, Gross Profit rows kept', () => {
  const values = loadValues('tally-pl-response-stock-only.xml');
  const { left, right } = splitPL(values);

  assert.deepEqual(
    left.map((r) => r.name),
    ['Purchase Accounts', 'Direct Expenses', 'Closing Stock', 'Gross Profit c/o', 'Indirect Expenses', 'Nett Profit']
  );
  assert.deepEqual(
    right.map((r) => r.name),
    ['Opening Stock', 'Sales Accounts', 'Gross Profit b/f', 'Indirect Incomes']
  );

  assert.equal(left.find((r) => r.name === 'Closing Stock').value, 626347.73);
  assert.equal(right.find((r) => r.name === 'Opening Stock').value, 626347.73);

  assert.ok(!left.some((r) => r.name === 'Cost of Sales'), 'Cost of Sales must not appear for this period');
  assert.ok(!right.some((r) => r.name === 'Cost of Sales'), 'Cost of Sales must not appear for this period');

  // Gross Profit c/o / Gross Profit b/f must still be present (with a
  // blank/null amount), never dropped.
  assert.equal(left.find((r) => r.name === 'Gross Profit c/o').value, null);
  assert.equal(right.find((r) => r.name === 'Gross Profit b/f').value, null);
});
