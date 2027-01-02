export const BACKUP_SCHEMA_VERSION = 1;

/**
 * Create a versioned JSON-serializable workspace backup object.
 */
export function createBackupPayload({
  expenses = [],
  budgets = {},
  recurringBills = [],
  upiBook = {},
  currencyRates = {},
}) {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'rupee-ledger',
    data: {
      expenses,
      budgets,
      recurringBills,
      upiBook,
      currencyRates,
    },
  };
}

/**
 * Validate an imported backup payload before applying it to workspace state.
 */
export function validateBackupPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }
  if (payload.app !== 'rupee-ledger') {
    return { ok: false, error: 'Unrecognized backup source (expected rupee-ledger).' };
  }
  if (!payload.data || typeof payload.data !== 'object') {
    return { ok: false, error: 'Backup is missing workspace data.' };
  }

  const expenses = Array.isArray(payload.data.expenses) ? payload.data.expenses : [];
  const recurringBills = Array.isArray(payload.data.recurringBills) ? payload.data.recurringBills : [];
  const budgets = payload.data.budgets && typeof payload.data.budgets === 'object'
    ? payload.data.budgets
    : { overall: 0, categories: {} };
  const upiBook = payload.data.upiBook && typeof payload.data.upiBook === 'object' && !Array.isArray(payload.data.upiBook)
    ? payload.data.upiBook
    : {};
  const currencyRates = payload.data.currencyRates && typeof payload.data.currencyRates === 'object' && !Array.isArray(payload.data.currencyRates)
    ? payload.data.currencyRates
    : {};

  return { ok: true, data: { expenses, budgets, recurringBills, upiBook, currencyRates } };
}
