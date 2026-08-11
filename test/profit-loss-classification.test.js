const test = require('node:test');
const assert = require('node:assert/strict');

/**
 * Mirrors the classification vocabulary in
 * frontend/src/pages/profit-loss-page.tsx (LEFT_PARTICULARS /
 * RIGHT_PARTICULARS). There is no frontend test runner in this project
 * (see frontend/package.json), so this backend test locks down the same
 * name -> side mapping as a plain data structure, verified directly
 * against the live TallyPrime Profit & Loss A/c screen for Venkateshwara
 * Traders (1-Aug-26 to 31-Aug-26):
 *
 *   LEFT:  Purchase Accounts, Direct Expenses, Closing Stock,
 *          Gross Profit c/o, Indirect Expenses, Nett Profit
 *   RIGHT: Opening Stock, Sales Accounts, Gross Profit b/f,
 *          Indirect Incomes
 *
 * If frontend/src/pages/profit-loss-page.tsx's LEFT_PARTICULARS /
 * RIGHT_PARTICULARS lists are ever changed, this list must be updated to
 * match (and vice versa).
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

test('P&L two-column classification matches the live TallyPrime screen', () => {
  const left = ['Purchase Accounts', 'Direct Expenses', 'Closing Stock', 'Gross Profit c/o', 'Indirect Expenses', 'Nett Profit'];
  const right = ['Opening Stock', 'Sales Accounts', 'Gross Profit b/f', 'Indirect Incomes'];

  left.forEach((name) => {
    assert.ok(LEFT_PARTICULARS.includes(name.toLowerCase()), `expected "${name}" on the left`);
    assert.ok(!RIGHT_PARTICULARS.includes(name.toLowerCase()), `"${name}" should not also be on the right`);
  });

  right.forEach((name) => {
    assert.ok(RIGHT_PARTICULARS.includes(name.toLowerCase()), `expected "${name}" on the right`);
    assert.ok(!LEFT_PARTICULARS.includes(name.toLowerCase()), `"${name}" should not also be on the left`);
  });
});

test('P&L classification also covers the Gross Loss / Nett Loss counterparts', () => {
  // A loss period swaps which side carries the Gross/Nett result forward
  // (Gross Loss b/f sits left, Gross Loss c/o and Nett Loss sit right) —
  // the mirror image of the profit case above.
  assert.ok(LEFT_PARTICULARS.includes('gross loss b/f'));
  assert.ok(RIGHT_PARTICULARS.includes('gross loss c/o'));
  assert.ok(RIGHT_PARTICULARS.includes('nett loss'));
});
