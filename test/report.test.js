const test = require('node:test');
const assert = require('node:assert/strict');
const { compareValues } = require('../services/validationService');

test('validation compares stored and fresh financial values with paise tolerance', () => {
  assert.deepEqual(
    compareValues(
      { Sales: 1000, Expenses: 500 },
      { Sales: 1000.005, Expenses: 500 }
    ),
    []
  );

  assert.equal(
    compareValues(
      { Sales: 1000 },
      { Sales: 1000.02 }
    ).length,
    1
  );

  assert.equal(
    compareValues(
      { Sales: 1000 },
      { Expenses: 1000 }
    ).length,
    2
  );
});