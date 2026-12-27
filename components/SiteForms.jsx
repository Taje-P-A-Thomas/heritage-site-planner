'use client';
// Heritage sites: the site form and one editable ticket tier row.
import { useState } from 'react';
import { Num } from '@pillar/core/ui';
import { api } from '@pillar/core/fmt';
import { MONTHS } from './util';

/** @typedef {import('./Sites.jsx').SiteDraft} SiteDraft */
/** @typedef {import('@/lib/types').Tier} Tier */
/**
 * @param {{ initial: SiteDraft, onSave: (f: SiteDraft) => Promise<void>, onClose: () => void }} props
 */
export function SiteForm({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (/** @type {keyof SiteDraft} */ k) => (/** @type {SiteDraft[typeof k]} */ v) =>
    setF((s) => ({ ...s, [k]: v }));
  const save = async (/** @type {import('react').FormEvent} */ e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await onSave(f);
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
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

/** @param {{ t: Tier, onChange: (t: Tier) => void, onDelete: (id: number) => void }} props */
export function TierRow({ t, onChange, onDelete }) {
  const [f, setF] = useState(t);
  const [err, setErr] = useState('');
  const dirty = /** @type {(keyof Tier)[]} */ ([
    'name',
    'currency',
    'price',
    'share',
    'spend_jmd',
    'wear',
  ]).some((k) => f[k] !== t[k]);
  const save = async () => {
    setErr('');
    try {
      onChange((await api(`/api/tiers/${t.id}`, { method: 'PATCH', body: f })).tier);
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
    }
  };
  const del = async () => {
    setErr('');
    try {
      await api(`/api/tiers/${t.id}`, { method: 'DELETE' });
      onDelete(t.id);
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
    }
  };
  const enter = (/** @type {import('react').KeyboardEvent} */ e) => {
    if (e.key === 'Enter' && dirty) {
      e.preventDefault();
      save();
    }
  };
  /** @param {keyof Tier} k @param {boolean | number} [num] read the box as a number */
  const set =
    (k, num) =>
    (/** @type {import('react').ChangeEvent<HTMLInputElement | HTMLSelectElement>} */ e) =>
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
