/**
 * Sample sites: their fields, visitor tiers [name, currency, price, share %, spend, wear] and
 * scenarios [name, levers, notes, is baseline].
 * @type {(Omit<import('./types.js').Site, 'id'> & {
 *   tiers: [string, 'JMD' | 'USD', number, number, number, number][],
 *   scenarios: [string, Partial<import('./types.js').Levers>, string, boolean][] })[]}
 */
export const SITES = [
  {
    name: 'Hillcrest Great House',
    kind: 'Great house & gardens',
    inspired_by: "Kingston's 19th-century great houses, such as Devon House",
    description:
      'A restored Georgian-style house with lawns, craft shops and an ice-cream parlour. Popular with families on weekends and with cruise excursions in winter.',
    capacity: 950,
    hard_cap: 1500,
    open_days: 28,
    season: [1.3, 1.3, 1.25, 1.15, 0.85, 0.8, 1.05, 1.05, 0.65, 0.7, 0.9, 1.2],
    staff_monthly: 27000000,
    preservation_monthly: 6000000,
    wear_cost: 70,
    sensitivity: 0.8,
    condition: 78,
    fx: 157,
    color: '#7c4a2d',
    tiers: [
      ['Local adult', 'JMD', 1500, 38, 1800, 1],
      ['Local student & senior', 'JMD', 700, 18, 900, 0.9],
      ['Overseas visitor', 'USD', 25, 20, 2600, 1],
      ['Cruise group', 'USD', 20, 19, 1400, 1.35],
      ['Evening garden event', 'USD', 60, 5, 5200, 0.6],
    ],
    scenarios: [
      [
        'Baseline',
        { annual_visitors: 230000, growth_pct: 3, fund_pct: 8, restoration_jmd: 18000000 },
        "Today's prices and policies.",
        true,
      ],
      [
        'Raise overseas prices, grow events',
        {
          annual_visitors: 230000,
          growth_pct: 4,
          price_change_pct: 12,
          elasticity: 0.3,
          fund_pct: 10,
          restoration_jmd: 18000000,
        },
        'Higher ticket prices, more evening events, bigger fund.',
        false,
      ],
    ],
  },
  {
    name: 'Sunken Harbour Town',
    kind: 'Archaeological site',
    inspired_by: "Port Royal's sunken city and the preserved streets of Pompeii",
    description:
      'Excavated streets of a 17th-century port town that partly slid into the sea in an earthquake. Fragile brickwork, a small museum and glass-bottom boat tours over the drowned quarter.',
    capacity: 420,
    hard_cap: 700,
    open_days: 26,
    season: [1.35, 1.35, 1.3, 1.1, 0.8, 0.75, 1.0, 1.0, 0.55, 0.65, 0.95, 1.2],
    staff_monthly: 15500000,
    preservation_monthly: 9500000,
    wear_cost: 165,
    sensitivity: 1.8,
    condition: 58,
    fx: 157,
    color: '#0e7490',
    tiers: [
      ['Local adult', 'JMD', 1000, 30, 900, 1],
      ['Overseas visitor', 'USD', 30, 28, 2000, 1],
      ['Cruise group', 'USD', 22, 34, 900, 1.45],
      ['Boat tour over the drowned quarter', 'USD', 85, 8, 3200, 0.5],
    ],
    scenarios: [
      [
        'Baseline',
        { annual_visitors: 120000, growth_pct: 5, fund_pct: 10, restoration_jmd: 25000000 },
        'Open entry, cruise traffic growing.',
        true,
      ],
      [
        'Timed entry + 18% fund',
        {
          annual_visitors: 120000,
          growth_pct: 5,
          daily_cap: 420,
          fund_pct: 18,
          price_change_pct: 10,
          restoration_jmd: 25000000,
        },
        'Cap daily visitors at the comfortable level, raise prices a little, put more into conservation.',
        false,
      ],
      [
        'Cruise growth push',
        { annual_visitors: 160000, growth_pct: 9, fund_pct: 8, restoration_jmd: 25000000 },
        'Court more cruise lines without new controls.',
        false,
      ],
    ],
  },
  {
    name: 'Ridge Fort & Battery',
    kind: 'Fortification',
    inspired_by: 'Coastal forts and gun batteries found around Caribbean harbours',
    description:
      'A hilltop stone fort with cannons, a powder magazine and wide harbour views. Small, steady local and school visits.',
    capacity: 300,
    hard_cap: 520,
    open_days: 26,
    season: [1.1, 1.15, 1.2, 1.1, 0.95, 0.85, 1.0, 1.0, 0.8, 0.85, 0.95, 1.05],
    staff_monthly: 2600000,
    preservation_monthly: 1100000,
    wear_cost: 55,
    sensitivity: 1,
    condition: 66,
    fx: 157,
    color: '#4d7c0f',
    tiers: [
      ['Local adult', 'JMD', 800, 45, 400, 1],
      ['School group', 'JMD', 300, 30, 150, 1.2],
      ['Overseas visitor', 'USD', 15, 25, 900, 1],
    ],
    scenarios: [
      [
        'Baseline',
        { annual_visitors: 48000, growth_pct: 2, fund_pct: 12, restoration_jmd: 6000000 },
        'Current operations.',
        true,
      ],
    ],
  },
];
