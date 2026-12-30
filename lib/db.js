import { createDb } from '@pillar/core/db';
import { OWNED } from './owned.js';
import { rng } from '@pillar/core/fmt';
import { SITES } from './seeddata.js';
import { simulate } from './sim.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS hs_sites (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES hs_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT '', inspired_by TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
  capacity REAL NOT NULL DEFAULT 500, hard_cap REAL NOT NULL DEFAULT 800, open_days INT NOT NULL DEFAULT 26, season JSONB NOT NULL DEFAULT '[1,1,1,1,1,1,1,1,1,1,1,1]',
  staff_monthly REAL NOT NULL DEFAULT 0, preservation_monthly REAL NOT NULL DEFAULT 0, wear_cost REAL NOT NULL DEFAULT 0, sensitivity REAL NOT NULL DEFAULT 1,
  condition REAL NOT NULL DEFAULT 70, fx REAL NOT NULL DEFAULT 157, color TEXT NOT NULL DEFAULT '#7c4a2d', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hs_tiers (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES hs_users(id) ON DELETE CASCADE, site_id INT NOT NULL REFERENCES hs_sites(id) ON DELETE CASCADE,
  name TEXT NOT NULL, currency TEXT NOT NULL DEFAULT 'JMD' CHECK (currency IN ('JMD','USD')), price REAL NOT NULL DEFAULT 0, share REAL NOT NULL DEFAULT 0,
  spend_jmd REAL NOT NULL DEFAULT 0, wear REAL NOT NULL DEFAULT 1, position INT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS hs_scenarios (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES hs_users(id) ON DELETE CASCADE, site_id INT NOT NULL REFERENCES hs_sites(id) ON DELETE CASCADE,
  name TEXT NOT NULL, levers JSONB NOT NULL DEFAULT '{}', notes TEXT NOT NULL DEFAULT '', is_baseline BOOLEAN NOT NULL DEFAULT FALSE, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hs_actuals (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES hs_users(id) ON DELETE CASCADE, site_id INT NOT NULL REFERENCES hs_sites(id) ON DELETE CASCADE,
  month DATE NOT NULL, visitors INT NOT NULL CHECK (visitors >= 0), tickets_jmd REAL, note TEXT NOT NULL DEFAULT '', UNIQUE (site_id, month)
);
`;
/** The site columns a person can set, in insert order. */
/** @type {(keyof ReturnType<typeof import('./fields.js').siteFields>)[]} */
export const SITE_COLS = [
  'name',
  'kind',
  'inspired_by',
  'description',
  'capacity',
  'hard_cap',
  'open_days',
  'season',
  'staff_monthly',
  'preservation_monthly',
  'wear_cost',
  'sensitivity',
  'condition',
  'fx',
  'color',
];
/**
 * @param {import('@pillar/core/db').PgClient} c
 * @param {number} uid
 * @param {Record<string, unknown> & { season: number[] }} s
 * @returns {Promise<import('./types.js').Site>}
 */
export async function insertSite(c, uid, s) {
  return (
    await c.query(
      `INSERT INTO hs_sites (user_id, ${SITE_COLS.join(', ')}) VALUES ($1, ${SITE_COLS.map((_, i) => `$${i + 2}`).join(', ')}) RETURNING *`,
      [uid, ...SITE_COLS.map((k) => (k === 'season' ? JSON.stringify(s.season) : s[k]))],
    )
  ).rows[0];
}
/** @type {import('@pillar/core/db').SeedUser} */
export async function seedUser(c, uid) {
  const R = rng(uid * 4421 + 9);
  const now = new Date(Date.now() - 5 * 3600e3);
  for (const s of SITES) {
    const site = await insertSite(c, uid, s);
    /** @type {import('./types.js').Tier[]} */
    const tiers = [];
    for (const [i, [name, currency, price, share, spend, wear]] of s.tiers.entries())
      tiers.push(
        (
          await c.query(
            'INSERT INTO hs_tiers (user_id, site_id, name, currency, price, share, spend_jmd, wear, position) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',
            [uid, site.id, name, currency, price, share, spend, wear, i],
          )
        ).rows[0],
      );
    for (const [name, levers, notes, base] of s.scenarios)
      await c.query(
        'INSERT INTO hs_scenarios (user_id, site_id, name, levers, notes, is_baseline) VALUES ($1,$2,$3,$4,$5,$6)',
        [uid, site.id, name, levers, notes, base],
      );
    // Ten months of "actual" visits around the baseline plan's year-1 figures.
    const plan = simulate(site, tiers, s.scenarios[0][1]);
    for (let k = 10; k >= 1; k--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1));
      const pm = plan.months[d.getUTCMonth()];
      const v = Math.round(pm.admitted * (0.85 + R() * 0.3));
      const t = Math.round((v * plan.avgPrice * (0.9 + R() * 0.15)) / 1000) * 1000;
      await c.query(
        'INSERT INTO hs_actuals (user_id, site_id, month, visitors, tickets_jmd, note) VALUES ($1,$2,$3,$4,$5,$6)',
        [
          uid,
          site.id,
          d.toISOString().slice(0, 10),
          v,
          t,
          d.getUTCMonth() === 8 && s.name.startsWith('Sunken') ? 'Storm closure, 4 days' : '',
        ],
      );
    }
  }
}
export const db = createDb({
  app: 'heritage-simulator',
  prefix: 'hs_',
  schema: SCHEMA,
  seedUser,
  owned: OWNED,
});
/** @template T @param {T} x @returns {T} */
export const plain = (x) => JSON.parse(JSON.stringify(x));
const N = [
  'capacity',
  'hard_cap',
  'staff_monthly',
  'preservation_monthly',
  'wear_cost',
  'sensitivity',
  'condition',
  'fx',
];
/** Postgres REAL columns can come back as text; make them numbers. */
/** @param {import('pg').QueryResultRow} s @returns {import('./types.js').Site} */
export const numSite = (s) =>
  /** @type {import('./types.js').Site} */ ({
    ...s,
    ...Object.fromEntries(N.map((k) => [k, +s[k]])),
  });
/** @param {import('pg').QueryResultRow} t @returns {import('./types.js').Tier} */
export const numTier = (t) =>
  /** @type {import('./types.js').Tier} */ ({
    ...t,
    price: +t.price,
    share: +t.share,
    spend_jmd: +t.spend_jmd,
    wear: +t.wear,
  });
/** @param {number} uid @returns {Promise<import('./types.js').AllData>} */
export async function getAll(uid) {
  const [sites, tiers, scenarios, actuals] = await Promise.all([
    db.q('SELECT * FROM hs_sites WHERE user_id = $1 ORDER BY id', [uid]),
    db.q('SELECT * FROM hs_tiers WHERE user_id = $1 ORDER BY site_id, position, id', [uid]),
    db.q('SELECT * FROM hs_scenarios WHERE user_id = $1 ORDER BY site_id, id', [uid]),
    db.q(
      "SELECT id, site_id, to_char(month, 'YYYY-MM') AS month, visitors, tickets_jmd, note FROM hs_actuals WHERE user_id = $1 ORDER BY month",
      [uid],
    ),
  ]);
  return plain({
    sites: sites.map(numSite),
    tiers: tiers.map(numTier),
    scenarios,
    actuals: actuals.map((a) => ({
      ...a,
      tickets_jmd: a.tickets_jmd == null ? null : +a.tickets_jmd,
    })),
  });
}
