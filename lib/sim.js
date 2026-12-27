// Pure simulation of a heritage site's visitors, money and physical condition. Money in JMD.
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
/** @typedef {typeof DEFAULT_LEVERS} Levers */
/** @typedef {keyof Levers} LeverKey */
export const DEFAULT_LEVERS = {
  annual_visitors: 150000,
  growth_pct: 4,
  price_change_pct: 0,
  daily_cap: 0,
  fund_pct: 10,
  restoration_jmd: 20000000,
  secondary_margin: 35,
  elasticity: 0.4,
  years: 5,
};
/** @type {[LeverKey, string, string, number][]} lever, label, unit, step */
export const LEVER_META = [
  ['annual_visitors', 'Visitor demand, year 1', 'visits', 5000],
  ['growth_pct', 'Demand growth', '%/yr', 0.5],
  ['price_change_pct', 'Ticket price change', '%', 5],
  ['elasticity', 'Price sensitivity', '0–2', 0.1],
  ['daily_cap', 'Daily entry cap (0 = site maximum)', 'visits/day', 25],
  ['fund_pct', 'Share of tickets to preservation fund', '%', 1],
  ['restoration_jmd', 'Extra restoration budget', 'J$/yr', 1000000],
  ['secondary_margin', 'Margin on food & shop sales', '%', 1],
  ['years', 'Years to simulate', '', 1],
];
/** @param {unknown} v @param {number} d */
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
/**
 * Every lever as a number within its range; missing or bad values take the default.
 * @param {Partial<Record<LeverKey, unknown>>} [l]
 * @returns {Levers}
 */
export function cleanLevers(l = {}) {
  const o = /** @type {Levers} */ ({});
  for (const [k, d] of Object.entries(DEFAULT_LEVERS))
    o[/** @type {LeverKey} */ (k)] = num(l[/** @type {LeverKey} */ (k)], d);
  o.annual_visitors = Math.max(0, Math.min(5e6, o.annual_visitors));
  o.growth_pct = Math.max(-50, Math.min(50, o.growth_pct));
  o.price_change_pct = Math.max(-90, Math.min(300, o.price_change_pct));
  o.daily_cap = Math.max(0, Math.min(1e5, o.daily_cap));
  o.fund_pct = Math.max(0, Math.min(100, o.fund_pct));
  o.restoration_jmd = Math.max(0, Math.min(1e10, o.restoration_jmd));
  o.secondary_margin = Math.max(0, Math.min(100, o.secondary_margin));
  o.elasticity = Math.max(0, Math.min(2, o.elasticity));
  o.years = Math.round(Math.max(1, Math.min(10, o.years)));
  return o;
}
/**
 * The site fields the simulation reads.
 * @typedef {Pick<import('./types.js').Site, 'capacity' | 'hard_cap' | 'open_days' | 'staff_monthly'
 *   | 'preservation_monthly' | 'wear_cost' | 'sensitivity' | 'condition' | 'fx'> & { season?: number[] }} SimSite
 */
/** @typedef {Pick<import('./types.js').Tier, 'currency' | 'price' | 'share' | 'spend_jmd' | 'wear'>} SimTier */
/** @typedef {ReturnType<typeof simulate<SimTier>>} Simulation */
/**
 * Month by month: visitors, money in and out, and the site's condition.
 * @template {SimTier} TT
 * @param {SimSite} site
 * @param {TT[]} tiers
 * @param {Partial<Record<LeverKey, unknown>>} [levers0]
 */
