import { useState, type ReactNode } from 'react';
import { arcPt, easeInOut, lerp } from '../anim/easing';
import MOLS3D from '../data/molecules3d.json';
import { LEWIS, lewisById } from '../data/lewis';
import { IONS } from '../data/ions';
import { atomFormalCharge, bondLinesFor, sumFormalCharges, type LewisStructure } from '../science/formalCharge';
import { ELEMENTS } from '../science/elements';
import { Atom, Bond, LonePair, Pill, T } from './svg';
import { fade, Fo, Lbl, Mark, PanelTitle, type SceneDef, type SceneProps } from './kit';

/* ═════════ shared drawing helpers ═════════ */

const radiusOf = (el: string) => (el === 'H' ? 10 : el === 'C' || el === 'N' || el === 'O' ? 15 : 18);

const deg = (dx: number, dy: number) => ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;

/** Lone-pair directions: spread evenly through the widest gap between bonds. */
function lonePairAngles(s: LewisStructure, atomId: string): number[] {
  const a = s.atoms.find((x) => x.id === atomId)!;
  if (a.lpAngles) return a.lpAngles;
  const n = a.lonePairs;
  if (!n) return [];
  const bonds = s.bonds
    .filter((b) => b.a === atomId || b.b === atomId)
    .map((b) => {
      const o = s.atoms.find((x) => x.id === (b.a === atomId ? b.b : b.a))!;
      return deg(o.x - a.x, o.y - a.y);
    })
    .sort((p, q) => p - q);
  if (!bonds.length) return Array.from({ length: n }, (_, k) => (k * 360) / n);
  let best = { start: bonds[0]!, gap: 360 };
  if (bonds.length > 1) {
    best = { start: 0, gap: -1 };
    bonds.forEach((b, i) => {
      const next = i === bonds.length - 1 ? bonds[0]! + 360 : bonds[i + 1]!;
      if (next - b > best.gap + 0.5) best = { start: b, gap: next - b };
    });
  }
  return Array.from({ length: n }, (_, k) => (best.start + (best.gap * (k + 1)) / (n + 1)) % 360);
}

