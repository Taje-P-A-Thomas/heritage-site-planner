// The tables that hold each account's own records: used for "Download my data" and the
// owner view's record counts (see @pillar/core/account and @pillar/core/admin).
/** @type {import('@pillar/core/db').OwnedTable[]} */
export const OWNED = [
  { key: 'sites', label: 'Sites', table: 'hs_sites' },
  { key: 'tiers', label: 'Ticket tiers', table: 'hs_tiers' },
  { key: 'scenarios', label: 'Scenarios', table: 'hs_scenarios' },
  { key: 'actuals', label: 'Monthly actuals', table: 'hs_actuals' },
];
