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
