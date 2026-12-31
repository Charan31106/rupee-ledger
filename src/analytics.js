/**
 * Shift a YYYY-MM month key by delta months (e.g., -1 for previous, +1 for next).
 * @param {string} monthKey
 * @param {number} delta
 * @returns {string}
 */
export function shiftMonth(monthKey, delta) {
  const [y, m] = String(monthKey).split('-').map(Number);
  const date = new Date(Date.UTC(y, (m - 1) + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Format YYYY-MM as a human-readable label like "Dec 2026".
 * @param {string} monthKey
 */
export function formatMonthLabel(monthKey) {
  const [y, m] = String(monthKey).split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Compute month-over-month delta between current and previous spending totals.
 * @param {number} currentTotal
 * @param {number} previousTotal
 */
export function computeMonthDelta(currentTotal, previousTotal) {
  const current = Number(currentTotal) || 0;
  const previous = Number(previousTotal) || 0;
  const diff = Math.round((current - previous) * 100) / 100;
  const percent = previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null;
  return { diff, percent };
}
