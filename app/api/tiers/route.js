import { handler, int, str, num, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { numTier } from '@/lib/db';
import { tierFields } from '@/lib/fields';
export const dynamic = 'force-dynamic';
export const POST = handler(db, async ({ user, body }) => {
  const sid = int(body.site_id);
  if (!(await db.one('SELECT id FROM hs_sites WHERE id = $1 AND user_id = $2', [sid, user.id])))
    throw fail(404, 'Site not found.');
  const { n } = await db.one('SELECT count(*)::int AS n FROM hs_tiers WHERE site_id = $1', [sid]);
  if (n >= 12) throw fail(400, 'A site can have up to 12 visitor tiers.');
  const t = tierFields(body);
  return {
    tier: numTier(
      plain(
        await db.one(
          'INSERT INTO hs_tiers (user_id, site_id, name, currency, price, share, spend_jmd, wear, position) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',
          [user.id, sid, t.name, t.currency, t.price, t.share, t.spend_jmd, t.wear, n],
        ),
      ),
    ),
  };
});
