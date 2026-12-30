import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeBalances,
  parseParticipants,
  summarizeExpenses,
  validateExpense,
} from '../src/ledger.js';

describe('parseParticipants', () => {
  it('deduplicates names case-insensitively and trims whitespace', () => {
    assert.deepEqual(
      parseParticipants(' You, Asha , asha, Vikram, ', 'You'),
      ['You', 'Asha', 'Vikram'],
    );
  });

  it('defaults to paidBy when empty', () => {
    assert.deepEqual(parseParticipants('   ', 'Charan'), ['Charan']);
  });
});

describe('validateExpense', () => {
  it('accepts a valid expense and rounds amount to 2 decimal places', () => {
    const res = validateExpense({
      description: '  Team Lunch  ',
      amount: '450.567',
      category: 'Food',
      paidBy: 'Charan',
      date: '2026-12-30',
      participants: 'Charan, Asha',
    });
    assert.equal(res.ok, true);
    assert.equal(res.value.description, 'Team Lunch');
    assert.equal(res.value.amount, 450.57);
    assert.deepEqual(res.value.participants, ['Charan', 'Asha']);
  });

  it('rejects non-positive amounts', () => {
    const res = validateExpense({
      description: 'Tea',
      amount: 0,
      category: 'Food',
      paidBy: 'Charan',
      date: '2026-12-30',
    });
    assert.equal(res.ok, false);
  });

  it('rejects invalid categories', () => {
    const res = validateExpense({
      description: 'Mystery',
      amount: 100,
      category: 'Invalid',
      paidBy: 'Charan',
      date: '2026-12-30',
    });
    assert.equal(res.ok, false);
  });
});

describe('summarizeExpenses', () => {
  it('computes total, count, average, and category breakdown', () => {
    const summary = summarizeExpenses([
      { amount: 100, category: 'Food' },
      { amount: 250.5, category: 'Transport' },
      { amount: 49.5, category: 'Food' },
    ]);
    assert.equal(summary.total, 400);
    assert.equal(summary.count, 3);
    assert.equal(summary.average, 133.33);
    assert.equal(summary.categoryCount, 2);
    assert.deepEqual(summary.byCategory, { Food: 149.5, Transport: 250.5 });
  });
});

describe('computeBalances', () => {
  it('splits evenly with integer-paise remainder handling so balances sum to zero', () => {
    const balances = computeBalances([
      {
        amount: 100,
        paidBy: 'Asha',
        participants: ['Asha', 'Charan', 'Vikram'],
      },
    ]);
    assert.equal(balances.Asha, 66.66);
    assert.equal(balances.Charan, -33.33);
    assert.equal(balances.Vikram, -33.33);
    const sum = Object.values(balances).reduce((acc, v) => acc + v, 0);
    assert.equal(Math.round(sum * 100), 0);
  });
});
