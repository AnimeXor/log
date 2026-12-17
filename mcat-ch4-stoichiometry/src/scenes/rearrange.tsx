import { useState, type ReactNode } from 'react';
import { arcPt, clamp, easeInOut, lerp, type Pt } from '../anim/easing';
import { Atom, Bond, SvgFormula, T } from './svg';
import { Mark, useArrows, useSceneUI } from './kit';

/* ───────── 2D molecule templates (local coordinates, bond ≈ 30 units) ───────── */
export interface MolT {
  atoms: { el: string; x: number; y: number }[];
  bonds: [number, number, number][];
}

const WATER_HALF = (104.5 / 2) * (Math.PI / 180);
const wx = 30 * Math.sin(WATER_HALF);
const wy = 30 * Math.cos(WATER_HALF);

export const MOLS: Record<string, MolT> = {
  H2: { atoms: [{ el: 'H', x: -14, y: 0 }, { el: 'H', x: 14, y: 0 }], bonds: [[0, 1, 1]] },
  O2: { atoms: [{ el: 'O', x: -16, y: 0 }, { el: 'O', x: 16, y: 0 }], bonds: [[0, 1, 2]] },
  // bent water, H–O–H drawn at 104.5°
  H2O: { atoms: [{ el: 'O', x: 0, y: -wy / 2 }, { el: 'H', x: -wx, y: wy / 2 }, { el: 'H', x: wx, y: wy / 2 }], bonds: [[0, 1, 1], [0, 2, 1]] },
  // methane flattened to 2D (tetrahedral in reality)
  CH4: { atoms: [{ el: 'C', x: 0, y: 0 }, { el: 'H', x: 0, y: -32 }, { el: 'H', x: 32, y: 0 }, { el: 'H', x: 0, y: 32 }, { el: 'H', x: -32, y: 0 }], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
  CO2: { atoms: [{ el: 'O', x: -36, y: 0 }, { el: 'C', x: 0, y: 0 }, { el: 'O', x: 36, y: 0 }], bonds: [[0, 1, 2], [1, 2, 2]] },
  H2O2: { atoms: [{ el: 'O', x: -15, y: 0 }, { el: 'O', x: 15, y: 0 }, { el: 'H', x: -30, y: -20 }, { el: 'H', x: 30, y: 20 }], bonds: [[0, 1, 1], [0, 2, 1], [1, 3, 1]] },
};

export const RADIUS: Record<string, number> = { H: 10, C: 15, O: 14, N: 14, Na: 15, Cl: 18, Cu: 15, Ag: 16 };

export interface RxnSpec {
  reactants: { id: string; mol: string }[];
  products: { id: string; mol: string }[];
  /** reactant atom "rid.index" → product atom "pid.index" */
  map: Record<string, string>;
}

export type Centers = Record<string, Pt>;

interface RxnProps {
  spec: RxnSpec;
  centers: Centers;
  /** opacity per reactant molecule (molecules appear as coefficients grow) */
  molOp: Record<string, number>;
  /** opacity of the dashed product "target" outlines */
  ghostOp: Record<string, number>;
  pBreak: number;
  pMove: number;
  pForm: number;
  /** allow clicking an atom to track it through the reaction */
  trackable?: boolean;
}

function tplAtom(mol: string, i: number) {
  const a = MOLS[mol]!.atoms[i]!;
  return a;
}

/**
 * Atom-bookkeeping animation: reactant bonds fade, every atom travels on an arc to its
 * place in a product, product bonds form. Every atom present at the start is present
 * at the end (the conservation the ledger checks).
 */
export function RxnAtoms({ spec, centers, molOp, ghostOp, pBreak, pMove, pForm, trackable: allowTrack = true }: RxnProps) {
  const [tracked, setTracked] = useState<string | null>(null);
  const sceneUI = useSceneUI();
  const trackable = allowTrack && sceneUI.interactive;
  const arrows = useArrows();
  const atoms: { key: string; el: string; start: Pt; end: Pt; pos: Pt; op: number }[] = [];
  let k = 0;
  for (const r of spec.reactants) {
    const tpl = MOLS[r.mol]!;
    const c = centers[r.id]!;
    tpl.atoms.forEach((a, i) => {
      const key = `${r.id}.${i}`;
      const target = spec.map[key];
      const len = Math.hypot(a.x, a.y) || 1;
      const push = Math.hypot(a.x, a.y) > 1 ? 7 * pBreak : 0;
      const start = { x: c.x + a.x + (a.x / len) * push, y: c.y + a.y + (a.y / len) * push };
      let end = start;
      if (target) {
        const [pid, idx] = target.split('.');
        const pm = spec.products.find((p) => p.id === pid)!;
        const pa = tplAtom(pm.mol, Number(idx));
        const pc = centers[pid!]!;
        end = { x: pc.x + pa.x, y: pc.y + pa.y };
      }
      const delay = (k % 6) * 0.05;
      const lp = easeInOut(clamp((pMove - delay) / (1 - 0.25)));
      const lift = ((k % 3) - 1) * 26 + 18;
      const pos = lp <= 0 ? start : lp >= 1 ? end : arcPt(start, end, lp, lift);
      atoms.push({ key, el: a.el, start, end, pos, op: molOp[r.id] ?? 1 });
      k++;
    });
  }
  const posOf = (key: string) => atoms.find((a) => a.key === key)?.pos;
  const nodes: ReactNode[] = [];

  // ghost outlines of the products we are aiming for
  for (const p of spec.products) {
    const g = (ghostOp[p.id] ?? 0) * (1 - clamp(pMove * 1.4));
    if (g <= 0.01) continue;
    const tpl = MOLS[p.mol]!;
    const c = centers[p.id]!;
    nodes.push(
      <g key={`ghost-${p.id}`} opacity={g * 0.8}>
        {tpl.bonds.map(([i, j], bi) => (
          <line key={bi} x1={c.x + tpl.atoms[i]!.x} y1={c.y + tpl.atoms[i]!.y} x2={c.x + tpl.atoms[j]!.x} y2={c.y + tpl.atoms[j]!.y} stroke="var(--ink3)" strokeWidth={2} strokeDasharray="3 4" />
        ))}
        {tpl.atoms.map((a, ai) => (
          <circle key={ai} cx={c.x + a.x} cy={c.y + a.y} r={RADIUS[a.el] ?? 14} fill="var(--stage)" stroke="var(--ink3)" strokeWidth={1.6} strokeDasharray="4 3" />
        ))}
        {tpl.atoms.map((a, ai) => (
          <text key={`t${ai}`} x={c.x + a.x} y={c.y + a.y + 1} fontSize={11} fill="var(--ink3)" textAnchor="middle" dominantBaseline="central" fontWeight={700}>
            {a.el}
          </text>
        ))}
      </g>,
    );
  }

  // reactant bonds (break)
  for (const r of spec.reactants) {
    const tpl = MOLS[r.mol]!;
    const op = (molOp[r.id] ?? 1) * (1 - pBreak);
    if (op <= 0.01) continue;
    tpl.bonds.forEach(([i, j, o], bi) => {
      const a = posOf(`${r.id}.${i}`)!;
      const b = posOf(`${r.id}.${j}`)!;
      nodes.push(<Bond key={`rb-${r.id}-${bi}`} a={a} b={b} order={o} opacity={op} width={3.2} color="var(--ink2)" />);
    });
  }
  // product bonds (form)
  if (pForm > 0) {
    for (const p of spec.products) {
      const tpl = MOLS[p.mol]!;
      const c = centers[p.id]!;
      tpl.bonds.forEach(([i, j, o], bi) => {
        const a = { x: c.x + tpl.atoms[i]!.x, y: c.y + tpl.atoms[i]!.y };
        const b = { x: c.x + tpl.atoms[j]!.x, y: c.y + tpl.atoms[j]!.y };
        nodes.push(<Bond key={`pb-${p.id}-${bi}`} a={a} b={b} order={o} opacity={pForm} width={3.2} color="var(--ink2)" />);
      });
    }
  }
  // tracking trail
  const tr = tracked ? atoms.find((a) => a.key === tracked) : undefined;
  if (tr && arrows) {
    nodes.push(
      <path
        key="trail"
        d={`M${tr.start.x},${tr.start.y} Q${(tr.start.x + tr.end.x) / 2},${Math.min(tr.start.y, tr.end.y) - 40} ${tr.end.x},${tr.end.y}`}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={2}
        strokeDasharray="2 5"
        strokeLinecap="round"
      />,
    );
  }
  // atoms
  for (const a of atoms) {
    if (a.op <= 0.01) continue;
    const r = RADIUS[a.el] ?? 14;
    nodes.push(
      <g
        key={`a-${a.key}`}
        onClick={trackable ? () => setTracked((t) => (t === a.key ? null : a.key)) : undefined}
        style={trackable ? { cursor: 'pointer' } : undefined}
        role={trackable ? 'button' : undefined}
        aria-label={trackable ? `Track this ${a.el} atom` : undefined}
        aria-pressed={trackable ? tracked === a.key : undefined}
        tabIndex={trackable ? 0 : undefined}
        onKeyDown={
          trackable
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setTracked((t) => (t === a.key ? null : a.key));
                }
              }
            : undefined
        }
      >
        <Atom el={a.el} x={a.pos.x} y={a.pos.y} r={r} opacity={a.op} highlight={tracked === a.key} />
      </g>,
    );
  }
  return <g>{nodes}</g>;
}

