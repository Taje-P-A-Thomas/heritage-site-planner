import { F, fix } from '@pillar/core/fmt';
export const jmd = (v) => (Number.isFinite(v) ? F.m(v, 'JMD', 0) : '—');
export const jk = (v) => (Number.isFinite(v) ? F.k(v, 'JMD') : '—');
export const n0 = (v) => (Number.isFinite(v) ? F.n(v) : '—');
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
export const monthLabel = (k) => {
  const [y, m] = k.split('-');
  return `${MONTHS[+m - 1]} ${y.slice(2)}`;
};
export const siteParts = (d, sid) => ({
  site: d.sites.find((s) => s.id === sid),
  tiers: d.tiers.filter((t) => t.site_id === sid),
  scenarios: d.scenarios.filter((s) => s.site_id === sid),
});
export const baselineOf = (scs) => scs.find((s) => s.is_baseline) || scs[0];
