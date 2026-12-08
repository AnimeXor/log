import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ELEMENTS, FAMILY_LABEL } from '../model/elements';
import type { ElementRecord } from '../model/types';
import { formatConfig, parseConfig } from '../model/config';

export const CELL = 40;
export const PAD_L = 26;
export const PAD_T = 26;
/** y=9,10 rows (f-block) are drawn with a gap below period 7. */
export const tileX = (e: { x: number }) => PAD_L + (e.x - 1) * CELL;
export const tileY = (e: { y: number }) => PAD_T + (e.y <= 7 ? e.y - 1 : e.y - 1 + 0.35) * CELL;
export const TABLE_W = PAD_L + 18 * CELL + 6;
export const TABLE_H = PAD_T + 10.35 * CELL + 8;

export interface TileStyle { fill: string; ink: string; opacity?: number; stroke?: string; hatch?: boolean }
export type Styler = (e: ElementRecord) => TileStyle;

export const CLASS_FILL: Record<ElementRecord['cls'], string> = { metal: 'var(--metal)', metalloid: 'var(--metalloid)', nonmetal: 'var(--nonmetal)' };
export const classStyler: Styler = (e) => ({ fill: CLASS_FILL[e.cls], ink: '#fff', hatch: e.boundary, opacity: e.predicted ? 0.55 : 1 });

/** Six-step sequential ramp (single hue, light → dark), quantised so bins can be read off the legend. */
export function heatStyler(get: (e: ElementRecord) => number | null, domain: [number, number], filter?: (e: ElementRecord) => boolean): { styler: Styler; bins: Array<[number, number]> } {
  const [lo, hi] = domain;
  const step = (hi - lo) / 6;
  const bins: Array<[number, number]> = Array.from({ length: 6 }, (_, i) => [lo + i * step, lo + (i + 1) * step]);
  const styler: Styler = (e) => {
    const v = get(e);
    if (v == null || (filter && !filter(e))) return { fill: 'var(--panel2)', ink: 'var(--ink3)', opacity: 0.9 };
    const k = Math.min(5, Math.max(0, Math.floor((v - lo) / step)));
    return { fill: `var(--seq-${k + 1})`, ink: `var(--seq-ink-${k + 1})` };
  };
  return { styler, bins };
}

export function PeriodicTable({ styler, selected, onSelect, highlight, dimOthers = false, overlay, underlay, label, showNumbers = true, showHeaders = true, extraTop = 0, fit = false, valueText, describe, scrollToGroup }: {
  styler: Styler;
  selected?: number | null;
  onSelect?: (e: ElementRecord) => void;
  highlight?: (e: ElementRecord) => boolean;
  dimOthers?: boolean;
  overlay?: ReactNode;
  underlay?: ReactNode;
  label: string;
  showNumbers?: boolean;
  showHeaders?: boolean;
  extraTop?: number;
  fit?: boolean;
  valueText?: (e: ElementRecord) => string | null;
  describe?: (e: ElementRecord) => string | null;
  /** On narrow screens the table scrolls sideways: bring this group's column into view. */
  scrollToGroup?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = wrapRef.current;
    if (!w || scrollToGroup == null || w.scrollWidth <= w.clientWidth + 1) return;
    const frac = (PAD_L + (scrollToGroup - 0.5) * CELL) / TABLE_W;
    w.scrollTo({ left: Math.max(0, frac * w.scrollWidth - w.clientWidth / 2), behavior: 'auto' });
  }, [scrollToGroup]);
  const [focusZ, setFocusZ] = useState<number>(selected ?? 1);
  const cur = selected ?? focusZ;
  const byPos = useMemo(() => ELEMENTS, []);
  const move = (dx: number, dy: number) => {
    const e = ELEMENTS.find((x) => x.z === cur);
    if (!e) return;
    let best: ElementRecord | null = null;
    let bestD = Infinity;
    for (const c of ELEMENTS) {
      const ddx = c.x - e.x, ddy = (c.y > 7 ? c.y + 0.35 : c.y) - (e.y > 7 ? e.y + 0.35 : e.y);
      if (dx && Math.sign(ddx) !== dx) continue;
      if (dy && Math.sign(ddy) !== dy) continue;
      if (dx && Math.abs(ddy) > 0.5) continue;
      if (dy && Math.abs(ddx) > 0.5) continue;
      const d = Math.abs(ddx) + Math.abs(ddy);
      if (d > 0 && d < bestD) { bestD = d; best = c; }
    }
    if (best) {
      setFocusZ(best.z);
      onSelect?.(best);
      requestAnimationFrame(() => document.getElementById(`tile-${best!.z}`)?.focus());
    }
  };
  const onKey = (ev: React.KeyboardEvent) => {
    const k = ev.key;
    if (k === 'ArrowRight') { ev.preventDefault(); move(1, 0); }
    else if (k === 'ArrowLeft') { ev.preventDefault(); move(-1, 0); }
    else if (k === 'ArrowDown') { ev.preventDefault(); move(0, 1); }
    else if (k === 'ArrowUp') { ev.preventDefault(); move(0, -1); }
  };
  const top = extraTop;
  return (
    <>
    {!fit ? <p className="ptable-hint" aria-hidden="true">Swipe sideways to see the whole table.</p> : null}
    <div className={`ptable-wrap${fit ? ' fit' : ''}`} ref={wrapRef}>
      <svg viewBox={`0 ${-top} ${TABLE_W} ${TABLE_H + top}`} role="group" aria-label={label} onKeyDown={onKey}>
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="transparent" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.55)" strokeWidth="2.2" />
          </pattern>
        </defs>
        {underlay}
        {showHeaders ? (
          <g aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => (
              <text key={`g${i}`} x={PAD_L + i * CELL + CELL / 2} y={PAD_T - 8} textAnchor="middle" fontSize={11} className="svg-txt2">{i + 1}</text>
            ))}
            {Array.from({ length: 7 }, (_, i) => (
              <text key={`p${i}`} x={PAD_L - 9} y={PAD_T + i * CELL + CELL / 2 + 4} textAnchor="middle" fontSize={11} className="svg-txt2">{i + 1}</text>
            ))}
          </g>
        ) : null}
        {byPos.map((e) => {
          const st = styler(e);
          const hl = highlight ? highlight(e) : true;
          const op = (st.opacity ?? 1) * (dimOthers && !hl ? 0.22 : 1);
          const x = tileX(e), y = tileY(e);
          const isSel = selected === e.z;
          const vt = valueText?.(e);
          const dsc = describe?.(e) ?? vt;
          return (
            <g key={e.z} id={`tile-${e.z}`} role="button" tabIndex={e.z === cur ? 0 : -1}
              aria-label={`${e.name}, ${e.symbol}, atomic number ${e.z}${dsc ? `, ${dsc}` : ''}`} aria-pressed={isSel}
              onClick={() => { setFocusZ(e.z); onSelect?.(e); }}
              onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelect?.(e); } }}
              style={{ cursor: onSelect ? 'pointer' : 'default' }} opacity={op}>
              <rect x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx={4} fill={st.fill} className="tile-rect" />
              {st.hatch ? <rect x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx={4} fill="url(#hatch)" /> : null}
              {showNumbers ? <text x={x + 4} y={y + 11} fontSize={8} style={{ fill: st.ink }} fontWeight={600}>{e.z}</text> : null}
              <text x={x + CELL / 2} y={y + (vt ? 24 : 27)} textAnchor="middle" fontSize={vt ? 13 : 15} className="tile-sym" style={{ fill: st.ink }}>{e.symbol}</text>
              {vt ? <text x={x + CELL / 2} y={y + 35} textAnchor="middle" fontSize={7.5} fontWeight={600} style={{ fill: st.ink }}>{vt}</text> : null}
              {isSel ? <rect x={x + 0.5} y={y + 0.5} width={CELL - 1} height={CELL - 1} rx={5} fill="none" stroke="var(--ink)" strokeWidth={3} /> : null}
            </g>
          );
        })}
        <g aria-hidden="true">
          <text x={tileX({ x: 3 }) + CELL / 2} y={tileY({ y: 6 }) + 24} textAnchor="middle" fontSize={9} className="svg-txt2">57–71</text>
          <text x={tileX({ x: 3 }) + CELL / 2} y={tileY({ y: 7 }) + 24} textAnchor="middle" fontSize={9} className="svg-txt2">89–103</text>
        </g>
        {overlay}
      </svg>
    </div>
    </>
  );
}

