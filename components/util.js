import { F, fix } from '@pillar/core/fmt';
/** @param {number | null | undefined} v */
export const jmd = (v) => (Number.isFinite(v) ? F.m(v, 'JMD', 0) : '—');
/** @param {number | null | undefined} v */
export const jk = (v) => (Number.isFinite(v) ? F.k(v, 'JMD') : '—');
/** @param {number | null | undefined} v */
export const n0 = (v) => (Number.isFinite(v) ? F.n(v) : '—');
/** @param {number | null | undefined} v a share, 0.5 for 50% @param {number} [d] */
export const pct = (v, d = 0) => (v == null || !Number.isFinite(v) ? '—' : `${fix(v * 100, d)}%`);
export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
/** @param {string} k YYYY-MM */
export const monthLabel = (k) => {
  const [y, m] = k.split('-');
  return `${MONTHS[+m - 1]} ${y.slice(2)}`;
};
/**
 * One site's record, tiers and scenarios.
 * @param {import('@/lib/types').AllData} d
 * @param {number} sid
 */
export const siteParts = (d, sid) => ({
  site: d.sites.find((s) => s.id === sid),
  tiers: d.tiers.filter((t) => t.site_id === sid),
  scenarios: d.scenarios.filter((s) => s.site_id === sid),
});
/** @param {import('@/lib/types').Scenario[]} scs */
export const baselineOf = (scs) => scs.find((s) => s.is_baseline) || scs[0];
