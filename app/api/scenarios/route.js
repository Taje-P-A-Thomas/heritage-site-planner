import { handler, int, str, num, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { cleanLevers } from '@/lib/sim';
export const dynamic = 'force-dynamic';
export const POST = handler(db, async ({ user, body }) => {
  const sid = int(body.site_id);
  if (!(await db.one('SELECT id FROM hs_sites WHERE id = $1 AND user_id = $2', [sid, user.id])))
    throw fail(404, 'Site not found.');
  const name = str(body.name, 60);
  if (!name) throw fail(400, 'Name the scenario.');
  const { n } = await db.one('SELECT count(*)::int AS n FROM hs_scenarios WHERE site_id = $1', [
    sid,
  ]);
  if (n >= 20) throw fail(400, 'A site can have up to 20 scenarios.');
  let levers = body.levers || {};
  if (body.copy_from != null) {
    const src = await db.one('SELECT levers FROM hs_scenarios WHERE id = $1 AND user_id = $2', [
      int(body.copy_from),
      user.id,
    ]);
    if (!src) throw fail(404, 'Scenario to copy not found.');
    levers = { ...src.levers, ...levers };
  }
  return {
    scenario: plain(
      await db.one(
        'INSERT INTO hs_scenarios (user_id, site_id, name, levers, notes) VALUES ($1,$2,$3,$4,$5) RETURNING *',
        [user.id, sid, name, cleanLevers(levers), str(body.notes, 500)],
      ),
    ),
  };
});
