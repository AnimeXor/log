import { useMemo, useState } from 'react';
import { arcPt, easeInOut, lerp } from '../anim/easing';
import { elementColor } from '../science/elements';
import { Atom, CurvedArrow, Pill, T } from './svg';
import { fade, Fo, Lbl, Mark, PanelTitle, useArrows, type SceneDef, type SceneProps } from './kit';
import { projectMolecule } from './project';

/* ═════════════════════════════════════════════════════════════════════════
   Glucose: one geometric model used for the Fischer projection, the 90°
   turn, the C5 rotation, the curl into a ring and the Haworth projection.
   Coordinates are unscaled (bond ≈ 50 units); y grows downward.
   ═════════════════════════════════════════════════════════════════════════ */

type NodeId = 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6' | 'o1' | 'h1' | 'o2' | 'h2' | 'o3' | 'h3' | 'o4' | 'h4' | 'o5' | 'h5' | 'ho5';
type Pt = { x: number; y: number };
const P = (x: number, y: number): Pt => ({ x, y });
const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
const lp = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const bez = (a: Pt, c: Pt, b: Pt, t: number): Pt => {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
};

/** D-glucose, Fischer projection: C2 –OH right, C3 left, C4 right, C5 right. */
const FISCHER: Record<NodeId, Pt> = {
  c1: P(0, -125),
  h1: P(-40, -125),
  o1: P(40, -125),
  c2: P(0, -75),
  o2: P(44, -75),
  h2: P(-40, -75),
  c3: P(0, -25),
  o3: P(-44, -25),
  h3: P(40, -25),
  c4: P(0, 25),
  o4: P(44, 25),
  h4: P(-40, 25),
  c5: P(0, 75),
  o5: P(44, 75),
  ho5: P(57, 75),
  h5: P(-40, 75),
  c6: P(0, 128),
};

/** rotate clockwise on screen by angle a (radians) */
const rot = (p: Pt, a: number): Pt => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });

export interface GParams {
  /** Fischer → horizontal chain (90° clockwise) */
  rot: number;
  /** C5 turn about the C4–C5 bond */
  c5: number;
  /** chain curls into a ring */
  curl: number;
  /** circle flattens into the Haworth perspective */
  flat: number;
  /** O5–C1 bond formed */
  close: number;
  /** C1 substituents: 0 = flat carbonyl, 1 = tetrahedral (ring) */
  sp3: number;
  /** carbonyl orientation: 0 = O up-right, 1 = O down-right (rotation about C1–C2) */
  face: number;
  /** +1 = β (C1–OH up), −1 = α (down) */
  anomer: 1 | -1;
  /** the transferring proton: 0 on O5, 1 on O1 */
  proton: number;
  /** show O5⁺ / O1⁻ formal charges */
  charges: number;
  /** bold the front edge of the Haworth ring */
  front: number;
  /** lone pairs on O5 */
  lone: number;
}

export const G_FISCHER: GParams = { rot: 0, c5: 0, curl: 0, flat: 0, close: 0, sp3: 0, face: 0, anomer: 1, proton: 0, charges: 0, front: 0, lone: 0 };
export const G_BETA: GParams = { rot: 1, c5: 1, curl: 1, flat: 1, close: 1, sp3: 1, face: 0, anomer: 1, proton: 1, charges: 0, front: 1, lone: 0 };
export const G_ALPHA: GParams = { ...G_BETA, anomer: -1, face: 1 };

const HAWORTH_A = 96;
const HAWORTH_B = 43.9;
const RING: { id: NodeId; k: number; ang: number }[] = [
  { id: 'o5', k: 0, ang: 60 },
  { id: 'c5', k: 1, ang: 120 },
  { id: 'c4', k: 2, ang: 180 },
  { id: 'c3', k: 3, ang: 240 },
  { id: 'c2', k: 4, ang: 300 },
  { id: 'c1', k: 5, ang: 0 },
];
/** substituent offsets: [horizontal-chain offset, Haworth offset] */
const SUBS: { id: NodeId; on: NodeId; r: Pt; h: Pt }[] = [
  { id: 'o2', on: 'c2', r: P(0, 44), h: P(0, 44) },
  { id: 'h2', on: 'c2', r: P(0, -40), h: P(0, -22) },
  { id: 'o3', on: 'c3', r: P(0, -44), h: P(0, -22) },
  { id: 'h3', on: 'c3', r: P(0, 40), h: P(0, 44) },
  { id: 'o4', on: 'c4', r: P(0, 44), h: P(0, 44) },
  { id: 'h4', on: 'c4', r: P(0, -40), h: P(0, -44) },
  { id: 'c6', on: 'c5', r: P(0, -48), h: P(0, -46) },
  { id: 'h5', on: 'c5', r: P(0, 40), h: P(0, 22) },
];

export function glucosePositions(g: GParams): Record<NodeId, Pt> {
  const out = {} as Record<NodeId, Pt>;
  const a = (Math.PI / 2) * easeInOut(g.rot);
  (Object.keys(FISCHER) as NodeId[]).forEach((id) => (out[id] = rot(FISCHER[id], a)));
  if (g.c5 > 0 || g.curl > 0) {
    // horizontal chain (R pose) with the C5 turnstile
    const R = (id: NodeId) => rot(FISCHER[id], Math.PI / 2);
    (Object.keys(FISCHER) as NodeId[]).forEach((id) => (out[id] = R(id)));
    const t = easeInOut(g.c5);
    const c5 = R('c5');
    out.c6 = bez(R('c6'), add(c5, P(-42, -42)), add(c5, P(0, -48)), t);
    out.h5 = bez(R('h5'), add(c5, P(22, 0)), add(c5, P(0, 40)), t);
    out.o5 = bez(R('o5'), add(c5, P(-42, 42)), add(c5, P(-50, 0)), t);
    out.ho5 = add(out.o5, lp(P(0, 13), P(-13, 0), t));
  }
  if (g.curl > 0) {
    const cp = easeInOut(g.curl);
    const fl = easeInOut(g.flat);
    const k2 = (2 * Math.PI) / 300;
    const Rr = cp > 1e-4 ? 1 / (k2 * cp) : 0;
    const center = lp(P(50, -(cp > 1e-4 ? Rr : 0)), P(0, 0), fl);
    RING.forEach(({ id, k, ang }) => {
      const s = (k - 3.5) * 50;
      let pc: Pt;
      if (cp <= 1e-4) pc = P(50 + s, 0);
      else {
        const phi = s * k2 * cp;
        pc = P(50 + Rr * Math.sin(phi), -Rr + Rr * Math.cos(phi));
      }
      if (fl > 0) {
        const am = (ang * Math.PI) / 180;
        const r0 = 300 / (2 * Math.PI);
        const pa = P(center.x + lerp(r0, HAWORTH_A, fl) * Math.cos(am), center.y - lerp(r0, HAWORTH_B, fl) * Math.sin(am));
        pc = lp(pc, pa, fl);
      }
      out[id] = pc;
    });
    SUBS.forEach(({ id, on, r, h }) => (out[id] = add(out[on], lp(r, h, fl))));
    // O5 sits slightly out of the ring until the bond forms
    out.o5 = add(out.o5, P(-9 * fl * (1 - g.close), -8 * fl * (1 - g.close)));
  }
  // C1 substituents
  if (g.curl > 0) {
    const cp = easeInOut(g.curl);
    const c1 = out.c1;
    const f = easeInOut(g.face);
    const oC = P(30 + 18 * Math.sin(Math.PI * f), lerp(-26, 26, f));
    const hC = P(30 + 5 * Math.sin(Math.PI * f), lerp(26, -26, f));
    let o1 = oC;
    let h1 = hC;
    if (cp < 1) {
      // during the curl the aldehyde turns about C1–C2 so its O faces up
      o1 = add(lp(P(0, 40), oC, cp), P(20 * Math.sin(Math.PI * cp), 0));
      h1 = add(lp(P(0, -40), hC, cp), P(6 * Math.sin(Math.PI * cp), 0));
    }
    const s = easeInOut(g.sp3);
    if (s > 0) {
      o1 = lp(o1, P(0, -44 * g.anomer), s);
      h1 = lp(h1, P(0, 44 * g.anomer), s);
    }
    out.o1 = add(c1, o1);
    out.h1 = add(c1, h1);
    // the proton: on O5 (above it) → on O1 (to its right)
    const pr = easeInOut(g.proton);
    const onO5 = add(out.o5, lp(P(-13, 0), P(0, -18), easeInOut(g.flat)));
    const onO1 = add(out.o1, P(11, 0));
    out.ho5 = pr <= 0 ? onO5 : pr >= 1 ? onO1 : arcPt(onO5, onO1, pr, -30);
  }
  return out;
}

