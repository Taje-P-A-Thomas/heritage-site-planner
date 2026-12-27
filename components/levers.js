// The scenario sliders: [field, label, min, max, step, how the value is shown].
import { jk, n0 } from './util';

/** @type {Array<[import('@/lib/sim').LeverKey, string, number, number, number, (v: number) => string]>} */
export const LEVERS = [
  ['annual_visitors', 'Visitor demand, year 1', 0, 600000, 1000, n0],
  ['growth_pct', 'Demand growth per year', -20, 30, 0.5, (v) => `${v}%`],
  ['price_change_pct', 'Ticket price change', -50, 150, 1, (v) => `${v > 0 ? '+' : ''}${v}%`],
  ['elasticity', 'Price sensitivity (demand lost per price rise)', 0, 2, 0.05, (v) => v.toFixed(2)],
  ['daily_cap', 'Daily entry cap (0 = site maximum)', 0, 6000, 10, (v) => (v ? n0(v) : 'No cap')],
  ['fund_pct', 'Share of tickets to preservation fund', 0, 60, 0.5, (v) => `${v}%`],
  ['restoration_jmd', 'Extra restoration budget per year', 0, 200000000, 1000000, jk],
  ['secondary_margin', 'Margin on food and shop sales', 0, 80, 1, (v) => `${v}%`],
  ['years', 'Years to simulate', 1, 10, 1, (v) => `${v}`],
];
