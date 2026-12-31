/**
 * Check whether a recurring bill is marked paid for a given YYYY-MM month.
 * @param {{ paidMonths?: string[] }} bill
 * @param {string} monthKey
 */
export function isBillPaidForMonth(bill, monthKey) {
  return Array.isArray(bill?.paidMonths) && bill.paidMonths.includes(monthKey);
}

/**
 * Toggle paid status for a recurring bill in a given month without mutating input.
 * @param {{ paidMonths?: string[] }} bill
 * @param {string} monthKey
 */
export function toggleBillPaid(bill, monthKey) {
  const current = new Set(Array.isArray(bill?.paidMonths) ? bill.paidMonths : []);
  if (current.has(monthKey)) {
    current.delete(monthKey);
  } else {
    current.add(monthKey);
  }
  return { ...bill, paidMonths: [...current].sort() };
}

/**
 * Convert a recurring bill into an expense draft dated for the given YYYY-MM month.
 * Clamps the due day to the last valid day of that month (e.g. Feb 28/29).
 * @param {{ name: string, amount: number, category: string, dueDay: number, paidBy?: string }} bill
 * @param {string} monthKey
 */
export function billToExpenseDraft(bill, monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const maxDay = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(Math.max(1, Number(bill.dueDay) || 1), maxDay);
  const date = `${year}-${String(month).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  const paidBy = String(bill.paidBy || 'You').trim();

  return {
    description: `${bill.name} (Recurring)`,
    amount: Math.round((Number(bill.amount) || 0) * 100) / 100,
    category: bill.category || 'Utilities',
    paidBy,
    date,
    participants: [paidBy],
  };
}
