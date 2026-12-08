import { useMemo, useState } from 'react';
import { ELEMENTS, elZ } from '../model/elements';
import type { ElementRecord } from '../model/types';
import { PeriodicTable, heatStyler, ElementPanel, CELL, PAD_L, PAD_T } from './PeriodicTable';
import { Arrow, Figure } from '../scenes/kit';

export type PropKey = 'rCalc' | 'rEmp' | 'rCov' | 'ie1' | 'ea' | 'en';
export const PROPS: Record<PropKey, { label: string; short: string; unit: string; get: (e: ElementRecord) => number | null; domain: [number, number]; across: string; down: string; why: string; source: string; digits: number }> = {
  rCalc: { label: 'Atomic radius (calculated)', short: 'Radius', unit: 'pm', get: (e) => e.rCalc, domain: [30, 270], across: 'decreases', down: 'increases', why: 'Across: Zeff rises, the valence shell is pulled in. Down: an extra shell is added each period.', source: 'Calculated radii, Clementi, Raimondi & Reinhardt (1967), via Periodic-Table-JSON / Wikipedia.', digits: 0 },
  rEmp: { label: 'Atomic radius (empirical)', short: 'Radius (emp.)', unit: 'pm', get: (e) => e.rEmp, domain: [25, 265], across: 'decreases', down: 'increases', why: 'Same causes; empirical radii come from bond lengths in real compounds and have no values for most noble gases.', source: 'Empirical radii, J. C. Slater (1964), via Periodic-Table-JSON / Wikipedia.', digits: 0 },
  rCov: { label: 'Covalent radius', short: 'Covalent r', unit: 'pm', get: (e) => e.rCov, domain: [25, 250], across: 'decreases', down: 'increases', why: 'Half the length of a single bond between two identical atoms; same Zeff and shell logic.', source: 'Single-bond covalent radii, Pyykkö & Atsumi (2009), via Periodic-Table-JSON / Wikipedia.', digits: 0 },
  ie1: { label: 'First ionization energy', short: 'IE₁', unit: 'kJ/mol', get: (e) => e.ie[0] ?? null, domain: [350, 2400], across: 'increases', down: 'decreases', why: 'A smaller atom with higher Zeff holds its outermost electron more tightly.', source: 'First ionization energies (NIST/CRC-derived), via Periodic-Table-JSON / Wikipedia.', digits: 0 },
  ea: { label: 'Electron affinity (energy released)', short: 'EA', unit: 'kJ/mol', get: (e) => e.ea, domain: [0, 360], across: 'generally increases', down: 'generally decreases (irregular)', why: 'Higher Zeff attracts an added electron more strongly; filled or half-filled subshells and crowded small atoms (F) break the pattern.', source: 'Electron affinities as energy released (kJ/mol), via Periodic-Table-JSON / Wikipedia. Zero or negative: the anion is unbound or only estimated. Lanthanide and actinide values are sparse and uncertain, so they are not colored.', digits: 0 },
  en: { label: 'Electronegativity (Pauling)', short: 'EN', unit: '', get: (e) => e.en, domain: [0.7, 4.0], across: 'increases', down: 'decreases', why: 'The same pull that holds an atom’s own electrons also pulls on a shared bonding pair.', source: 'Pauling electronegativities, via Periodic-Table-JSON / Wikipedia (noble gases mostly unassigned).', digits: 2 },
};

/** Fixed-digit number with a true minus sign (U+2212). */
export const num = (v: number, d = 0) => v.toFixed(d).replace('-', '−');
const fmtV = (k: PropKey, v: number | null) => (v == null ? 'no value' : `${num(v, PROPS[k].digits)}${PROPS[k].unit ? ` ${PROPS[k].unit}` : ''}`);

