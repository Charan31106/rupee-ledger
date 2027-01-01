import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildUpiLink, lookupUpiId, validateUpiEntry } from '../src/upi.js';

describe('buildUpiLink', () => {
  it('encodes a valid INR UPI deep link', () => {
    const res = buildUpiLink({
      vpa: 'asha@okaxis',
      name: 'Asha',
      amount: 250.5,
      note: 'Dinner split',
    });
    assert.equal(res.ok, true);
    assert.ok(res.url.startsWith('upi://pay?'));
    assert.ok(res.url.includes('pa=asha%40okaxis'));
    assert.ok(res.url.includes('am=250.50'));
    assert.ok(res.url.includes('cu=INR'));
  });

  it('rejects malformed UPI IDs and non-positive amounts', () => {
    assert.equal(buildUpiLink({ vpa: 'invalid-upi', name: 'Asha', amount: 100 }).ok, false);
    assert.equal(buildUpiLink({ vpa: 'asha@okaxis', name: 'Asha', amount: 0 }).ok, false);
  });
});

describe('UPI address book helpers', () => {
  it('validates contact name and UPI ID pairs', () => {
    assert.deepEqual(validateUpiEntry(' Asha ', ' asha@okaxis '), {
      ok: true,
      name: 'Asha',
      vpa: 'asha@okaxis',
    });
    assert.equal(validateUpiEntry('', 'asha@okaxis').ok, false);
    assert.equal(validateUpiEntry('Asha', 'bad-vpa').ok, false);
  });

  it('looks up saved UPI IDs case-insensitively', () => {
    const book = { Asha: 'asha@okaxis', Vikram: 'vikram@ybl' };
    assert.equal(lookupUpiId(book, 'asha'), 'asha@okaxis');
    assert.equal(lookupUpiId(book, '  VIKRAM '), 'vikram@ybl');
    assert.equal(lookupUpiId(book, 'Unknown'), null);
  });
});
