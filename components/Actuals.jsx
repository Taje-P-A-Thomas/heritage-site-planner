'use client';
import { useMemo, useState } from 'react';
import { PageHead, Card, Kpi, Chart, Modal, Empty } from '@pillar/core/ui';
import { api, toCSV, download, signed } from '@pillar/core/fmt';
import { simulate } from '@/lib/sim';
import { jk, n0, pct, monthLabel, siteParts, baselineOf } from './util';

const thisMonth = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 7);
/** @typedef {import('@/lib/types').Actual} Actual */
/** @param {number | null | undefined} v how far off plan, 0.1 for 10% */
const varTag = (v) =>
  v == null ? '' : Math.abs(v) <= 0.05 ? 'ok' : Math.abs(v) <= 0.15 ? 'warn' : 'bad';

/** @param {{ data: import('@/lib/types').AllData, initialSite: number | null }} props */
export default function Actuals({ data, initialSite }) {
  const [acts, setActs] = useState(data.actuals);
  const d = { ...data, actuals: acts };
  const [sid, setSid] = useState(
    // The chosen site, else the first (undefined only when there are no sites, shown as empty).
    /** @type {number} */ (
      data.sites.some((s) => s.id === initialSite) ? initialSite : data.sites[0]?.id
    ),
  );
  const { site, tiers, scenarios } = siteParts(d, sid);
  const base = baselineOf(scenarios);
  const [f, setF] = useState({ month: thisMonth(), visitors: '', tickets_jmd: '', note: '' });
  const [err, setErr] = useState('');
  // The paste box's text, or null while it is closed.
  const [paste, setPaste] = useState(/** @type {string | null} */ (null));
  const [pErr, setPErr] = useState('');
  const plan = useMemo(
    () => (site && base && tiers.length ? simulate(site, tiers, base.levers) : null),
    [site, base, tiers],
  );
  const rows = useMemo(
    () =>
      acts
        .filter((a) => a.site_id === sid)
        .map((a) => {
          const pm = plan?.months[+a.month.slice(5) - 1];
          return {
            ...a,
            pv: pm?.admitted,
            pt: pm?.tickets,
            vv: pm?.admitted ? a.visitors / pm.admitted - 1 : null,
            tv: pm?.tickets && a.tickets_jmd != null ? a.tickets_jmd / pm.tickets - 1 : null,
            perVisit: a.visitors && a.tickets_jmd != null ? a.tickets_jmd / a.visitors : null,
          };
        })
        .sort((x, y) => (x.month < y.month ? 1 : -1)),
    [acts, sid, plan],
  );
  if (!site) return <Empty title="No sites yet">Add a site on the Sites page first.</Empty>;
  const sumV = rows.reduce((a, r) => a + r.visitors, 0),
    sumP = rows.reduce((a, r) => a + (r.pv || 0), 0);
  // Months with ticket takings.
  const tr = /** @type {(typeof rows[number] & { tickets_jmd: number })[]} */ (
    rows.filter((r) => r.tickets_jmd != null)
  );
  const sumT = tr.reduce((a, r) => a + r.tickets_jmd, 0),
    sumPT = tr.reduce((a, r) => a + (r.pt || 0), 0);
  const merge = (/** @type {Actual[]} */ saved) =>
    setActs((x) => [
      ...x.filter(
        (a) =>
          !saved.some((s) => s.id === a.id || (s.site_id === a.site_id && s.month === a.month)),
      ),
      ...saved,
    ]);
  const add = async (/** @type {import('react').FormEvent} */ e) => {
    e.preventDefault();
    setErr('');
    try {
      merge((await api('/api/actuals', { method: 'POST', body: { site_id: sid, ...f } })).saved);
      setF({ ...f, visitors: '', tickets_jmd: '', note: '' });
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
    }
  };
  const del = async (/** @type {number} */ id) => {
    setErr('');
    try {
      await api(`/api/actuals/${id}`, { method: 'DELETE' });
      setActs((x) => x.filter((a) => a.id !== id));
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
    }
  };
  const doPaste = async () => {
    setPErr('');
    // Only reachable from the paste dialog, which is open while paste is set.
    const lines = /** @type {string} */ (paste)
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (/^month/i.test(lines[0] || '')) lines.shift();
    const list = lines.map((l) => {
      const [month, visitors, tickets_jmd = '', ...note] = l
        .split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map((x) => x.replace(/^"|"$/g, '').trim());
      return { month, visitors, tickets_jmd, note: note.join(' ') };
    });
    if (!list.length) return setPErr('Paste at least one line.');
    try {
      merge(
        (await api('/api/actuals', { method: 'POST', body: { site_id: sid, rows: list } })).saved,
      );
      setPaste(null);
    } catch (x) {
      setPErr(/** @type {Error} */ (x).message);
    }
  };
  const chron = [...rows].reverse();
  return (
    <>
      <PageHead
        title="Actual visits"
        sub={`Monthly visitors and ticket revenue against the baseline plan${base ? ` ("${base.name}")` : ''}, matched by calendar month in plan year 1.`}
      >
        <select value={sid} onChange={(e) => setSid(+e.target.value)} style={{ width: 'auto' }}>
          {data.sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button
          className="btn ghost"
          onClick={() => {
            setPaste('');
            setPErr('');
          }}
        >
          Paste months
        </button>
        <button
          className="btn ghost"
          disabled={!rows.length}
          onClick={() =>
            download(
              `${site.name}-actuals.csv`,
              toCSV([
                ['month', 'visitors', 'tickets_jmd', 'plan_visitors', 'plan_tickets_jmd', 'note'],
                ...chron.map((r) => [
                  r.month,
                  r.visitors,
                  r.tickets_jmd ?? '',
                  r.pv?.toFixed(0) ?? '',
                  r.pt?.toFixed(0) ?? '',
                  r.note,
                ]),
              ]),
              'text/csv',
            )
          }
        >
          CSV
        </button>
      </PageHead>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi
          label="Months logged"
          value={rows.length}
          note={
            rows.length
              ? `${monthLabel(chron[0].month)} to ${monthLabel(rows[0].month)}`
              : 'None yet'
          }
        />
        <Kpi
          label="Visitors vs plan"
          value={sumP ? `${signed((sumV / sumP - 1) * 100, 1)}%` : '—'}
          note={`${n0(sumV)} actual, ${n0(sumP)} planned`}
          tone={varTag(sumP ? sumV / sumP - 1 : null)}
        />
        <Kpi
          label="Tickets vs plan"
          value={sumPT ? pct(sumT / sumPT - 1, 1).replace(/^(?!-)/, '+') : '—'}
          note={`${jk(sumT)} actual`}
          tone={varTag(sumPT ? sumT / sumPT - 1 : null)}
        />
        <Kpi
          label="Revenue per visitor"
          value={sumV && tr.length ? jk(sumT / tr.reduce((a, r) => a + r.visitors, 0)) : '—'}
          note={plan ? `Plan: ${jk(plan.avgPrice)}` : ''}
        />
      </div>
      <div className="grid act-grid">
        <Card title="Actual vs plan">
          {chron.length ? (
            <Chart
              kind="line"
              labels={chron.map((r) => monthLabel(r.month))}
              series={[
                { name: 'Actual visitors', color: site.color, data: chron.map((r) => r.visitors) },
                { name: 'Plan', color: '#94a3b8', dash: true, data: chron.map((r) => r.pv || 0) },
              ]}
              yFmt={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : Math.round(v))}
            />
          ) : (
            <Empty title="Nothing logged yet">Add a month on the right, or paste several.</Empty>
          )}
        </Card>
        <Card title="Log a month">
          <form className="stack" onSubmit={add}>
            <label className="f">Month</label>
            <input
              type="month"
              value={f.month}
              max={thisMonth()}
              onChange={(e) => setF({ ...f, month: e.target.value })}
              required
            />
            <label className="f">Visitors</label>
            <input
              type="number"
              min={0}
              step={1}
              value={f.visitors}
              onChange={(e) => setF({ ...f, visitors: e.target.value })}
              required
            />
            <label className="f">Ticket revenue (J$, optional)</label>
            <input
              type="number"
              min={0}
              value={f.tickets_jmd}
              onChange={(e) => setF({ ...f, tickets_jmd: e.target.value })}
            />
            <label className="f">Note</label>
            <input
              value={f.note}
              maxLength={200}
              onChange={(e) => setF({ ...f, note: e.target.value })}
              placeholder="e.g. Storm closure"
            />
            {err && <div className="err">{err}</div>}
            <button className="btn">Save month</button>
            <p className="note">Saving a month that already exists replaces it.</p>
          </form>
        </Card>
      </div>
      {rows.length > 0 && (
        <Card title="Months" style={{ marginTop: 16 }}>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Visitors</th>
                  <th>Plan</th>
                  <th>Variance</th>
                  <th>Tickets</th>
                  <th>Plan</th>
                  <th>Variance</th>
                  <th>Per visitor</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{monthLabel(r.month)}</td>
                    <td>{n0(r.visitors)}</td>
                    <td className="note">{n0(r.pv)}</td>
                    <td>
                      <span className={`tag ${varTag(r.vv)}`}>
                        {r.vv == null ? '—' : `${signed(r.vv * 100, 0)}%`}
                      </span>
                    </td>
                    <td>{r.tickets_jmd == null ? '—' : jk(r.tickets_jmd)}</td>
                    <td className="note">{jk(r.pt)}</td>
                    <td>
                      {r.tv == null ? (
                        '—'
                      ) : (
                        <span className={`tag ${varTag(r.tv)}`}>{`${signed(r.tv * 100, 0)}%`}</span>
                      )}
                    </td>
                    <td>{r.perVisit == null ? '—' : jk(r.perVisit)}</td>
                    <td className="note">{r.note}</td>
                    <td>
                      <button
                        className="btn sm ghost"
                        onClick={() => del(r.id)}
                        title="Delete month"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Modal
        open={paste != null}
        onClose={() => setPaste(null)}
        title={`Paste months for ${site.name}`}
        wide
      >
        <div className="stack">
          <p className="note">
            One month per line:{' '}
            <span className="mono">YYYY-MM, visitors, ticket revenue J$, note</span>. Commas or tabs
            both work, so you can paste from a spreadsheet. Existing months are replaced.
          </p>
          <textarea
            rows={8}
            className="mono"
            value={paste || ''}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={'2026-01, 18450, 21500000, \n2026-02, 17120, 19800000, School holiday'}
          />
          {pErr && <div className="err">{pErr}</div>}
          <div className="row">
            <span className="sp" />
            <button className="btn ghost" onClick={() => setPaste(null)}>
              Cancel
            </button>
            <button className="btn" onClick={doPaste}>
              Save months
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
