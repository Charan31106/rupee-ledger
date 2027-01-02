import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_RATES_TO_INR,
  convertToINR,
  formatCurrency,
  validateRate,
} from '../src/currency.js';

describe('convertToINR', () => {
  it('passes INR amounts through unchanged rounded to 2 decimals', () => {
    assert.deepEqual(convertToINR(125.456, 'INR'), {
      ok: true,
      currency: 'INR',
      rate: 1,
      amountINR: 125.46,
    });
  });

  it('converts foreign currency using default or custom offline rates', () => {
    const def = convertToINR(10, 'USD', DEFAULT_RATES_TO_INR);
    assert.equal(def.ok, true);
    assert.equal(def.amountINR, 840);

    const custom = convertToINR(10, 'USD', { USD: 86.5 });
    assert.equal(custom.ok, true);
    assert.equal(custom.amountINR, 865);
    assert.equal(custom.rate, 86.5);
  });

  it('rejects unknown currencies and non-positive amounts', () => {
    assert.equal(convertToINR(10, 'XYZ', {}).ok, false);
    assert.equal(convertToINR(0, 'USD').ok, false);
  });
});

describe('validateRate', () => {
  it('accepts valid foreign currency rates and rejects INR or non-positive values', () => {
    assert.deepEqual(validateRate('eur', 92.34567), { ok: true, code: 'EUR', rate: 92.3457 });
    assert.equal(validateRate('INR', 1).ok, false);
    assert.equal(validateRate('USD', -5).ok, false);
  });
});

describe('formatCurrency', () => {
  it('formats INR and foreign currencies cleanly', () => {
    assert.match(formatCurrency(840, 'INR'), /840\.00/);
    assert.match(formatCurrency(10, 'USD'), /10\.00/);
  });
});
