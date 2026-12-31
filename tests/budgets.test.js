import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateAllBudgets, evaluateBudget } from '../src/budgets.js';

describe('evaluateBudget', () => {
  it('marks unset when limit is zero or negative', () => {
    assert.equal(evaluateBudget(250, 0).status, 'unset');
  });

  it('returns ok below 80%, warning at 80-99%, and exceeded at 100%+', () => {
    assert.equal(evaluateBudget(500, 1000).status, 'ok');
    assert.equal(evaluateBudget(800, 1000).status, 'warning');
    assert.equal(evaluateBudget(1050, 1000).status, 'exceeded');
    assert.equal(evaluateBudget(1050, 1000).remaining, -50);
  });
});

describe('evaluateAllBudgets', () => {
  it('evaluates overall and configured category budgets', () => {
    const res = evaluateAllBudgets(
      { total: 900, byCategory: { Food: 600, Transport: 300 } },
      { overall: 1000, categories: { Food: 500, Transport: 0 } },
    );
    assert.equal(res.overall.status, 'warning');
    assert.equal(res.categories.Food.status, 'exceeded');
    assert.equal(res.categories.Transport, undefined);
  });
});