export function simulate(site, tiers, levers0) {
  const L = cleanLevers(levers0);
  const season = (site.season?.length === 12 ? site.season : Array(12).fill(1)).map((x) =>
    Math.max(0, +x || 0),
  );
  const sTot = season.reduce((a, b) => a + b, 0) || 1;
  const shareT = tiers.reduce((a, t) => a + Math.max(0, +t.share), 0) || 1;
  const T = tiers.map((t) => ({
    ...t,
    w: Math.max(0, +t.share) / shareT,
    priceJ: +t.price * (t.currency === 'USD' ? site.fx : 1) * (1 + L.price_change_pct / 100),
  }));
  const avgPrice = T.reduce((a, t) => a + t.w * t.priceJ, 0);
  const avgSpend = T.reduce((a, t) => a + t.w * +t.spend_jmd, 0);
  const avgWear = T.reduce((a, t) => a + t.w * +t.wear, 0);
  const demandMult = Math.max(0.05, 1 - L.elasticity * (L.price_change_pct / 100));
  const cap = L.daily_cap > 0 ? Math.min(L.daily_cap, site.hard_cap) : site.hard_cap;
  const days = site.open_days;
  let cond = +site.condition;
  const months = [];
  const years = [];
  for (let y = 0; y < L.years; y++) {
    const Y = {
      y: y + 1,
      demand: 0,
      admitted: 0,
      turned: 0,
      tickets: 0,
      secondary: 0,
      staff: 0,
      need: 0,
      fund: 0,
      net: 0,
      crowdDays: 0,
      condStart: cond,
      byTier: T.map(() => 0),
      condEnd: 0, // set when the year ends
      cover: 0,
    };
    for (let m = 0; m < 12; m++) {
      const demand =
        L.annual_visitors * (1 + L.growth_pct / 100) ** y * demandMult * (season[m] / sTot);
      // Daily visits swing about ±35% around the month's average (weekends, cruise days).
      const perDay = demand / days;
      const a = perDay * 0.65,
        b = perDay * 1.35;
      const inDay =
        perDay <= 0
          ? 0
          : cap >= b
            ? perDay
            : cap <= a
              ? cap
              : ((cap * cap - a * a) / 2 + cap * (b - cap)) / (b - a);
      const admitted = inDay * days;
      const turned = Math.max(0, demand - admitted);
      const crowd = site.capacity ? inDay / site.capacity : 0;
      const top = Math.min(b, cap);
      const crowdDays =
        perDay <= 0 || top <= site.capacity
          ? 0
          : days * Math.min(1, (top - Math.max(a, site.capacity)) / (b - a));
      const tickets = admitted * avgPrice;
      const secondary = admitted * avgSpend * (L.secondary_margin / 100);
      const crowdF = 1 + Math.max(0, crowd - 1) ** 1.5 * 1.5;
      const wear = admitted * avgWear * crowdF * site.sensitivity;
      const need = +site.preservation_monthly + wear * site.wear_cost;
      const fund = tickets * (L.fund_pct / 100) + L.restoration_jmd / 12;
      const cover = need ? fund / need : 1;
      const dCond =
        Math.max(-2.5, Math.min(1.2, 0.8 * (cover - 1))) - 0.35 * Math.max(0, crowd - 1);
      cond = Math.max(0, Math.min(100, cond + dCond));
      const net = tickets + secondary - +site.staff_monthly - fund;
      months.push({
        y: y + 1,
        m,
        label: `Y${y + 1} ${MONTHS[m]}`,
        demand,
        admitted,
        turned,
        crowd,
        tickets,
        secondary,
        need,
        fund,
        cover,
        cond,
        net,
      });
      Y.demand += demand;
      Y.admitted += admitted;
      Y.turned += turned;
      Y.tickets += tickets;
      Y.secondary += secondary;
      Y.staff += +site.staff_monthly;
      Y.need += need;
      Y.fund += fund;
      Y.net += net;
      Y.crowdDays += crowdDays;
      T.forEach((t, i) => {
        Y.byTier[i] += admitted * t.w * t.priceJ;
      });
    }
    Y.condEnd = cond;
    Y.cover = Y.need ? Y.fund / Y.need : 1;
    years.push(Y);
  }
  const y1 = years[0];
  const last = years[years.length - 1];
  return {
    L,
    T,
    months,
    years,
    y1,
    last,
    avgPrice,
    avgSpend,
    cap,
    gapToCover: Math.max(0, y1.need - y1.fund),
    condEnd: last.condEnd,
    condChange: last.condEnd - +site.condition,
    totalNet: years.reduce((a, y) => a + y.net, 0),
  };
}
/** @param {number} c condition, 0 to 100 @returns {[string, string]} tone and word */
export const condWord = (c) =>
  c >= 75
    ? ['ok', 'Good']
    : c >= 55
      ? ['warn', 'Fair']
      : c >= 35
        ? ['bad', 'Poor']
        : ['bad', 'Critical'];
// Fund % needed (with the same levers) to keep year-1 preservation fully covered.
/**
 * @param {SimSite} site
 * @param {SimTier[]} tiers
 * @param {Partial<Levers>} levers
 * @returns {number | null}
 */
export function fundToCover(site, tiers, levers) {
  let lo = 0,
    hi = 100;
  const base = simulate(site, tiers, { ...levers, fund_pct: 100 });
  if (base.y1.cover < 1) return null;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (simulate(site, tiers, { ...levers, fund_pct: m }).y1.cover >= 1) hi = m;
    else lo = m;
  }
  return hi;
}
