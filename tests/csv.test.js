import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escapeCSVCell, expensesToCSV } from '../src/csv.js';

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
