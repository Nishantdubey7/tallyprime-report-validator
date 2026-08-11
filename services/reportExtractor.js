function toNumber(value) {
  if (value === null || value === undefined) return null;

  const text = String(value).trim();

  if (!text) return null;

  // Remove commas used as thousands separators.
  const cleaned = text.replace(/,/g, '');

  // Tally can represent negative amounts with either a leading
  // minus sign or a trailing minus sign.
  const negative =
    /^-/.test(cleaned) ||
    /-$/.test(cleaned);

  const numericText = cleaned
    .replace(/^-/, '')
    .replace(/-$/, '')
    .replace(/[()]/g, '')
    .trim();

  const numeric = Number(numericText);

  if (!Number.isFinite(numeric)) return null;

  return negative ? -numeric : numeric;
}

function firstValue(value) {
  if (Array.isArray(value)) {
    return value.length ? value[0] : undefined;
  }

  return value;
}
function normalizeName(value) {
  return String(value ?? '')
    .replace(/&#(?:13|10);/gi, ' ')
    .replace(/&#x(?:d|a);/gi, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function statusFromParsed(parsed) {
  const envelope = parsed?.ENVELOPE;

  const status = firstValue(
    envelope?.HEADER?.STATUS ??
    envelope?.HEADER?.Status
  );

  const lineError = firstValue(
    envelope?.BODY?.DATA?.LINEERROR ??
    envelope?.BODY?.DATA?.LINEError
  );

  if (String(status) === '0' || lineError) {
    throw new Error(
      `Tally rejected the report request${
        lineError ? `: ${lineError}` : ''
      }`
    );
  }
}

/**
 * Extract Profit & Loss rows from Tally's classic XML format.
 *
 * Tally returns the P&L response as alternating sibling blocks:
 *
 * <DSPACCNAME>
 *   <DSPDISPNAME>Opening Stock</DSPDISPNAME>
 * </DSPACCNAME>
 *
 * <PLAMT>
 *   <PLSUBAMT>58349.28</PLSUBAMT>
 *   <BSMAINAMT></BSMAINAMT>
 * </PLAMT>
 *
 * Therefore we need to pair DSPACCNAME with the following PLAMT.
 */
function extractProfitAndLoss(parsed) {
  const envelope = parsed?.ENVELOPE;

  if (!envelope || typeof envelope !== 'object') {
    throw new Error('Invalid Tally XML response: ENVELOPE not found');
  }

  const keys = Object.keys(envelope);

  const names = Array.isArray(envelope.DSPACCNAME)
    ? envelope.DSPACCNAME
    : envelope.DSPACCNAME
      ? [envelope.DSPACCNAME]
      : [];

  const amounts = Array.isArray(envelope.PLAMT)
    ? envelope.PLAMT
    : envelope.PLAMT
      ? [envelope.PLAMT]
      : [];

  const values = {};

  const count = Math.min(names.length, amounts.length);

  for (let i = 0; i < count; i++) {
    const nameBlock = names[i];
    const amountBlock = amounts[i];

    const name = normalizeName(
  firstValue(
    nameBlock?.DSPDISPNAME ??
    nameBlock?.ACCOUNTNAME ??
    nameBlock?.NAME
  )
);

    if (!name) continue;

    /*
     * IMPORTANT:
     *
     * For P&L rows Tally may put the amount in either:
     *
     *   PLSUBAMT
     * or
     *   BSMAINAMT
     *
     * For example:
     *
     * Opening Stock -> PLSUBAMT
     * Sales Accounts -> BSMAINAMT
     *
     * Therefore we check PLSUBAMT first, then BSMAINAMT.
     */
    const amount =
      toNumber(
        firstValue(
          amountBlock?.PLSUBAMT
        )
      ) ??
      toNumber(
        firstValue(
          amountBlock?.BSMAINAMT
        )
      );

    /*
     * Tally's own screen still shows a row's label even when it has no
     * amount for this particular period (e.g. "Indirect Incomes" appears
     * with a blank amount rather than being omitted). We preserve that
     * behaviour here: a present DSPACCNAME with no numeric amount is kept
     * as `null` (rendered as "—" by the UI) rather than dropped, so the
     * report structure matches what TallyPrime itself displays. This is
     * distinct from a row that never appears in the XML at all, which
     * remains genuinely absent from `values` and is reported as a missing
     * account by the validation engine.
     */
    values[name] = amount;
  }

  if (!Object.keys(values).length) {
    throw new Error(
      'No Profit and Loss values were found in Tally response'
    );
  }

  return values;
}

/**
 * Generic fallback for report formats that don't use the
 * classic P&L DSPACCNAME + PLAMT structure.
 */
function collectNumericLeaves(node, output, path = '$') {
  if (!node || typeof node !== 'object') return;

  if (Array.isArray(node)) {
    node.forEach((value, index) => {
      collectNumericLeaves(
        value,
        output,
        `${path}[${index}]`
      );
    });

    return;
  }

  for (const [key, value] of Object.entries(node)) {
    const currentPath = `${path}.${key}`;

    if (typeof value !== 'object') {
      const number = toNumber(value);

      if (
        number !== null &&
        /(?:AMT|AMOUNT|VALUE|BALANCE|TOTAL|PROFIT|LOSS|DR|CR)$/i.test(key)
      ) {
        output[currentPath] = number;
      }
    } else {
      collectNumericLeaves(
        value,
        output,
        currentPath
      );
    }
  }
}

function extractReportValues(parsed, reportType) {
  statusFromParsed(parsed);
  if (String(reportType).toLowerCase() === 'balance sheet') {
    const envelope = parsed?.ENVELOPE;

    if (!envelope || typeof envelope !== 'object') {
        throw new Error(
            'Invalid Tally XML response: ENVELOPE not found'
        );
    }

    const names = Array.isArray(envelope.BSNAME)
        ? envelope.BSNAME
        : envelope.BSNAME
            ? [envelope.BSNAME]
            : [];

    const amounts = Array.isArray(envelope.BSAMT)
        ? envelope.BSAMT
        : envelope.BSAMT
            ? [envelope.BSAMT]
            : [];

    const values = {};

    const count = Math.min(names.length, amounts.length);

    for (let i = 0; i < count; i++) {
        const nameBlock = names[i];
        const amountBlock = amounts[i];

        /*
         * Tally Balance Sheet structure:
         *
         * BSNAME
         *   DSPACCNAME
         *     DSPDISPNAME
         *
         * BSAMT
         *   BSMAINAMT / BSSUBAMT
         */

        const name = normalizeName(
  firstValue(
    nameBlock?.DSPACCNAME?.DSPDISPNAME ??
    nameBlock?.DSPDISPNAME ??
    nameBlock?.ACCOUNTNAME ??
    nameBlock?.NAME
  )
);

        if (!name) {
            continue;
        }

        /*
         * Use only BSMAINAMT for Balance Sheet rows. That avoids
         * treating exploded child ledger values (BSSUBAMT) as top-level
         * Balance Sheet report rows.
         */
        const amount = toNumber(firstValue(amountBlock?.BSMAINAMT));

        if (amount === null) {
            continue;
        }

        values[name] = amount;
    }

    if (!Object.keys(values).length) {
        throw new Error(
            'No Balance Sheet values were found in Tally response'
        );
    }

    return values;
}
  /*
   * P&L has a known Tally structure.
   * Handle it explicitly instead of relying on a generic
   * recursive name/amount matcher.
   */
  if (
    String(reportType).toLowerCase() ===
    'profit and loss'.toLowerCase()
  ) {
    return extractProfitAndLoss(parsed);
  }

  /*
   * Balance Sheet / other reports can use different XML
   * structures. Keep a generic fallback for those until
   * we inspect the actual Balance Sheet XML.
   */
  const values = {};

  collectNumericLeaves(parsed, values);

  if (!Object.keys(values).length) {
    throw new Error(
      `No financial values were found in Tally's ${reportType} response`
    );
  }

  return values;
}

module.exports = {
  extractReportValues,
  toNumber
};