/** Direction for a formal-charge badge: the free direction farthest from bonds and lone pairs (upper right preferred). */
function badgeAngle(s: LewisStructure, atomId: string): number {
  const a = s.atoms.find((x) => x.id === atomId)!;
  const bondDirs = s.bonds
    .filter((b) => b.a === atomId || b.b === atomId)
    .map((b) => {
      const o = s.atoms.find((x) => x.id === (b.a === atomId ? b.b : b.a))!;
      return deg(o.x - a.x, o.y - a.y);
    });
  const used = [...bondDirs, ...lonePairAngles(s, atomId)];
  const gap = (u: number, c: number) => Math.min(Math.abs(u - c), 360 - Math.abs(u - c));
  // the structure's centre: badges should point away from it, so they never read as the central atom's
  const cx = s.atoms.reduce((t, q) => t + q.x, 0) / s.atoms.length;
  const cy = s.atoms.reduce((t, q) => t + q.y, 0) / s.atoms.length;
  const outward = Math.hypot(a.x - cx, a.y - cy) > 0.05 ? deg(a.x - cx, a.y - cy) : 270;
  let best = 315;
  let bestScore = -Infinity;
  for (let k = 0; k < 24; k++) {
    const c = (315 + k * 15) % 360;
    const d = used.length ? Math.min(...used.map((u) => gap(u, c))) : 180;
    // primary: clearance from bonds and lone pairs; secondary: point outward, then slightly prefer up
    const score = d - 0.02 * gap(outward, c) - 0.002 * Math.sin((c * Math.PI) / 180);
    if (score > bestScore + 1e-6) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

const fcText = (n: number) => (n === 0 ? '0' : n > 0 ? `+${n}` : `−${-n}`);
const chargeText = (n: number) => (n === 0 ? '' : `${Math.abs(n) === 1 ? '' : Math.abs(n)}${n > 0 ? '+' : '−'}`);

function FcBadge({ x, y, v, opacity = 1 }: { x: number; y: number; v: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const col = v === 0 ? 'var(--ink3)' : v > 0 ? 'var(--q-volume)' : 'var(--bad)';
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={11} fill="var(--panel)" stroke={col} strokeWidth={2} />
      <T x={x} y={y + 1} size={11} weight={800} color={col}>
        {fcText(v)}
      </T>
    </g>
  );
}

/** Square brackets around a structure with the net charge at the top right. */
function Bracket({ x0, y0, x1, y1, charge, opacity = 1 }: { x0: number; y0: number; x1: number; y1: number; charge: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const t = 9;
  return (
    <g opacity={opacity} stroke="var(--ink2)" strokeWidth={2.2} fill="none">
      <path d={`M${x0 + t},${y0} L${x0},${y0} L${x0},${y1} L${x0 + t},${y1}`} />
      <path d={`M${x1 - t},${y0} L${x1},${y0} L${x1},${y1} L${x1 - t},${y1}`} />
      <g stroke="none">
        <T x={x1 + 4} y={y0 + 4} size={17} weight={800} anchor="start" color="var(--ink)">
          {chargeText(charge)}
        </T>
      </g>
    </g>
  );
}

interface LewisViewProps {
  s: LewisStructure;
  x: number;
  y: number;
  unit: number;
  /** per-atom formal-charge badge opacity (default: none) */
  fc?: (atomId: string) => number;
  /** atom highlighted (ring) */
  hl?: string | null;
  /** highlight this atom's bond lines and dots (formal-charge counting) */
  count?: { atom: string; lines: number; dots: number } | null;
  bracket?: number;
  onPick?: (atomId: string) => void;
  picked?: Set<string>;
  opacity?: number;
}

function structBox(s: LewisStructure, x: number, y: number, unit: number) {
  const xs = s.atoms.map((a) => x + a.x * unit);
  const ys = s.atoms.map((a) => y + a.y * unit);
  const pad = 34;
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad };
}

function LewisView({ s, x, y, unit, fc, hl, count, bracket = 0, onPick, picked, opacity = 1 }: LewisViewProps) {
  if (opacity <= 0.001) return null;
  const P = (id: string) => {
    const a = s.atoms.find((q) => q.id === id)!;
    return { x: x + a.x * unit, y: y + a.y * unit };
  };
  const box = structBox(s, x, y, unit);
  return (
    <g opacity={opacity}>
      {s.bonds.map((b, i) => {
        const on = count && (b.a === count.atom || b.b === count.atom) ? count.lines : 0;
        const A = s.atoms.find((q) => q.id === b.a)!;
        const B = s.atoms.find((q) => q.id === b.b)!;
        return (
          <g key={i}>
            {on > 0 ? <Bond a={P(b.a)} b={P(b.b)} order={b.order} ra={radiusOf(A.el)} rb={radiusOf(B.el)} color="var(--brand)" width={7} opacity={0.35 * on} gap={6} /> : null}
            <Bond a={P(b.a)} b={P(b.b)} order={b.order} ra={radiusOf(A.el)} rb={radiusOf(B.el)} color={on > 0 ? 'var(--brand)' : 'var(--ink2)'} width={2.6} gap={6} />
          </g>
        );
      })}
      {s.atoms.map((a) => {
        const p = P(a.id);
        const r = radiusOf(a.el);
        const dotsOn = count && count.atom === a.id ? count.dots : 0;
        return (
          <g key={`lp${a.id}`}>
            {lonePairAngles(s, a.id).map((d, k) => (
              <g key={k}>
                {dotsOn > 0 ? <circle cx={p.x + Math.cos((d * Math.PI) / 180) * (r + 9)} cy={p.y + Math.sin((d * Math.PI) / 180) * (r + 9)} r={9} fill="var(--accent)" opacity={0.3 * dotsOn} /> : null}
                <LonePair x={p.x} y={p.y} deg={d} d={r + 9} r={2.6} color={dotsOn > 0 ? 'var(--accent)' : 'var(--ink)'} />
              </g>
            ))}
          </g>
        );
      })}
      {s.atoms.map((a) => {
        const p = P(a.id);
        const r = radiusOf(a.el);
        const isPicked = picked?.has(a.id);
        const inner = <Atom el={a.el} x={p.x} y={p.y} r={r} highlight={hl === a.id} />;
        if (!onPick) return <g key={a.id}>{inner}</g>;
        return (
          <g
            key={a.id}
            role="button"
            tabIndex={0}
            aria-label={`${a.el}, ${ELEMENTS[a.el]?.name.toLowerCase() ?? a.el} atom${isPicked ? `, formal charge ${fcText(atomFormalCharge(s, a.id))}` : ''}`}
            aria-pressed={isPicked}
            style={{ cursor: 'pointer' }}
            onClick={() => onPick(a.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPick(a.id);
              }
            }}
          >
            <circle cx={p.x} cy={p.y} r={Math.max(22, r + 6)} fill="transparent" />
            {inner}
          </g>
        );
      })}
      {fc
        ? s.atoms.map((a) => {
            const op = fc(a.id);
            if (op <= 0) return null;
            const p = P(a.id);
            const ang = (badgeAngle(s, a.id) * Math.PI) / 180;
            const r = radiusOf(a.el);
            return <FcBadge key={`fc${a.id}`} x={p.x + Math.cos(ang) * (r + 24)} y={p.y + Math.sin(ang) * (r + 24)} v={atomFormalCharge(s, a.id)} opacity={op} />;
          })
        : null}
      <Bracket x0={box.x0 - (fc ? 22 : 8)} y0={box.y0 - 8} x1={box.x1 + (fc ? 22 : 8)} y1={box.y1 + 8} charge={s.netCharge} opacity={bracket} />
    </g>
  );
}

/* ───────── 3D ball-and-stick from the RDKit / VSEPR coordinates, slowly turning ───────── */

interface Mol3 {
  atoms: { el: string; x: number; y: number; z: number }[];
  bonds: number[][];
}
const M3 = MOLS3D as unknown as Record<string, Mol3>;

function BallStick({ k, x, y, unit, yaw, pitch = 0.35, opacity = 1, scale = 1 }: { k: string; x: number; y: number; unit: number; yaw: number; pitch?: number; opacity?: number; scale?: number }) {
  const m = M3[k];
  if (!m || opacity <= 0.001) return null;
  const cx = m.atoms.reduce((s, a) => s + a.x, 0) / m.atoms.length;
  const cy = m.atoms.reduce((s, a) => s + a.y, 0) / m.atoms.length;
  const cz = m.atoms.reduce((s, a) => s + a.z, 0) / m.atoms.length;
  const pts = m.atoms.map((a, i) => {
    const ax = a.x - cx;
    const ay = a.y - cy;
    const az = a.z - cz;
    const x1 = ax * Math.cos(yaw) + az * Math.sin(yaw);
    const z1 = -ax * Math.sin(yaw) + az * Math.cos(yaw);
    const y2 = ay * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = ay * Math.sin(pitch) + z1 * Math.cos(pitch);
    return { i, el: a.el, X: x + x1 * unit, Y: y - y2 * unit, z: z2 };
  });
  const order = [...pts].sort((p, q) => q.z - p.z);
  const rOf = (el: string) => (el === 'H' ? 8 : el === 'O' ? 12 : el === 'N' || el === 'C' ? 13 : 16) * scale;
  return (
    <g opacity={opacity}>
      {m.bonds.map(([i, j], b) => {
        const p = pts[i!]!;
        const q = pts[j!]!;
        return <line key={b} x1={p.X} y1={p.Y} x2={q.X} y2={q.Y} stroke="var(--ink3)" strokeWidth={4 * scale} strokeLinecap="round" />;
      })}
      {order.map((p) => (
        <Atom key={p.i} el={p.el} x={p.X} y={p.Y} r={rOf(p.el) * (1 - p.z * 0.06)} label={p.el !== 'O' || scale > 0.8} />
      ))}
    </g>
  );
}

/** Plain, wedged (toward the viewer) or hashed (away from the viewer) bond between two atom centres. */
function StereoBond({ a, b, kind, ra, rb }: { a: { x: number; y: number }; b: { x: number; y: number }; kind: 'plain' | 'w' | 'd'; ra: number; rb: number }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const s = { x: a.x + ux * ra * 0.7, y: a.y + uy * ra * 0.7 };
  const e = { x: b.x - ux * rb * 0.6, y: b.y - uy * rb * 0.6 };
  if (kind === 'plain') return <line x1={s.x} y1={s.y} x2={e.x} y2={e.y} stroke="var(--ink2)" strokeWidth={3.2} strokeLinecap="round" />;
  if (kind === 'w') return <polygon points={`${s.x},${s.y} ${e.x - uy * 7},${e.y + ux * 7} ${e.x + uy * 7},${e.y - ux * 7}`} fill="var(--ink2)" />;
  // hashes span the visible gap between the two spheres, widening away from the central atom
  const s0 = { x: a.x + ux * (ra + 2), y: a.y + uy * (ra + 2) };
  const e0 = { x: b.x - ux * (rb - 1), y: b.y - uy * (rb - 1) };
  const n = Math.max(3, Math.round(Math.hypot(e0.x - s0.x, e0.y - s0.y) / 5));
  return (
    <g stroke="var(--ink2)" strokeWidth={2.2} strokeLinecap="round">
      {Array.from({ length: n }, (_, k) => {
        const t = k / (n - 1);
        const c = { x: lerp(s0.x, e0.x, t), y: lerp(s0.y, e0.y, t) };
        const h = 2 + t * 5.5;
        return <line key={k} x1={c.x - uy * h} y1={c.y + ux * h} x2={c.x + uy * h} y2={c.y - ux * h} />;
      })}
    </g>
  );
}

/* ═════════ Chlorine ladder (Part 26) ═════════ */

type Slot = { x: number; y: number; wedge?: 'w' | 'd' } | null;
/** Oxygen slots and chlorine lone-pair directions for ClO₄⁻ … ClO⁻ (bond-length units, y down). */
const CL_STATES: Record<number, { o: Slot[]; lp: number[] }> = {
  4: { o: [{ x: 0, y: -1 }, { x: -0.94, y: 0.34 }, { x: 0.4, y: 0.88, wedge: 'w' }, { x: 0.93, y: 0.08, wedge: 'd' }], lp: [] },
  3: { o: [null, { x: -0.94, y: 0.34 }, { x: 0.4, y: 0.88, wedge: 'w' }, { x: 0.93, y: 0.08, wedge: 'd' }], lp: [270] },
  2: { o: [null, { x: -0.82, y: 0.57 }, { x: 0.82, y: 0.57 }, null], lp: [235, 305] },
  1: { o: [null, null, { x: 1, y: 0 }, null], lp: [90, 180, 270] },
};

const RUNGS = [
  { n: 4, f: 'ClO4^-', name: 'perchlorate', pre: 'per', suf: 'ate', note: 'one more O' },
  { n: 3, f: 'ClO3^-', name: 'chlorate', pre: '', suf: 'ate', note: 'reference' },
  { n: 2, f: 'ClO2^-', name: 'chlorite', pre: '', suf: 'ite', note: 'one fewer O' },
  { n: 1, f: 'ClO^-', name: 'hypochlorite', pre: 'hypo', suf: 'ite', note: 'two fewer O' },
];

const CL_STEPS = [
  { id: 'poly', dur: 6.5, tech: 'A **polyatomic ion** is a group of atoms held together by **covalent bonds** that carries an overall charge. How can atoms that share electrons have a charge? Count the whole group: ClO₃⁻ holds **26** valence electrons, one more than its neutral atoms bring (7 + 3 × 6 = 25).', simple: 'Some ions are little molecules with one extra electron (or one missing).', focus: ['mol', 'tally'] },
  { id: 'reference', dur: 4.5, tech: 'Start from **ClO₃⁻ chlorate** as your reference point.', simple: 'Chlorate, ClO₃⁻, is the starting point.', focus: ['mol', 'ladder', 'name'] },
  { id: 'ite', dur: 5, tech: 'One fewer oxygen: ClO₂⁻ = **chlorite** (-ate → -ite).', simple: 'Take one O away: chlorite.', focus: ['mol', 'ladder', 'name'] },
  { id: 'hypo', dur: 5, tech: 'Two fewer oxygens: ClO⁻ = **hypochlorite** (hypo- … -ite).', simple: 'Take another away: hypochlorite.', focus: ['mol', 'ladder', 'name'] },
  { id: 'per', dur: 5.5, tech: 'One more oxygen than chlorate: ClO₄⁻ = **perchlorate**. The temptation is to say hyper- to go with hypo-; the prefix is **per-**.', simple: 'One extra O: perchlorate (per-, not hyper-).', focus: ['mol', 'ladder', 'name'] },
  { id: 'charge', dur: 4.5, tech: 'Every rung keeps the **same −1 charge**; only the number of oxygens changes.', simple: 'All four have the same −1 charge.', focus: ['ladder'] },
  { id: 'bicarb', dur: 6, tech: '**Bicarbonate**, HCO₃⁻ (hydrogen carbonate), is part of the **bicarbonate buffer** system, which helps resist changes in blood pH.', simple: 'Bicarbonate, HCO₃⁻, helps keep your blood’s pH steady.', focus: ['bicarb'] },
];

function slotPos(n: number, i: number) {
  return CL_STATES[n]!.o[i] ?? null;
}

function ChlorineLadder({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pp = f.pid('poly');
  const pr = f.pid('reference');
  const pi = f.pid('ite');
  const ph = f.pid('hypo');
  const pe = f.pid('per');
  const pc = f.pid('charge');
  const pb = f.pid('bicarb');
  // which pair of states we are between, and how far
  const seq: [number, number, number][] = [
    [3, 2, easeInOut(fade(pi, 0.1, 0.6))],
    [2, 1, easeInOut(fade(ph, 0.1, 0.6))],
    [1, 4, easeInOut(fade(pe, 0.1, 0.7))],
  ];
  let A = 3;
  let B = 3;
  let q = 0;
  if (pe > 0) [A, B, q] = seq[2]!;
  else if (ph > 0) [A, B, q] = seq[1]!;
  else if (pi > 0) [A, B, q] = seq[0]!;
  const cur = q < 0.5 ? A : B;
  const stageOp = 1 - fade(pb, 0, 0.25);
  const L = narrow
    ? { mx: 190, my: 124, u: 58, nameY: 250, ladX: 20, ladW: 340, ladY: [300, 366, 432, 498], rh: 54, tallyY: 236 }
    : { mx: 548, my: 176, u: 74, nameY: 338, ladX: 28, ladW: 290, ladY: [78, 156, 234, 312], rh: 60, tallyY: 330 };
  const rung = RUNGS.find((r) => r.n === cur)!;
  const ladderOn = fade(pr, 0, 0.3);
  // wide: the molecule starts centred, then slides right to make room for the ladder
  const mx = narrow ? L.mx : lerp(W / 2, L.mx, easeInOut(fade(pr, 0, 0.35)));
  // the extra electron in the first step
  const eIn = easeInOut(fade(pp, 0.45, 0.8));
  return (
    <g>
      <Fo id="mol" opacity={stageOp}>
        {(() => {
          const cl = { x: mx, y: L.my };
          const rO = narrow ? 14 : 16;
          const rCl = narrow ? 19 : 22;
          const items: ReactNode[] = [];
          for (let i = 0; i < 4; i++) {
            const a = slotPos(A, i);
            const b = slotPos(B, i);
            if (!a && !b) continue;
            let p: { x: number; y: number };
            let op = 1;
            if (a && b) p = { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q) };
            else if (a) {
              p = { x: a.x * (1 + q * 0.8), y: a.y * (1 + q * 0.8) };
              op = 1 - q;
            } else {
              p = { x: b!.x * (1 + (1 - q) * 0.8), y: b!.y * (1 + (1 - q) * 0.8) };
              op = q;
            }
            const wedge = (q < 0.5 ? a : b)?.wedge;
            const P = { x: cl.x + p.x * L.u, y: cl.y + p.y * L.u };
            items.push(
              <g key={i} opacity={op}>
                <StereoBond a={cl} b={P} kind={wedge ?? 'plain'} ra={rCl} rb={rO} />
                <Atom el="O" x={P.x} y={P.y} r={rO} />
              </g>,
            );
          }
          const lpA = CL_STATES[A]!.lp;
          const lpB = CL_STATES[B]!.lp;
          const box = { x0: cl.x - L.u - 34, x1: cl.x + L.u + 34, y0: cl.y - L.u - 34, y1: cl.y + L.u + 28 };
          return (
            <g>
              {items}
              <Atom el="Cl" x={cl.x} y={cl.y} r={rCl} />
              <g opacity={1 - q}>
                {lpA.map((d) => (
                  <LonePair key={`a${d}`} x={cl.x} y={cl.y} deg={d} d={rCl + 10} r={3} />
                ))}
              </g>
              <g opacity={q}>
                {A !== B
                  ? lpB.map((d) => (
                      <LonePair key={`b${d}`} x={cl.x} y={cl.y} deg={d} d={rCl + 10} r={3} />
                    ))
                  : null}
              </g>
              <Bracket x0={box.x0} y0={box.y0} x1={box.x1} y1={box.y1} charge={-1} opacity={fade(pp, 0.75, 1)} />
              {eIn > 0 && eIn < 1 ? (
                (() => {
                  const e = arcPt({ x: box.x1 + (narrow ? 30 : 90), y: box.y0 - 6 }, { x: cl.x + 16, y: cl.y - 16 }, eIn, 40);
                  return (
                    <g>
                      <circle cx={e.x} cy={e.y} r={6} fill="var(--q-volume)" stroke="#fff" />
                      <T x={e.x + 9} y={e.y - 9} size={12} weight={800} anchor="start" color="var(--q-volume)">
                        e⁻
                      </T>
                    </g>
                  );
                })()
              ) : null}
            </g>
          );
        })()}
      </Fo>
      <Fo id="tally">
        <g opacity={fade(pp, 0.15, 0.4) * (1 - fade(pr, 0, 0.3))}>
          <T x={mx} y={L.tallyY} size={narrow ? 13 : 14} weight={700} color="var(--ink2)">
            neutral atoms: Cl 7 + O 3 × 6 = 25 e⁻
          </T>
          <g opacity={fade(pp, 0.7, 0.9)}>
            <T x={mx} y={L.tallyY + 24} size={narrow ? 13 : 14} weight={800} color="var(--q-volume)">
              the ion holds 26 e⁻ → one extra → charge −1
            </T>
          </g>
        </g>
      </Fo>
      <Fo id="name" opacity={stageOp}>
        <g opacity={fade(pr, 0, 0.3)}>
          {(() => {
            const parts = [
              { t: rung.pre, c: 'var(--accent)' },
              { t: 'chlor', c: 'var(--ink)' },
              { t: rung.suf, c: 'var(--brand)' },
            ].filter((p) => p.t);
            const size = narrow ? 24 : 28;
            const ws = parts.map((p) => p.t.length * size * 0.56);
            const total = ws.reduce((a, b) => a + b, 0);
            let cx = mx - total / 2;
            const swapOp = q > 0 && q < 1 ? Math.abs(q - 0.5) * 2 : 1;
            return (
              <g opacity={swapOp}>
                {parts.map((p, i) => {
                  const x = cx + ws[i]! / 2;
                  cx += ws[i]!;
                  return (
                    <g key={i}>
                      <T x={x} y={L.nameY} size={size} weight={800} color={p.c}>
                        {p.t}
                      </T>
                      <T x={x} y={L.nameY + size * 0.95} size={11} weight={700} color="var(--ink3)">
                        {p.t === 'chlor' ? 'root' : i === 0 ? 'prefix' : 'suffix'}
                      </T>
                    </g>
                  );
                })}
              </g>
            );
          })()}
          <g opacity={fade(pe, 0.45, 0.7) * (1 - fade(pc, 0, 0.3))}>
            <T x={L.mx + (narrow ? 0 : 150)} y={narrow ? L.nameY - 36 : L.nameY} size={16} weight={800} color="var(--bad)" textDecoration="line-through">
              hyperchlorate
            </T>
            <Mark x={L.mx + (narrow ? 70 : 220)} y={narrow ? L.nameY - 36 : L.nameY} ok={false} size={14} />
          </g>
        </g>
      </Fo>
      <Fo id="ladder">
        <g opacity={ladderOn}>
          {RUNGS.map((r, i) => {
            const y = L.ladY[i]!;
            const on = r.n === cur && pc === 0 && pb === 0;
            const showCharge = pc > 0 ? fade(pc, 0.1 + i * 0.1, 0.3 + i * 0.1) : 0;
            return (
              <g key={r.n}>
                <rect x={L.ladX} y={y} width={L.ladW} height={L.rh} rx={12} fill={on ? 'var(--brand)' : 'var(--panel)'} stroke={on ? 'var(--brand)' : r.n === 3 ? 'var(--brand)' : 'var(--line2)'} strokeWidth={r.n === 3 ? 2 : 1.4} strokeDasharray={r.n === 3 && !on ? '5 4' : undefined} />
                <T x={L.ladX + 52} y={y + L.rh / 2 + 1} size={19} weight={800} color={on ? '#fff' : 'var(--ink)'}>
                  {`{${r.f}}`}
                </T>
                <T x={L.ladX + 104} y={y + L.rh / 2 - 8} size={15} weight={800} anchor="start" color={on ? '#fff' : 'var(--ink)'}>
                  {r.name}
                </T>
                <T x={L.ladX + 104} y={y + L.rh / 2 + 11} size={11.5} weight={600} anchor="start" color={on ? '#fff' : 'var(--ink3)'}>
                  {r.note}
                </T>
                <FcBadge x={L.ladX + L.ladW - 24} y={y + L.rh / 2} v={-1} opacity={showCharge} />
              </g>
            );
          })}
          <g opacity={fade(pc, 0.6, 0.9)}>
            <Lbl id="cl-same" x={narrow ? 190 : L.ladX + L.ladW / 2} y={L.ladY[3]! + L.rh + 22} text="same charge, −1, on every rung" size={13} color="var(--bad)" weight={800} />
          </g>
        </g>
      </Fo>
      <Fo id="bicarb">
        <g opacity={fade(pb, 0.15, 0.45)}>
          <LewisView s={lewisById('hco3')} x={narrow ? 205 : 560} y={narrow ? 120 : 170} unit={narrow ? 50 : 58} fc={(id) => (id === 'o3' ? fade(pb, 0.5, 0.7) : 0)} bracket={1} />
          <T x={narrow ? 190 : 548} y={narrow ? 240 : 300} size={16} weight={800}>
            {'bicarbonate, {HCO3^-}'}
          </T>
          <T x={narrow ? 190 : 548} y={narrow ? 262 : 324} size={12.5} weight={600} color="var(--ink2)">
            (hydrogen carbonate) — the blood buffer anion
          </T>
          <g opacity={fade(pb, 0.55, 0.8)}>
            <T x={narrow ? 190 : 548} y={narrow ? 284 : 352} size={12} weight={600} color="var(--ink3)">
              {'{CO2} + {H2O} ⇌ {H2CO3} ⇌ H⁺ + {HCO3^-}'}
            </T>
          </g>
        </g>
      </Fo>
      <Lbl id="cl-src" level="x" x={W / 2} y={narrow ? 610 : 450} text="3D-style sketch: wedge = toward you, dashes = away" size={11} color="var(--ink3)" />
    </g>
  );
}

function OxyanionNamer() {
  const [n, setN] = useState(3);
  const [el, setEl] = useState<'Cl' | 'Br' | 'I'>('Cl');
  const root = el === 'Cl' ? 'chlor' : el === 'Br' ? 'brom' : 'iod';
  const r = RUNGS.find((x) => x.n === n)!;
  const name = `${r.pre}${root}${r.suf}`;
  const sub = (k: number) => (k === 1 ? '' : String.fromCharCode(0x2080 + k));
  return (
    <div className="widget">
      <h3>Name builder</h3>
      <p className="small muted">Added by this app. The same prefix/suffix rules name the bromine and iodine oxyanions too.</p>
      <div className="seg" role="radiogroup" aria-label="Halogen">
        {(['Cl', 'Br', 'I'] as const).map((e) => (
          <button key={e} type="button" role="radio" aria-checked={el === e} onClick={() => setEl(e)}>
            {e}
          </button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <button type="button" className="btn" onClick={() => setN((v) => Math.max(1, v - 1))} disabled={n <= 1} aria-label="− O: remove one oxygen">
          − O
        </button>
        <button type="button" className="btn" onClick={() => setN((v) => Math.min(4, v + 1))} disabled={n >= 4} aria-label="+ O: add one oxygen">
          + O
        </button>
        <button type="button" className="btn ghost" onClick={() => setN(3)}>
          Back to the -ate reference
        </button>
      </div>
      <p className="result" aria-live="polite">
        {el}O{sub(n)}⁻ = <strong>{name}</strong>
      </p>
      <p className="small">
        {n === 3 ? 'Reference (-ate).' : n === 2 ? 'One fewer O than the -ate: -ite.' : n === 1 ? 'Two fewer O: hypo- … -ite.' : 'One more O than the -ate: per- … -ate (not “hyper-”).'} The charge stays −1.
      </p>
    </div>
  );
}

export const chlorineLadder: SceneDef = {
  id: 'chlorine-ladder',
  title: 'Polyatomic ions and the chlorine–oxygen ladder',
  steps: CL_STEPS,
  how: 'Left: the four chlorine oxyanions as rungs, most oxygen at the top. Right: the ion itself (chlorine green, oxygen red, dots = chlorine’s lone pairs) and its name built from prefix + root + suffix.',
  repr: 'The ion is sketched with VSEPR shapes (tetrahedral ClO₄⁻, pyramidal ClO₃⁻, bent ClO₂⁻); sticks show connections, not bond orders — those are worked out in the formal-charge lab. Brackets with a charge enclose the whole ion.',
  view: (n) => (n ? { w: 380, h: 620 } : { w: 760, h: 460 }),
  Draw: ChlorineLadder,
  Extra: OxyanionNamer,
  mol3d: { keys: ['hypochlorite', 'chlorite', 'chlorate', 'perchlorate', 'bicarbonate'], caption: 'The chlorine ladder in 3D (ideal VSEPR geometry) and bicarbonate (RDKit).' },
  source: 'lecture',
};

/* ═════════ Formal-charge lab (Part 26) ═════════ */

const FC_STEPS = [
  { id: 'rule', dur: 5.5, tech: '**Formal charge = valence electrons − (bond lines + nonbonding dots).** A double bond counts as two lines; each lone pair is two dots. It is bookkeeping — he doesn’t plan a long lesson on it here.', simple: 'Formal charge: start with the atom’s outer electrons, subtract its lines and its dots.', focus: ['rule'] },
  { id: 'clo', dur: 7, tech: 'ClO⁻: Cl = 7 − (1 + 6) = **0**; O = 6 − (1 + 6) = **−1**. The formal charges add up to the ion’s charge, −1.', simple: 'In hypochlorite the −1 sits on the oxygen.', focus: ['s1', 'calc'] },
  { id: 'clo3a', dur: 7, tech: 'ClO₃⁻ drawn with single bonds: Cl = 7 − (3 + 2) = **+2**; each O = 6 − (1 + 6) = **−1**. Sum: +2 − 3 = −1.', simple: 'Draw chlorate with single bonds: Cl is +2, each O is −1. Total −1.', focus: ['s2', 'calc'] },
  { id: 'clo3b', dur: 7.5, tech: 'ClO₃⁻ with two Cl=O: Cl = 7 − (5 + 2) = **0**; double-bonded O = 6 − (2 + 4) = **0**; single-bonded O = **−1**. Both drawings pass the bookkeeping; many resources prefer the one with smaller formal charges.', simple: 'Draw it with two double bonds: only one O is −1. Total still −1.', focus: ['s3', 'calc'] },
];

interface CalcRow {
  atom: string;
  label: string;
  times?: number;
}

const FC_PLAN: { step: string; s: string; rows: CalcRow[] }[] = [
  { step: 'clo', s: 'clo', rows: [{ atom: 'cl', label: 'Cl' }, { atom: 'o', label: 'O' }] },
  { step: 'clo3a', s: 'clo3-octet', rows: [{ atom: 'cl', label: 'Cl' }, { atom: 'o1', label: 'each O', times: 3 }] },
  { step: 'clo3b', s: 'clo3-expanded', rows: [{ atom: 'cl', label: 'Cl' }, { atom: 'o1', label: 'O (double)', times: 2 }, { atom: 'o3', label: 'O (single)' }] },
];

function FcWalk({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pr = f.pid('rule');
  const L = narrow ? { sx: 190, sy: 168, u: 56, cx: 30, cy: 290, dy: 34, sumY: 418 } : { sx: 230, sy: 210, u: 70, cx: 430, cy: 150, dy: 44, sumY: 360 };
  const active = FC_PLAN.find((p) => f.step.id === p.step);
  return (
    <g>
      <Fo id="rule">
        <g opacity={fade(pr, 0, 0.25)}>
          <T x={W / 2} y={narrow ? 34 : 40} size={narrow ? 16 : 20} weight={800}>
            FC = V − (lines + dots)
          </T>
          {narrow ? (
            <g>
              <T x={W / 2} y={54} size={11.5} weight={700} color="var(--ink3)">
                V = valence e⁻ of the neutral atom
              </T>
              <T x={W / 2} y={69} size={11.5} weight={700} color="var(--ink3)">
                double bond = 2 lines · lone pair = 2 dots
              </T>
            </g>
          ) : (
            <T x={W / 2} y={68} size={12} weight={700} color="var(--ink3)">
              V = valence e⁻ of the neutral atom · double bond = 2 lines · lone pair = 2 dots
            </T>
          )}
        </g>
        {pr > 0 && pr < 1 ? (
          <g opacity={fade(pr, 0.3, 0.5)}>
            <LewisView s={lewisById('clo')} x={narrow ? 160 : 330} y={narrow ? 170 : 210} unit={narrow ? 60 : 80} count={{ atom: 'o', lines: fade(pr, 0.45, 0.65), dots: fade(pr, 0.65, 0.85) }} />
            <g opacity={fade(pr, 0.45, 0.65)}>
              <T x={narrow ? 190 : 380} y={narrow ? 280 : 320} size={13} weight={800} color="var(--brand)">
                lines = bonds (shared electrons, counted once each)
              </T>
            </g>
            <g opacity={fade(pr, 0.65, 0.85)}>
              <T x={narrow ? 190 : 380} y={narrow ? 304 : 346} size={13} weight={800} color="var(--accent)">
                dots = nonbonding electrons (all of them)
              </T>
            </g>
          </g>
        ) : null}
      </Fo>
      {active
        ? (() => {
            const s = lewisById(active.s);
            const p = f.stepP;
            const n = active.rows.length;
            const rowP = (i: number) => fade(p, 0.08 + (i * 0.6) / n, 0.08 + ((i + 1) * 0.6) / n);
            const cur = active.rows.findIndex((_, i) => rowP(i) > 0 && rowP(i) < 1);
            const curAtom = cur >= 0 ? active.rows[cur]!.atom : null;
            const sameAs = (id: string, row: CalcRow) => {
              if (id === row.atom) return true;
              if (!row.times) return false;
              const a = s.atoms.find((x) => x.id === id)!;
              const r = s.atoms.find((x) => x.id === row.atom)!;
              return a.el === r.el && atomFormalCharge(s, id) === atomFormalCharge(s, row.atom) && bondLinesFor(s, id) === bondLinesFor(s, row.atom);
            };
            const fcOp = (id: string) => {
              const i = active.rows.findIndex((row) => sameAs(id, row));
              return i < 0 ? 0 : fade(rowP(i), 0.7, 1);
            };
            const sum = sumFormalCharges(s);
            return (
              <g>
                <Fo id={active.step === 'clo' ? 's1' : active.step === 'clo3a' ? 's2' : 's3'}>
                  <PanelTitle x={narrow ? 24 : 40} y={narrow ? 92 : 96} text={s.title} />
                  <LewisView s={s} x={L.sx} y={L.sy} unit={L.u} hl={curAtom} count={curAtom ? { atom: curAtom, lines: 1, dots: 1 } : null} fc={fcOp} bracket={fade(p, 0.75, 0.9)} />
                </Fo>
                <Fo id="calc">
                  {active.rows.map((row, i) => {
                    const a = s.atoms.find((x) => x.id === row.atom)!;
                    const V = ELEMENTS[a.el]!.valence;
                    const lines = bondLinesFor(s, row.atom);
                    const dots = a.lonePairs * 2;
                    const fc = V - (lines + dots);
                    const op = fade(rowP(i), 0, 0.3);
                    return (
                      <g key={i} opacity={op}>
                        <T x={L.cx + (narrow ? 178 : 202)} y={L.cy + i * L.dy} size={narrow ? 14 : 16} weight={700} anchor="end" color="var(--ink)">
                          {`${row.label}${row.times ? ` (×${row.times})` : ''}: ${V} − (`}
                        </T>
                        <T x={L.cx + (narrow ? 190 : 214)} y={L.cy + i * L.dy} size={narrow ? 14 : 16} weight={800} anchor="end" color="var(--brand)">
                          {String(lines)}
                        </T>
                        <T x={L.cx + (narrow ? 196 : 222)} y={L.cy + i * L.dy} size={narrow ? 14 : 16} weight={700} anchor="start" color="var(--ink)">
                          +
                        </T>
                        <T x={L.cx + (narrow ? 222 : 252)} y={L.cy + i * L.dy} size={narrow ? 14 : 16} weight={800} anchor="end" color="var(--accent)">
                          {String(dots)}
                        </T>
                        <T x={L.cx + (narrow ? 226 : 256)} y={L.cy + i * L.dy} size={narrow ? 14 : 16} weight={700} anchor="start" color="var(--ink)">
                          {`) = ${fcText(fc)}`}
                        </T>
                      </g>
                    );
                  })}
                  <g opacity={fade(p, 0.75, 0.95)}>
                    <T x={narrow ? 190 : L.cx + 210} y={L.sumY} size={narrow ? 14 : 16} weight={800} anchor="middle" color="var(--ok)">
                      {`sum = ${s.atoms.map((a) => fcText(atomFormalCharge(s, a.id))).join(' + ').replace(/\+ −/g, '− ')} = ${fcText(sum)} ✓`}
                    </T>
                    <T x={narrow ? 190 : L.cx + 210} y={L.sumY + 24} size={12} weight={700} anchor="middle" color="var(--ink3)">
                      matches the ion’s charge
                    </T>
                  </g>
                </Fo>
              </g>
            );
          })()
        : null}
    </g>
  );
}

function FormalChargeLab() {
  const [id, setId] = useState('clo3-octet');
  const s = lewisById(id);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<string | null>(null);
  const choose = (k: string) => {
    setId(k);
    setPicked(new Set());
    setLast(null);
  };
  const pick = (a: string) => {
    setPicked((p) => new Set(p).add(a));
    setLast(a);
  };
  const box = structBox(s, 0, 0, 64);
  const vb = `${box.x0 - 30} ${box.y0 - 30} ${box.x1 - box.x0 + 80} ${box.y1 - box.y0 + 60}`;
  const la = last ? s.atoms.find((a) => a.id === last) : undefined;
  const all = picked.size === s.atoms.length;
  const sum = sumFormalCharges(s);
  return (
    <div className="widget">
      <h3>Formal-charge lab</h3>
      <p className="small muted">Tap (or press Enter on) any atom to count its lines and dots. Structures and wording added by this app.</p>
      <label className="small" htmlFor="fc-pick">
        Ion
      </label>
      <select id="fc-pick" value={id} onChange={(e) => choose(e.target.value)}>
        {LEWIS.map((x) => (
          <option key={x.id} value={x.id}>
            {x.title}
          </option>
        ))}
      </select>
      <svg className="widget-svg" viewBox={vb} role="group" aria-label={`${s.title} Lewis structure; atoms are buttons`}>
        <LewisView s={s} x={0} y={0} unit={64} fc={(a) => (picked.has(a) ? 1 : 0)} hl={last} count={last ? { atom: last, lines: 1, dots: 1 } : null} bracket={1} onPick={pick} picked={picked} />
      </svg>
      <p className="result" aria-live="polite">
        {la ? `${ELEMENTS[la.el]?.name ?? la.el}: ${ELEMENTS[la.el]!.valence} − (${bondLinesFor(s, la.id)} lines + ${la.lonePairs * 2} dots) = ${fcText(atomFormalCharge(s, la.id))}` : 'Pick an atom.'}
      </p>
      <p className="small">
        {all ? `All atoms counted: the formal charges add up to ${fcText(sum)}, the ion’s charge ✓` : `${picked.size} of ${s.atoms.length} atoms counted.`}
      </p>
      {s.note ? <p className="small muted">{s.note}</p> : null}
      <div className="row">
        <button type="button" className="btn" onClick={() => setPicked(new Set(s.atoms.map((a) => a.id)))}>
          Reveal all
        </button>
        <button type="button" className="btn ghost" onClick={() => choose(id)}>
          Reset
        </button>
      </div>
    </div>
  );
}

export const formalChargeLab: SceneDef = {
  id: 'formal-charge-lab',
  title: 'Formal charge: lines and dots bookkeeping',
  steps: FC_STEPS,
  how: 'Lewis structures: each line is a shared pair (a bond), each pair of dots a lone pair. Blue glow = the lines being counted, orange glow = the dots. Circled numbers are formal charges; the bracket holds the whole ion’s charge.',
  repr: 'Formal charge is electron bookkeeping, not a measured charge on an atom. Lewis structures are flat drawings; the real ions are three-dimensional.',
  view: (n) => (n ? { w: 380, h: 460 } : { w: 760, h: 410 }),
  Draw: FcWalk,
  Extra: FormalChargeLab,
  mol3d: { keys: ['hypochlorite', 'chlorate'], caption: 'Hypochlorite and chlorate in 3D (ideal VSEPR geometry).' },
  source: 'mixed',
  sourceNote: 'The formula and the chlorate example follow the lecture (with the caption correction); the two chlorate drawings and the lab structures are added by this app.',
};

/* ═════════ Ions to know (Part 27) ═════════ */

const I27_STEPS = [
  { id: 'list', dur: 4.5, tech: 'Learn this list **regardless of predictions** about what the test will ask.', simple: 'Learn these four ions.', focus: ['cards'] },
  { id: 'ammonium', dur: 7, tech: 'NH₃ is neutral **ammonia**. Its lone pair bonds an H⁺: **NH₄⁺ ammonium** (+1; formal charge +1 on N).', simple: 'Ammonia grabs a proton and becomes ammonium, +1.', focus: ['stage', 'cards'] },
  { id: 'acetate', dur: 7.5, tech: '**Acetate**, C₂H₃O₂⁻ (often written CH₃COO⁻), is the **conjugate base** of acetic acid — the acid in vinegar. Ethanol metabolism leads here too.', simple: 'Acetic acid (vinegar) loses a proton and becomes acetate.', focus: ['stage', 'cards'] },
  { id: 'cyanide', dur: 7, tech: 'C triple-bonded to N, one lone pair on each end: **cyanide, CN⁻**. Carbon: 4 − (3 + 2) = **−1**; nitrogen: 5 − (3 + 2) = 0. HCN is hydrogen cyanide (hydrocyanic acid in water).', simple: 'Cyanide: carbon and nitrogen with a triple bond; the −1 sits on carbon.', focus: ['stage', 'cards'] },
  { id: 'permanganate', dur: 6, tech: 'Keep the lowercase n — Mn is **manganese**: **MnO₄⁻ permanganate**, four oxygens around Mn, single negative charge.', simple: 'Permanganate: manganese with four oxygens, −1.', focus: ['stage', 'cards'] },
];

function Ions27({ f, narrow }: SceneProps) {
  const pl = f.pid('list');
  const pa = f.pid('ammonium');
  const pc = f.pid('acetate');
  const pn = f.pid('cyanide');
  const pm = f.pid('permanganate');
  const cards = IONS.filter((i) => i.section === 'S27');
  const curIdx = pm > 0 ? 3 : pn > 0 ? 2 : pc > 0 ? 1 : pa > 0 ? 0 : -1;
  const S = narrow ? { cx: 190, cy: 150, u: 50, capY: 286 } : { cx: 270, cy: 200, u: 62, capY: 370 };
  const cardPos = (i: number) => (narrow ? { x: 20 + (i % 2) * 175, y: 340 + Math.floor(i / 2) * 92, w: 165, h: 80 } : { x: 548, y: 46 + i * 92, w: 192, h: 80 });
  // the outgoing structure fades out completely before the next one fades in (no overlapping captions)
  const stageOp = (p: number, next: number) => fade(p, 0.08, 0.2) * (1 - fade(next, 0, 0.08));
  return (
    <g>
      <Fo id="cards">
        {cards.map((c, i) => {
          const b = cardPos(i);
          const on = i === curIdx;
          const appear = fade(pl, 0.1 + i * 0.15, 0.35 + i * 0.15);
          return (
            <g key={c.formula} opacity={appear}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={14} fill={on ? 'var(--brand)' : 'var(--panel)'} stroke={on ? 'var(--brand)' : 'var(--line2)'} strokeWidth={1.5} />
              <T x={b.x + 16} y={b.y + 28} size={19} weight={800} anchor="start" color={on ? '#fff' : 'var(--ink)'}>
                {`{${c.formula}}`}
              </T>
              <T x={b.x + 16} y={b.y + 56} size={14} weight={700} anchor="start" color={on ? '#fff' : 'var(--ink2)'}>
                {c.name}
              </T>
              <FcBadge x={b.x + b.w - 22} y={b.y + 26} v={c.charge} />
            </g>
          );
        })}
      </Fo>
      <Fo id="stage">
        {/* intro while the list builds */}
        {(() => {
          const op = fade(pl, 0.05, 0.3) * (1 - fade(pa, 0, 0.08));
          if (op <= 0) return null;
          return (
            <g opacity={op}>
              <T x={S.cx} y={S.cy - 40} size={narrow ? 22 : 26} weight={800}>
                Four ions to memorize
              </T>
              <T x={S.cx} y={S.cy - 8} size={14} weight={700} color="var(--ink2)">
                name · formula · charge — know all three on sight
              </T>
              <T x={S.cx} y={S.cy + 22} size={13} weight={600} color="var(--ink3)">
                {narrow ? 'the badge on each card is the ion’s charge ↓' : 'the badge on each card is the ion’s charge →'}
              </T>
              <g opacity={fade(pl, 0.7, 0.95)}>
                <Pill x={S.cx} y={S.cy + 66} text="learn them regardless of predictions" color="var(--mcat)" size={13} />
              </g>
            </g>
          );
        })()}
        {/* ammonia + H⁺ → ammonium */}
        {(() => {
          const op = stageOp(pa, pc);
          if (op <= 0) return null;
          const q = easeInOut(fade(pa, 0.2, 0.6));
          const { cx, cy, u } = S;
          const Hs = [
            { x: cx - u * 0.94, y: cy + u * 0.34 },
            { x: cx + u * 0.94, y: cy + u * 0.34 },
            { x: cx, y: cy + u },
          ];
          const hp = arcPt({ x: cx + u * 2.4, y: cy - u * 1.8 }, { x: cx, y: cy - u }, q, 30);
          const done = q >= 1;
          return (
            <g opacity={op}>
              {Hs.map((h, i) => (
                <Bond key={i} a={{ x: cx, y: cy }} b={h} ra={15} rb={10} />
              ))}
              {done || q > 0.85 ? <Bond a={{ x: cx, y: cy }} b={{ x: cx, y: cy - u }} ra={15} rb={10} opacity={fade(q, 0.85, 1)} color="var(--q-eq)" /> : null}
              <g opacity={1 - fade(q, 0.75, 1)}>
                <LonePair x={cx} y={cy} deg={270} d={25} />
              </g>
              <Atom el="N" x={cx} y={cy} r={15} />
              {Hs.map((h, i) => (
                <Atom key={`h${i}`} el="H" x={h.x} y={h.y} r={10} />
              ))}
              {done ? (
                <Atom el="H" x={cx} y={cy - u} r={10} />
              ) : (
                <g>
                  <circle cx={hp.x} cy={hp.y} r={12} fill="var(--q-eq)" />
                  <T x={hp.x} y={hp.y + 1} size={10} weight={800} color="#fff">
                    H⁺
                  </T>
                </g>
              )}
              <FcBadge x={cx + 34} y={cy - 24} v={1} opacity={fade(pa, 0.62, 0.8)} />
              <Bracket x0={cx - u - 28} y0={cy - u - 26} x1={cx + u + 28} y1={cy + u + 22} charge={1} opacity={fade(pa, 0.62, 0.8)} />
              <T x={cx} y={S.capY} size={15} weight={800}>
                {pa < 0.6 ? '{NH3} ammonia (neutral) + H⁺' : '{NH4^+} ammonium (+1)'}
              </T>
              <T x={cx} y={S.capY + 22} size={12} weight={600} color="var(--ink3)">
                the lone pair on N becomes the new N–H bond
              </T>
            </g>
          );
        })()}
        {/* acetic acid → acetate + H⁺ */}
        {(() => {
          const op = stageOp(pc, pn);
          if (op <= 0) return null;
          const q = easeInOut(fade(pc, 0.15, 0.5));
          const s = lewisById('acetate');
          const u = S.u * 0.92;
          const ox = S.cx + (narrow ? 20 : 10);
          const oy = S.cy;
          const o2 = { x: ox + 0.5 * u, y: oy + (Math.sqrt(3) / 2) * u };
          const hStart = { x: o2.x + u * 0.9, y: o2.y };
          const hEnd = { x: o2.x + u * 2.2, y: o2.y + u * 0.6 };
          const hp = { x: lerp(hStart.x, hEnd.x, q), y: lerp(hStart.y, hEnd.y, q) };
          // acid form: acetate structure with one fewer lone pair on O2 plus an O–H bond
          const acid: LewisStructure = { ...s, netCharge: 0, atoms: s.atoms.map((a) => (a.id === 'o2' ? { ...a, lonePairs: 2 } : a)) };
          return (
            <g opacity={op}>
              <LewisView s={acid} x={ox} y={oy} unit={u} opacity={1 - fade(q, 0.4, 0.7)} />
              <LewisView s={s} x={ox} y={oy} unit={u} opacity={fade(q, 0.4, 0.7)} fc={(id) => (id === 'o2' ? fade(pc, 0.5, 0.65) : 0)} bracket={fade(pc, 0.5, 0.65)} />
              <line x1={o2.x + 15} y1={o2.y} x2={hp.x - 10} y2={hp.y} stroke="var(--ink2)" strokeWidth={2.6} opacity={1 - fade(q, 0, 0.3)} />
              {q < 0.3 ? (
                <Atom el="H" x={hp.x} y={hp.y} r={10} />
              ) : (
                <g>
                  <circle cx={hp.x} cy={hp.y} r={12} fill="var(--q-eq)" />
                  <T x={hp.x} y={hp.y + 1} size={10} weight={800} color="#fff">
                    H⁺
                  </T>
                </g>
              )}
              <T x={S.cx} y={S.capY} size={15} weight={800}>
                {pc < 0.45 ? '{CH3COOH} acetic acid (vinegar)' : '{CH3COO^-} acetate = conjugate base'}
              </T>
              <g opacity={fade(pc, 0.65, 0.85)}>
                <T x={S.cx} y={S.capY + 22} size={12} weight={600} color="var(--ink3)">
                  ethanol → acetaldehyde → acetate (metabolism)
                </T>
              </g>
            </g>
          );
        })()}
        {/* cyanide */}
        {(() => {
          const op = stageOp(pn, pm);
          if (op <= 0) return null;
          const s = lewisById('cn');
          const u = S.u * 1.4;
          const x0 = S.cx - u / 2;
          const cAtom = fade(pn, 0.15, 0.45) > 0 && pn < 0.45 ? 'c' : pn >= 0.45 && pn < 0.7 ? 'n' : null;
          return (
            <g opacity={op}>
              <LewisView s={s} x={x0} y={S.cy - 20} unit={u} hl={cAtom} count={cAtom ? { atom: cAtom, lines: 1, dots: 1 } : null} fc={(id) => (id === 'c' ? fade(pn, 0.35, 0.45) : fade(pn, 0.6, 0.7))} bracket={fade(pn, 0.7, 0.85)} />
              <g opacity={fade(pn, 0.15, 0.3)}>
                <T x={S.cx} y={S.cy + 50} size={14} weight={700} color="var(--ink)">
                  C: 4 − (3 + 2) = −1
                </T>
              </g>
              <g opacity={fade(pn, 0.45, 0.6)}>
                <T x={S.cx} y={S.cy + 74} size={14} weight={700} color="var(--ink)">
                  N: 5 − (3 + 2) = 0
                </T>
              </g>
              <T x={S.cx} y={S.capY} size={15} weight={800}>
                {'{CN^-} cyanide'}
              </T>
              <g opacity={fade(pn, 0.75, 0.9)}>
                <T x={S.cx} y={S.capY + 22} size={12} weight={600} color="var(--ink3)">
                  HCN = hydrogen cyanide (hydrocyanic acid in water)
                </T>
              </g>
            </g>
          );
        })()}
        {/* permanganate */}
        {(() => {
          const op = fade(pm, 0.08, 0.2);
          if (op <= 0) return null;
          return (
            <g opacity={op}>
              <BallStick k="permanganate" x={S.cx} y={S.cy} unit={S.u * 1.05} yaw={0.6 + f.t * 0.35} pitch={0.3} />
              <Bracket x0={S.cx - S.u * 1.6} y0={S.cy - S.u * 1.55} x1={S.cx + S.u * 1.6} y1={S.cy + S.u * 1.45} charge={-1} opacity={fade(pm, 0.3, 0.5)} />
              <T x={S.cx} y={S.capY} size={15} weight={800}>
                {'{MnO4^-} permanganate'}
              </T>
              <g opacity={fade(pm, 0.35, 0.55)}>
                <T x={S.cx} y={S.capY + 22} size={12} weight={700} color="var(--q-particles)">
                  Mn = manganese (lowercase n) · 4 O · charge −1
                </T>
              </g>
            </g>
          );
        })()}
      </Fo>
    </g>
  );
}

function IonFlip() {
  const deck = IONS.filter((i) => i.section === 'S27');
  const [k, setK] = useState(0);
  const [shown, setShown] = useState(false);
  const c = deck[k]!;
  return (
    <div className="widget">
      <h3>Quick check</h3>
      <p className="small muted">Name the ion before you flip it.</p>
      <p className="result" style={{ fontSize: 26 }}>
        {c.formula.replace(/(\d+)/g, (d) => d.split('').map((x) => String.fromCharCode(0x2080 + Number(x))).join('')).replace('^-', '⁻').replace('^+', '⁺')}
      </p>
      <p aria-live="polite">{shown ? `${c.name}${c.alt ? ` (${c.alt})` : ''} — charge ${c.charge > 0 ? '+' : '−'}${Math.abs(c.charge)}. ${c.note ?? ''}` : '…'}</p>
      <div className="row">
        <button type="button" className="btn primary" onClick={() => setShown(true)} disabled={shown}>
          Flip
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setK((v) => (v + 1) % deck.length);
            setShown(false);
          }}
        >
          Next ion
        </button>
      </div>
    </div>
  );
}

export const ions27: SceneDef = {
  id: 'ions-27',
  title: 'Ammonium, acetate, cyanide, permanganate',
  steps: I27_STEPS,
  how: 'The stage shows how each ion forms or what it looks like; the cards keep the list in view. Pink H⁺ is a proton (a hydrogen ion).',
  repr: 'Flat Lewis drawings, except permanganate, which turns slowly in 3D (ideal tetrahedral geometry; sticks show connections, not bond orders). Acetate is shown in one resonance form.',
  view: (n) => (n ? { w: 380, h: 540 } : { w: 760, h: 420 }),
  Draw: Ions27,
  Extra: IonFlip,
  mol3d: { keys: ['ammonia', 'ammonium', 'acetic_acid', 'acetate', 'cyanide', 'hcn', 'permanganate'], caption: 'Ammonia → ammonium, acetic acid → acetate, cyanide and HCN (RDKit / ideal geometry), permanganate.' },
  source: 'lecture',
};

/* ═════════ Sulfur substitutions (Part 28) ═════════ */

const STRIP = [
  ['B', 'C', 'N', 'O', 'F'],
  ['Al', 'Si', 'P', 'S', 'Cl'],
];

const TS_STEPS = [
  { id: 'pattern', dur: 6.5, tech: 'Why can S stand in for O? Walk the periodic table: across from **boron to fluorine**, then back from **chlorine to aluminum** — elements in the same column line up.', simple: 'Look at the periodic table: oxygen and sulfur sit in the same column.', focus: ['strip'] },
  { id: 'group16', dur: 5, tech: '**O and S are both in group 16**, each with **six valence electrons**, so they bond in similar ways (two bonds and two lone pairs in these neutral structures).', simple: 'Same column, same six outer electrons, similar bonding.', focus: ['strip', 'stage'] },
  { id: 'thiol', dur: 6, tech: 'Swap the O of an alcohol for S: R–OH → R–SH, a **thiol**. Here methanol → methanethiol.', simple: 'Alcohol with S instead of O: a thiol.', focus: ['stage'] },
  { id: 'thioester', dur: 6, tech: 'Swap the single-bonded O of an ester: R–C(=O)–O–R′ → R–C(=O)–S–R′, a **thioester**.', simple: 'Ester with S instead of O: a thioester.', focus: ['stage'] },
  { id: 'scn', dur: 6.5, tech: 'Add sulfur to cyanide: **SCN⁻ thiocyanate** — listen for **thio-**. (The instructor leaves a third substitution as homework; that board isn’t recoverable.)', simple: 'Cyanide plus sulfur: thiocyanate.', focus: ['stage'] },
  { id: 'chromium', dur: 7, tech: 'Cr is **chromium**: **CrO₄²⁻ chromate**; two of them sharing an oxygen give **Cr₂O₇²⁻ dichromate** — still −2.', simple: 'Chromate has one Cr; dichromate has two and is still −2.', focus: ['stage'] },
];

const METHANOL = (x: string): LewisStructure => ({
  id: `meth-${x}`,
  title: x === 'O' ? 'Methanol' : 'Methanethiol',
  formula: x === 'O' ? 'CH3OH' : 'CH3SH',
  netCharge: 0,
  atoms: [
    { id: 'c', el: 'C', x: -0.6, y: 0, lonePairs: 0 },
    { id: 'h1', el: 'H', x: -0.6, y: -1, lonePairs: 0 },
    { id: 'h2', el: 'H', x: -1.6, y: 0, lonePairs: 0 },
    { id: 'h3', el: 'H', x: -0.6, y: 1, lonePairs: 0 },
    { id: 'x', el: x, x: 0.5, y: 0, lonePairs: 2 },
    { id: 'h4', el: 'H', x: 1.5, y: 0.45, lonePairs: 0 },
  ],
  bonds: [
    { a: 'c', b: 'h1', order: 1 },
    { a: 'c', b: 'h2', order: 1 },
    { a: 'c', b: 'h3', order: 1 },
    { a: 'c', b: 'x', order: 1 },
    { a: 'x', b: 'h4', order: 1 },
  ],
});

const ESTER = (x: string): LewisStructure => ({
  id: `ester-${x}`,
  title: x === 'O' ? 'Methyl acetate' : 'S-Methyl thioacetate',
  formula: '',
  netCharge: 0,
  atoms: [
    { id: 'c1', el: 'C', x: -1.5, y: 0.3, lonePairs: 0 },
    { id: 'h1', el: 'H', x: -1.5, y: -0.7, lonePairs: 0 },
    { id: 'h2', el: 'H', x: -2.45, y: 0.3, lonePairs: 0 },
    { id: 'h3', el: 'H', x: -1.5, y: 1.3, lonePairs: 0 },
    { id: 'c2', el: 'C', x: -0.5, y: 0.3, lonePairs: 0 },
    { id: 'o1', el: 'O', x: -0.5, y: -0.7, lonePairs: 2 },
    { id: 'x', el: x, x: 0.55, y: 0.3, lonePairs: 2 },
    { id: 'c3', el: 'C', x: 1.6, y: 0.3, lonePairs: 0 },
    { id: 'h4', el: 'H', x: 1.6, y: -0.7, lonePairs: 0 },
    { id: 'h5', el: 'H', x: 2.55, y: 0.3, lonePairs: 0 },
    { id: 'h6', el: 'H', x: 1.6, y: 1.3, lonePairs: 0 },
  ],
  bonds: [
    { a: 'c1', b: 'h1', order: 1 },
    { a: 'c1', b: 'h2', order: 1 },
    { a: 'c1', b: 'h3', order: 1 },
    { a: 'c1', b: 'c2', order: 1 },
    { a: 'c2', b: 'o1', order: 2 },
    { a: 'c2', b: 'x', order: 1 },
    { a: 'x', b: 'c3', order: 1 },
    { a: 'c3', b: 'h4', order: 1 },
    { a: 'c3', b: 'h5', order: 1 },
    { a: 'c3', b: 'h6', order: 1 },
  ],
});

function ValenceDots({ x, y, el, n, size }: { x: number; y: number; el: string; n: number; size: number }) {
  // electron-dot symbol: up to 8 dots, filled one per side before pairing
  const sides = [270, 0, 90, 180];
  const dots: { a: number; off: number }[] = [];
  for (let i = 0; i < n; i++) dots.push({ a: sides[i % 4]!, off: i < 4 ? 0 : 1 });
  const count = (a: number) => dots.filter((d) => d.a === a).length;
  return (
    <g>
      <Atom el={el} x={x} y={y} r={size} />
      {sides.map((a) => {
        const c = count(a);
        const rad = (a * Math.PI) / 180;
        const cx = x + Math.cos(rad) * (size + 10);
        const cy = y + Math.sin(rad) * (size + 10);
        const px = -Math.sin(rad) * 5;
        const py = Math.cos(rad) * 5;
        return c === 1 ? (
          <circle key={a} cx={cx} cy={cy} r={3} fill="var(--ink)" />
        ) : c === 2 ? (
          <g key={a} fill="var(--ink)">
            <circle cx={cx + px} cy={cy + py} r={3} />
            <circle cx={cx - px} cy={cy - py} r={3} />
          </g>
        ) : null;
      })}
    </g>
  );
}

function ThioSwap({ f, narrow }: SceneProps) {
  const pp = f.pid('pattern');
  const pg = f.pid('group16');
  const pt = f.pid('thiol');
  const pe = f.pid('thioester');
  const ps = f.pid('scn');
  const pc = f.pid('chromium');
  const cell = narrow ? { w: 62, h: 44, x0: 35, y0: 24 } : { w: 70, h: 46, x0: 205, y0: 20 };
  // walk: B→F along row 0, then Cl→Al along row 1
  const walk = fade(pp, 0.1, 0.85) * 10;
  const walkIdx = Math.min(9, Math.floor(walk));
  const walkCell = walkIdx < 5 ? { r: 0, c: walkIdx } : { r: 1, c: 9 - walkIdx };
  const stageY = narrow ? 230 : 250;
  const cx = narrow ? 190 : 380;
  // the outgoing picture fades out fully before the next fades in
  const op = (p: number, next: number) => fade(p, 0.08, 0.2) * (1 - fade(next, 0, 0.08));
  const swap = (p: number) => easeInOut(fade(p, 0.3, 0.6));
  const walkEl = STRIP[walkCell.r]![walkCell.c]!;
  return (
    <g>
      <Fo id="strip">
        {STRIP.map((row, r) =>
          row.map((el, c) => {
            const x = cell.x0 + c * cell.w;
            const y = cell.y0 + r * cell.h;
            const g16 = c === 3 && (pg > 0 || pt > 0);
            const on = pp > 0 && pp < 1 && walkCell.r === r && walkCell.c === c;
            return (
              <g key={el}>
                <rect x={x + 2} y={y + 2} width={cell.w - 4} height={cell.h - 4} rx={8} fill={on ? 'var(--accent)' : g16 ? 'var(--brand)' : 'var(--panel)'} stroke={g16 ? 'var(--brand)' : 'var(--line2)'} />
                <T x={x + cell.w / 2} y={y + cell.h / 2 - 3} size={16} weight={800} color={on || g16 ? '#fff' : 'var(--ink)'}>
                  {el}
                </T>
                <T x={x + cell.w / 2} y={y + cell.h - 9} size={9.5} weight={700} color={on || g16 ? '#fff' : 'var(--ink3)'}>
                  {`${ELEMENTS[el]!.valence} val. e⁻`}
                </T>
              </g>
            );
          }),
        )}
        <T x={cell.x0 - 8} y={cell.y0 + cell.h / 2} size={11} weight={700} anchor="end" color="var(--ink3)">
          {narrow ? 'P2' : 'period 2'}
        </T>
        <T x={cell.x0 - 8} y={cell.y0 + cell.h * 1.5} size={11} weight={700} anchor="end" color="var(--ink3)">
          {narrow ? 'P3' : 'period 3'}
        </T>
        <g opacity={fade(pg, 0, 0.3)}>
          <T x={cell.x0 + 3.5 * cell.w} y={cell.y0 + 2 * cell.h + 14} size={12} weight={800} color="var(--brand)">
            group 16
          </T>
        </g>
      </Fo>
      <Fo id="stage">
        {(() => {
          // the walk: the current element's electron-dot symbol follows the highlight
          const o = fade(pp, 0.05, 0.15) * (1 - fade(pg, 0, 0.08));
          if (o <= 0) return null;
          const v = ELEMENTS[walkEl]!.valence;
          return (
            <g opacity={o}>
              <ValenceDots x={cx - (narrow ? 60 : 80)} y={stageY - 6} el={walkEl} n={v} size={walkCell.r === 0 ? 20 : 24} />
              <T x={cx + (narrow ? 0 : 0)} y={stageY - 16} size={narrow ? 20 : 24} weight={800} anchor="start" color="var(--accent)">
                {`${v} valence e⁻`}
              </T>
              <T x={cx} y={stageY + 12} size={12.5} weight={700} anchor="start" color="var(--ink3)">
                {walkCell.r === 0 ? 'period 2: B → F' : 'period 3: Cl → Al'}
              </T>
              <T x={cx} y={stageY + 74} size={13} weight={700} color="var(--ink2)">
                {narrow ? 'same column → same valence count' : 'one more valence electron per step across; same count straight down a column'}
              </T>
            </g>
          );
        })()}
        {(() => {
          const o = op(pg, pt);
          if (o <= 0) return null;
          return (
            <g opacity={o}>
              <ValenceDots x={cx - 70} y={stageY} el="O" n={6} size={20} />
              <ValenceDots x={cx + 70} y={stageY} el="S" n={6} size={24} />
              <T x={cx} y={stageY + 70} size={14} weight={800} color="var(--brand)">
                6 valence electrons each → similar bonding
              </T>
            </g>
          );
        })()}
        {(() => {
          const o = op(pt, pe);
          if (o <= 0) return null;
          const q = swap(pt);
          return (
            <g opacity={o}>
              <LewisView s={METHANOL('O')} x={cx} y={stageY} unit={narrow ? 44 : 52} opacity={1 - q} />
              <LewisView s={METHANOL('S')} x={cx} y={stageY} unit={narrow ? 44 : 52} opacity={q} hl={q > 0 && q < 1 ? 'x' : null} />
              <T x={cx} y={stageY + 86} size={15} weight={800}>
                {q < 0.5 ? 'methanol: R–OH (alcohol)' : 'methanethiol: R–SH (thiol)'}
              </T>
            </g>
          );
        })()}
        {(() => {
          const o = op(pe, ps);
          if (o <= 0) return null;
          const q = swap(pe);
          const u = narrow ? 40 : 50;
          return (
            <g opacity={o}>
              <LewisView s={ESTER('O')} x={cx + 6} y={stageY - 10} unit={u} opacity={1 - q} />
              <LewisView s={ESTER('S')} x={cx + 6} y={stageY - 10} unit={u} opacity={q} hl={q > 0 && q < 1 ? 'x' : null} />
              <T x={cx} y={stageY + 92} size={15} weight={800}>
                {q < 0.5 ? 'ester: R–C(=O)–O–R′' : 'thioester: R–C(=O)–S–R′'}
              </T>
            </g>
          );
        })()}
        {(() => {
          const o = op(ps, pc);
          if (o <= 0) return null;
          const q = easeInOut(fade(ps, 0.15, 0.55));
          const u = narrow ? 56 : 66;
          const sPos = arcPt({ x: cx - u * 2.6, y: stageY - 70 }, { x: cx - u * 1.5, y: stageY }, q, 30);
          return (
            <g opacity={o}>
              <g opacity={1 - fade(ps, 0.55, 0.7)}>
                <LewisView s={lewisById('cn')} x={cx - u * 0.5} y={stageY} unit={u} bracket={1} />
                <ValenceDots x={sPos.x} y={sPos.y} el="S" n={6} size={18} />
              </g>
              <LewisView s={lewisById('scn')} x={cx} y={stageY} unit={u} opacity={fade(ps, 0.55, 0.7)} bracket={1} fc={(id) => (id === 'n' ? fade(ps, 0.7, 0.85) : 0)} />
              <T x={cx} y={stageY + 80} size={15} weight={800}>
                {ps < 0.6 ? '{CN^-} + S' : '{SCN^-} thiocyanate (thio- = sulfur)'}
              </T>
              <g opacity={fade(ps, 0.75, 0.95)}>
                <T x={cx} y={stageY + 104} size={12} weight={600} color="var(--ink3)">
                  a third substitution was left as homework (board not recoverable)
                </T>
              </g>
            </g>
          );
        })()}
        {(() => {
          const o = fade(pc, 0.08, 0.2);
          if (o <= 0) return null;
          const q = fade(pc, 0.45, 0.65);
          const yaw = 0.5 + f.t * 0.3;
          return (
            <g opacity={o}>
              <g opacity={1 - q}>
                <BallStick k="chromate" x={cx} y={stageY} unit={narrow ? 46 : 52} yaw={yaw} />
                <T x={cx} y={stageY + 92} size={15} weight={800}>
                  {'{CrO4^2-} chromate'}
                </T>
              </g>
              <g opacity={q}>
                <BallStick k="dichromate" x={cx} y={stageY - 8} unit={narrow ? 30 : 36} yaw={yaw * 0.6} pitch={0.25} scale={0.8} />
                <T x={cx} y={stageY + 92} size={15} weight={800}>
                  {'{Cr2O7^2-} dichromate — still −2'}
                </T>
              </g>
              <T x={cx} y={stageY + 114} size={12} weight={700} color="var(--ink3)">
                Cr = chromium
              </T>
            </g>
          );
        })()}
      </Fo>
    </g>
  );
}

export const thioSwap: SceneDef = {
  id: 'thio-swap',
  title: 'Sulfur in place of oxygen: thio-',
  steps: TS_STEPS,
  how: 'Top: periods 2 and 3 of the main-group block (groups 13–17), with each element’s valence-electron count. Below: the oxygen atom that changes into sulfur (yellow) is ringed as it swaps.',
  repr: 'Flat Lewis drawings; chromate and dichromate turn slowly in 3D (ideal geometry; sticks show connections, not bond orders). Swapping O for S keeps the bonding pattern but can still change a compound’s properties.',
  view: (n) => (n ? { w: 380, h: 380 } : { w: 760, h: 380 }),
  Draw: ThioSwap,
  mol3d: { keys: ['methanol', 'methanethiol', 'methyl_acetate', 'methyl_thioacetate', 'thiocyanate', 'chromate', 'dichromate'], caption: 'Alcohol → thiol, ester → thioester (RDKit), thiocyanate, chromate and dichromate (ideal geometry).' },
  source: 'mixed',
  sourceNote: 'The thio- pattern, SCN⁻, thiol, thioester, chromate and dichromate are from the lecture; the specific methyl examples are chosen by this app because the board drawings aren’t recoverable.',
};

/* ═════════ Final naming round (Part 29) ═════════ */

const FI_STEPS = [
  { id: 'nitrate', dur: 5, tech: '**NO₃⁻ nitrate** — trigonal planar, charge −1.', simple: 'Nitrate: nitrogen with three oxygens, −1.', focus: ['stage'] },
  { id: 'sulfate', dur: 5, tech: '**SO₄²⁻ sulfate** — tetrahedral, charge −2.', simple: 'Sulfate: sulfur with four oxygens, −2.', focus: ['stage'] },
  { id: 'phosphate', dur: 5, tech: '**PO₄³⁻ phosphate** — four oxygens, charge −3.', simple: 'Phosphate: phosphorus with four oxygens, −3.', focus: ['stage'] },
  { id: 'peroxide', dur: 7.5, tech: 'The tricky one: **O₂²⁻ peroxide**. The −2 belongs to the whole O–O pair, so **each O is −1** (not the usual −2). Where have you heard it? **Hydrogen peroxide, H₂O₂**.', simple: 'Peroxide: two oxygens sharing −2, so each is −1 — like in hydrogen peroxide.', focus: ['stage'] },
  { id: 'recap', dur: 5, tech: 'Recap: nitrate −1, sulfate −2, phosphate −3, peroxide −2 (−1 per O).', simple: 'Know these four by sight.', focus: ['recap'] },
];

const FINAL = [
  { step: 'nitrate', key: 'nitrate', lewis: 'no3', f: 'NO3^-', name: 'nitrate', charge: -1 },
  { step: 'sulfate', key: 'sulfate', lewis: 'so4', f: 'SO4^2-', name: 'sulfate', charge: -2 },
  { step: 'phosphate', key: 'phosphate', lewis: 'po4', f: 'PO4^3-', name: 'phosphate', charge: -3 },
  { step: 'peroxide', key: 'peroxide', lewis: 'o2', f: 'O2^2-', name: 'peroxide', charge: -2 },
];

const H2O2: LewisStructure = {
  id: 'h2o2',
  title: 'Hydrogen peroxide',
  formula: 'H2O2',
  netCharge: 0,
  atoms: [
    { id: 'h1', el: 'H', x: -1.4, y: -0.55, lonePairs: 0 },
    { id: 'o1', el: 'O', x: -0.5, y: 0, lonePairs: 2 },
    { id: 'o2', el: 'O', x: 0.5, y: 0, lonePairs: 2 },
    { id: 'h2', el: 'H', x: 1.4, y: 0.55, lonePairs: 0 },
  ],
  bonds: [
    { a: 'h1', b: 'o1', order: 1 },
    { a: 'o1', b: 'o2', order: 1 },
    { a: 'o2', b: 'h2', order: 1 },
  ],
};

function FinalIons({ f, narrow }: SceneProps) {
  const pr = f.pid('recap');
  const recapOn = fade(pr, 0, 0.25);
  const S = narrow ? { bx: 190, by: 118, lx: 190, ly: 300, u3: 46, ul: 50, capY: 440 } : { bx: 190, by: 190, lx: 530, ly: 190, u3: 58, ul: 64, capY: 362 };
  return (
    <g>
      <Fo id="stage" opacity={1 - recapOn}>
        {FINAL.map((it, i) => {
          const p = f.pid(it.step);
          const next = FINAL[i + 1] ? f.pid(FINAL[i + 1]!.step) : pr;
          // the outgoing ion fades out fully before the next fades in
          const op = fade(p, 0.08, 0.2) * (1 - fade(next, 0, 0.08));
          if (op <= 0) return null;
          const s = lewisById(it.lewis);
          const peroxide = it.step === 'peroxide';
          // peroxide → hydrogen peroxide: two H⁺ fly in, one lone pair on each O becomes an O–H bond
          const hIn = peroxide ? easeInOut(fade(p, 0.56, 0.72)) : 0;
          const h2o2 = peroxide ? fade(p, 0.72, 0.8) : 0;
          return (
            <g key={it.step} opacity={op}>
              <BallStick k={it.key} x={S.bx} y={S.by} unit={S.u3} yaw={peroxide ? 0.55 * Math.sin(f.t * 0.6) : 0.4 + f.t * 0.35} pitch={peroxide ? 0.15 : 0.35} />
              <T x={S.bx} y={S.by + (narrow ? 86 : 104)} size={11} weight={700} color="var(--ink3)">
                3D shape (turning)
              </T>
              <g opacity={1 - h2o2}>
                <LewisView s={s} x={S.lx - (peroxide ? S.ul / 2 : 0)} y={S.ly} unit={S.ul} fc={(id) => fade(p, 0.35, 0.55) * (atomFormalCharge(s, id) !== 0 || peroxide ? 1 : 0)} bracket={fade(p, 0.15, 0.3) * (1 - fade(hIn, 0.3, 0.8))} />
              </g>
              {peroxide && hIn > 0 && h2o2 < 1 ? (
                <g opacity={1 - h2o2}>
                  {H2O2.atoms
                    .filter((a) => a.el === 'H')
                    .map((a) => {
                      const end = { x: S.lx + a.x * S.ul, y: S.ly + a.y * S.ul };
                      const start = { x: S.lx + Math.sign(a.x) * S.ul * 2.6, y: S.ly + a.y * S.ul - S.ul * 0.9 };
                      const h = arcPt(start, end, hIn, -30);
                      return (
                        <g key={a.id}>
                          <circle cx={h.x} cy={h.y} r={11} fill="var(--q-eq)" />
                          <T x={h.x} y={h.y + 1} size={10} weight={800} color="#fff">
                            H⁺
                          </T>
                        </g>
                      );
                    })}
                </g>
              ) : null}
              {peroxide ? (
                <g opacity={h2o2}>
                  <LewisView s={H2O2} x={S.lx} y={S.ly} unit={S.ul} />
                  <T x={S.lx} y={S.ly + 64} size={13} weight={800} color="var(--ink2)">
                    {'{H2O2}: hydrogen peroxide'}
                  </T>
                  <T x={S.lx} y={S.ly + 84} size={12} weight={700} color="var(--ink3)">
                    each O is still −1 (oxidation number)
                  </T>
                </g>
              ) : null}
              <T x={narrow ? 190 : 380} y={S.capY} size={20} weight={800}>
                {`{${it.f}}  ${it.name}`}
              </T>
              {peroxide ? (
                <g opacity={fade(p, 0.3, 0.5)}>
                  <T x={narrow ? 190 : 380} y={S.capY + 26} size={13} weight={800} color="var(--bad)">
                    each O: −1 (usual oxide O: −2)
                  </T>
                </g>
              ) : (
                <T x={narrow ? 190 : 380} y={S.capY + 26} size={13} weight={700} color="var(--ink3)">
                  {`charge ${fcText(it.charge)} · formal charges add up to it`}
                </T>
              )}
            </g>
          );
        })}
      </Fo>
      <Fo id="recap">
        <g opacity={recapOn}>
          {FINAL.map((it, i) => {
            const pos = narrow ? { x: 20 + (i % 2) * 175, y: 40 + Math.floor(i / 2) * 210, w: 165, h: 190 } : { x: 20 + i * 184, y: 60, w: 172, h: 260 };
            const a = fade(pr, 0.1 + i * 0.12, 0.3 + i * 0.12);
            return (
              <g key={it.step} opacity={a}>
                <rect x={pos.x} y={pos.y} width={pos.w} height={pos.h} rx={16} fill="var(--panel)" stroke="var(--line2)" />
                <BallStick k={it.key} x={pos.x + pos.w / 2} y={pos.y + (narrow ? 70 : 100)} unit={narrow ? 30 : 38} yaw={0.4 + f.t * 0.35 + i} pitch={0.35} scale={0.8} />
                <T x={pos.x + pos.w / 2} y={pos.y + pos.h - (narrow ? 50 : 62)} size={narrow ? 17 : 20} weight={800}>
                  {`{${it.f}}`}
                </T>
                <T x={pos.x + pos.w / 2} y={pos.y + pos.h - (narrow ? 26 : 34)} size={14} weight={700} color="var(--ink2)">
                  {it.name}
                </T>
                <FcBadge x={pos.x + pos.w - 22} y={pos.y + 22} v={it.charge} />
              </g>
            );
          })}
        </g>
      </Fo>
    </g>
  );
}

function OxidationCheck() {
  const items = [
    { f: 'H₂O', o: -2, why: 'Each H is +1; the molecule is neutral, so O = −2.' },
    { f: 'H₂O₂', o: -1, why: 'Two H at +1 = +2; two O share −2 → each O is −1.' },
    { f: 'O₂²⁻', o: -1, why: 'The −2 charge is shared by two oxygens → −1 each.' },
    { f: 'O₂', o: 0, why: 'An element on its own has oxidation number 0.' },
  ];
  const [k, setK] = useState(0);
  const [ans, setAns] = useState<number | null>(null);
  const it = items[k]!;
  return (
    <div className="widget">
      <h3>Oxidation number of O</h3>
      <p className="small muted">Added by this app to practise the peroxide point.</p>
      <p className="result">{it.f}: each O is…</p>
      <div className="seg" role="radiogroup" aria-label="Oxidation number">
        {[-2, -1, 0].map((v) => (
          <button key={v} type="button" role="radio" aria-checked={ans === v} onClick={() => setAns(v)}>
            {v === 0 ? '0' : `−${-v}`}
          </button>
        ))}
      </div>
      <p aria-live="polite">{ans === null ? '' : ans === it.o ? `Correct. ${it.why}` : `Not quite. ${it.why}`}</p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setK((v) => (v + 1) % items.length);
          setAns(null);
        }}
      >
        Next
      </button>
    </div>
  );
}

export const finalIons: SceneDef = {
  id: 'final-ions',
  title: 'Nitrate, sulfate, phosphate, peroxide',
  steps: FI_STEPS,
  how: 'Left (top on phones): the ion turning in 3D. Right (below): its Lewis structure with formal charges circled; brackets hold the whole ion’s charge.',
  repr: 'Each oxyanion is shown in one resonance/drawing form; the real bonds are equivalent. Sticks in 3D show connections, not bond orders. Ideal VSEPR geometry.',
  view: (n) => (n ? { w: 380, h: 500 } : { w: 760, h: 410 }),
  Draw: FinalIons,
  Extra: OxidationCheck,
  mol3d: { keys: ['nitrate', 'sulfate', 'phosphate', 'peroxide', 'hydrogen_peroxide'], caption: 'Nitrate (trigonal planar), sulfate and phosphate (tetrahedral), peroxide and hydrogen peroxide.' },
  source: 'lecture',
};