const trim = (a: Pt, b: Pt, ra: number, rb: number) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  return { x1: a.x + (dx / L) * ra, y1: a.y + (dy / L) * ra, x2: b.x - (dx / L) * rb, y2: b.y - (dy / L) * rb };
};

/** electron-pushing arrows: [drawn fraction, opacity] */
type Arrows = { attack?: [number, number]; pi?: [number, number]; proton?: [number, number] };

export function GlucoseDrawing({ g, cx, cy, s, font = 15, highlight = [], numbers = true, arrows }: { g: GParams; cx: number; cy: number; s: number; font?: number; highlight?: NodeId[]; numbers?: boolean; arrows?: Arrows }) {
  const pos = glucosePositions(g);
  const S = (id: NodeId) => ({ x: cx + pos[id].x * s, y: cy + pos[id].y * s });
  const nodeR = font * 0.62;
  const lw = Math.max(2, font * 0.15);
  const ink = 'var(--ink)';
  const line = (a: NodeId, b: NodeId, ra: number, rb: number, op = 1, width = lw, key?: string) => {
    if (op <= 0.01) return null;
    const t = trim(S(a), S(b), ra, rb);
    return <line key={key ?? `${a}-${b}`} {...t} stroke={ink} strokeWidth={width} strokeLinecap="round" opacity={op} />;
  };
  const front = easeInOut(g.front);
  const carbonyl = 1 - easeInOut(g.sp3);
  const lab = font * 0.62;
  const labelR = { O: font * 0.55, H: font * 0.45, OH: font * 0.6 };
  // substituent label text with the bonded atom first (OH vs HO)
  const ohText = (o: NodeId, c: NodeId) => (pos[o].x < pos[c].x - 8 ? 'HO' : 'OH');
  const ohX = (o: NodeId, c: NodeId) => {
    const p = S(o);
    return ohText(o, c) === 'OH' ? { x: p.x - lab * 0.48, anchor: 'start' as const } : { x: p.x + lab * 0.48, anchor: 'end' as const };
  };
  const c6Left = pos.c6.x < pos.c5.x - 20;
  const c6Down = pos.c6.y > pos.c5.y + 20;
  const hl = (id: NodeId) => highlight.includes(id);
  const charge = easeInOut(g.charges);
  /** once the proton has settled on O1, draw "OH" as one label */
  const merged = g.proton >= 0.999 && g.curl > 0;
  return (
    <g>
      {/* backbone */}
      {line('c1', 'c2', nodeR, nodeR, 1, lerp(lw, lw * 2.6, front))}
      {line('c2', 'c3', nodeR, nodeR, 1, lerp(lw, lw * 3.4, front))}
      {line('c3', 'c4', nodeR, nodeR, 1, lerp(lw, lw * 2.6, front))}
      {line('c4', 'c5', nodeR, nodeR)}
      {line('c5', 'c6', nodeR, c6Left || c6Down ? font * 0.75 : font * 0.62)}
      {line('c5', 'o5', nodeR, labelR.O)}
      {line('o5', 'c1', labelR.O, nodeR, easeInOut(g.close), lw, 'ring')}
      {/* substituents */}
      {line('c1', 'h1', nodeR, labelR.H)}
      {line('c1', 'o1', nodeR, labelR.O)}
      {carbonyl > 0.02
        ? (() => {
            const a = S('c1');
            const b = S('o1');
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const L = Math.hypot(dx, dy) || 1;
            const nx = (-dy / L) * 4.5;
            const ny = (dx / L) * 4.5;
            const t = trim(a, b, nodeR + 2, labelR.O + 2);
            return <line x1={t.x1 + nx} y1={t.y1 + ny} x2={t.x2 + nx} y2={t.y2 + ny} stroke={ink} strokeWidth={lw} strokeLinecap="round" opacity={carbonyl} />;
          })()
        : null}
      {(['o2', 'o3', 'o4'] as NodeId[]).map((o) => line(SUBS.find((x) => x.id === o)!.on, o, nodeR, labelR.OH))}
      {(['h2', 'h3', 'h4', 'h5'] as NodeId[]).map((h) => line(SUBS.find((x) => x.id === h)?.on ?? (`c${h[1]}` as NodeId), h, nodeR, labelR.H))}
      {/* labels */}
      {(['o2', 'o3', 'o4'] as NodeId[]).map((o) => {
        const c = SUBS.find((x) => x.id === o)!.on;
        const lx = ohX(o, c);
        return (
          <T key={o} x={lx.x} y={S(o).y} size={font} weight={700} color={hl(o) ? 'var(--accent)' : elementColor('O')} anchor={lx.anchor}>
            {ohText(o, c)}
          </T>
        );
      })}
      {(['h1', 'h2', 'h3', 'h4', 'h5'] as NodeId[]).map((h) => (
        <T key={h} x={S(h).x} y={S(h).y} size={font * 0.92} weight={600} color={hl(h) ? 'var(--accent)' : 'var(--ink2)'}>
          H
        </T>
      ))}
      <T x={merged ? S('o1').x - lab * 0.48 : S('o1').x} y={S('o1').y} size={font} weight={700} color={hl('o1') ? 'var(--accent)' : elementColor('O')} anchor={merged ? 'start' : 'middle'}>
        {merged ? 'OH' : 'O'}
      </T>
      <T x={S('o5').x} y={S('o5').y} size={font} weight={700} color={hl('o5') ? 'var(--accent)' : elementColor('O')}>
        O
      </T>
      {merged ? null : (
        <T x={S('ho5').x} y={S('ho5').y} size={font * 0.92} weight={700} color={g.proton > 0 && g.proton < 1 ? 'var(--q-eq)' : elementColor('O')}>
          H
        </T>
      )}
      {/* charges */}
      {charge > 0.02 ? (
        <g opacity={charge}>
          <T x={S('o5').x + font * 0.7} y={S('o5').y - font * 0.65} size={font * 0.85} weight={800} color="var(--q-eq)">
            +
          </T>
          <T x={S('o1').x - font * 0.75} y={S('o1').y - font * 0.6} size={font * 0.9} weight={800} color="var(--q-volume)">
            −
          </T>
        </g>
      ) : null}
      {/* lone pairs on O5 */}
      {g.lone > 0.02
        ? (() => {
            const o = S('o5');
            const c = S('c1');
            const ang = Math.atan2(c.y - o.y, c.x - o.x);
            const d = font * 0.8;
            return (
              <g opacity={g.lone}>
                {[-0.55, 0.55].map((da, i) => {
                  const a = ang + da;
                  const px = o.x + Math.cos(a) * d;
                  const py = o.y + Math.sin(a) * d;
                  const tx = -Math.sin(a) * 2.6;
                  const ty = Math.cos(a) * 2.6;
                  return (
                    <g key={i}>
                      <circle cx={px + tx} cy={py + ty} r={1.9} fill={ink} />
                      <circle cx={px - tx} cy={py - ty} r={1.9} fill={ink} />
                    </g>
                  );
                })}
              </g>
            );
          })()
        : null}
      {/* C6 */}
      <T x={S('c6').x + (c6Left ? font * 0.6 : 0)} y={S('c6').y} size={font} weight={700} color={hl('c6') ? 'var(--accent)' : 'var(--ink)'} anchor={c6Left ? 'end' : 'middle'}>
        {c6Left ? '{HOH2C}' : '{CH2OH}'}
      </T>
      {/* carbon nodes */}
      {(['c1', 'c2', 'c3', 'c4', 'c5'] as NodeId[]).map((c) => (
        <g key={c}>
          <circle cx={S(c).x} cy={S(c).y} r={nodeR} fill={hl(c) ? 'var(--accent)' : 'var(--panel)'} stroke={hl(c) ? 'var(--accent)' : 'var(--ink)'} strokeWidth={1.6} />
          {numbers ? (
            <text x={S(c).x} y={S(c).y + 0.5} fontSize={font * 0.72} fontWeight={800} fill={hl(c) ? '#fff' : 'var(--ink)'} textAnchor="middle" dominantBaseline="central">
              {c[1]}
            </text>
          ) : null}
        </g>
      ))}
      {/* electron-pushing arrows */}
      {arrows?.attack ? <CurvedArrow from={add(S('o5'), P(font * 0.5, font * 0.45))} to={add(S('c1'), P(-nodeR * 0.6, -nodeR * 0.8))} bend={-22} progress={arrows.attack[0]} opacity={arrows.attack[1]} color="var(--accent)" size={9} /> : null}
      {arrows?.pi
        ? (() => {
            const a = S('c1');
            const b = S('o1');
            const m = P((a.x + b.x) / 2, (a.y + b.y) / 2);
            return <CurvedArrow from={m} to={add(b, P(font * 0.55, -font * 0.15))} bend={-14} progress={arrows.pi[0]} opacity={arrows.pi[1]} color="var(--accent)" size={9} />;
          })()
        : null}
      {arrows?.proton
        ? (() => {
            const a = S('ho5');
            const b = S('o1');
            return <CurvedArrow from={add(a, P(0, -font * 0.6))} to={add(b, P(0, -font * 0.7))} bend={-26} progress={arrows.proton[0]} opacity={arrows.proton[1]} color="var(--q-eq)" size={9} />;
          })()
        : null}
    </g>
  );
}

