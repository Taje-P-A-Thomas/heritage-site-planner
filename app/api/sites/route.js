import { handler, int, str, num, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { insertSite, numSite } from '@/lib/db';
import { siteFields } from '@/lib/fields';
export const dynamic = 'force-dynamic';
export const GET = handler(db, async ({ user }) => ({
  sites: plain(await db.q('SELECT * FROM hs_sites WHERE user_id = $1 ORDER BY id', [user.id])).map(
    numSite,
  ),
}));
export const POST = handler(db, async ({ user, body }) => {
  const s = siteFields(body);
  const { n } = await db.one('SELECT count(*)::int AS n FROM hs_sites WHERE user_id = $1', [
    user.id,
  ]);
  if (n >= 20) throw fail(400, 'You can keep up to 20 sites.');
  return await db.tx(async (c) => {
    const site = await insertSite(c, user.id, s);
    await c.query(
      "INSERT INTO hs_tiers (user_id, site_id, name, currency, price, share, spend_jmd, wear) VALUES ($1,$2,'Local adult','JMD',1000,60,800,1),($1,$2,'Overseas visitor','USD',20,40,1500,1)",
      [user.id, site.id],
    );
    await c.query(
      "INSERT INTO hs_scenarios (user_id, site_id, name, levers, is_baseline) VALUES ($1,$2,'Baseline',$3,TRUE)",
      [user.id, site.id, { annual_visitors: Math.round(s.capacity * s.open_days * 12 * 0.6) }],
    );
    return { site: numSite(plain(site)) };
  });
});
