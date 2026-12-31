import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCategoryBreakdown, computeMonthDelta, formatMonthLabel, shiftMonth } from '../src/analytics.js';

describe('month helpers', () => {
  it('shifts months cleanly across year boundaries', () => {
    assert.equal(shiftMonth('2026-12', 1), '2027-01');
    assert.equal(shiftMonth('2026-01', -1), '2025-12');
  });

  it('formats YYYY-MM month labels cleanly', () => {
    assert.match(formatMonthLabel('2026-12'), /Dec.*2026/);
  });

  it('computes month-over-month diff and percentage', () => {
    assert.deepEqual(computeMonthDelta(1200, 1000), { diff: 200, percent: 20 });
    assert.deepEqual(computeMonthDelta(500, 0), { diff: 500, percent: null });
  });
});

describe('buildCategoryBreakdown', () => {
  it('sorts categories descending by amount and computes share percentages', () => {
    const res = buildCategoryBreakdown({ Food: 300, Rent: 700, Other: 0 });
    assert.deepEqual(res, [
      { category: 'Rent', amount: 700, percent: 70 },
      { category: 'Food', amount: 300, percent: 30 },
    ]);
  });
});