/* ═════════ Glucose ring (Part 14, scene 2) ═════════ */

const GR_STEPS = [
  { id: 'fischer', dur: 5, tech: 'Open-chain **D-glucose** in a **Fischer projection**: carbon 1 (the aldehyde, H–C=O) on top, carbon 6 (CH₂OH) at the bottom. The –OH groups sit right, left, right, right on C2–C5.', simple: 'This is glucose as a straight chain. Carbon 1 is at the top; the OH groups go right, left, right, right.', focus: ['mol'] },
  { id: 'rotate', dur: 4.5, tech: 'Turn the chain 90° clockwise. Groups that were on the **right** now point **down**; groups on the left point up.', simple: 'Tip the chain on its side: right becomes down, left becomes up.', focus: ['mol'] },
  { id: 'c5', dur: 4.5, tech: 'Rotate carbon 5 about the C4–C5 bond so its –OH points along the chain toward C1. CH₂OH (C6) now points up and the C5 hydrogen down.', simple: 'Twist carbon 5 so its oxygen points toward carbon 1.', focus: ['mol'] },
  { id: 'curl', dur: 5, tech: 'The chain curls until the C5 oxygen sits next to C1, then we tilt the view into a **Haworth projection** — a flat ring seen at an angle.', simple: 'The chain curls up so the oxygen on carbon 5 reaches carbon 1.', focus: ['mol'] },
  { id: 'attack', dur: 5.5, tech: 'A lone pair on the C5 oxygen attacks the electron-poor aldehyde carbon (C1); the C=O π electrons move onto O. The new O5–C1 bond closes the six-membered ring.', simple: 'The oxygen’s spare electrons grab carbon 1, and the ring snaps shut.', focus: ['mol'] },
  { id: 'proton', dur: 4.5, tech: 'A proton moves from the now-positive ring oxygen to the negative O on C1 (in water this goes through solvent molecules). The charges cancel: C1 now has –OH.', simple: 'A hydrogen hops over so nothing is left charged. Carbon 1 now has an OH.', focus: ['mol'] },
  { id: 'haworth', dur: 5.5, tech: 'Result: **β-D-glucopyranose**. C1 carries –OH and –OR (the ring O) on one carbon: a cyclic **hemiacetal**. Opening the ring reverses these steps.', simple: 'The finished ring. Carbon 1 now has two oxygens attached — that makes it a hemiacetal.', focus: ['mol', 'notes'] },
];

function glucoseRingParams(f: SceneProps['f']): { g: GParams; arrows: Arrows } {
  const p = (id: string) => f.pid(id);
  const pa = p('attack');
  const pp = p('proton');
  const g: GParams = {
    rot: p('rotate'),
    c5: p('c5'),
    curl: fade(p('curl'), 0, 0.6),
    flat: fade(p('curl'), 0.55, 1),
    close: fade(pa, 0.45, 0.7),
    sp3: fade(pa, 0.5, 0.9),
    face: 0,
    anomer: 1,
    proton: fade(pp, 0.3, 0.8),
    charges: fade(pa, 0.6, 0.8) * (1 - fade(pp, 0.75, 0.9)),
    front: p('haworth') > 0 ? fade(p('haworth'), 0, 0.4) : 0,
    lone: fade(pa, 0, 0.12) * (1 - fade(pa, 0.6, 0.75)),
  };
  return { g, arrows: { attack: [fade(pa, 0.1, 0.42), 1 - fade(pa, 0.8, 0.95)], pi: [fade(pa, 0.25, 0.5), 1 - fade(pa, 0.8, 0.95)], proton: [fade(pp, 0.05, 0.3), 1 - fade(pp, 0.8, 0.95)] } };
}

