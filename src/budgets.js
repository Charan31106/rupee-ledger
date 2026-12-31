/**
 * Evaluate spending against a budget cap.
 * Status is 'ok' (<80%), 'warning' (80%-99.99%), or 'exceeded' (>=100%).
 * @param {number} spent
 * @param {number} limit
 */
export function evaluateBudget(spent, limit) {
  const safeSpent = Math.max(0, Number(spent) || 0);
  const safeLimit = Number(limit) || 0;

  if (safeLimit <= 0) {
    return { spent: safeSpent, limit: 0, remaining: 0, percent: 0, status: 'unset' };
  }

  const ratio = (safeSpent / safeLimit) * 100;
  const percent = Math.round(ratio * 10) / 10;
  const remaining = Math.round((safeLimit - safeSpent) * 100) / 100;
  const status = safeSpent >= safeLimit ? 'exceeded' : ratio >= 80 ? 'warning' : 'ok';

  return { spent: safeSpent, limit: safeLimit, remaining, percent, status };
}

/**
 * Compute budget status across overall and per-category caps.
 * @param {{ total: number, byCategory: Record<string, number> }} summary
 * @param {{ overall?: number, categories?: Record<string, number> }} budgets
 */
export function evaluateAllBudgets(summary, budgets = {}) {
  const overall = evaluateBudget(summary?.total ?? 0, budgets?.overall ?? 0);
  const categories = {};

  for (const [cat, limit] of Object.entries(budgets?.categories ?? {})) {
    if (Number(limit) > 0) {
      categories[cat] = evaluateBudget(summary?.byCategory?.[cat] ?? 0, limit);
    }
  }

  return { overall, categories };
}