export function TrendExplorer({ initial = 'rCalc', choices = ['rCalc', 'ie1', 'ea', 'en'], showChart = false }: { initial?: PropKey; choices?: PropKey[]; showChart?: boolean }) {
  const [k, setK] = useState<PropKey>(initial);
  const [sel, setSel] = useState<number>(15);
  const [cmp, setCmp] = useState<number | null>(7);
  const [values, setValues] = useState(false);
  const [asTable, setAsTable] = useState(false);
  const P = PROPS[k];
  const eaUnbound = (e: ElementRecord) => k === 'ea' && e.ea != null && e.ea <= 0;
  const { styler, bins } = useMemo(() => heatStyler(P.get, P.domain, (e) => !e.predicted && !(k === 'ea' && e.y > 7)), [P, k]);
  const style2 = (e: ElementRecord) => (eaUnbound(e) ? { fill: 'var(--panel2)', ink: 'var(--ink2)', hatch: false } : styler(e));
  const e = elZ(sel);
  const c = cmp != null ? elZ(cmp) : undefined;
  const [lo, hi] = P.domain;
  const overlay = (
    <g aria-hidden="true">
      <rect x={PAD_L + 2 * CELL + 6} y={PAD_T + 4} width={10 * CELL - 12} height={3 * CELL - 10} rx={8} fill="var(--bg)" stroke="var(--line)" />
      <text x={PAD_L + 2 * CELL + 18} y={PAD_T + 26} fontSize={13} fontWeight={700} className="svg-txt">{P.short}: {P.across} across a period</text>
      <Arrow x1={PAD_L + 2 * CELL + 20} y1={PAD_T + 40} x2={PAD_L + 11.5 * CELL} y2={PAD_T + 40} color="var(--accent)" width={3} head={12} />
      <text x={PAD_L + 2 * CELL + 18} y={PAD_T + 66} fontSize={13} fontWeight={700} className="svg-txt">{P.down} down a group</text>
      <Arrow x1={PAD_L + 11.5 * CELL} y1={PAD_T + 52} x2={PAD_L + 11.5 * CELL} y2={PAD_T + 3 * CELL - 14} color="var(--accent)" width={3} head={12} />
      <text x={PAD_L + 2 * CELL + 18} y={PAD_T + 86} fontSize={11} className="svg-txt2">Select a tile for its values.</text>
    </g>
  );
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div className="ctrl-row">
        <span className="seg" role="group" aria-label="Property">
          {choices.map((x) => <button key={x} aria-pressed={k === x} onClick={() => setK(x)}>{PROPS[x].short}</button>)}
        </span>
        <label className="toggle"><input type="checkbox" checked={values} onChange={(ev) => setValues(ev.target.checked)} />Show values</label>
        <label className="toggle"><input type="checkbox" checked={asTable} onChange={(ev) => setAsTable(ev.target.checked)} />Table view</label>
      </div>
      <div className="legend" aria-label={`${P.label} color key`}>
        <span style={{ fontWeight: 700, color: 'var(--ink)' }}>{P.label}{P.unit ? ` (${P.unit})` : ''}:</span>
        {bins.map(([a, b], i) => (
          <span key={i}><i className="sq" style={{ background: `var(--seq-${i + 1})` }} />{i === 0 ? `< ${b.toFixed(P.digits)}` : i === 5 ? `≥ ${a.toFixed(P.digits)}` : `${a.toFixed(P.digits)}–${b.toFixed(P.digits)}`}</span>
        ))}
        <span><i className="sq" style={{ background: 'var(--panel2)', border: '1px solid var(--line2)' }} />{k === 'ea' ? 'no value, or ≤ 0 (anion not bound)' : 'no value'}</span>
      </div>
      {asTable ? <TrendTable k={k} /> : (
        <PeriodicTable styler={style2} selected={sel} onSelect={(x) => { setCmp(sel); setSel(x.z); }} overlay={overlay}
          label={`${P.label} heat map of the periodic table`} valueText={values ? (x) => { const v = P.get(x); return v == null ? null : num(v, P.digits); } : undefined}
          describe={(x) => `${P.short} ${fmtV(k, P.get(x))}`} />
      )}
      <p className="muted small" style={{ margin: 0 }}>{P.why} <span className="nowrap">Range shown: {lo}–{hi}{P.unit ? ` ${P.unit}` : ''}.</span> Source: {P.source}</p>
      {e ? (
        <div className="readout" aria-live="polite">
          <b>{e.symbol}</b> {fmtV(k, P.get(e))}
          {c && c.z !== e.z ? <> · previously selected <b>{c.symbol}</b> {fmtV(k, P.get(c))}{P.get(e) != null && P.get(c) != null ? <> · difference {Math.abs((P.get(e) as number) - (P.get(c) as number)).toFixed(P.digits)}{P.unit ? ` ${P.unit}` : ''}</> : null}</> : null}
        </div>
      ) : null}
      {e ? <ElementPanel e={e} /> : null}
      {showChart ? <SeriesChart k={k} anchor={e} /> : null}
    </div>
  );
}