function GlucoseRing({ f, narrow }: SceneProps) {
  const { g, arrows } = glucoseRingParams(f);
  const showArrows = useArrows();
  const W = narrow ? 380 : 760;
  const cx = narrow ? 196 : 380;
  const cy = narrow ? 226 : 222;
  const s = narrow ? 1.0 : 1.35;
  const font = narrow ? 14 : 16;
  const pf = f.pid('fischer');
  const pr = f.pid('rotate');
  const pc5 = f.pid('c5');
  const ph = f.pid('haworth');
  const pos = glucosePositions(g);
  const at = (id: NodeId) => ({ x: cx + pos[id].x * s, y: cy + pos[id].y * s });
  const noteY = narrow ? 432 : 438;
  return (
    <g>
      <Fo id="mol">
        <GlucoseDrawing g={g} cx={cx} cy={cy} s={s} font={font} highlight={pf > 0.5 && pr === 0 ? ['o5'] : ph > 0.3 ? ['c1'] : []} arrows={showArrows ? arrows : undefined} />
        <g opacity={fade(pf, 0.45, 0.7) * (1 - fade(pr, 0, 0.2))}>
          <Lbl id="gr-d" x={narrow ? W / 2 : at('o5').x + 28} y={narrow ? noteY : at('o5').y} anchor={narrow ? 'middle' : 'start'} text="C5 –OH on the right → D-sugar" size={13} color="var(--accent)" weight={700} />
          <Lbl id="gr-c1" level="x" x={at('o1').x + 20} y={at('c1').y} anchor="start" text="C1: aldehyde" size={12} color="var(--ink2)" />
        </g>
        <g opacity={fade(pr, 0.6, 0.9) * (1 - fade(pc5, 0, 0.2))}>
          <Lbl id="gr-rd" x={W / 2} y={noteY} text="right → down · left → up" size={14} color="var(--brand)" weight={700} />
        </g>
        <g opacity={fade(pc5, 0.1, 0.4) * (1 - fade(f.pid('curl'), 0, 0.2))}>
          <Lbl id="gr-c5" x={W / 2} y={noteY} text="turn C5 about the C4–C5 bond" size={14} color="var(--brand)" weight={700} />
        </g>
        <g opacity={fade(f.pid('attack'), 0.05, 0.25) * (1 - fade(f.pid('attack'), 0.85, 1))}>
          <Lbl id="gr-att" x={W / 2} y={noteY} text="O5 lone pair → C1 · C=O π electrons → O" size={14} color="var(--accent)" weight={700} />
        </g>
        <g opacity={fade(f.pid('proton'), 0.05, 0.2) * (1 - fade(f.pid('proton'), 0.85, 1))}>
          <Lbl id="gr-pt" x={W / 2} y={noteY} text="proton transfer (through water; simplified)" size={14} color="var(--q-eq)" weight={700} />
        </g>
      </Fo>
      <Fo id="notes">
        <g opacity={fade(ph, 0.3, 0.6)}>
          <Lbl id="gr-ano" x={narrow ? W / 2 : at('c1').x + 30} y={narrow ? noteY - 28 : at('c1').y + 6} anchor={narrow ? 'middle' : 'start'} text="C1: anomeric carbon" size={13} color="var(--accent)" weight={800} bg />
          <Lbl id="gr-hemi" x={W / 2} y={noteY} text="–OH and –OR on one carbon = hemiacetal" size={14} color="var(--ink)" weight={700} />
          <Lbl id="gr-name" x={W / 2} y={narrow ? 36 : 40} text="β-D-glucopyranose (Haworth projection)" size={15} color="var(--ink2)" weight={800} />
        </g>
        <g opacity={fade(pf, 0, 0.3) * (1 - fade(pr, 0, 0.2))}>
          <Lbl id="gr-fname" level="x" x={W / 2} y={narrow ? 36 : 40} text="D-glucose (Fischer projection)" size={15} color="var(--ink2)" weight={800} />
        </g>
      </Fo>
    </g>
  );
}

export const glucoseRing: SceneDef = {
  id: 'glucose-ring',
  title: 'Glucose closes its ring: Fischer → Haworth',
  steps: GR_STEPS,
  how: 'Carbons are numbered circles (1–5) and CH₂OH is carbon 6. In the Fischer projection, horizontal bonds point toward you and vertical bonds away. The Haworth projection is a flat ring seen at an angle: the thick edge is closest to you; groups point up or down from the ring.',
  repr: 'Bond lengths and angles are schematic. The chain does not literally lie flat while curling; the animation shows which atoms end up where. Proton transfers in water go through solvent molecules — shown here as one hop. The other ring form (α) comes from attack on C1’s other face (next part).',
  view: (n) => (n ? { w: 380, h: 452 } : { w: 760, h: 460 }),
  Draw: GlucoseRing,
  mol3d: { keys: ['glucose_open', 'glucose_beta'], caption: 'Open-chain glucose and β-D-glucopyranose (chair) from RDKit coordinates.' },
  source: 'mixed',
  sourceNote: 'Ring closure by the C5 oxygen at C1 is the scientific clarification of the lecture’s captions (which mention an “aldol”). The step-by-step drawing is by this app.',
};

/* ═════════ Anomers (Part 15) ═════════ */

const AN_STEPS = [
  { id: 'beta', dur: 5, tech: 'In **β-D-glucose** the C1 –OH points **up**, on the same side as CH₂OH (C6): **cis**. C1 is the **anomeric carbon** — it has two oxygen neighbours.', simple: 'Beta: the OH on carbon 1 points up, the same way as the CH₂OH group.', focus: ['mol'] },
  { id: 'open', dur: 5, tech: 'In water the ring keeps opening: the O5–C1 bond breaks and C1 becomes a flat C=O again (a small amount of open-chain glucose).', simple: 'The ring pops open for a moment and carbon 1 goes flat.', focus: ['mol'] },
  { id: 'flip', dur: 4.5, tech: 'C1 is trigonal planar, so the C5 oxygen can approach either face. Rotation about the C1–C2 bond turns the other face toward O5.', simple: 'Carbon 1 is flat, so the oxygen can come at it from the other side.', focus: ['mol'] },
  { id: 'alpha', dur: 5, tech: 'Closing from the other face gives **α-D-glucose**: the C1 –OH points **down**, opposite to CH₂OH: **trans**. Only C1 changed.', simple: 'Alpha: the OH on carbon 1 now points down, opposite to CH₂OH.', focus: ['mol'] },
  { id: 'eq', dur: 5.5, tech: 'Anomers interconvert through the open chain. At equilibrium in water: about **36% α, 64% β, well under 1% open chain** (values added by this app).', simple: 'In water you get a mixture: about one-third alpha, two-thirds beta, almost no open chain.', focus: ['eq'] },
];

function anomerParams(f: SceneProps['f']): GParams {
  const po = f.pid('open');
  const pfl = f.pid('flip');
  const pa = f.pid('alpha');
  const reopen = fade(po, 0.1, 0.8);
  if (pa > 0) {
    return { ...G_BETA, anomer: -1, face: 1, close: fade(pa, 0.15, 0.45), sp3: fade(pa, 0.2, 0.6), proton: fade(pa, 0.55, 0.9), charges: fade(pa, 0.35, 0.5) * (1 - fade(pa, 0.85, 0.95)), front: 1 };
  }
  if (po > 0 || pfl > 0) {
    return { ...G_BETA, close: 1 - fade(reopen, 0.35, 0.65), sp3: 1 - fade(reopen, 0.4, 0.9), proton: 1 - fade(reopen, 0, 0.35), charges: fade(reopen, 0.2, 0.35) * (1 - fade(reopen, 0.6, 0.75)), face: fade(pfl, 0.1, 0.9), front: 1 };
  }
  return { ...G_BETA };
}

