import { handler, int, str, num, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { SITE_COLS, numSite } from '@/lib/db';
import { siteFields } from '@/lib/fields';
export const dynamic = 'force-dynamic';
export const PATCH = handler(db, async ({ user, params, body }) => {
  const id = int(params.id);
  const cur = await db.one('SELECT * FROM hs_sites WHERE id = $1 AND user_id = $2', [id, user.id]);
  if (!cur) throw fail(404, 'Site not found.');
  const s = siteFields(body, cur);
  const r = await db.one(
    `UPDATE hs_sites SET ${SITE_COLS.map((k, i) => `${k} = $${i + 1}`).join(', ')} WHERE id = $${SITE_COLS.length + 1} RETURNING *`,
    [...SITE_COLS.map((k) => (k === 'season' ? JSON.stringify(s.season) : s[k])), id],
  );
  return { site: numSite(plain(r)) };
});
export const DELETE = handler(db, async ({ user, params }) => {
  const r = await db.q('DELETE FROM hs_sites WHERE id = $1 AND user_id = $2 RETURNING id', [
    int(params.id),
    user.id,
  ]);
  if (!r.length) throw fail(404, 'Site not found.');
  return { ok: true };
});
