import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escapeCSVCell, expensesToCSV, parseCSVLine, parseExpensesCSV } from '../src/csv.js';
import { validateExpense } from '../src/ledger.js';

describe('escapeCSVCell', () => {
  it('quotes cells containing commas, quotes, or newlines', () => {
    assert.equal(escapeCSVCell('Tea, Snacks'), '"Tea, Snacks"');
    assert.equal(escapeCSVCell('Say "hi"'), '"Say ""hi"""');
  });

  it('neutralizes leading formula characters', () => {
    assert.equal(escapeCSVCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
    assert.equal(escapeCSVCell('+100'), "'+100");
  });
});

describe('expensesToCSV', () => {
  it('exports header and formatted rows with CRLF endings', () => {
    const csv = expensesToCSV([
      {
        date: '2026-12-31',
        description: 'Dinner, Café',
        category: 'Food',
        paidBy: 'Charan',
        participants: ['Charan', 'Asha'],
        amount: 420.5,
      },
    ]);
    const lines = csv.split('\r\n');
    assert.equal(lines.length, 2);
    assert.equal(lines[0], 'date,description,category,paidBy,participants,amount');
    assert.equal(lines[1], '2026-12-31,"Dinner, Café",Food,Charan,Charan | Asha,420.50');
  });
});

describe('parseCSVLine', () => {
  it('handles quoted commas and escaped double quotes', () => {
    assert.deepEqual(
      parseCSVLine('2026-12-31,"Tea, ""Special""",Food,You,You | Asha,120.00'),
      ['2026-12-31', 'Tea, "Special"', 'Food', 'You', 'You | Asha', '120.00'],
    );
  });
});

describe('parseExpensesCSV', () => {
  it('parses valid rows, skips invalid rows, and detects duplicates', () => {
    const existing = [
      { date: '2026-12-30', description: 'Coffee', category: 'Food', paidBy: 'You', amount: 80 },
    ];
    const csv = [
      'date,description,category,paidBy,participants,amount',
      '2026-12-30,Coffee,Food,You,You,80.00',
      '2026-12-31,Groceries,Food,You,You | Asha,550.00',
      'bad-date,Broken,Food,You,You,-10',
    ].join('\n');

    const result = parseExpensesCSV(csv, existing, validateExpense);
    assert.equal(result.valid.length, 1);
    assert.equal(result.duplicates, 1);
    assert.equal(result.skipped, 1);
    assert.equal(result.valid[0].description, 'Groceries');
  });
});