function Anomers({ f, narrow }: SceneProps) {
  const g = anomerParams(f);
  const W = narrow ? 380 : 760;
  const s = narrow ? 1.05 : 1.3;
  const font = narrow ? 14 : 16;
  const cx = narrow ? 194 : 270;
  const cy = narrow ? 160 : 210;
  const pos = glucosePositions(g);
  const at = (id: NodeId) => ({ x: cx + pos[id].x * s, y: cy + pos[id].y * s });
  const pb = f.pid('beta');
  const pa = f.pid('alpha');
  const pe = f.pid('eq');
  const po = f.pid('open');
  const isAlpha = pa > 0.6;
  const isBeta = pa === 0 && po === 0 && f.pid('flip') === 0;
  const tag = isAlpha ? 'α' : isBeta ? 'β' : 'open chain';
  const bars = [
    { k: 'α', v: 36, color: 'var(--q-volume)' },
    { k: 'β', v: 64, color: 'var(--q-moles)' },
    { k: 'open', v: 0.25, color: 'var(--accent)' },
  ];
  const bx = narrow ? 40 : 556;
  const by = narrow ? 372 : 150;
  const bw = narrow ? 220 : 100;
  return (
    <g>
      <Fo id="mol">
        <GlucoseDrawing g={g} cx={cx} cy={cy} s={s} font={font} highlight={['c1', ...(isAlpha || isBeta ? (['o1', 'c6'] as NodeId[]) : [])]} numbers />
        <T x={cx} y={narrow ? 30 : 40} size={16} weight={800} color={isAlpha ? 'var(--q-volume)' : isBeta ? 'var(--q-moles)' : 'var(--accent)'}>
          {tag === 'open chain' ? 'ring opens: C1 is flat (C=O)' : `${tag}-D-glucopyranose`}
        </T>
        <g opacity={fade(pb, 0.35, 0.6) * (1 - fade(po, 0, 0.15))}>
          {narrow ? (
            <Lbl id="an-cis" x={W / 2} y={300} text="C1–OH and CH₂OH both up → cis = β" size={13} color="var(--q-moles)" weight={800} />
          ) : (
            <>
              <Lbl id="an-cis" x={at('c1').x + 26} y={at('o1').y - 2} anchor="start" text="C1–OH up" size={13} color="var(--q-moles)" weight={800} />
              <Lbl id="an-cis2" x={at('c6').x + 44} y={at('c6').y} anchor="start" text="CH₂OH up → same side (cis) = β" size={13} color="var(--q-moles)" weight={800} />
            </>
          )}
        </g>
        <g opacity={fade(pa, 0.8, 1)}>
          {narrow ? (
            <Lbl id="an-trans" x={W / 2} y={300} text="C1–OH down, CH₂OH up → trans = α" size={13} color="var(--q-volume)" weight={800} />
          ) : (
            <>
              <Lbl id="an-trans" x={at('c1').x + 26} y={at('o1').y + 2} anchor="start" text="C1–OH down" size={13} color="var(--q-volume)" weight={800} />
              <Lbl id="an-trans2" x={at('c6').x + 44} y={at('c6').y} anchor="start" text="CH₂OH up → opposite (trans) = α" size={13} color="var(--q-volume)" weight={800} />
            </>
          )}
        </g>
        <g opacity={fade(f.pid('flip'), 0.1, 0.4) * (1 - fade(pa, 0, 0.2))}>
          <Lbl id="an-face" x={W / 2 - (narrow ? 0 : 80)} y={narrow ? 326 : 410} text="rotate about C1–C2: the other face of C1 meets O5" size={13} color="var(--accent)" weight={700} />
        </g>
      </Fo>
      <Fo id="eq">
        <g opacity={fade(pe, 0, 0.3)}>
          <PanelTitle x={bx} y={by - 34} text="Equilibrium in water*" />
          {bars.map((b, i) => {
            const y = by + i * 46;
            const grow = easeInOut(fade(pe, 0.15 + i * 0.12, 0.55 + i * 0.12));
            const w = Math.max(3, (bw * b.v) / 64) * grow;
            return (
              <g key={b.k}>
                <T x={bx} y={y} size={14} weight={800} anchor="start" color={b.color}>
                  {b.k}
                </T>
                <rect x={bx + 46} y={y - 11} width={w} height={22} rx={5} fill={b.color} opacity={0.85} />
                <T x={bx + 52 + w} y={y} size={13} weight={700} anchor="start">
                  {b.k === 'open' ? '< 1%' : `≈ ${b.v}%`}
                </T>
              </g>
            );
          })}
          <T x={bx} y={by + 134} size={12} anchor="start" color="var(--ink3)">
            α ⇄ open chain ⇄ β
          </T>
          <T x={bx} y={by + 154} size={11} anchor="start" color="var(--ink3)">
            * approximate; added by this app
          </T>
        </g>
      </Fo>
    </g>
  );
}

function AnomerWhatIf() {
  const [an, setAn] = useState<1 | -1>(1);
  return (
    <div className="widget">
      <h3>Compare: α vs β</h3>
      <div className="seg" role="radiogroup" aria-label="Anomer">
        <button type="button" role="radio" aria-checked={an === -1} onClick={() => setAn(-1)}>
          α (C1–OH down)
        </button>
        <button type="button" role="radio" aria-checked={an === 1} onClick={() => setAn(1)}>
          β (C1–OH up)
        </button>
      </div>
      <svg viewBox="0 0 360 230" className="widget-svg" role="img" aria-label={an === 1 ? 'Haworth projection of beta-D-glucose: C1 OH up, same side as CH2OH' : 'Haworth projection of alpha-D-glucose: C1 OH down, opposite CH2OH'}>
        <GlucoseDrawing g={an === 1 ? G_BETA : G_ALPHA} cx={176} cy={118} s={1.05} font={14} highlight={['c1', 'o1', 'c6']} />
      </svg>
      <p className="small">
        Everything except carbon 1 is identical. {an === 1 ? 'β: the C1 –OH is on the same side as CH₂OH (cis). In the 3D chair every –OH is equatorial.' : 'α: the C1 –OH is on the opposite side from CH₂OH (trans). In the 3D chair the C1 –OH is axial.'}
      </p>
    </div>
  );
}

export const anomers: SceneDef = {
  id: 'anomers',
  title: 'α and β: the anomeric carbon flips',
  steps: AN_STEPS,
  how: 'Haworth projection: the ring is seen at an angle with its front edge thick. Compare the C1 –OH (right) with CH₂OH (carbon 6, top left): same side = β, opposite sides = α.',
  repr: 'Schematic 2D drawing; the real ring is a chair (open the 3D view). Equilibrium percentages are approximate literature values added by this app, not from the lecture.',
  view: (n) => (n ? { w: 380, h: 560 } : { w: 760, h: 440 }),
  Draw: Anomers,
  Extra: AnomerWhatIf,
  mol3d: { keys: ['glucose_alpha', 'glucose_beta'], caption: 'α- and β-D-glucopyranose chairs (RDKit). In β every –OH is equatorial; in α the C1 –OH is axial.' },
  source: 'mixed',
  sourceNote: 'The α/β definitions and the anomeric carbon are from the lecture; the ring-opening animation and equilibrium values are added by this app.',
};

/* ═════════ Two scales (Part 14, scene 1) ═════════ */