/* ───────── Equation line with coefficients ───────── */
export interface EqTerm {
  f: string;
  c: number;
  /** highlight the coefficient (it just changed) */
  hl?: boolean;
}

export function EqLine({ x, y, size = 20, left, right, showOnes = false, arrow = '→' }: { x: number; y: number; size?: number; left: EqTerm[]; right: EqTerm[]; showOnes?: boolean; arrow?: string }) {
  const term = (t: EqTerm, i: number, first: boolean) => (
    <tspan key={i}>
      {first ? null : <tspan fill="var(--ink3)"> + </tspan>}
      {t.c !== 1 || showOnes ? (
        <tspan fill={t.hl ? 'var(--accent)' : t.c === 1 ? 'var(--ink3)' : 'var(--brand)'} fontWeight={800}>
          {t.c}
        </tspan>
      ) : null}
      <SvgFormula f={t.f} size={size} />
    </tspan>
  );
  return (
    <text x={x} y={y} fontSize={size} fontWeight={600} fill="var(--ink)" textAnchor="middle" dominantBaseline="middle">
      {left.map((t, i) => term(t, i, i === 0))}
      <tspan fill="var(--ink2)"> {arrow} </tspan>
      {right.map((t, i) => term(t, 100 + i, i === 0))}
    </text>
  );
}

