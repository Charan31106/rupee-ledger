import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filterExpenses } from '../src/filters.js';

const SAMPLE = [
  { description: 'Metro Pass', category: 'Transport', paidBy: 'You', date: '2026-12-05' },
  { description: 'Team Lunch', category: 'Food', paidBy: 'Asha', date: '2026-12-12' },
  { description: 'Electric Bill', category: 'Utilities', paidBy: 'You', date: '2026-11-28' },
];

describe('filterExpenses', () => {
  it('filters by case-insensitive search query across description and payer', () => {
    assert.equal(filterExpenses(SAMPLE, { query: 'asha' }).length, 1);
    assert.equal(filterExpenses(SAMPLE, { query: 'METRO' }).length, 1);
  });

  it('filters by exact category and month prefix', () => {
    assert.equal(filterExpenses(SAMPLE, { category: 'Food' }).length, 1);
    assert.equal(filterExpenses(SAMPLE, { month: '2026-12' }).length, 2);
    assert.equal(filterExpenses(SAMPLE, { month: '2026-12', category: 'Transport' }).length, 1);
  });

  it('returns all expenses when criteria are empty or all', () => {
    assert.equal(filterExpenses(SAMPLE, { query: '', category: 'all', month: 'all' }).length, 3);
  });
});
