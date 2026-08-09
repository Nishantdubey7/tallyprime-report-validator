function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function monthRange(offset = 0, now = new Date()) {
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  return { fromDate: formatDate(first), toDate: formatDate(last) };
}

function resolvePeriod(period) {
  const key = String(period || '').toLowerCase().replace(/[- ]/g, '_');
  if (key === 'this_month' || key === 'current_month') return monthRange(0);
  if (key === 'last_month' || key === 'previous_month') return monthRange(-1);
  if (key === 'two_months_ago') return monthRange(-2);
  throw new Error(`Unknown period '${period}'. Use this_month, last_month, or explicit fromDate/toDate.`);
}

module.exports = { formatDate, monthRange, resolvePeriod };
