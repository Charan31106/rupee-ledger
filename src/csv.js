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

/**
 * Parse a single RFC 4180 CSV line respecting quoted fields.
 * @param {string} line
 * @returns {string[]}
 */
export function parseCSVLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

/**
 * Parse CSV text into validated expense candidates while flagging duplicates.
 * @param {string} text
 * @param {Array<object>} existingExpenses
 * @param {(draft: object) => { ok: boolean, value?: object, error?: string }} validator
 */
export function parseExpensesCSV(text, existingExpenses, validator) {
  const lines = String(text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { valid: [], skipped: 0, duplicates: 0, errors: ['CSV must include a header row and at least one expense row.'] };
  }

  const fingerprint = (e) =>
    `${e.date}|${String(e.description).trim().toLowerCase()}|${Number(e.amount).toFixed(2)}|${String(e.paidBy).trim().toLowerCase()}`;

  const seen = new Set((existingExpenses ?? []).map(fingerprint));
  const valid = [];
  const errors = [];
  let skipped = 0;
  let duplicates = 0;

  for (let idx = 1; idx < lines.length; idx += 1) {
    const [date, description, category, paidBy, participantsRaw, amount] = parseCSVLine(lines[idx]);
    const cleanDesc = String(description ?? '').replace(/^'(?=[=+\-@])/, '');
    const participants = String(participantsRaw ?? '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);

    const check = validator({ date, description: cleanDesc, category, paidBy, participants, amount });
    if (!check.ok) {
      skipped += 1;
      errors.push(`Row ${idx + 1}: ${check.error}`);
      continue;
    }

    const fp = fingerprint(check.value);
    if (seen.has(fp)) {
      duplicates += 1;
      continue;
    }
    seen.add(fp);
    valid.push(check.value);
  }

  return { valid, skipped, duplicates, errors };
}
