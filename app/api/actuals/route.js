import { handler, int, str, num, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { monthDate } from '@/lib/fields';
export const dynamic = 'force-dynamic';
const UPSERT =
  'INSERT INTO hs_actuals (user_id, site_id, month, visitors, tickets_jmd, note) VALUES ' +
  '($1,$2,$3,$4,$5,$6) ON CONFLICT (site_id, month) DO UPDATE SET visitors = EXCLUDED.visitors, ' +
  'tickets_jmd = EXCLUDED.tickets_jmd, note = EXCLUDED.note RETURNING id, site_id, ' +
  "to_char(month, 'YYYY-MM') AS month, visitors, tickets_jmd, note";
export const POST = handler(db, async ({ user, body }) => {
  const sid = int(body.site_id);
  if (!(await db.one('SELECT id FROM hs_sites WHERE id = $1 AND user_id = $2', [sid, user.id])))
    throw fail(404, 'Site not found.');
  /** @type {Record<string, unknown>[]} */
  const list = Array.isArray(body.rows) ? body.rows : [body];
  if (!list.length || list.length > 600) throw fail(400, 'Send between 1 and 600 months.');
  const max = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 7);
  const rows = list.map((r, i) => {
    const pre = list.length > 1 ? `Row ${i + 1}: ` : '';
    const m = monthDate(r.month, pre);
    if (m.slice(0, 7) > max) throw fail(400, `${pre}Month is in the future.`);
    const v = Number(String(r.visitors ?? '').replace(/,/g, ''));
    if (!Number.isInteger(v) || v < 0 || v > 1e8)
      throw fail(400, `${pre}Visitors must be a whole number.`);
    const tr = String(r.tickets_jmd ?? '')
      .replace(/[,J$]/g, '')
      .trim();
    const t = tr === '' ? null : Number(tr);
    if (t != null && (!Number.isFinite(t) || t < 0))
      throw fail(400, `${pre}Ticket revenue must be a number.`);
    return [m, v, t, str(r.note, 200)];
  });
  const saved = await db.tx(async (c) => {
    const out = [];
    for (const [m, v, t, n] of rows)
      out.push((await c.query(UPSERT, [user.id, sid, m, v, t, n])).rows[0]);
    return out;
  });
  return {
    saved: plain(saved).map((a) => ({
      ...a,
      tickets_jmd: a.tickets_jmd == null ? null : +a.tickets_jmd,
    })),
  };
});
