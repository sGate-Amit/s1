/** Money + text formatting helpers. */

/**
 * Format a Medusa amount. Medusa v2 Store API already returns major-unit
 * decimal amounts (e.g. 20 = $20.00) on calculated prices, so we format
 * directly with Intl rather than dividing by 100.
 */
export function money(amount: number | null | undefined, currency = 'usd'): string {
  if (amount == null || Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Build an SEO-friendly, human-readable excerpt. */
export function excerpt(s: string | null | undefined, n = 160): string {
  if (!s) return '';
  const clean = s.replace(/\s+/g, ' ').trim();
  return clean.length > n ? clean.slice(0, n - 1).trimEnd() + '…' : clean;
}
