'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { PageHead, Card, Kpi, Chart, Modal, Num, Empty } from '@pillar/core/ui';
import { api } from '@pillar/core/fmt';
import { simulate, condWord } from '@/lib/sim';
import { jmd, jk, n0, pct, MONTHS, siteParts, baselineOf } from './util';

const BLANK = {
  name: '',
  kind: 'Great house',
  inspired_by: '',
  description: '',
  capacity: 600,
  hard_cap: 900,
  open_days: 26,
  season: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  staff_monthly: 4000000,
  preservation_monthly: 2000000,
  wear_cost: 30,
  sensitivity: 1,
  condition: 70,
  fx: 157,
  color: '#92400e',
};

function SiteForm({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await onSave(f);
    } catch (x) {
      setErr(x.message);
    }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className="stack">
      <div className="grid g2">
        <div className="stack">
          <label className="f">Name</label>
          <input
            value={f.name}
            onChange={(e) => set('name')(e.target.value)}
            maxLength={80}
            required
          />
        </div>
        <div className="stack">
          <label className="f">Kind of site</label>
          <input value={f.kind} onChange={(e) => set('kind')(e.target.value)} maxLength={60} />
        </div>
      </div>
      <div className="stack">
        <label className="f">Inspired by (for your notes)</label>
        <input
          value={f.inspired_by}
          onChange={(e) => set('inspired_by')(e.target.value)}
          maxLength={160}
        />
      </div>
      <div className="stack">
        <label className="f">Description</label>
        <textarea
          rows={2}
          value={f.description}
          onChange={(e) => set('description')(e.target.value)}
          maxLength={1000}
        />
      </div>
      <div className="grid g4">
        <div className="stack">
          <Num
            label="Comfortable visitors per day"
            value={f.capacity}
            onChange={set('capacity')}
            min={1}
          />
        </div>
        <div className="stack">
          <Num label="Hard daily maximum" value={f.hard_cap} onChange={set('hard_cap')} min={1} />
        </div>
        <div className="stack">
          <Num
            label="Open days per month"
            value={f.open_days}
            onChange={set('open_days')}
            min={1}
            max={31}
          />
        </div>
        <div className="stack">
          <Num
            label="Condition today"
            suffix="0–100"
            value={f.condition}
            onChange={set('condition')}
            min={0}
            max={100}
          />
        </div>
        <div className="stack">
          <Num
            label="Staff and running costs"
            suffix="J$/month"
            value={f.staff_monthly}
            onChange={set('staff_monthly')}
            step={100000}
            min={0}
          />
        </div>
        <div className="stack">
          <Num
            label="Base preservation need"
            suffix="J$/month"
            value={f.preservation_monthly}
            onChange={set('preservation_monthly')}
            step={100000}
            min={0}
          />
        </div>
        <div className="stack">
          <Num
            label="Repair cost per unit of wear"
            suffix="J$"
            value={f.wear_cost}
            onChange={set('wear_cost')}
            min={0}
          />
        </div>
        <div className="stack">
          <Num
            label="Fragility"
            suffix="0.1–5"
            value={f.sensitivity}
            onChange={set('sensitivity')}
            step={0.1}
            min={0.1}
            max={5}
          />
        </div>
        <div className="stack">
          <Num label="J$ per US$" value={f.fx} onChange={set('fx')} step={0.5} min={1} />
        </div>
        <div className="stack">
          <label className="f">Colour</label>
          <input type="color" value={f.color} onChange={(e) => set('color')(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="f">Seasonality (relative demand by month, 1 = average)</label>
        <div className="season">
          {MONTHS.map((m, i) => (
            <label key={m} className="stack">
              <span className="note">{m}</span>
              <input
                type="number"
                step={0.05}
                min={0}
                max={5}
                value={f.season[i]}
                onChange={(e) =>
                  setF((s) => ({
                    ...s,
                    season: s.season.map((x, j) => (j === i ? +e.target.value : x)),
                  }))
                }
              />
            </label>
          ))}
        </div>
      </div>
      {err && <div className="err">{err}</div>}
      <div className="row">
        <span className="sp" />
        <button type="button" className="btn ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn" disabled={busy}>
          {busy ? 'Saving…' : 'Save site'}
        </button>
      </div>
    </form>
  );
}

function TierRow({ t, onChange, onDelete }) {
  const [f, setF] = useState(t);
  const [err, setErr] = useState('');
  const dirty = ['name', 'currency', 'price', 'share', 'spend_jmd', 'wear'].some(
    (k) => f[k] !== t[k],
  );
  const save = async () => {
    setErr('');
    try {
      onChange((await api(`/api/tiers/${t.id}`, { method: 'PATCH', body: f })).tier);
    } catch (x) {
      setErr(x.message);
    }
  };
  const del = async () => {
    setErr('');
    try {
      await api(`/api/tiers/${t.id}`, { method: 'DELETE' });
      onDelete(t.id);
    } catch (x) {
      setErr(x.message);
    }
  };
  const enter = (e) => {
    if (e.key === 'Enter' && dirty) {
      e.preventDefault();
      save();
    }
  };
  const set = (k, num) => (e) =>
    setF((s) => ({ ...s, [k]: num ? +e.target.value : e.target.value }));
  return (
    <>
      <tr>
        <td>
          <input
            value={f.name}
            onChange={set('name')}
            maxLength={60}
            aria-label="Tier name"
            onKeyDown={enter}
          />
        </td>
        <td>
          <select
            value={f.currency}
            onChange={set('currency')}
            aria-label={`${f.name || 'Tier'}: currency`}
          >
            <option>JMD</option>
            <option>USD</option>
          </select>
        </td>
        <td>
          <input
            type="number"
            min={0}
            value={f.price}
            onChange={set('price', 1)}
            className="w90"
            aria-label={`${f.name || 'Tier'}: price in ${f.currency}`}
            onKeyDown={enter}
          />
        </td>
        <td>
          <input
            type="number"
            min={0}
            max={100}
            value={f.share}
            onChange={set('share', 1)}
            className="w70"
            aria-label={`${f.name || 'Tier'}: share of visitors, %`}
            onKeyDown={enter}
          />
        </td>
        <td>
          <input
            type="number"
            min={0}
            value={f.spend_jmd}
            onChange={set('spend_jmd', 1)}
            className="w90"
            aria-label={`${f.name || 'Tier'}: food and shop spend, J$`}
            onKeyDown={enter}
          />
        </td>
        <td>
          <input
            type="number"
            min={0}
            max={5}
            step={0.1}
            value={f.wear}
            onChange={set('wear', 1)}
            className="w70"
            aria-label={`${f.name || 'Tier'}: wear factor`}
            onKeyDown={enter}
          />
        </td>
        <td className="btns">
          {dirty && (
            <button className="btn sm" onClick={save}>
              Save
            </button>
          )}
          <button
            className="btn sm ghost"
            onClick={del}
            title="Delete tier"
            aria-label={`Delete tier ${f.name}`}
          >
            ✕
          </button>
        </td>
      </tr>
      {err && (
        <tr>
          <td colSpan={7}>
            <div className="err">{err}</div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function Sites({ data: d0 }) {
  const [d, setD] = useState(d0);
  const [edit, setEdit] = useState(null);
  const [open, setOpen] = useState(d0.sites[0]?.id);
  const [err, setErr] = useState('');
  const rows = useMemo(
    () =>
      d.sites.map((s) => {
        const p = siteParts(d, s.id);
        const b = baselineOf(p.scenarios);
        return { ...p, base: b, r: b && p.tiers.length ? simulate(s, p.tiers, b.levers) : null };
      }),
    [d],
  );
  const tot = rows.reduce(
    (a, x) =>
      x.r ? { v: a.v + x.r.y1.admitted, t: a.t + x.r.y1.tickets, gap: a.gap + x.r.gapToCover } : a,
    { v: 0, t: 0, gap: 0 },
  );
  const saveSite = async (f) => {
    if (edit.id) {
      const r = await api(`/api/sites/${edit.id}`, { method: 'PATCH', body: f });
      setD((x) => ({ ...x, sites: x.sites.map((s) => (s.id === edit.id ? r.site : s)) }));
    } else {
      await api('/api/sites', { method: 'POST', body: f });
      location.reload();
      return;
    }
    setEdit(null);
  };
  const delSite = async (s) => {
    if (!confirm(`Delete ${s.name}, its tiers, scenarios and actual visits?`)) return;
    setErr('');
    try {
      await api(`/api/sites/${s.id}`, { method: 'DELETE' });
      setD((x) => ({
        ...x,
        sites: x.sites.filter((y) => y.id !== s.id),
        tiers: x.tiers.filter((t) => t.site_id !== s.id),
        scenarios: x.scenarios.filter((t) => t.site_id !== s.id),
        actuals: x.actuals.filter((t) => t.site_id !== s.id),
      }));
    } catch (x) {
      setErr(x.message);
    }
  };
  const addTier = async (sid) => {
    setErr('');
    try {
      const r = await api('/api/tiers', {
        method: 'POST',
        body: {
          site_id: sid,
          name: 'New tier',
          currency: 'JMD',
          price: 1000,
          share: 10,
          spend_jmd: 500,
          wear: 1,
        },
      });
      setD((x) => ({ ...x, tiers: [...x.tiers, r.tier] }));
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <>
      <PageHead
        title="Heritage sites"
        sub="Each site's figures come from its baseline scenario. Sites are fictional composites."
      >
        <button className="btn" onClick={() => setEdit(BLANK)}>
          Add site
        </button>
      </PageHead>
      {err && (
        <div className="err" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}
      {!rows.length ? (
        <Empty title="No sites yet">Add a site to start modelling visitors and preservation.</Empty>
      ) : (
        <>
          <div className="grid g3" style={{ marginBottom: 16 }}>
            <Kpi
              label="Visitors admitted, year 1"
              value={n0(tot.v)}
              note={`Across ${rows.length} site${rows.length > 1 ? 's' : ''}`}
            />
            <Kpi label="Ticket revenue, year 1" value={jk(tot.t)} />
            <Kpi
              label="Preservation shortfall, year 1"
              value={jk(tot.gap)}
              tone={tot.gap > 0 ? 'warn' : 'ok'}
              note="Need not covered by the fund"
            />
          </div>
          <div className="stack" style={{ gap: 16 }}>
            {rows.map(({ site: s, tiers, scenarios, base, r }) => {
              const [tone, word] = r ? condWord(r.condEnd) : ['warn', '—'];
              const isOpen = open === s.id;
              return (
                <Card
                  key={s.id}
                  title={
                    <span className="row" style={{ gap: 8 }}>
                      <i className="dot" style={{ background: s.color }} />
                      {s.name} <span className="tag">{s.kind}</span>
                    </span>
                  }
                  sub={s.description}
                  right={
                    <div className="btns">
                      <Link className="btn sm ghost" href={`/scenarios?site=${s.id}`}>
                        Scenarios
                      </Link>
                      <button className="btn sm ghost" onClick={() => setEdit(s)}>
                        Edit
                      </button>
                      <button
                        className="btn sm ghost"
                        onClick={() => setOpen(isOpen ? null : s.id)}
                      >
                        {isOpen ? 'Hide tiers' : 'Visitor tiers'}
                      </button>
                    </div>
                  }
                >
                  {r ? (
                    <div className="grid g5 mini">
                      <div>
                        <span className="note">Admitted, year 1</span>
                        <b>{n0(r.y1.admitted)}</b>
                        {r.y1.turned > 1 && (
                          <span className="note">{n0(r.y1.turned)} turned away</span>
                        )}
                      </div>
                      <div>
                        <span className="note">Tickets, year 1</span>
                        <b>{jk(r.y1.tickets)}</b>
                        <span className="note">avg {jmd(r.avgPrice)}</span>
                      </div>
                      <div>
                        <span className="note">Net after fund</span>
                        <b className={r.y1.net < 0 ? 'neg' : ''}>{jk(r.y1.net)}</b>
                      </div>
                      <div>
                        <span className="note">Preservation covered</span>
                        <b>{pct(r.y1.cover)}</b>
                        <span className="note">{n0(r.y1.crowdDays)} crowded days</span>
                      </div>
                      <div>
                        <span className="note">Condition after {r.L.years} yrs</span>
                        <b>
                          <span className={`tag ${tone}`}>{word}</span> {r.condEnd.toFixed(0)}
                        </b>
                        <span className="note">from {s.condition.toFixed(0)} today</span>
                      </div>
                    </div>
                  ) : (
                    <p className="note">Add a visitor tier and a scenario to see results.</p>
                  )}
                  {r && (
                    <Chart
                      kind="bar"
                      h={140}
                      labels={MONTHS}
                      stacks={[
                        {
                          name: 'Admitted',
                          color: s.color,
                          data: r.months.slice(0, 12).map((m) => m.admitted),
                        },
                        {
                          name: 'Turned away',
                          color: '#d6a46b',
                          data: r.months.slice(0, 12).map((m) => m.turned),
                        },
                      ]}
                      yFmt={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : Math.round(v))}
                    />
                  )}
                  {isOpen && (
                    <div style={{ marginTop: 12 }}>
                      <div className="tbl-wrap">
                        <table className="tiers">
                          <thead>
                            <tr>
                              <th>Tier</th>
                              <th>Currency</th>
                              <th>Price</th>
                              <th>Share %</th>
                              <th>Food & shop spend (J$)</th>
                              <th>Wear</th>
                              <th />
                            </tr>
                          </thead>
                          <tbody>
                            {tiers.map((t) => (
                              <TierRow
                                key={t.id}
                                t={t}
                                onChange={(nt) =>
                                  setD((x) => ({
                                    ...x,
                                    tiers: x.tiers.map((y) => (y.id === nt.id ? nt : y)),
                                  }))
                                }
                                onDelete={(id) =>
                                  setD((x) => ({ ...x, tiers: x.tiers.filter((y) => y.id !== id) }))
                                }
                              />
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="row" style={{ marginTop: 8 }}>
                        <button className="btn sm ghost" onClick={() => addTier(s.id)}>
                          Add tier
                        </button>
                        <span className="note">
                          Shares are relative weights. Wear 1 is a typical visitor; school groups
                          and cruise crowds wear a site faster. Baseline: {base?.name || 'none'},{' '}
                          {scenarios.length} scenario{scenarios.length === 1 ? '' : 's'}.
                        </span>
                        <span className="sp" />
                        <button className="btn sm danger" onClick={() => delSite(s)}>
                          Delete site
                        </button>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? `Edit ${edit.name}` : 'Add a site'}
        wide
      >
        {edit && (
          <SiteForm
            initial={{ ...BLANK, ...edit }}
            onSave={saveSite}
            onClose={() => setEdit(null)}
          />
        )}
      </Modal>
    </>
  );
}
