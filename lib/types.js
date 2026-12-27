// Shapes of the records this app reads and sends (type checking only; nothing here runs).
// Money is in Jamaican dollars unless a field says otherwise.

/**
 * A heritage site and what it costs to run and look after.
 * @typedef {object} Site
 * @property {number} id
 * @property {string} name
 * @property {string} kind
 * @property {string} inspired_by
 * @property {string} description
 * @property {number} capacity comfortable visitors a day
 * @property {number} hard_cap the most it can ever take in a day
 * @property {number} open_days days open a month
 * @property {number[]} season twelve monthly weights for demand
 * @property {number} staff_monthly
 * @property {number} preservation_monthly
 * @property {number} wear_cost J$ of upkeep per unit of wear
 * @property {number} sensitivity how easily the site wears
 * @property {number} condition 0 to 100
 * @property {number} fx J$ per US$
 * @property {string} color
 */

/**
 * A kind of visitor and what they pay.
 * @typedef {object} Tier
 * @property {number} id
 * @property {number} site_id
 * @property {string} name
 * @property {'JMD' | 'USD'} currency
 * @property {number} price
 * @property {number} share % of visitors
 * @property {number} spend_jmd food and shop spend per visit
 * @property {number} wear wear per visit, 1 = typical
 * @property {number} position
 */

/** @typedef {import('./sim.js').Levers} Levers */

/**
 * A saved set of levers for a site.
 * @typedef {{ id: number, site_id: number, name: string, levers: Partial<Levers>, notes: string,
 *   is_baseline: boolean, updated_at: string }} Scenario
 */

/**
 * A month's real figures for a site.
 * @typedef {{ id: number, site_id: number, month: string, visitors: number,
 *   tickets_jmd: number | null, note: string }} Actual
 */

/** @typedef {{ sites: Site[], tiers: Tier[], scenarios: Scenario[], actuals: Actual[] }} AllData */

export {};