const TS_STEPS = [
  { id: 'molecule', dur: 4, tech: 'One glucose molecule, {C6H12O6} (3D shape from computed coordinates).', simple: 'Here is one glucose molecule.', focus: ['mol'] },
  { id: 'count', dur: 7, tech: '**Molecular view:** subscripts count atoms in one molecule — 6 C, **12 H**, 6 O.', simple: 'Count the atoms: 6 carbons, 12 hydrogens, 6 oxygens.', focus: ['mol', 'table'] },
  { id: 'scale', dur: 5.5, tech: '**Molar view:** multiply every count by 6.022 × 10²³. One mole of glucose contains **6 mol C atoms, 12 mol H atoms and 6 mol O atoms**.', simple: 'Now take a mole of glucose molecules: 6 moles of carbon atoms, 12 of hydrogen, 6 of oxygen.', focus: ['mol', 'table'] },
  { id: 'mass', dur: 5, tech: 'Masses check out: 6 × 12 + 12 × 1 + 6 × 16 = 72 + 12 + 96 = **180 g** per mole.', simple: 'Add the masses: 72 + 12 + 96 = 180 grams.', focus: ['table'] },
  { id: 'jars', dur: 5, tech: 'Moles **of what?** These atoms are bonded inside each glucose molecule — **not** separate jars of carbon, hydrogen and oxygen.', simple: 'The atoms are stuck together inside each molecule. It is not three separate jars.', focus: ['jars'] },
];

const GLU = (() => {
  const m = projectMolecule('glucose_beta', ['C1', 'C2', 'C3', 'C4', 'C5', 'O5'], 38, 200);
  return m;
})();

function MiniMolecule({ x, y, sc, opacity = 1 }: { x: number; y: number; sc: number; opacity?: number }) {
  const order = GLU.atoms.slice().sort((a, b) => a.z - b.z);
  return (
    <g opacity={opacity}>
      {order.map((a) => (
        <circle key={a.i} cx={x + a.x * sc} cy={y + a.y * sc} r={(a.el === 'H' ? 0.32 : 0.5) * sc} fill={elementColor(a.el)} stroke="var(--atom-stroke)" strokeWidth={0.6} />
      ))}
    </g>
  );
}

