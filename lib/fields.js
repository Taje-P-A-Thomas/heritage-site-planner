import { str, num, fail } from '@pillar/core/route';
/** @param {unknown} v @param {number} d @param {number} lo @param {number} hi */
const c = (v, d, lo, hi) => Math.min(hi, Math.max(lo, num(v, d)));
/**
 * A site's fields from a request body, checked and kept in range. Fields not sent keep their value.
 * @param {Record<string, unknown>} b
 * @param {Partial<import('./types.js').Site>} [cur]
 */
export function siteFields(b, cur = {}) {
  /** @type {Record<string, unknown>} */
  const v = { ...cur, ...b };
  const name = str(v.name, 80);
  if (!name) throw fail(400, 'Name the site.');
  const season =
    Array.isArray(v.season) && v.season.length === 12
      ? v.season.map((/** @type {unknown} */ x) => c(x, 1, 0, 5))
      : [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  if (!season.some((x) => x > 0)) throw fail(400, 'At least one month needs visitors.');
  const capacity = c(v.capacity, 500, 1, 1e6);
  const hard_cap = Math.max(capacity, c(v.hard_cap, capacity * 1.5, 1, 1e6));
  return {
    name,
    kind: str(v.kind, 60),
    inspired_by: str(v.inspired_by, 160),
    description: str(v.description, 1000),
    capacity,
    hard_cap,
    open_days: Math.round(c(v.open_days, 26, 1, 31)),
    season,
    staff_monthly: c(v.staff_monthly, 0, 0, 1e10),
    preservation_monthly: c(v.preservation_monthly, 0, 0, 1e10),
    wear_cost: c(v.wear_cost, 0, 0, 1e6),
    sensitivity: c(v.sensitivity, 1, 0.1, 5),
    condition: c(v.condition, 70, 0, 100),
    fx: c(v.fx, 157, 1, 10000),
    color: /^#[0-9a-f]{6}$/i.test(/** @type {string} */ (v.color || ''))
      ? /** @type {string} */ (v.color)
      : '#7c4a2d',
  };
}
/**
 * @param {Record<string, unknown>} b
 * @param {Partial<import('./types.js').Tier>} [cur]
 */
export function tierFields(b, cur = {}) {
  /** @type {Record<string, unknown>} */
  const v = { ...cur, ...b };
  const name = str(v.name, 60);
  if (!name) throw fail(400, 'Name the visitor tier.');
  return {
    name,
    currency: /** @type {'JMD' | 'USD'} */ (v.currency === 'USD' ? 'USD' : 'JMD'),
    price: c(v.price, 0, 0, 1e7),
    share: c(v.share, 0, 0, 100),
    spend_jmd: c(v.spend_jmd, 0, 0, 1e7),
    wear: c(v.wear, 1, 0, 5),
  };
}
/** @param {unknown} v @param {string} [pre] @returns {string} the month's first day */
export const monthDate = (v, pre = '') => {
  const s = String(v || '').slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) throw fail(400, `${pre}Month must be YYYY-MM.`);
  return s + '-01';
};
