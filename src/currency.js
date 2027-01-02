/**
 * Default offline reference exchange rates (1 unit of currency → INR).
 * Users can override any rate locally in Travel Currency settings.
 */
export const DEFAULT_RATES_TO_INR = {
  INR: 1,
  USD: 84.0,
  EUR: 91.0,
  GBP: 106.5,
  AED: 22.87,
  SGD: 62.5,
  JPY: 0.56,
  THB: 2.45,
  AUD: 54.8,
  CAD: 60.2,
};

export const CURRENCY_CODES = Object.keys(DEFAULT_RATES_TO_INR);

/**
 * Validate a custom offline exchange rate (1 unit of foreign currency in INR).
 * @param {string} code
 * @param {number} rate
 */
export function validateRate(code, rate) {
  const upper = String(code ?? '').trim().toUpperCase();
  if (!CURRENCY_CODES.includes(upper) || upper === 'INR') {
    return { ok: false, error: 'Select a valid foreign currency code.' };
  }
  const num = Number(rate);
  if (!Number.isFinite(num) || num <= 0) {
    return { ok: false, error: 'Exchange rate must be greater than zero.' };
  }
  return { ok: true, code: upper, rate: Math.round(num * 10000) / 10000 };
}

/**
 * Convert an amount in the given currency into INR using the provided rate table.
 * @param {number} amount
 * @param {string} currency
 * @param {Record<string, number>} rates
 */
export function convertToINR(amount, currency = 'INR', rates = DEFAULT_RATES_TO_INR) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) {
    return { ok: false, error: 'Amount must be greater than zero.' };
  }

  const code = String(currency ?? 'INR').trim().toUpperCase();
  if (code === 'INR') {
    return { ok: true, currency: 'INR', rate: 1, amountINR: Math.round(num * 100) / 100 };
  }

  const rate = Number(rates?.[code] ?? DEFAULT_RATES_TO_INR[code]);
  if (!Number.isFinite(rate) || rate <= 0) {
    return { ok: false, error: `No valid exchange rate found for ${code}.` };
  }

  const amountINR = Math.round(num * rate * 100) / 100;
  return { ok: true, currency: code, rate, amountINR };
}

/**
 * Format an amount with its currency symbol/code.
 * @param {number} amount
 * @param {string} currency
 */
export function formatCurrency(amount, currency = 'INR') {
  const safe = Number.isFinite(amount) ? amount : 0;
  const code = String(currency ?? 'INR').trim().toUpperCase();
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: code === 'JPY' ? 0 : 2,
      maximumFractionDigits: code === 'JPY' ? 0 : 2,
    }).format(safe);
  } catch {
    return `${code} ${safe.toFixed(2)}`;
  }
}