const fmt = (v: number | null | undefined, unit: string, digits = 0) => (v == null ? '—' : `${v.toFixed(digits).replace('-', '−')} ${unit}`.trim());

export function ElementPanel({ e }: { e: ElementRecord }) {
  const cfg = parseConfig(e.config);
  return (
    <div className="el-panel" aria-live="polite">
      <div className="el-big" style={{ background: CLASS_FILL[e.cls] }}><small>{e.z}</small>{e.symbol}</div>
      <div style={{ display: 'grid', gap: 6 }}>
        <div>
          <h3 style={{ display: 'inline' }}>{e.name}</h3>{' '}
          <span className="muted small">{e.cls}{e.boundary ? ' (boundary case)' : ''} · {FAMILY_LABEL[e.family]} · {e.block}-block · period {e.period}{e.group ? ` · group ${e.group}` : ''}{e.predicted ? ' · properties largely predicted' : ''}</span>
        </div>
        <div className="small"><span className="muted">Ground-state configuration: </span><b>{formatConfig(cfg, 'aufbau')}</b>{e.configShort && e.configShort !== e.config ? <span className="muted"> ({e.configShort.replace(/(\d)([spdf])(\d+)/g, (_m, n, l, c) => `${n}${l}${c.split('').map((d: string) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`)})</span> : null}</div>
        <dl className="kv">
          <div><dt>Electrons per shell</dt><dd>{e.shells.join(', ')}</dd></div>
          <div><dt>Atomic weight</dt><dd>{e.mass == null ? '—' : e.mass.toPrecision(e.mass > 100 ? 6 : 5)}</dd></div>
          <div><dt>Electronegativity (Pauling)</dt><dd>{e.en == null ? '—' : e.en.toFixed(2)}</dd></div>
          <div><dt>1st ionization energy</dt><dd>{fmt(e.ie[0], 'kJ/mol', 0)}</dd></div>
          <div><dt>Electron affinity (released)</dt><dd>{fmt(e.ea, 'kJ/mol', 0)}</dd></div>
          <div><dt>Radius, calculated</dt><dd>{fmt(e.rCalc, 'pm')}</dd></div>
          <div><dt>Radius, empirical</dt><dd>{fmt(e.rEmp, 'pm')}</dd></div>
          <div><dt>Radius, covalent</dt><dd>{fmt(e.rCov, 'pm')}</dd></div>
          <div><dt>Phase at room temp.</dt><dd>{e.phase}</dd></div>
        </dl>
      </div>
    </div>
  );
}
