import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeBalances,
  parseParticipants,
  settleDebts,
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

  it('honors explicit customSplits shares when provided', () => {
    const balances = computeBalances([
      {
        amount: 500,
        paidBy: 'You',
        participants: ['You', 'Asha', 'Vikram'],
        customSplits: [
          { person: 'You', amount: 100 },
          { person: 'Asha', amount: 250 },
          { person: 'Vikram', amount: 150 },
        ],
      },
    ]);
    assert.equal(balances.You, 400);
    assert.equal(balances.Asha, -250);
    assert.equal(balances.Vikram, -150);
  });
});

describe('settleDebts', () => {
  it('returns empty list when all balances are settled', () => {
    assert.deepEqual(settleDebts({ Asha: 0, Charan: 0 }), []);
  });

  it('cancels circular debts to zero transfers', () => {
    const balances = computeBalances([
      { amount: 300, paidBy: 'Asha', participants: ['Asha', 'Charan', 'Vikram'] },
      { amount: 300, paidBy: 'Charan', participants: ['Asha', 'Charan', 'Vikram'] },
      { amount: 300, paidBy: 'Vikram', participants: ['Asha', 'Charan', 'Vikram'] },
    ]);
    assert.deepEqual(settleDebts(balances), []);
  });

  it('minimizes transfers across multi-person balances including remainders', () => {
    const transfers = settleDebts({
      Asha: 66.66,
      Charan: -33.33,
      Vikram: -33.33,
    });
    assert.deepEqual(transfers, [
      { from: 'Charan', to: 'Asha', amount: 33.33 },
      { from: 'Vikram', to: 'Asha', amount: 33.33 },
    ]);
  });

  it('handles asymmetric group balances in minimal greedy steps', () => {
    const transfers = settleDebts({
      Asha: 500,
      Charan: -300,
      Vikram: -200,
    });
    assert.deepEqual(transfers, [
      { from: 'Charan', to: 'Asha', amount: 300 },
      { from: 'Vikram', to: 'Asha', amount: 200 },
    ]);
  });
});
