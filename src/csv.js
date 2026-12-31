const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Safely quote a CSV field per RFC 4180 and neutralize spreadsheet formula injection.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeCSVCell(value) {
  let str = String(value ?? '');
  if (CSV_FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Serialize expenses into an RFC 4180 CSV string.
 * @param {Array<object>} expenses
 * @returns {string}
 */
export function expensesToCSV(expenses) {
  const header = ['date', 'description', 'category', 'paidBy', 'participants', 'amount'];
  const rows = [header.join(',')];

  for (const exp of expenses ?? []) {
    const participants = Array.isArray(exp.participants) ? exp.participants.join(' | ') : '';
    rows.push([
      escapeCSVCell(exp.date),
      escapeCSVCell(exp.description),
      escapeCSVCell(exp.category),
      escapeCSVCell(exp.paidBy),
      escapeCSVCell(participants),
      escapeCSVCell(Number(exp.amount ?? 0).toFixed(2)),
    ].join(','));
  }

  return rows.join('\r\n');
}
