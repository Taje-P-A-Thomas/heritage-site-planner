import { handler, int, fail } from '@pillar/core/route';
import { db, numSite, numTier } from '@/lib/db';
import { simulate, fundToCover } from '@/lib/sim';
export const dynamic = 'force-dynamic';
export const GET = handler(db, async ({ user, url }) => {
  const sc = await db.one('SELECT * FROM hs_scenarios WHERE id = $1 AND user_id = $2', [
    int(url.searchParams.get('scenario')),
    user.id,
  ]);
  if (!sc) throw fail(404, 'Scenario not found.');
  const site = numSite(await db.one('SELECT * FROM hs_sites WHERE id = $1', [sc.site_id]));
  const tiers = (
    await db.q('SELECT * FROM hs_tiers WHERE site_id = $1 ORDER BY position', [sc.site_id])
  ).map(numTier);
  const r = simulate(site, tiers, sc.levers);
  return {
    site: site.name,
    scenario: sc.name,
    levers: r.L,
    years: r.years.map(({ byTier, ...y }) => y),
    condition_end: r.condEnd,
    fund_pct_to_cover: fundToCover(site, tiers, sc.levers),
  };
});
