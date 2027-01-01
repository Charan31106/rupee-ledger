export const CATEGORIES = [
  'Food',
  'Transport',
  'Rent',
  'Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Other',
];

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format a numeric value as Indian Rupees (₹).
 * @param {number} amount
 * @returns {string}
 */
export function formatINR(amount) {
  const safe = Number.isFinite(amount) ? amount : 0;
  return INR_FORMATTER.format(safe);
}

/**
 * Parse a comma-separated list of participant names into a deduplicated array.
 * Falls back to [paidBy] when blank so personal expenses are still well-formed.
 * @param {string | string[]} raw
 * @param {string} paidBy
 * @returns {string[]}
 */
export function parseParticipants(raw, paidBy) {
  const list = Array.isArray(raw)
    ? raw
    : String(raw ?? '').split(',');

  const seen = new Set();
  const result = [];

  for (const item of list) {
    const cleaned = String(item).trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }

  if (result.length === 0 && paidBy) {
    return [String(paidBy).trim()];
  }

  return result;
}

/**
 * Validate and normalize an expense draft object.
 * @param {object} draft
 * @returns {{ ok: true, value: object } | { ok: false, error: string }}
 */
export function validateExpense(draft) {
  const description = String(draft?.description ?? '').trim();
  if (!description) {
    return { ok: false, error: 'Please enter an expense description.' };
  }

  const amount = Number(draft?.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Amount must be a number greater than zero.' };
  }

  const category = String(draft?.category ?? '').trim();
  if (!CATEGORIES.includes(category)) {
    return { ok: false, error: 'Please select a valid category.' };
  }

  const paidBy = String(draft?.paidBy ?? '').trim();
  if (!paidBy) {
    return { ok: false, error: 'Please enter who paid for this expense.' };
  }

  const date = String(draft?.date ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: 'Please select a valid date (YYYY-MM-DD).' };
  }

  const participants = parseParticipants(draft?.participants, paidBy);

  return {
    ok: true,
    value: {
      description,
      amount: Math.round(amount * 100) / 100,
      category,
      paidBy,
      date,
      participants,
    },
  };
}

/**
 * Compute summary metrics across a list of expenses.
 * @param {Array<{ amount: number, category: string }>} expenses
 */
export function summarizeExpenses(expenses) {
  const count = expenses.length;
  let total = 0;
  const byCategory = {};

  for (const exp of expenses) {
    const amt = Number(exp.amount) || 0;
    total += amt;
    byCategory[exp.category] = Math.round(((byCategory[exp.category] ?? 0) + amt) * 100) / 100;
  }

  total = Math.round(total * 100) / 100;
  const average = count > 0 ? Math.round((total / count) * 100) / 100 : 0;

  return {
    total,
    count,
    average,
    categoryCount: Object.keys(byCategory).length,
    byCategory,
  };
}

/**
 * Compute net balance per person (positive means owed money, negative means owes money).
 * Uses integer paise internally to avoid floating-point drift.
 * @param {Array<{ amount: number, paidBy: string, participants: string[] }>} expenses
 * @returns {Record<string, number>}
 */
export function computeBalances(expenses) {
  const paiseMap = new Map();
  const displayName = new Map();

  const ensure = (name) => {
    const key = name.trim().toLowerCase();
    if (!paiseMap.has(key)) {
      paiseMap.set(key, 0);
      displayName.set(key, name.trim());
    }
    return key;
  };

  for (const exp of expenses) {
    const totalPaise = Math.round((Number(exp.amount) || 0) * 100);
    if (totalPaise <= 0) continue;

    const payerKey = ensure(exp.paidBy);
    paiseMap.set(payerKey, paiseMap.get(payerKey) + totalPaise);

    if (Array.isArray(exp.customSplits) && exp.customSplits.length > 0) {
      for (const share of exp.customSplits) {
        if (!share?.person) continue;
        const pKey = ensure(share.person);
        const sharePaise = Math.round((Number(share.amount) || 0) * 100);
        paiseMap.set(pKey, paiseMap.get(pKey) - sharePaise);
      }
      continue;
    }

    const participants = parseParticipants(exp.participants, exp.paidBy);
    const shareBase = Math.floor(totalPaise / participants.length);
    let remainder = totalPaise - shareBase * participants.length;

    for (const person of participants) {
      const pKey = ensure(person);
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      paiseMap.set(pKey, paiseMap.get(pKey) - (shareBase + extra));
    }
  }

  const balances = {};
  for (const [key, paise] of paiseMap.entries()) {
    balances[displayName.get(key)] = Math.round(paise) / 100;
  }
  return balances;
}

/**
 * Simplify net balances into a minimal list of peer-to-peer transfers.
 * Uses integer paise internally and matches the largest debtor with the
 * largest creditor greedily.
 * @param {Record<string, number>} balances
 * @returns {Array<{ from: string, to: string, amount: number }>}
 */
export function settleDebts(balances) {
  const creditors = [];
  const debtors = [];

  for (const [person, amount] of Object.entries(balances ?? {})) {
    const paise = Math.round((Number(amount) || 0) * 100);
    if (paise > 0) {
      creditors.push({ person, paise });
    } else if (paise < 0) {
      debtors.push({ person, paise: -paise });
    }
  }

  const transfers = [];

  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort((a, b) => b.paise - a.paise || a.person.localeCompare(b.person));
    debtors.sort((a, b) => b.paise - a.paise || a.person.localeCompare(b.person));

    const creditor = creditors[0];
    const debtor = debtors[0];
    const transferPaise = Math.min(creditor.paise, debtor.paise);

    if (transferPaise > 0) {
      transfers.push({
        from: debtor.person,
        to: creditor.person,
        amount: transferPaise / 100,
      });
    }

    creditor.paise -= transferPaise;
    debtor.paise -= transferPaise;

    if (creditor.paise === 0) creditors.shift();
    if (debtor.paise === 0) debtors.shift();
  }

  return transfers;
}
