import { handler, int, str, num, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { cleanLevers } from '@/lib/sim';
export const dynamic = 'force-dynamic';
export const PATCH = handler(db, async ({ user, params, body }) => {
  const id = int(params.id);
  return await db.tx(async (c) => {
    const cur = (
      await c.query('SELECT * FROM hs_scenarios WHERE id = $1 AND user_id = $2', [id, user.id])
    ).rows[0];
    if (!cur) throw fail(404, 'Scenario not found.');
    const name = body.name !== undefined ? str(body.name, 60) : cur.name;
    if (!name) throw fail(400, 'Name the scenario.');
    if (body.is_baseline === true)
      await c.query('UPDATE hs_scenarios SET is_baseline = FALSE WHERE site_id = $1', [
        cur.site_id,
      ]);
    const r = (
      await c.query(
        'UPDATE hs_scenarios SET name=$1, levers=$2, notes=$3, is_baseline = is_baseline OR $4, updated_at=now() WHERE id=$5 RETURNING *',
        [
          name,
          body.levers ? cleanLevers({ ...cur.levers, ...body.levers }) : cur.levers,
          body.notes !== undefined ? str(body.notes, 500) : cur.notes,
          body.is_baseline === true,
          id,
        ],
      )
    ).rows[0];
    return { scenario: plain(r) };
  });
});
export const DELETE = handler(db, async ({ user, params }) => {
  const s = await db.one('SELECT * FROM hs_scenarios WHERE id = $1 AND user_id = $2', [
    int(params.id),
    user.id,
  ]);
  if (!s) throw fail(404, 'Scenario not found.');
  if (s.is_baseline)
    throw fail(409, "This is the site's baseline plan. Make another scenario the baseline first.");
  await db.q('DELETE FROM hs_scenarios WHERE id = $1', [s.id]);
  return { ok: true };
});
