/**
 * Validate and normalize exact-amount splits so shares sum exactly to total (in paise).
 * @param {number} totalAmount
 * @param {Array<{ person: string, amount: number }>} entries
 */
export function computeExactSplits(totalAmount, entries) {
  const totalPaise = Math.round((Number(totalAmount) || 0) * 100);
  if (totalPaise <= 0) {
    return { ok: false, error: 'Total amount must be greater than zero.' };
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    return { ok: false, error: 'Provide at least one participant split.' };
  }

  let sumPaise = 0;
  const shares = [];

  for (const entry of entries) {
    const person = String(entry?.person ?? '').trim();
    const paise = Math.round((Number(entry?.amount) || 0) * 100);
    if (!person) return { ok: false, error: 'Each split entry must have a name.' };
    if (paise < 0) return { ok: false, error: 'Split amounts cannot be negative.' };
    sumPaise += paise;
    shares.push({ person, amount: paise / 100 });
  }

  if (sumPaise !== totalPaise) {
    return {
      ok: false,
      error: `Split amounts sum to ₹${(sumPaise / 100).toFixed(2)}, expected ₹${(totalPaise / 100).toFixed(2)}.`,
    };
  }

  return { ok: true, shares };
}

/**
 * Compute rupee shares from percentages that sum to 100%.
 * Assigns any 1-paise rounding remainder to the first participant(s).
 * @param {number} totalAmount
 * @param {Array<{ person: string, percent: number }>} entries
 */
export function computePercentageSplits(totalAmount, entries) {
  const totalPaise = Math.round((Number(totalAmount) || 0) * 100);
  if (totalPaise <= 0) {
    return { ok: false, error: 'Total amount must be greater than zero.' };
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    return { ok: false, error: 'Provide at least one participant percentage.' };
  }

  const pctSum = entries.reduce((acc, e) => acc + (Number(e?.percent) || 0), 0);
  if (Math.abs(pctSum - 100) > 0.01) {
    return { ok: false, error: `Percentages must sum to 100% (currently ${pctSum.toFixed(2)}%).` };
  }

  const shares = [];
  let allocated = 0;

  for (const entry of entries) {
    const person = String(entry?.person ?? '').trim();
    const pct = Number(entry?.percent) || 0;
    if (!person) return { ok: false, error: 'Each split entry must have a name.' };
    if (pct < 0) return { ok: false, error: 'Percentages cannot be negative.' };
    const paise = Math.floor((totalPaise * pct) / 100);
    allocated += paise;
    shares.push({ person, paise });
  }

  let remainder = totalPaise - allocated;
  for (let i = 0; remainder > 0 && i < shares.length; i += 1) {
    shares[i].paise += 1;
    remainder -= 1;
  }

  return { ok: true, shares: shares.map((s) => ({ person: s.person, amount: s.paise / 100 })) };
}
