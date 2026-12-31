import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeExactSplits, computePercentageSplits } from '../src/splits.js';

describe('computeExactSplits', () => {
  it('accepts splits matching total exactly', () => {
    const res = computeExactSplits(300, [
      { person: 'You', amount: 120 },
      { person: 'Asha', amount: 180 },
    ]);
    assert.equal(res.ok, true);
    assert.equal(res.shares[1].amount, 180);
  });

  it('rejects splits that do not sum to total', () => {
    const res = computeExactSplits(300, [
      { person: 'You', amount: 100 },
      { person: 'Asha', amount: 150 },
    ]);
    assert.equal(res.ok, false);
  });
});

describe('computePercentageSplits', () => {
  it('allocates rounding remainder so shares sum exactly to total', () => {
    const res = computePercentageSplits(100, [
      { person: 'You', percent: 33.33 },
      { person: 'Asha', percent: 33.33 },
      { person: 'Vikram', percent: 33.34 },
    ]);
    assert.equal(res.ok, true);
    const total = res.shares.reduce((acc, s) => acc + Math.round(s.amount * 100), 0);
    assert.equal(total, 10000);
  });

  it('rejects percentages not totaling 100', () => {
    const res = computePercentageSplits(200, [
      { person: 'You', percent: 60 },
      { person: 'Asha', percent: 30 },
    ]);
    assert.equal(res.ok, false);
  });
});
