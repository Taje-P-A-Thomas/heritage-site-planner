import { handler, int, str, num, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { numTier } from '@/lib/db';
import { tierFields } from '@/lib/fields';
export const dynamic = 'force-dynamic';
export const PATCH = handler(db, async ({ user, params, body }) => {
  const id = int(params.id);
  const cur = await db.one('SELECT * FROM hs_tiers WHERE id = $1 AND user_id = $2', [id, user.id]);
  if (!cur) throw fail(404, 'Tier not found.');
  const t = tierFields(body, cur);
  return {
    tier: numTier(
      plain(
        await db.one(
          'UPDATE hs_tiers SET name=$1, currency=$2, price=$3, share=$4, spend_jmd=$5, wear=$6 WHERE id=$7 RETURNING *',
          [t.name, t.currency, t.price, t.share, t.spend_jmd, t.wear, id],
        ),
      ),
    ),
  };
});
export const DELETE = handler(db, async ({ user, params }) => {
  const t = await db.one('SELECT * FROM hs_tiers WHERE id = $1 AND user_id = $2', [
    int(params.id),
    user.id,
  ]);
  if (!t) throw fail(404, 'Tier not found.');
  const { n } = await db.one('SELECT count(*)::int AS n FROM hs_tiers WHERE site_id = $1', [
    t.site_id,
  ]);
  if (n <= 1) throw fail(409, 'A site needs at least one visitor tier.');
  await db.q('DELETE FROM hs_tiers WHERE id = $1', [t.id]);
  return { ok: true };
});
