'use client';
import { useMemo, useState } from 'react';
import {
  PageHead,
  Card,
  Kpi,
  Chart,
  Tabs,
  Range,
  Modal,
  Empty,
  useAutosave,
  SaveState,
} from '@pillar/core/ui';
import { api, toCSV, download, signed, article } from '@pillar/core/fmt';
import { simulate, fundToCover, cleanLevers, condWord, DEFAULT_LEVERS } from '@/lib/sim';
import { jmd, jk, n0, pct, siteParts, baselineOf } from './util';
import { LEVERS } from './levers';

/** @typedef {import('@/lib/types').Scenario} Scenario */
/** @param {{ data: import('@/lib/types').AllData, initialSite: number | null }} props */
export default function Scenarios({ data, initialSite }) {
  const [scs, setScs] = useState(data.scenarios);
  const d = { ...data, scenarios: scs };
  const [sid, setSid] = useState(
    // The chosen site, else the first (undefined only when there are no sites, shown as empty).
    /** @type {number} */ (
      data.sites.some((s) => s.id === initialSite) ? initialSite : data.sites[0]?.id
    ),
  );
  const { site, tiers, scenarios } = siteParts(d, sid);
  const [cid, setCid] = useState(baselineOf(scenarios)?.id);
  const sc = scenarios.find((s) => s.id === cid) || baselineOf(scenarios);
  const [L, setL] = useState(cleanLevers(sc?.levers));
  const [notes, setNotes] = useState(sc?.notes || '');
  const [view, setView] = useState('cond');
  const [dlg, setDlg] = useState(
    /** @type {{ kind: 'copy' | 'new' | 'rename', name: string } | null} */ (null),
  );
  const [err, setErr] = useState('');
  const patchLocal = (/** @type {Scenario} */ s) =>
    setScs((x) =>
      x.map((y) =>
        y.id === s.id
          ? s
          : s.is_baseline && y.site_id === s.site_id
            ? { ...y, is_baseline: false }
            : y,
      ),
    );
  const state = useAutosave(
    { L, notes },
    (v) =>
      sc
        ? api(`/api/scenarios/${sc.id}`, {
            method: 'PATCH',
            body: { levers: v.L, notes: v.notes },
          }).then((r) => patchLocal(r.scenario))
        : null,
    [sc?.id],
  );
  const pick = (/** @type {Scenario} */ s) => {
    setCid(s.id);
    setL(cleanLevers(s.levers));
    setNotes(s.notes || '');
  };
  const pickSite = (/** @type {number} */ id) => {
    setSid(id);
    const b = baselineOf(d.scenarios.filter((s) => s.site_id === id));
    if (b) pick(b);
  };
  const R = useMemo(
    () => (site && tiers.length ? simulate(site, tiers, L) : null),
    [site, tiers, L],
  );
  const need = useMemo(
    () => (site && tiers.length ? fundToCover(site, tiers, L) : null),
    [site, tiers, L],
  );
  const cmp = useMemo(
    () =>
      site
        ? scenarios.map((s) => ({ s, r: simulate(site, tiers, s.id === sc?.id ? L : s.levers) }))
        : [],
    [site, tiers, scenarios, L, sc?.id],
  );

  if (!site) return <Empty title="No sites yet">Add a site on the Sites page first.</Empty>;
  if (!R)
    return (
      <Empty title="This site has no visitor tiers">
        Add at least one visitor tier on the Sites page.
      </Empty>
    );
  const [tone, word] = condWord(R.condEnd);
  const act = async (/** @type {() => Promise<unknown>} */ fn) => {
    setErr('');
    try {
      await fn();
      setDlg(null);
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
    }
  };
  /** @param {string} name @param {boolean} copy */
  const create = (name, copy) =>
    act(async () => {
      const r = await api('/api/scenarios', {
        method: 'POST',
        body: {
          site_id: sid,
          name,
          ...(copy ? { copy_from: sc.id, levers: L } : { levers: DEFAULT_LEVERS }),
        },
      });
      setScs((x) => [...x, r.scenario]);
      pick(r.scenario);
    });
  const rename = (/** @type {string} */ name) =>
    act(async () =>
      patchLocal(
        (await api(`/api/scenarios/${sc.id}`, { method: 'PATCH', body: { name } })).scenario,
      ),
    );
  const makeBase = () =>
    act(async () =>
      patchLocal(
        (await api(`/api/scenarios/${sc.id}`, { method: 'PATCH', body: { is_baseline: true } }))
          .scenario,
      ),
    );
  const del = () =>
    act(async () => {
      if (!confirm(`Delete the scenario "${sc.name}"?`)) return;
      await api(`/api/scenarios/${sc.id}`, { method: 'DELETE' });
      const rest = scs.filter((x) => x.id !== sc.id);
      setScs(rest);
      const b = baselineOf(rest.filter((x) => x.site_id === sid));
      if (b) pick(b);
    });
  const M = R.months;
  const ml = M.map((m) => m.label);
  const Y = R.years.map((y) => `Year ${y.y}`);
  const chart =
    view === 'cond' ? (
      <Chart
        kind="line"
        labels={ml}
        maxTicks={10}
        yMin={0}
        yMax={100}
        series={[
          { name: 'Condition score', color: site.color, data: M.map((m) => m.cond), area: true },
        ]}
        refLines={[
          { v: 55, label: 'Fair', color: '#d97706' },
          { v: 35, label: 'Poor', color: '#dc2626' },
        ]}
        yFmt={(v) => v.toFixed(0)}
      />
    ) : view === 'visits' ? (
      <Chart
        kind="bar"
        labels={ml.slice(0, 24)}
        stacks={[
          { name: 'Admitted', color: site.color, data: M.slice(0, 24).map((m) => m.admitted) },
          {
            name: 'Turned away by the cap',
            color: '#d6a46b',
            data: M.slice(0, 24).map((m) => m.turned),
          },
        ]}
        yFmt={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : Math.round(v))}
      />
    ) : view === 'money' ? (
      <Chart
        kind="bar"
        labels={Y}
        stacks={[
          { name: 'Net after fund', color: '#0f766e', data: R.years.map((y) => y.net) },
          { name: 'Preservation fund', color: site.color, data: R.years.map((y) => y.fund) },
          { name: 'Staff and running', color: '#94a3b8', data: R.years.map((y) => y.staff) },
        ]}
        yFmt={jk}
      />
    ) : (
      <Chart
        kind="line"
        labels={Y}
        series={[
          { name: 'Preservation need', color: '#dc2626', data: R.years.map((y) => y.need) },
          { name: 'Fund', color: site.color, data: R.years.map((y) => y.fund) },
        ]}
        yFmt={jk}
      />
    );
  return (
    <>
      <PageHead
        title="Scenarios"
        sub="Move the levers to test pricing, timed entry and the preservation fund. Changes save as you go."
      >
        <select value={sid} onChange={(e) => pickSite(+e.target.value)} style={{ width: 'auto' }}>
          {data.sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={sc?.id}
          onChange={(e) =>
            pick(/** @type {Scenario} */ (scenarios.find((s) => s.id === +e.target.value)))
          }
          style={{ width: 'auto' }}
        >
          {scenarios.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.is_baseline ? ' (baseline)' : ''}
            </option>
          ))}
        </select>
        <SaveState state={state} />
      </PageHead>
      {err && (
        <div className="err" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi
          label="Visitors admitted, year 1"
          value={n0(R.y1.admitted)}
          note={
            R.y1.turned > 1
              ? `${n0(R.y1.turned)} turned away · ${n0(R.y1.crowdDays)} crowded days`
              : `${n0(R.y1.crowdDays)} crowded days`
          }
          tone={R.y1.crowdDays > 60 ? 'warn' : ''}
        />
        <Kpi
          label="Ticket revenue, year 1"
          value={jk(R.y1.tickets)}
          note={`Average ticket ${jmd(R.avgPrice)} · net ${jk(R.y1.net)}`}
          tone={R.y1.net < 0 ? 'bad' : ''}
        />
        <Kpi
          label="Preservation covered, year 1"
          value={pct(R.y1.cover)}
          note={
            need == null
              ? 'Tickets alone cannot cover it'
              : `Needs ${article(need.toFixed(1))} ${need.toFixed(1)}% fund to cover fully`
          }
          tone={R.y1.cover >= 1 ? 'ok' : R.y1.cover >= 0.7 ? 'warn' : 'bad'}
        />
        <Kpi
          label={`Condition after ${R.L.years} years`}
          value={
            <>
              <span className={`tag ${tone}`}>{word}</span> {R.condEnd.toFixed(0)}
            </>
          }
          note={`${signed(R.condChange, 1)} from ${site.condition.toFixed(0)} today`}
          tone={tone}
        />
      </div>
      <div className="grid sc-grid">
        <Card
          title="Levers"
          sub={
            sc?.is_baseline
              ? 'This is the baseline plan for the site.'
              : 'Compared against the baseline below.'
          }
          right={
            <div className="btns">
              <button
                className="btn sm ghost"
                onClick={() => setDlg({ kind: 'copy', name: `${sc.name} (copy)` })}
              >
                Copy
              </button>
              <button className="btn sm ghost" onClick={() => setDlg({ kind: 'new', name: '' })}>
                New
              </button>
            </div>
          }
        >
          <div className="stack">
            {LEVERS.map(([k, l, mn, mx, st, f]) => (
              <div key={k}>
                <Range
                  label={l}
                  value={L[k]}
                  min={mn}
                  max={Math.max(mx, L[k])}
                  step={st}
                  fmt={f}
                  onChange={(v) => setL((s) => ({ ...s, [k]: v }))}
                />
              </div>
            ))}
          </div>
          <label className="f" style={{ marginTop: 10 }}>
            Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            maxLength={500}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="row" style={{ marginTop: 10 }}>
            <button
              className="btn sm ghost"
              onClick={() => setDlg({ kind: 'rename', name: sc.name })}
            >
              Rename
            </button>
            {!sc?.is_baseline && (
              <button className="btn sm ghost" onClick={makeBase}>
                Make baseline
              </button>
            )}
            <span className="sp" />
            {!sc?.is_baseline && (
              <button className="btn sm danger" onClick={del}>
                Delete
              </button>
            )}
          </div>
        </Card>
        <div className="stack" style={{ gap: 16 }}>
          <Card
            title="Over time"
            right={
              <button
                className="btn sm ghost"
                onClick={() =>
                  download(
                    `${site.name}-${sc.name}.csv`,
                    toCSV([
                      [
                        'month',
                        'demand',
                        'admitted',
                        'turned_away',
                        'crowding',
                        'tickets_jmd',
                        'secondary_margin_jmd',
                        'preservation_need_jmd',
                        'fund_jmd',
                        'condition',
                        'net_jmd',
                      ],
                      ...M.map((m) => [
                        m.label,
                        m.demand.toFixed(0),
                        m.admitted.toFixed(0),
                        m.turned.toFixed(0),
                        m.crowd.toFixed(2),
                        m.tickets.toFixed(0),
                        m.secondary.toFixed(0),
                        m.need.toFixed(0),
                        m.fund.toFixed(0),
                        m.cond.toFixed(1),
                        m.net.toFixed(0),
                      ]),
                    ]),
                    'text/csv',
                  )
                }
              >
                CSV
              </button>
            }
          >
            <Tabs
              tabs={[
                ['cond', 'Condition'],
                ['visits', 'Visitors vs cap'],
                ['money', 'Money by year'],
                ['fund', 'Fund vs need'],
              ]}
              value={view}
              onChange={setView}
            />
            {chart}
          </Card>
          <Card
            title="Ticket revenue by visitor tier, year 1"
            sub={`USD prices converted at J$${site.fx} per US$.`}
          >
            <Chart
              kind="hbar"
              labels={R.T.map(
                (t) =>
                  `${t.name} (${t.currency === 'USD' ? 'US$' : 'J$'}${n0(t.price * (1 + R.L.price_change_pct / 100))})`,
              )}
              values={R.y1.byTier}
              color={site.color}
              xFmt={jk}
              pl={210}
            />
          </Card>
        </div>
      </div>
      <Card title={`Compare scenarios for ${site.name}`} style={{ marginTop: 16 }}>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Admitted, yr 1</th>
                <th>Turned away</th>
                <th>Crowded days</th>
                <th>Tickets, yr 1</th>
                <th>Net, yr 1</th>
                <th>Covered</th>
                <th>Condition at end</th>
              </tr>
            </thead>
            <tbody>
              {cmp.map(({ s, r }) => {
                const [t, w] = condWord(r.condEnd);
                return (
                  <tr
                    key={s.id}
                    className={s.id === sc?.id ? 'cur' : ''}
                    onClick={() => s.id !== sc?.id && pick(s)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      {s.name}
                      {s.is_baseline && (
                        <span className="tag" style={{ marginLeft: 6 }}>
                          baseline
                        </span>
                      )}
                    </td>
                    <td>{n0(r.y1.admitted)}</td>
                    <td>{n0(r.y1.turned)}</td>
                    <td>{n0(r.y1.crowdDays)}</td>
                    <td>{jk(r.y1.tickets)}</td>
                    <td className={r.y1.net < 0 ? 'neg' : ''}>{jk(r.y1.net)}</td>
                    <td>{pct(r.y1.cover)}</td>
                    <td>
                      <span className={`tag ${t}`}>{w}</span> {r.condEnd.toFixed(0)}{' '}
                      <span className="note">in {r.L.years} yrs</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note">
          Condition rises slowly when the fund covers more than the need and falls when crowding
          passes the comfortable number of visitors per day. The model is illustrative, not an
          engineering assessment.
        </p>
      </Card>
      <Modal
        open={!!dlg}
        onClose={() => setDlg(null)}
        title={
          dlg?.kind === 'rename'
            ? 'Rename scenario'
            : dlg?.kind === 'copy'
              ? 'Copy scenario'
              : 'New scenario'
        }
      >
        {dlg && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              dlg.kind === 'rename' ? rename(dlg.name) : create(dlg.name, dlg.kind === 'copy');
            }}
          >
            <label className="f">Name</label>
            <input
              autoFocus
              value={dlg.name}
              maxLength={60}
              onChange={(e) => setDlg({ ...dlg, name: e.target.value })}
              required
            />
            {dlg.kind === 'new' && <p className="note">Starts from the default levers.</p>}
            {err && <div className="err">{err}</div>}
            <div className="row">
              <span className="sp" />
              <button type="button" className="btn ghost" onClick={() => setDlg(null)}>
                Cancel
              </button>
              <button className="btn">Save</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
