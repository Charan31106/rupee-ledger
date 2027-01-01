/**
 * Build a standard NPCI UPI deep link for settling a peer-to-peer balance.
 * @param {{ vpa: string, name: string, amount: number, note?: string }} params
 * @returns {{ ok: true, url: string } | { ok: false, error: string }}
 */
export function buildUpiLink({ vpa, name, amount, note = 'Rupee Ledger settlement' }) {
  const cleanVpa = String(vpa ?? '').trim();
  if (!/^[\w.-]+@[\w.-]+$/.test(cleanVpa)) {
    return { ok: false, error: 'Enter a valid UPI ID (e.g. name@bank).' };
  }

  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return { ok: false, error: 'Settlement amount must be greater than zero.' };
  }

  const query = new URLSearchParams({
    pa: cleanVpa,
    pn: String(name ?? '').trim() || cleanVpa,
    am: numAmount.toFixed(2),
    cu: 'INR',
    tn: String(note ?? '').trim().slice(0, 80),
  });

  return { ok: true, url: `upi://pay?${query.toString()}` };
}

/**
 * Validate a contact name and UPI ID pair before saving to the address book.
 * @param {string} name
 * @param {string} vpa
 */
export function validateUpiEntry(name, vpa) {
  const cleanName = String(name ?? '').trim();
  if (!cleanName) {
    return { ok: false, error: 'Enter a contact name.' };
  }
  const cleanVpa = String(vpa ?? '').trim();
  if (!/^[\w.-]+@[\w.-]+$/.test(cleanVpa)) {
    return { ok: false, error: 'Enter a valid UPI ID (e.g. name@bank).' };
  }
  return { ok: true, name: cleanName, vpa: cleanVpa };
}

/**
 * Case-insensitively look up a saved UPI ID by contact name.
 * @param {Record<string, string>} book
 * @param {string} name
 * @returns {string | null}
 */
export function lookupUpiId(book, name) {
  const target = String(name ?? '').trim().toLowerCase();
  if (!target || !book || typeof book !== 'object') return null;
  for (const [key, vpa] of Object.entries(book)) {
    if (key.trim().toLowerCase() === target && typeof vpa === 'string' && vpa.trim()) {
      return vpa.trim();
    }
  }
  return null;
}
