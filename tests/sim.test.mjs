import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { cleanLevers, simulate, fundToCover, condWord, DEFAULT_LEVERS } from '../lib/sim.js';

register('./helpers/next-resolve.mjs', import.meta.url);
const { siteFields, tierFields, monthDate } = await import('../lib/fields.js');

/** @param {number | null} a @param {number} b @param {number} [eps] */
const close = (a, b, eps = 1e-6) =>
  assert.ok(Math.abs(Number(a) - b) < eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const site = {
  season: Array(12).fill(1),
  fx: 157,
  hard_cap: 100000,
  capacity: 100000,
  open_days: 30,
  condition: 70,
  sensitivity: 1,
  wear_cost: 0,
  preservation_monthly: 1000000,
  staff_monthly: 0,
};
/** @type {import('../lib/sim.js').SimTier[]} */
const tiers = [{ currency: 'JMD', price: 1000, share: 100, spend_jmd: 0, wear: 0 }];
const levers = {
  annual_visitors: 120000,
  growth_pct: 0,
  fund_pct: 10,
  restoration_jmd: 0,
  years: 1,
};

test('cleanLevers fills defaults and keeps levers in range', () => {
  const l = cleanLevers({ elasticity: 9, years: 0, fund_pct: -5 });
  assert.equal(l.elasticity, 2);
  assert.equal(l.years, 1);
  assert.equal(l.fund_pct, 0);
  assert.equal(l.annual_visitors, DEFAULT_LEVERS.annual_visitors);
});

test('with room for everyone, every visitor gets in and pays', () => {
  const r = simulate(site, tiers, levers);
  close(r.y1.admitted, 120000);
  assert.equal(r.y1.turned, 0);
  close(r.y1.tickets, 120000000); // 120,000 visits x J$1,000
  close(r.y1.fund, 12000000); // 10% of tickets
  close(r.y1.need, 12000000); // J$1M a month upkeep
  close(r.y1.cover, 1);
  close(r.y1.net, 108000000);
  assert.equal(r.months.length, 12);
});

test('US$ tiers are priced in J$ at the site rate', () => {
  const r = simulate(site, [{ ...tiers[0], currency: 'USD', price: 20 }], levers);
  close(r.avgPrice, 3140);
});

test('a daily cap turns visitors away', () => {
  const r = simulate(site, tiers, { ...levers, daily_cap: 200 }); // demand is 333 a day
  close(r.cap, 200);
  close(r.y1.admitted, 200 * 30 * 12);
  close(r.y1.turned, 120000 - 72000);
});

test('a price rise cuts demand through price sensitivity', () => {
  const r = simulate(site, tiers, { ...levers, price_change_pct: 10, elasticity: 0.5 });
  close(r.y1.admitted, 120000 * 0.95);
  close(r.avgPrice, 1100);
});

test('underfunded upkeep wears the site down; fundToCover finds the break-even share', () => {
  const r = simulate(site, tiers, { ...levers, fund_pct: 5 });
  assert.ok(r.condEnd < 70);
  close(fundToCover(site, tiers, levers), 10, 1e-6);
  assert.deepEqual(condWord(80), ['ok', 'Good']);
  assert.deepEqual(condWord(40), ['bad', 'Poor']);
});

test('site and tier fields are cleaned', () => {
  const s = siteFields({ name: 'Fort', capacity: 300, season: Array(12).fill(9) });
  assert.equal(s.hard_cap, 450);
  assert.equal(s.season[0], 5);
  assert.throws(
    () => siteFields({ name: 'Fort', season: Array(12).fill(0) }),
    /At least one month/,
  );
  assert.equal(tierFields({ name: 'Cruise', currency: 'EUR' }).currency, 'JMD');
  assert.equal(monthDate('2026-07-15'), '2026-07-01');
  assert.throws(() => monthDate('July'), /YYYY-MM/);
});
