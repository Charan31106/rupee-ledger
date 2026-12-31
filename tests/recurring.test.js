import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { billToExpenseDraft, isBillPaidForMonth, toggleBillPaid } from '../src/recurring.js';

describe('recurring bills helpers', () => {
  it('toggles paid state immutably per month', () => {
    const bill = { id: 'b1', name: 'Wi-Fi', paidMonths: ['2026-11'] };
    const paid = toggleBillPaid(bill, '2026-12');
    assert.equal(isBillPaidForMonth(paid, '2026-12'), true);
    assert.equal(isBillPaidForMonth(bill, '2026-12'), false);
    const unpaid = toggleBillPaid(paid, '2026-12');
    assert.equal(isBillPaidForMonth(unpaid, '2026-12'), false);
  });

  it('clamps dueDay to the final day of shorter months', () => {
    const draft = billToExpenseDraft(
      { name: 'Rent', amount: 15000, category: 'Rent', dueDay: 31, paidBy: 'You' },
      '2026-02',
    );
    assert.equal(draft.date, '2026-02-28');
    assert.equal(draft.description, 'Rent (Recurring)');
  });
});