/* ───────── Atom ledger: one pair of bars per element ───────── */
export function LedgerBars({ x, y, rows, colW = 92, barMax = 54, maxCount, title = true }: { x: number; y: number; rows: { el: string; L: number; R: number }[]; colW?: number; barMax?: number; maxCount: number; title?: boolean }) {
  const w = rows.length * colW;
  const x0 = x - w / 2;
  return (
    <g>
      {title ? (
        <T x={x} y={y - 12} size={12} weight={800} color="var(--ink3)" letterSpacing="0.06em">
          ATOM LEDGER · LEFT vs RIGHT
        </T>
      ) : null}
      {rows.map((r, i) => {
        const cx = x0 + i * colW + colW / 2;
        const base = y + barMax + 22;
        const hl = (r.L / maxCount) * barMax;
        const hr = (r.R / maxCount) * barMax;
        const ok = Math.round(r.L) === Math.round(r.R);
        return (
          <g key={r.el}>
            <rect x={cx - 26} y={base - hl} width={20} height={Math.max(0, hl)} rx={3} fill="var(--q-particles)" opacity={0.5} />
            <rect x={cx + 6} y={base - hr} width={20} height={Math.max(0, hr)} rx={3} fill="var(--q-particles)" />
            <T x={cx - 16} y={base - hl - 10} size={13} weight={700}>
              {String(Math.round(r.L))}
            </T>
            <T x={cx + 16} y={base - hr - 10} size={13} weight={700}>
              {String(Math.round(r.R))}
            </T>
            <line x1={cx - 32} x2={cx + 32} y1={base} y2={base} stroke="var(--line2)" />
            <Atom el={r.el} x={cx - 8} y={base + 17} r={10} />
            <Mark x={cx + 18} y={base + 17} ok={ok} size={14} />
          </g>
        );
      })}
    </g>
  );
}

/** Reaction arrow (horizontal or vertical). */
export function RxnArrow({ x1, y1, x2, y2, label }: { x1: number; y1: number; x2: number; y2: number; label?: string }) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = x2 - Math.cos(ang) * 12;
  const hy = y2 - Math.sin(ang) * 12;
  return (
    <g>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke="var(--ink2)" strokeWidth={3} strokeLinecap="round" />
      <polygon
        points={`${x2},${y2} ${x2 - Math.cos(ang - 0.45) * 14},${y2 - Math.sin(ang - 0.45) * 14} ${x2 - Math.cos(ang + 0.45) * 14},${y2 - Math.sin(ang + 0.45) * 14}`}
        fill="var(--ink2)"
      />
      {label ? (
        <T x={lerp(x1, x2, 0.5) + (Math.abs(y2 - y1) > Math.abs(x2 - x1) ? 14 : 0)} y={lerp(y1, y2, 0.5) - (Math.abs(y2 - y1) > Math.abs(x2 - x1) ? 0 : 14)} size={12} color="var(--ink3)" anchor={Math.abs(y2 - y1) > Math.abs(x2 - x1) ? 'start' : 'middle'}>
          {label}
        </T>
      ) : null}
    </g>
  );
}

/** Wavy heat lines radiating from a point. */
export function Heat({ x, y, p, n = 6, r0 = 40, r1 = 90, spread = 1.1 }: { x: number; y: number; p: number; n?: number; r0?: number; r1?: number; spread?: number }) {
  if (p <= 0) return null;
  const lines: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ((i - (n - 1) / 2) / n) * Math.PI * spread;
    const phase = (p * 2 + i * 0.17) % 1;
    const ra = r0 + (r1 - r0) * phase * 0.4;
    const rb = ra + 28;
    const pts: string[] = [];
    for (let s = 0; s <= 10; s++) {
      const rr = lerp(ra, rb, s / 10);
      const wob = Math.sin(s * 1.6 + i) * 4;
      const px = x + Math.cos(a) * rr - Math.sin(a) * wob;
      const py = y + Math.sin(a) * rr + Math.cos(a) * wob;
      pts.push(`${px},${py}`);
    }
    lines.push(<polyline key={i} points={pts.join(' ')} fill="none" stroke="var(--q-energy)" strokeWidth={2.5} strokeLinecap="round" opacity={Math.min(1, p * 3) * (1 - phase * 0.7)} />);
  }
  return <g>{lines}</g>;
}