function TrendTable({ k }: { k: PropKey }) {
  const P = PROPS[k];
  const rows = ELEMENTS.filter((e) => e.z <= 86 && (e.group <= 2 || e.group >= 13));
  return (
    <div className="scroll" style={{ maxHeight: 420, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 10 }}>
      <table className="data">
        <thead><tr><th>Z</th><th>Element</th><th className="num">Period</th><th className="num">Group</th><th className="num">{P.short}{P.unit ? ` (${P.unit})` : ''}</th></tr></thead>
        <tbody>
          {rows.map((e) => { const v = P.get(e); return <tr key={e.z}><td className="num">{e.z}</td><td>{e.name} ({e.symbol})</td><td className="num">{e.period}</td><td className="num">{e.group}</td><td className="num">{v == null ? '—' : num(v, P.digits)}</td></tr>; })}
        </tbody>
      </table>
    </div>
  );
}

/** Property across the selected element's period or down its group, with hover tooltips. */
function SeriesChart({ k, anchor }: { k: PropKey; anchor?: ElementRecord }) {
  const [mode, setMode] = useState<'period' | 'group'>('period');
  const [hover, setHover] = useState<number | null>(null);
  const P = PROPS[k];
  if (!anchor) return null;
  const series = ELEMENTS.filter((e) => (mode === 'period' ? e.period === anchor.period && e.y <= 7 : e.group === anchor.group && e.y <= 7 && e.group > 0) && !e.predicted)
    .map((e) => ({ e, v: P.get(e) })).filter((p): p is { e: ElementRecord; v: number } => p.v != null);
  const title = mode === 'period' ? `${P.label} across period ${anchor.period}` : `${P.label} down group ${anchor.group}`;
  return (
    <div className="blk" style={{ display: 'grid', gap: 8 }}>
      <div className="ctrl-row">
        <h3 style={{ margin: 0 }}>{title}</h3>
        <span className="seg" role="group" aria-label="Series">
          <button aria-pressed={mode === 'period'} onClick={() => setMode('period')}>Across period</button>
          <button aria-pressed={mode === 'group'} onClick={() => setMode('group')}>Down group</button>
        </span>
      </div>
      {series.length < 2 ? <p className="muted">Not enough values in this {mode} to draw a line.</p> : (
        <Figure height={260} label={title}>
          {(W, H) => {
            const m = { l: 52, r: 16, t: 16, b: 36 };
            const vs = series.map((p) => p.v);
            const vmin = Math.min(0, ...vs), vmax = Math.max(...vs) * 1.08;
            const x = (i: number) => m.l + (i * (W - m.l - m.r)) / Math.max(1, series.length - 1);
            const y = (v: number) => H - m.b - ((v - vmin) / (vmax - vmin)) * (H - m.t - m.b);
            const ticks = Array.from({ length: 5 }, (_, i) => vmin + ((vmax - vmin) * i) / 4);
            const step = W < 520 && series.length > 10 ? 2 : 1;
            return (
              <g>
                {ticks.map((tv, i) => (
                  <g key={i}><line x1={m.l} x2={W - m.r} y1={y(tv)} y2={y(tv)} className="grid-line" /><text x={m.l - 6} y={y(tv) + 4} textAnchor="end" fontSize={11} className="svg-txt2">{tv.toFixed(k === 'en' ? 1 : 0)}</text></g>
                ))}
                <polyline points={series.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth={2} />
                {series.map((p, i) => (
                  <g key={p.e.z} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(i)}>
                    <rect x={x(i) - 14} y={m.t} width={28} height={H - m.t - m.b} fill="transparent" />
                    <circle cx={x(i)} cy={y(p.v)} r={p.e.z === anchor.z ? 6 : 4.5} fill={p.e.z === anchor.z ? 'var(--proton)' : 'var(--accent)'} stroke="var(--bg)" strokeWidth={2} />
                    {i % step === 0 || p.e.z === anchor.z ? <text x={x(i)} y={H - m.b + 16} textAnchor="middle" fontSize={12} fontWeight={600} className="svg-txt">{p.e.symbol}</text> : null}
                  </g>
                ))}
                {hover != null && series[hover] ? (() => {
                  const p = series[hover];
                  const tx = Math.min(W - 150, Math.max(m.l, x(hover) - 70));
                  return (
                    <g pointerEvents="none">
                      <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={H - m.b} stroke="var(--ink3)" strokeDasharray="3 3" />
                      <rect x={tx} y={m.t} width={140} height={40} rx={8} fill="var(--bg)" stroke="var(--line2)" />
                      <text x={tx + 10} y={m.t + 17} fontSize={12} fontWeight={700} className="svg-txt">{p.e.name}</text>
                      <text x={tx + 10} y={m.t + 32} fontSize={12} className="svg-txt">{fmtV(k, p.v)}</text>
                    </g>
                  );
                })() : null}
              </g>
            );
          }}
        </Figure>
      )}
    </div>
  );
}
