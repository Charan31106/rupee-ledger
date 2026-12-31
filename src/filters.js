/**
 * Filter expenses by free-text query, category, and YYYY-MM month.
 * Does not mutate the source array.
 * @param {Array<{ description?: string, paidBy?: string, category?: string, date?: string }>} expenses
 * @param {{ query?: string, category?: string, month?: string }} criteria
 */
export function filterExpenses(expenses, criteria = {}) {
  const query = String(criteria.query ?? '').trim().toLowerCase();
  const category = String(criteria.category ?? '').trim();
  const month = String(criteria.month ?? '').trim();

  return (Array.isArray(expenses) ? expenses : []).filter((exp) => {
    if (month && month !== 'all') {
      if (!String(exp.date ?? '').startsWith(month)) return false;
    }
    if (category && category !== 'all') {
      if (exp.category !== category) return false;
    }
    if (query) {
      const hay = `${exp.description ?? ''} ${exp.paidBy ?? ''} ${exp.category ?? ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}