function TwoScales({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pm = f.pid('molecule');
  const pc = f.pid('count');
  const ps = f.pid('scale');
  const pmass = f.pid('mass');
  const pj = f.pid('jars');
  const mc = narrow ? { x: 190, y: 150 } : { x: 195, y: 205 };
  const base = narrow ? 34 : 44;
  const shrink = easeInOut(fade(ps, 0, 0.5));
  const sc = lerp(base, base * 0.24, shrink);
  const atoms = useMemo(() => GLU.atoms.slice().sort((a, b) => a.z - b.z), []);
  const groups: Record<string, number[]> = { C: [], H: [], O: [] };
  GLU.atoms.forEach((a) => groups[a.el]?.push(a.i));
  // counting order: C then H then O
  const seq = [...groups.C!, ...groups.H!, ...groups.O!];
  const counted = Math.floor(fade(pc, 0.05, 0.9) * seq.length + 0.0001);
  const countedSet = new Set(seq.slice(0, counted));
  const current = pc > 0 && pc < 0.95 ? seq[Math.max(0, counted - 1)] : undefined;
  const nC = seq.slice(0, counted).filter((i) => GLU.atoms[i]!.el === 'C').length;
  const nH = seq.slice(0, counted).filter((i) => GLU.atoms[i]!.el === 'H').length;
  const nO = seq.slice(0, counted).filter((i) => GLU.atoms[i]!.el === 'O').length;
  const crowd = fade(ps, 0.35, 0.8) * (1 - fade(pj, 0, 0.3));
  const molOp = fade(pm, 0, 0.5) * (1 - fade(pj, 0, 0.3));
  // table
  const tx = narrow ? 20 : 404;
  const ty = narrow ? 312 : 96;
  const colX = narrow ? [tx, tx + 46, tx + 150, tx + 250] : [tx, tx + 48, tx + 156, tx + 250];
  const rowY = (i: number) => ty + 44 + i * 40;
  const rows = [
    { el: 'C', n: 6, live: nC, m: 12 },
    { el: 'H', n: 12, live: nH, m: 1 },
    { el: 'O', n: 6, live: nO, m: 16 },
  ];
  const colMol = fade(ps, 0.5, 0.9);
  const colMass = fade(pmass, 0.05, 0.4);
  return (
    <g>
      <Fo id="mol">
        {crowd > 0
          ? [-1, 0, 1].flatMap((r) =>
              [-2, -1, 0, 1, 2].map((c) => {
                if (r === 0 && c === 0) return null;
                const x = mc.x + c * base * 2.5 + (r % 2 ? base * 1.25 : 0);
                const y = mc.y + r * base * 2.1;
                if (Math.abs(x - mc.x) > (narrow ? 130 : 150)) return null;
                return <MiniMolecule key={`${r}${c}`} x={x} y={y} sc={base * 0.24} opacity={crowd * 0.8} />;
              }),
            )
          : null}
        <g opacity={molOp}>
          {GLU.bonds.map(([a, b], i) => {
            const A = GLU.atoms[a]!;
            const B = GLU.atoms[b]!;
            return <line key={i} x1={mc.x + A.x * sc} y1={mc.y + A.y * sc} x2={mc.x + B.x * sc} y2={mc.y + B.y * sc} stroke="var(--ink2)" strokeWidth={Math.max(1, sc / 14)} />;
          })}
          {atoms.map((a) => {
            const isOn = countedSet.has(a.i) && pc < 0.98 && ps === 0;
            const r = (a.el === 'H' ? 0.3 : a.el === 'C' ? 0.42 : 0.4) * sc;
            return (
              <g key={a.i}>
                <Atom el={a.el} x={mc.x + a.x * sc} y={mc.y + a.y * sc} r={r} label={sc > 30 && a.el !== 'H'} />
                {isOn ? <circle cx={mc.x + a.x * sc} cy={mc.y + a.y * sc} r={r + 4} fill="none" stroke={a.i === current ? 'var(--accent)' : 'var(--q-particles)'} strokeWidth={a.i === current ? 3 : 1.8} /> : null}
              </g>
            );
          })}
        </g>
        <g opacity={fade(ps, 0.2, 0.5) * (1 - fade(pj, 0, 0.3))}>
          <Pill x={mc.x} y={narrow ? 272 : 392} text="× 6.022 × 10²³ molecules = 1 mol" color="var(--q-moles)" size={13} />
        </g>
      </Fo>
      <Fo id="table">
        <g opacity={fade(pc, 0, 0.15)}>
          <T x={colX[1]!} y={ty} size={13} weight={800} anchor="start" color="var(--q-particles)">
            in 1 molecule
          </T>
          <g opacity={colMol}>
            <T x={colX[2]!} y={ty} size={13} weight={800} anchor="start" color="var(--q-moles)">
              in 1 mol
            </T>
          </g>
          <g opacity={colMass}>
            <T x={colX[3]!} y={ty} size={13} weight={800} anchor="start" color="var(--q-mass)">
              mass
            </T>
          </g>
          <line x1={colX[0]!} x2={narrow ? 360 : 740} y1={ty + 16} y2={ty + 16} stroke="var(--line)" />
          {rows.map((r, i) => (
            <g key={r.el}>
              <Atom el={r.el} x={colX[0]! + 14} y={rowY(i)} r={13} />
              <T x={colX[1]!} y={rowY(i)} size={narrow ? 15 : 17} weight={800} anchor="start" color="var(--q-particles)">
                {`${ps > 0 ? r.n : r.live} atoms`}
              </T>
              <g opacity={colMol}>
                <T x={colX[2]!} y={rowY(i)} size={narrow ? 15 : 17} weight={800} anchor="start" color="var(--q-moles)">
                  {`${r.n} mol ${r.el}`}
                </T>
              </g>
              <g opacity={fade(pmass, 0.1 + i * 0.2, 0.3 + i * 0.2)}>
                <T x={colX[3]!} y={rowY(i)} size={narrow ? 13 : 14} weight={700} anchor="start" color="var(--q-mass)">
                  {`${r.n} × ${r.m} = ${r.n * r.m} g`}
                </T>
              </g>
            </g>
          ))}
          <g opacity={fade(pmass, 0.75, 0.95)}>
            <line x1={colX[3]!} x2={colX[3]! + (narrow ? 70 : 100)} y1={rowY(2) + 22} y2={rowY(2) + 22} stroke="var(--q-mass)" strokeWidth={2} />
            <T x={colX[3]!} y={rowY(3) + 2} size={narrow ? 15 : 17} weight={800} anchor="start" color="var(--q-mass)">
              180 g
            </T>
          </g>
        </g>
      </Fo>
      <Fo id="jars">
        <g opacity={fade(pj, 0.1, 0.4)}>
          {[
            { el: 'C', n: 6, label: '6 mol C' },
            { el: 'H', n: 12, label: '12 mol H' },
            { el: 'O', n: 6, label: '6 mol O' },
          ].map((j, i) => {
            const jx = (narrow ? 70 : 90) + i * (narrow ? 82 : 92);
            const jy = narrow ? 140 : 200;
            return (
              <g key={j.el}>
                <path d={`M${jx - 30},${jy - 40} L${jx - 30},${jy + 34} Q${jx - 30},${jy + 44} ${jx - 20},${jy + 44} L${jx + 20},${jy + 44} Q${jx + 30},${jy + 44} ${jx + 30},${jy + 34} L${jx + 30},${jy - 40}`} fill="var(--panel)" stroke="var(--ink3)" strokeWidth={2} />
                <rect x={jx - 34} y={jy - 50} width={68} height={10} rx={3} fill="var(--line2)" />
                {Array.from({ length: j.n }, (_, k) => (
                  <circle key={k} cx={jx - 18 + (k % 4) * 12} cy={jy + 32 - Math.floor(k / 4) * 13} r={j.el === 'H' ? 4 : 5.5} fill={elementColor(j.el)} stroke="var(--atom-stroke)" strokeWidth={0.8} />
                ))}
                <T x={jx} y={jy + 62} size={12} weight={700} color="var(--ink2)">
                  {j.label}
                </T>
              </g>
            );
          })}
          <Mark x={narrow ? 340 : 360} y={narrow ? 120 : 180} ok={false} size={30} />
          <g opacity={fade(pj, 0.45, 0.75)}>
            <Lbl id="ts-jar" x={narrow ? 190 : 200} y={narrow ? 248 : 300} text="Not separate jars of atoms" size={14} color="var(--bad)" weight={800} />
            <Lbl id="ts-bond" x={narrow ? 190 : 200} y={narrow ? 270 : 324} text="the atoms are bonded inside every glucose molecule" size={12} color="var(--ink2)" weight={600} />
          </g>
        </g>
      </Fo>
      <Lbl id="ts-key" level="x" x={W / 2} y={narrow ? 520 : 430} text="violet = particle counts · teal = moles · amber = mass" size={12} color="var(--ink3)" />
    </g>
  );
}

export const twoScales: SceneDef = {
  id: 'two-scales',
  title: 'One formula, two scales: atoms per molecule, moles per mole',
  steps: TS_STEPS,
  how: 'Left: one β-D-glucose molecule projected from 3D coordinates (looking obliquely at the ring). Grey = C, white = H, red = O. Right: a running inventory that fills as the atoms are counted.',
  repr: 'Ball sizes are reduced so every atom is visible (not space-filling). The crowd of molecules is a symbolic sample; a mole is 6.022 × 10²³ of them.',
  view: (n) => (n ? { w: 380, h: 536 } : { w: 760, h: 446 }),
  Draw: TwoScales,
  mol3d: { keys: ['glucose_beta'], caption: 'β-D-glucopyranose, the molecule counted here.' },
  source: 'lecture',
};

/* ═════════ Formula levels (Part 16) ═════════ */

const FL_STEPS = [
  { id: 'structural', dur: 4.5, tech: 'A **structural formula** shows which atoms bond to which.', simple: 'A structural formula is the full drawing: who is bonded to whom.', focus: ['s'] },
  { id: 'molecular', dur: 4.5, tech: 'The **molecular formula** {C6H12O6} keeps only the counts. The bonds are gone.', simple: 'The molecular formula only counts atoms: C6H12O6.', focus: ['s', 'm'] },
  { id: 'divide', dur: 5.5, tech: 'The **empirical formula** is the simplest whole-number ratio: divide **all three** counts by 6 → 1 : 2 : 1 → {CH2O}.', simple: 'Divide every count by 6: CH2O. That is the empirical formula.', focus: ['m', 'e'] },
  { id: 'shared', dur: 5.5, tech: 'Many compounds share the empirical formula {CH2O}, so it cannot identify glucose on its own.', simple: 'Lots of different molecules shrink down to CH2O, so the ratio alone can’t tell them apart.', focus: ['shared', 'e'] },
  { id: 'carbo', dur: 5, tech: '“Carbo-hydrate”: {CH2O} reads like C + {H2O}. **Memory aid only** — adding water to carbon does not make glucose.', simple: 'Carbo + hydrate: carbon and water in the ratio. Just a memory trick — it isn’t made that way.', focus: ['carbo'] },
];

function FormulaLevels({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const ps = f.pid('structural');
  const pm = f.pid('molecular');
  const pd = f.pid('divide');
  const psh = f.pid('shared');
  const pc = f.pid('carbo');
  const col = narrow ? { s: { x: 190, y: 118 }, m: { x: 190, y: 268 }, e: { x: 190, y: 362 } } : { s: { x: 140, y: 150 }, m: { x: 400, y: 150 }, e: { x: 640, y: 150 } };
  const counts = [
    { el: 'C', n: 6 },
    { el: 'H', n: 12 },
    { el: 'O', n: 6 },
  ];
  const div = easeInOut(fade(pd, 0.25, 0.65));
  const dropOnes = fade(pd, 0.75, 0.95);
  const shared = [
    { name: 'formaldehyde', f: 'CH2O', k: 1 },
    { name: 'acetic acid', f: 'C2H4O2', k: 2 },
    { name: 'lactic acid', f: 'C3H6O3', k: 3 },
    { name: 'glucose', f: 'C6H12O6', k: 6 },
  ];
  return (
    <g>
      <Fo id="s">
        <g opacity={fade(ps, 0, 0.3)}>
          <T x={col.s.x} y={col.s.y - (narrow ? 92 : 110)} size={14} weight={800} color="var(--ink2)">
            Structural formula
          </T>
          <GlucoseDrawing g={G_BETA} cx={col.s.x} cy={col.s.y + (narrow ? 4 : 10)} s={narrow ? 0.78 : 0.8} font={narrow ? 11.5 : 12} numbers={false} />
          <T x={col.s.x} y={col.s.y + (narrow ? 82 : 100)} size={12} color="var(--ink3)">
            bonds and arrangement
          </T>
        </g>
      </Fo>
      {!narrow ? (
        <g>
          <g opacity={fade(pm, 0, 0.4)}>
            <T x={col.s.x + 148} y={col.s.y - 34} size={12} weight={700} color="var(--ink3)">
              drop the bonds
            </T>
            <line x1={col.s.x + 122} x2={col.m.x - 100} y1={col.s.y - 16} y2={col.s.y - 16} stroke="var(--ink3)" strokeWidth={2} />
            <polygon points={`${col.m.x - 92},${col.s.y - 16} ${col.m.x - 102},${col.s.y - 22} ${col.m.x - 102},${col.s.y - 10}`} fill="var(--ink3)" />
          </g>
          <g opacity={fade(pd, 0, 0.3)}>
            <T x={(col.m.x + col.e.x) / 2 + 12} y={col.s.y - 34} size={12} weight={700} color="var(--q-moles)">
              ÷ 6
            </T>
            <line x1={col.m.x + 96} x2={col.e.x - 72} y1={col.s.y - 16} y2={col.s.y - 16} stroke="var(--q-moles)" strokeWidth={2} />
            <polygon points={`${col.e.x - 64},${col.s.y - 16} ${col.e.x - 74},${col.s.y - 22} ${col.e.x - 74},${col.s.y - 10}`} fill="var(--q-moles)" />
          </g>
        </g>
      ) : (
        <g>
          <g opacity={fade(pm, 0, 0.4)}>
            <T x={col.m.x + 70} y={col.m.y - 52} size={12} weight={700} color="var(--ink3)" anchor="start">
              drop the bonds ↓
            </T>
          </g>
          <g opacity={fade(pd, 0, 0.3)}>
            <T x={col.e.x + 70} y={col.e.y - 44} size={12} weight={700} color="var(--q-moles)" anchor="start">
              ÷ 6 ↓
            </T>
          </g>
        </g>
      )}
      <Fo id="m">
        <g opacity={fade(pm, 0.1, 0.5)}>
          <T x={col.m.x} y={col.m.y - (narrow ? 40 : 110)} size={14} weight={800} color="var(--ink2)">
            Molecular formula
          </T>
          <T x={col.m.x} y={col.m.y - (narrow ? 0 : 16)} size={narrow ? 30 : 32} weight={800}>
            {'{C6H12O6}'}
          </T>
          <T x={col.m.x} y={col.m.y + (narrow ? 30 : 24)} size={12} color="var(--ink3)">
            counts only
          </T>
        </g>
      </Fo>
      <Fo id="e">
        <g opacity={fade(pd, 0.05, 0.3)}>
          <T x={col.e.x} y={col.e.y - (narrow ? 40 : 110)} size={14} weight={800} color="var(--ink2)">
            Empirical formula
          </T>
          {!narrow
            ? counts.map((c, i) => {
                const y = col.e.y - 60 + i * 34;
                const val = Math.round(lerp(c.n, c.n / 6, div));
                return (
                  <g key={c.el} opacity={1 - dropOnes}>
                    <Atom el={c.el} x={col.e.x - 46} y={y} r={11} />
                    <T x={col.e.x - 18} y={y} size={16} weight={800} anchor="start">
                      {div > 0 && div < 1 ? `${c.n} ÷ 6` : `${val}`}
                    </T>
                  </g>
                );
              })
            : null}
          <g opacity={fade(pd, 0.6, 0.8)}>
            <T x={col.e.x} y={col.e.y + (narrow ? 2 : 60)} size={narrow ? 28 : 32} weight={800} color="var(--q-moles)">
              {dropOnes > 0.5 ? '{CH2O}' : '{C1H2O1}'}
            </T>
          </g>
          {narrow ? (
            <T x={col.e.x} y={col.e.y + 28} size={12} color="var(--ink3)">
              {div > 0.5 ? '6 : 12 : 6 → 1 : 2 : 1' : '6 : 12 : 6'}
            </T>
          ) : (
            <T x={col.e.x} y={col.e.y + 96} size={12} color="var(--ink3)">
              6 : 12 : 6 → 1 : 2 : 1
            </T>
          )}
        </g>
      </Fo>
      <Fo id="shared">
        <g opacity={fade(psh, 0, 0.3) * (1 - fade(pc, 0, 0.25))}>
          <PanelTitle x={narrow ? 16 : 40} y={narrow ? 418 : 300} text={narrow ? 'Also CH₂O (examples added by this app)' : 'Same empirical formula, different compounds (examples added by this app)'} />
          {shared.map((c, i) => {
            const x = narrow ? 50 + (i % 2) * 180 : 110 + i * 170;
            const y = narrow ? 456 + Math.floor(i / 2) * 58 : 344;
            const op = fade(psh, 0.1 + i * 0.15, 0.3 + i * 0.15);
            return (
              <g key={c.name} opacity={op}>
                <T x={x} y={y} size={narrow ? 17 : 19} weight={800} anchor={narrow ? 'start' : 'middle'}>
                  {`{${c.f}}`}
                </T>
                <T x={x} y={y + 22} size={12} color="var(--ink3)" anchor={narrow ? 'start' : 'middle'}>
                  {`${c.name} · ÷${c.k} → CH₂O`}
                </T>
              </g>
            );
          })}
        </g>
      </Fo>
      <Fo id="carbo">
        <g opacity={fade(pc, 0.1, 0.4)}>
          <T x={W / 2} y={narrow ? 440 : 318} size={narrow ? 22 : 26} weight={800}>
            {'{CH2O} ≈ C + {H2O}'}
          </T>
          <T x={W / 2} y={narrow ? 470 : 350} size={14} weight={700} color="var(--brand)">
            carbo + hydrate = “hydrate of carbon”
          </T>
          <g opacity={fade(pc, 0.45, 0.75)}>
            <Mark x={narrow ? 40 : 210} y={narrow ? 506 : 384} ok={false} size={16} />
            <T x={narrow ? 56 : 226} y={narrow ? 506 : 384} size={13} weight={700} anchor="start" color="var(--bad)">
              {narrow ? 'Memory aid only:' : 'Memory aid only: carbon + water does not make glucose'}
            </T>
            {narrow ? (
              <T x={56} y={526} size={13} weight={700} anchor="start" color="var(--bad)">
                carbon + water does not make glucose
              </T>
            ) : null}
          </g>
        </g>
      </Fo>
    </g>
  );
}

export const formulaLevels: SceneDef = {
  id: 'formula-levels',
  title: 'Structural → molecular → empirical',
  steps: FL_STEPS,
  how: 'Three levels from left to right (top to bottom on a phone): each one keeps less information than the one before.',
  repr: 'The structural formula is shown as a Haworth projection with the ring carbons as plain corners.',
  view: (n) => (n ? { w: 380, h: 560 } : { w: 760, h: 410 }),
  Draw: FormulaLevels,
  source: 'mixed',
  sourceNote: 'Glucose’s three formulas and the carbohydrate mnemonic are from the lecture; the other CH₂O compounds are examples added by this app.',
};

