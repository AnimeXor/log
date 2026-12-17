import { useMemo, useState } from 'react';
import { easeInOut } from '../anim/easing';
import { ledger, parseEquation, withCoefs, gcdAll, isSmallestWholeNumbers, type Equation } from '../science/equation';
import { formulaUnicode, parseFormula } from '../science/formula';
import { Atom, Pill, SvgFormula, T } from './svg';
import { fade, Fo, Lbl, PanelTitle, type SceneDef, type SceneProps } from './kit';
import { EqLine, LedgerBars } from './rearrange';
import { LAB_BANK } from '../data/labBank';

/* ───────── small molecule icons ───────── */

function Pop({ x, y, s, children }: { x: number; y: number; s: number; children: React.ReactNode }) {
  if (s <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`} opacity={Math.min(1, s * 1.5)}>
      {children}
    </g>
  );
}

/** Soft highlight disc drawn behind an atom (lighter than a ring for small, crowded icons). */
function Halo({ x, y, r, on }: { x: number; y: number; r: number; on?: boolean }) {
  return on ? <circle cx={x} cy={y} r={r} fill="var(--accent)" opacity={0.32} /> : null;
}

function MiniO2({ x, y, hl }: { x: number; y: number; hl?: boolean }) {
  return (
    <g>
      <Halo x={x} y={y} r={17} on={hl} />
      <line x1={x - 6} y1={y - 2} x2={x + 6} y2={y - 2} stroke="var(--ink2)" strokeWidth={1.6} />
      <line x1={x - 6} y1={y + 2} x2={x + 6} y2={y + 2} stroke="var(--ink2)" strokeWidth={1.6} />
      <Atom el="O" x={x - 7} y={y} r={6.5} label={false} />
      <Atom el="O" x={x + 7} y={y} r={6.5} label={false} />
    </g>
  );
}

function MiniCO2({ x, y, hlC, hlO }: { x: number; y: number; hlC?: boolean; hlO?: boolean }) {
  return (
    <g>
      <Halo x={x} y={y} r={10} on={hlC} />
      <Halo x={x - 13} y={y} r={9.5} on={hlO} />
      <Halo x={x + 13} y={y} r={9.5} on={hlO} />
      <line x1={x - 13} y1={y - 2} x2={x + 13} y2={y - 2} stroke="var(--ink2)" strokeWidth={1.6} />
      <line x1={x - 13} y1={y + 2} x2={x + 13} y2={y + 2} stroke="var(--ink2)" strokeWidth={1.6} />
      <Atom el="O" x={x - 13} y={y} r={6} label={false} />
      <Atom el="C" x={x} y={y} r={6.5} label={false} />
      <Atom el="O" x={x + 13} y={y} r={6} label={false} />
    </g>
  );
}

function MiniH2O({ x, y, hlH, hlO }: { x: number; y: number; hlH?: boolean; hlO?: boolean }) {
  return (
    <g>
      <Halo x={x} y={y - 3} r={10} on={hlO} />
      <Halo x={x - 8} y={y + 5} r={7.5} on={hlH} />
      <Halo x={x + 8} y={y + 5} r={7.5} on={hlH} />
      <line x1={x} y1={y - 3} x2={x - 8} y2={y + 5} stroke="var(--ink2)" strokeWidth={1.6} />
      <line x1={x} y1={y - 3} x2={x + 8} y2={y + 5} stroke="var(--ink2)" strokeWidth={1.6} />
      <Atom el="O" x={x} y={y - 3} r={6.5} label={false} />
      <Atom el="H" x={x - 8} y={y + 5} r={4} label={false} />
      <Atom el="H" x={x + 8} y={y + 5} r={4} label={false} />
    </g>
  );
}

/** Nonane, C₉H₂₀, as a zigzag: 7 CH₂ groups (2 H each) and 2 CH₃ ends (3 H each) = 20 H. */
function Nonane({ x, y, hlC, hlH }: { x: number; y: number; hlC: (i: number) => boolean; hlH: (i: number) => boolean }) {
  const C = Array.from({ length: 9 }, (_, i) => ({ x: x + (i - 4) * 22, y: y + (i % 2 === 0 ? -7 : 7) }));
  const H: { x: number; y: number; c: number }[] = [];
  C.forEach((c, i) => {
    const up = i % 2 === 0;
    H.push({ x: c.x - 7, y: c.y + (up ? -16 : 16), c: i }, { x: c.x + 7, y: c.y + (up ? -16 : 16), c: i });
    if (i === 0) H.push({ x: c.x - 18, y: c.y + 4, c: i });
    if (i === 8) H.push({ x: c.x + 18, y: c.y + 4, c: i });
  });
  return (
    <g>
      {C.map((c, i) => (
        <Halo key={`hc${i}`} x={c.x} y={c.y} r={11.5} on={hlC(i)} />
      ))}
      {H.map((h, i) => (
        <Halo key={`hh${i}`} x={h.x} y={h.y} r={8} on={hlH(i)} />
      ))}
      {C.slice(1).map((c, i) => (
        <line key={`cc${i}`} x1={C[i]!.x} y1={C[i]!.y} x2={c.x} y2={c.y} stroke="var(--ink2)" strokeWidth={2} />
      ))}
      {H.map((h, i) => (
        <line key={`ch${i}`} x1={C[h.c]!.x} y1={C[h.c]!.y} x2={h.x} y2={h.y} stroke="var(--ink3)" strokeWidth={1.4} />
      ))}
      {H.map((h, i) => (
        <Atom key={`h${i}`} el="H" x={h.x} y={h.y} r={4.5} label={false} />
      ))}
      {C.map((c, i) => (
        <Atom key={`c${i}`} el="C" x={c.x} y={c.y} r={7.5} label={false} />
      ))}
    </g>
  );
}

/** Note card: lines may contain {formula} tokens. */
function Note({ x, y, w, lines, size, opacity }: { x: number; y: number; w: number; lines: string[]; size: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const lh = size * 1.6;
  const h = lines.length * lh + 18;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="var(--panel)" stroke="var(--line)" />
      {lines.map((l, i) => (
        <T key={i} x={x + 14} y={y + 9 + lh * (i + 0.5)} size={size} weight={i === 0 ? 800 : 600} anchor="start" color={i === 0 ? 'var(--ink)' : 'var(--ink2)'}>
          {l}
        </T>
      ))}
    </g>
  );
}

/* ═════════ C₉H₂₀ combustion (Part 23) ═════════ */

const C9_STEPS = [
  { id: 'fuel', dur: 5, tech: 'Skeleton: {C9H20} + {O2} → {H2O} + {CO2}. Start with the fuel: **nine carbons and twenty hydrogens** in every molecule.', simple: 'Start with the fuel: 9 carbons and 20 hydrogens.', focus: ['eq', 'fuel'] },
  { id: 'carbon', dur: 5, tech: 'Carbon: **9** on the left, only **1** on the right — that should jump out. Before reaching for “double the fuel”, look around: is another count already odd?', simple: '9 carbons on the left, only 1 on the right.', focus: ['ledger', 'fuel', 'co2'] },
  { id: 'even', dur: 5.5, tech: '“Even” has two meanings: **divisible by two** (sometimes a helpful move) and **equal on both sides** (the actual requirement).', simple: 'The goal is “equal on both sides”, not “even numbers”.', focus: ['note'] },
  { id: 'nine', dur: 5.5, tech: 'Both carbon counts are odd, so match them directly: **9**{CO2}. Carbon 9 = 9 — and that puts 9 × 2 = **18 O** on the right.', simple: 'Put a 9 in front of CO₂. Carbon matches.', focus: ['eq', 'co2', 'ledger'] },
  { id: 'ten', dur: 5.5, tech: 'Hydrogen: 20 on the left, 2 per water → **10**{H2O}. H 20 = 20, and the waters add 10 more O.', simple: '20 hydrogens make 10 waters.', focus: ['eq', 'h2o', 'ledger'] },
  { id: 'oxygen', dur: 6.5, tech: 'Oxygen last: 18 + 10 = **28** O on the right. O₂ brings oxygen in pairs → 28 ÷ 2 = **14**{O2}. O 28 = 28.', simple: '28 oxygens on the right means 14 O₂ on the left.', focus: ['eq', 'o2', 'ledger'] },
  { id: 'check', dur: 5.5, tech: 'Remember the invisible **1** in front of the fuel. 1, 14, 10, 9 share no common factor → already the **smallest whole numbers**. For ions, total charge must balance too (that comes with redox).', simple: 'Done: 1, 14, 10, 9. Nothing divides all of them.', focus: ['eq', 'ledger', 'note'] },
];

const C9_NOTES: Record<string, string[]> = {
  fuel: ['Fuel {C9H20}: 9 C and 20 H per molecule', 'Complete combustion → {H2O} + {CO2}'],
  carbon: ['C: 9 on the left, 1 on the right', 'Before doubling the fuel, look around:', 'is another count already odd?'],
  even: ['Two meanings of “even”', '① divisible by 2 — sometimes a helpful move', '② equal on both sides — the requirement ✓'],
  nine: ['C is odd on both sides → match it: 9 {CO2}', 'and now 9 × 2 = 18 O on the right'],
  ten: ['20 H ÷ 2 H per water = 10 {H2O}', 'the waters add 10 more O on the right'],
  oxygen: ['O on the right: 18 + 10 = 28', 'O₂ brings O in pairs: 28 ÷ 2 = 14 {O2}'],
  check: ['1 : 14 : 10 : 9 — no common factor', '→ smallest whole numbers ✓', 'Ions: charge must balance too (redox, later)'],
};

function C9H20Balance({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pc = f.pid('carbon');
  const pn = f.pid('nine');
  const pt = f.pid('ten');
  const po = f.pid('oxygen');
  const pk = f.pid('check');
  const pf = f.pid('fuel');
  // molecules pop in one at a time; the ledger counts what is on screen
  const popAt = (p: number, i: number, n: number) => easeInOut(fade(p, 0.12 + (i / n) * 0.62, 0.12 + (i / n) * 0.62 + 0.1));
  const shown = (p: number, n: number) => 1 + Array.from({ length: n - 1 }, (_, i) => popAt(p, i, n - 1)).filter((s) => s >= 1).length;
  const nCO2 = pn > 0 ? shown(pn, 9) : 1;
  const nH2O = pt > 0 ? shown(pt, 10) : 1;
  const nO2 = po > 0 ? shown(po, 14) : 1;
  const L = { C: 9, H: 20, O: 2 * nO2 };
  const R = { C: nCO2, H: 2 * nH2O, O: 2 * nCO2 + nH2O };
  const cHl = pc > 0 && pc < 1;
  // in the first step the carbons light up one by one (counting 1…9), then the hydrogens (1…20)
  const fuelC = (i: number) => (pf > 0 && pf < 1 ? pf > 0.12 + i * 0.05 && pf < 0.6 : cHl) || (pn > 0 && pn < 1);
  const fuelH = (i: number) => (pf > 0 && pf < 1 ? pf > 0.6 + i * 0.016 : false) || (pt > 0 && pt < 1);
  const g = narrow
    ? { eqY: 32, eqS: 16, fuel: { x: 190, y: 82 }, fuelLbl: 124, o2: { x0: 76, dx: 38, y0: 152, dy: 28, cols: 7 }, o2Lbl: 200, arrow: [190, 212, 190, 238], h2o: { x0: 49, dx: 34, y0: 262, dy: 30, cols: 4 }, co2: { x0: 239, dx: 46, y0: 262, dy: 30, cols: 3 }, prodLbl: 350, h2oLblX: 100, co2LblX: 285, led: { x: 190, y: 392, colW: 100, barMax: 50 }, note: { x: 16, y: 498, w: 348, size: 12 } }
    : { eqY: 38, eqS: 24, fuel: { x: 190, y: 100 }, fuelLbl: 142, o2: { x0: 70, dx: 40, y0: 172, dy: 28, cols: 7 }, o2Lbl: 224, arrow: [350, 160, 420, 160], h2o: { x0: 470, dx: 34, y0: 100, dy: 34, cols: 4 }, co2: { x0: 628, dx: 48, y0: 100, dy: 34, cols: 3 }, prodLbl: 224, h2oLblX: 521, co2LblX: 676, led: { x: 190, y: 282, colW: 100, barMax: 64 }, note: { x: 392, y: 270, w: 356, size: 12.5 } };
  const cell = (q: { x0: number; dx: number; y0: number; dy: number; cols: number }, i: number) => ({ x: q.x0 + (i % q.cols) * q.dx, y: q.y0 + Math.floor(i / q.cols) * q.dy });
  const sc = (p: number, i: number, n: number) => (i === 0 ? 1 : p > 0 ? popAt(p, i - 1, n - 1) : 0);
  const noteLines = C9_NOTES[f.step.id] ?? [];
  return (
    <g>
      <Fo id="eq">
        <EqLine
          x={W / 2}
          y={g.eqY}
          size={g.eqS}
          showOnes={pk > 0.15}
          left={[
            { f: 'C9H20', c: 1, hl: pk > 0.15 && pk < 0.7 },
            { f: 'O2', c: po > 0.1 ? 14 : 1, hl: po > 0 && po < 1 },
          ]}
          right={[
            { f: 'H2O', c: pt > 0.1 ? 10 : 1, hl: pt > 0 && pt < 1 },
            { f: 'CO2', c: pn > 0.1 ? 9 : 1, hl: pn > 0 && pn < 1 },
          ]}
        />
      </Fo>
      <Fo id="fuel">
        <Nonane x={g.fuel.x} y={g.fuel.y} hlC={fuelC} hlH={fuelH} />
        <Lbl id="c9-fuel" x={g.fuel.x} y={g.fuelLbl} text="{C9H20}: 9 C, 20 H" size={12} color="var(--ink2)" weight={700} />
      </Fo>
      <Fo id="o2">
        {Array.from({ length: 14 }, (_, i) => {
          const c = cell(g.o2, i);
          return (
            <Pop key={i} x={c.x} y={c.y} s={sc(po, i, 14)}>
              <MiniO2 x={c.x} y={c.y} hl={po > 0 && po < 1} />
            </Pop>
          );
        })}
        <Lbl id="c9-o2" x={g.fuel.x} y={g.o2Lbl} text={`${nO2} O₂ → ${2 * nO2} O`} size={12} color="var(--ink2)" weight={700} />
      </Fo>
      <line x1={g.arrow[0]} y1={g.arrow[1]} x2={g.arrow[2]! - (narrow ? 0 : 10)} y2={g.arrow[3]! - (narrow ? 10 : 0)} stroke="var(--ink2)" strokeWidth={3} strokeLinecap="round" />
      <polygon points={narrow ? `${g.arrow[2]},${g.arrow[3]} ${g.arrow[2]! - 7},${g.arrow[3]! - 12} ${g.arrow[2]! + 7},${g.arrow[3]! - 12}` : `${g.arrow[2]},${g.arrow[3]} ${g.arrow[2]! - 12},${g.arrow[3]! - 7} ${g.arrow[2]! - 12},${g.arrow[3]! + 7}`} fill="var(--ink2)" />
      <Fo id="h2o">
        {Array.from({ length: 10 }, (_, i) => {
          const c = cell(g.h2o, i);
          return (
            <Pop key={i} x={c.x} y={c.y} s={sc(pt, i, 10)}>
              <MiniH2O x={c.x} y={c.y} hlH={pt > 0 && pt < 1} hlO={po > 0 && po < 1} />
            </Pop>
          );
        })}
        <Lbl id="c9-h2o" x={g.h2oLblX} y={g.prodLbl} text={`${nH2O} H₂O → ${2 * nH2O} H, ${nH2O} O`} size={12} color="var(--ink2)" weight={700} />
      </Fo>
      <Fo id="co2">
        {Array.from({ length: 9 }, (_, i) => {
          const c = cell(g.co2, i);
          return (
            <Pop key={i} x={c.x} y={c.y} s={sc(pn, i, 9)}>
              <MiniCO2 x={c.x} y={c.y} hlC={cHl || (pn > 0 && pn < 1)} hlO={po > 0 && po < 1} />
            </Pop>
          );
        })}
        <Lbl id="c9-co2" x={g.co2LblX} y={g.prodLbl} text={`${nCO2} CO₂ → ${nCO2} C, ${2 * nCO2} O`} size={12} color="var(--ink2)" weight={700} />
      </Fo>
      <Fo id="ledger">
        <LedgerBars
          x={g.led.x}
          y={g.led.y}
          rows={[
            { el: 'C', L: L.C, R: R.C },
            { el: 'H', L: L.H, R: R.H },
            { el: 'O', L: L.O, R: R.O },
          ]}
          colW={g.led.colW}
          barMax={g.led.barMax}
          maxCount={28}
        />
      </Fo>
      <Fo id="note">
        <Note x={g.note.x} y={g.note.y} w={g.note.w} lines={noteLines} size={g.note.size} opacity={fade(f.stepP, 0, 0.12)} />
      </Fo>
    </g>
  );
}

export const c9h20Balance: SceneDef = {
  id: 'c9h20-balance',
  title: 'Balancing C₉H₂₀ + O₂ → H₂O + CO₂',
  steps: C9_STEPS,
  how: 'Reactants on the left (the fuel and its oxygen), products on the right, in the order he wrote them: water, then carbon dioxide. Every molecule on screen is counted in the ledger below: faint bars = left side, solid bars = right side.',
  repr: 'Nonane is drawn as a flat zigzag with its 20 hydrogens; the real molecule is three-dimensional and flexible. Molecule icons are not to scale.',
  view: (n) => (n ? { w: 380, h: 580 } : { w: 760, h: 430 }),
  Draw: C9H20Balance,
  mol3d: { keys: ['nonane', 'oxygen', 'water', 'co2'], caption: 'Nonane (C₉H₂₀), oxygen, water and carbon dioxide.' },
  source: 'lecture',
};

/* ═════════ Balance lab (Part 23) ═════════ */

const LAB_STEPS = [
  { id: 'count', dur: 4.5, tech: 'The method on a new fuel, propane: {C3H8} + {O2} → {CO2} + {H2O}. First count every element on each side.', simple: 'Count each kind of atom on both sides.', focus: ['flow', 'ledger'] },
  { id: 'c', dur: 4, tech: 'Elements that sit in **one compound per side** first: carbon → **3**{CO2}.', simple: 'Fix carbon: 3 CO₂.', focus: ['flow', 'ledger', 'eq'] },
  { id: 'h', dur: 4, tech: 'Then hydrogen: 8 H → **4**{H2O}.', simple: 'Fix hydrogen: 4 waters.', focus: ['flow', 'ledger', 'eq'] },
  { id: 'o', dur: 4.5, tech: 'The **free element last**: 3 × 2 + 4 = 10 O → **5**{O2}.', simple: 'Oxygen last: 5 O₂.', focus: ['flow', 'ledger', 'eq'] },
  { id: 'check', dur: 4.5, tech: 'Check: every element matches, the coefficients 1, 5, 3, 4 share no factor, and (for ions) the charges match. Now try your own below.', simple: 'Everything matches. Try more in the lab below.', focus: ['flow', 'ledger', 'eq'] },
];

const FLOW = [['Count each element on both sides'], ['Elements in one compound per side', 'first (C, then H)'], ['The free element last (O₂)'], ['Check: smallest whole numbers', '(and charge, for ions)']];

function BalanceLabDemo({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pcC = f.pid('c');
  const pcH = f.pid('h');
  const pcO = f.pid('o');
  const pk = f.pid('check');
  const cCO2 = pcC > 0.2 ? 3 : 1;
  const cH2O = pcH > 0.2 ? 4 : 1;
  const cO2 = pcO > 0.2 ? 5 : 1;
  const active = pk > 0 ? 3 : pcO > 0 ? 2 : pcC > 0 || pcH > 0 ? 1 : 0;
  const box = narrow ? { x: 20, w: 340, y0: 236, dy: 62, h: 48 } : { x: 420, w: 320, y0: 84, dy: 66, h: 52 };
  return (
    <g>
      <Fo id="eq">
        <EqLine x={W / 2} y={narrow ? 34 : 40} size={narrow ? 18 : 24} showOnes={pk > 0.1} left={[{ f: 'C3H8', c: 1 }, { f: 'O2', c: cO2, hl: pcO > 0 && pcO < 1 }]} right={[{ f: 'CO2', c: cCO2, hl: pcC > 0 && pcC < 1 }, { f: 'H2O', c: cH2O, hl: pcH > 0 && pcH < 1 }]} />
      </Fo>
      <Fo id="ledger">
        <LedgerBars
          x={narrow ? 190 : 200}
          y={narrow ? 96 : 110}
          rows={[
            { el: 'C', L: 3, R: cCO2 },
            { el: 'H', L: 8, R: 2 * cH2O },
            { el: 'O', L: 2 * cO2, R: 2 * cCO2 + cH2O },
          ]}
          colW={narrow ? 100 : 110}
          barMax={narrow ? 50 : 70}
          maxCount={10}
        />
      </Fo>
      <Fo id="flow">
        {FLOW.map((t, i) => {
          const on = i === active;
          const done = i < active || pk > 0.5;
          const y = box.y0 + i * box.dy;
          return (
            <g key={i}>
              <rect x={box.x} y={y} width={box.w} height={box.h} rx={12} fill={on ? 'var(--brand)' : 'var(--panel)'} stroke={on ? 'var(--brand)' : 'var(--line)'} strokeWidth={1.5} />
              <circle cx={box.x + 24} cy={y + box.h / 2} r={13} fill={on ? '#fff' : done ? 'var(--ok)' : 'var(--line)'} />
              <T x={box.x + 24} y={y + box.h / 2 + 1} size={13} weight={800} color={on ? 'var(--brand)' : done ? '#fff' : 'var(--ink2)'}>
                {done && !on ? '✓' : String(i + 1)}
              </T>
              {t.map((line, j) => (
                <T key={j} x={box.x + 46} y={y + box.h / 2 + (t.length === 1 ? 1 : j === 0 ? -8 : 10)} size={13} weight={700} anchor="start" color={on ? '#fff' : 'var(--ink)'}>
                  {line}
                </T>
              ))}
            </g>
          );
        })}
        <g opacity={fade(pk, 0.3, 0.6)}>
          <Pill x={narrow ? 190 : 200} y={narrow ? 496 : 290} text="1 : 5 : 3 : 4 — balanced ✓" color="var(--ok)" size={13} />
        </g>
      </Fo>
    </g>
  );
}

function Formula({ f }: { f: string }) {
  return (
    <svg className="inline-formula" width={Math.max(20, f.length * 10 + 6)} height={24} aria-hidden="true">
      <text x={2} y={17} fontSize={17} fontWeight={700} fill="var(--ink)">
        <SvgFormula f={f} size={17} />
      </text>
    </svg>
  );
}

function hintFor(eq: Equation): string {
  const lg = ledger(eq);
  const bad = lg.rows.filter((r) => !r.balanced);
  if (!bad.length) return isSmallestWholeNumbers(eq) ? 'Already balanced in the smallest whole numbers.' : `Balanced, but every coefficient is divisible by ${gcdAll([...eq.reactants, ...eq.products].map((t) => t.coef))}: divide them all.`;
  const terms = [...eq.reactants.map((t) => ({ ...t, side: 'left' })), ...eq.products.map((t) => ({ ...t, side: 'right' }))];
  const withEl = (el: string) => terms.filter((t) => (parseFormula(t.formula).counts[el] ?? 0) > 0);
  const isFree = (el: string) => terms.some((t) => {
    const c = parseFormula(t.formula).counts;
    return Object.keys(c).length === 1 && (c[el] ?? 0) > 0;
  });
  // prefer an element that sits in one compound per side and is not a free element
  const pick = bad.find((r) => !isFree(r.element) && withEl(r.element).length === 2) ?? bad.find((r) => !isFree(r.element)) ?? bad[0]!;
  const holders = withEl(pick.element).map((t) => formulaUnicode(t.formula));
  const free = isFree(pick.element) ? ' It appears on its own as an element, which is why it is usually saved for last.' : '';
  return `Look at ${pick.element}: ${pick.left} on the left, ${pick.right} on the right. It appears in ${holders.join(' and ')}.${free}`;
}

function BalanceLab() {
  const [k, setK] = useState(0);
  const item = LAB_BANK[k]!;
  const base = useMemo(() => parseEquation(item.src), [item.src]);
  const n = base.reactants.length + base.products.length;
  const [coefs, setCoefs] = useState<number[]>(() => Array(n).fill(1));
  const [hint, setHint] = useState<string | null>(null);
  const [showAns, setShowAns] = useState(false);
  const eq = withCoefs(base, coefs.length === n ? coefs : Array(n).fill(1));
  const lg = ledger(eq);
  const smallest = isSmallestWholeNumbers(eq);
  const choose = (i: number) => {
    setK(i);
    const b = parseEquation(LAB_BANK[i]!.src);
    setCoefs(Array(b.reactants.length + b.products.length).fill(1));
    setHint(null);
    setShowAns(false);
  };
  const bump = (i: number, d: number) => {
    setCoefs((c) => c.map((v, j) => (j === i ? Math.max(1, Math.min(30, v + d)) : v)));
    setHint(null);
  };
  const terms = [...eq.reactants, ...eq.products];
  const maxCount = Math.max(...lg.rows.flatMap((r) => [r.left, r.right]), 1);
  return (
    <div className="widget">
      <h3>Balance lab</h3>
      <p className="small muted">Added by this app. Change coefficients only (never subscripts). The ledger checks each element after every change.</p>
      <label className="small" htmlFor="lab-pick">
        Equation
      </label>
      <select id="lab-pick" value={k} onChange={(e) => choose(Number(e.target.value))}>
        {LAB_BANK.map((q, i) => (
          <option key={q.src} value={i}>
            {q.src.replace('->', '→')}
          </option>
        ))}
      </select>
      {item.note ? <p className="small">{item.note}</p> : null}
      <div className="lab-eq" role="group" aria-label="Coefficients">
        {terms.map((t, i) => (
          <span key={i} className="lab-term">
            {i === base.reactants.length ? (
              <span className="lab-arrow" aria-hidden="true">
                →
              </span>
            ) : i > 0 ? (
              <span className="lab-plus" aria-hidden="true">
                +
              </span>
            ) : null}
            <span className="lab-coef">
              <button type="button" className="btn small" aria-label={`Decrease coefficient of ${t.formula}`} onClick={() => bump(i, -1)} disabled={t.coef <= 1}>
                −
              </button>
              <output aria-live="polite" aria-label={`Coefficient of ${t.formula}`}>{t.coef}</output>
              <button type="button" className="btn small" aria-label={`Increase coefficient of ${t.formula}`} onClick={() => bump(i, 1)}>
                +
              </button>
            </span>
            <Formula f={t.formula} />
          </span>
        ))}
      </div>
      <table className="ledger-table">
        <caption className="small">Atom ledger</caption>
        <thead>
          <tr>
            <th scope="col">Element</th>
            <th scope="col">Left</th>
            <th scope="col">Right</th>
            <th scope="col">Match?</th>
          </tr>
        </thead>
        <tbody>
          {lg.rows.map((r) => (
            <tr key={r.element} className={r.balanced ? 'ok' : 'bad'}>
              <th scope="row">{r.element}</th>
              <td>
                <span className="bar l" style={{ width: `${(r.left / maxCount) * 100}%` }} />
                {r.left}
              </td>
              <td>
                <span className="bar r" style={{ width: `${(r.right / maxCount) * 100}%` }} />
                {r.right}
              </td>
              <td>{r.balanced ? '✓' : '✗'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="result" aria-live="polite">
        {lg.balanced ? (smallest ? 'Balanced, in the smallest whole numbers ✓' : 'Every element matches, but the coefficients share a common factor — divide them all.') : `${lg.rows.filter((r) => !r.balanced).length} element(s) still unequal.`}
      </p>
      <div className="row">
        <button type="button" className="btn" onClick={() => setHint(hintFor(eq))}>
          Hint
        </button>
        <button type="button" className="btn" onClick={() => setShowAns(true)}>
          Show answer
        </button>
        <button type="button" className="btn ghost" onClick={() => choose(k)}>
          Reset
        </button>
        <button type="button" className="btn ghost" onClick={() => choose((k + 1) % LAB_BANK.length)}>
          Next equation
        </button>
      </div>
      {hint ? <p className="small">{hint}</p> : null}
      {showAns ? <p className="small">Answer: {item.answer.join(' : ')} (coefficients in the order written).</p> : null}
    </div>
  );
}

export const balanceLab: SceneDef = {
  id: 'balance-lab',
  title: 'The balancing method, then your turn',
  steps: LAB_STEPS,
  how: 'The ledger shows each element left (faint) and right (solid); the numbered boxes are the order of moves.',
  repr: 'A method summary on propane (an example added by this app), followed by a lab with equations from this chapter.',
  view: (n) => (n ? { w: 380, h: 520 } : { w: 760, h: 340 }),
  Draw: BalanceLabDemo,
  Extra: BalanceLab,
  source: 'app',
  sourceNote: 'The order C → H → O and the smallest-whole-number check follow the lecture; propane and the equation bank are added by this app.',
};

/* ═════════ Review method (Part 25) ═════════ */

const RV_STEPS = [
  { id: 'plan', dur: 5, tech: 'He plans to gather practice questions and work them with the class. First, a video on how to use **UWorld** — but the part he really wants you to see is how to **review**.', simple: 'Doing questions is half the job. Reviewing is the other half.', focus: ['cycle'] },
  { id: 'loop', dur: 9, tech: 'The loop: **read → analyse → answer → read every explanation → write down what went wrong → explain it back** to yourself.', simple: 'Answer, then study every explanation and write down your mistakes.', focus: ['cycle'] },
  { id: 'budget', dur: 5.5, tech: 'Benchmark for a beginner getting about half right: **at least an hour for ten questions**, including review.', simple: 'At first, plan about an hour for ten questions.', focus: ['bars'] },
  { id: 'seventy', dur: 6.5, tech: '“70 questions yesterday!” At that pace that is about **seven hours**. Done in three hours, there are about 2.6 minutes per question — he doubts the review happened.', simple: '70 questions done properly would take most of a day.', focus: ['bars'] },
  { id: 'next', dur: 4, tech: 'Next planned lesson: **VSEPR** (molecular shapes), with **PhET** simulations.', simple: 'Next time: molecule shapes (VSEPR).', focus: ['next'] },
];

const LOOP = [
  ['Read', ''],
  ['Analyse', ''],
  ['Answer', ''],
  ['Read every', 'explanation'],
  ['Write what', 'went wrong'],
  ['Explain it', 'back'],
];

function ReviewMethod({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pp = f.pid('plan');
  const pl = f.pid('loop');
  const pb = f.pid('budget');
  const ps = f.pid('seventy');
  const pn = f.pid('next');
  const cx = narrow ? 190 : 200;
  const cy = narrow ? 178 : 208;
  const rx = narrow ? 118 : 122;
  const ry = narrow ? 100 : 104;
  const bw = narrow ? 104 : 110;
  const bh = 44;
  const node = (i: number) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
  };
  const tokenA = -Math.PI / 2 + pl * 2 * Math.PI;
  const activeNode = pl > 0 && pl < 1 ? Math.min(5, Math.floor(pl * 6 + 0.5) % 6) : -1;
  // time bars
  const bx0 = narrow ? 40 : 450;
  const pxH = narrow ? 38 : 34;
  const by = narrow ? [400, 470, 540] : [106, 186, 266];
  const bars = [
    { label: '10 questions, beginner pace (incl. review)', h: 1, p: fade(pb, 0.1, 0.5), color: 'var(--q-moles)' },
    { label: '70 questions at that pace', h: 7, p: fade(ps, 0.05, 0.45), color: 'var(--q-volume)' },
    { label: '70 questions in 3 hours', h: 3, p: fade(ps, 0.4, 0.7), color: 'var(--bad)' },
  ];
  return (
    <g>
      <Fo id="cycle">
        <g opacity={fade(pp, 0, 0.3)}>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="var(--line2)" strokeWidth={2} strokeDasharray="5 6" />
          {Array.from({ length: 6 }, (_, i) => {
            const a = -Math.PI / 2 + ((i + 0.5) * Math.PI) / 3;
            const x = cx + Math.cos(a) * rx;
            const y = cy + Math.sin(a) * ry;
            const dir = a + Math.PI / 2;
            return <polygon key={i} points={`${x + Math.cos(dir) * 7},${y + Math.sin(dir) * 7} ${x + Math.cos(dir + 2.4) * 7},${y + Math.sin(dir + 2.4) * 7} ${x + Math.cos(dir - 2.4) * 7},${y + Math.sin(dir - 2.4) * 7}`} fill="var(--ink3)" />;
          })}
          {pl > 0 && pl < 1 ? <circle cx={cx + Math.cos(tokenA) * rx} cy={cy + Math.sin(tokenA) * ry} r={8} fill="var(--accent)" /> : null}
          {LOOP.map(([a, b], i) => {
            const p = node(i);
            const on = i === activeNode;
            const review = i >= 3;
            const appear = fade(pp, 0.1 + i * 0.1, 0.3 + i * 0.1);
            return (
              <g key={i} opacity={appear}>
                <rect x={p.x - bw / 2} y={p.y - bh / 2} width={bw} height={bh} rx={12} fill={on ? 'var(--brand)' : review ? 'var(--ok-soft)' : 'var(--panel)'} stroke={on ? 'var(--brand)' : review ? 'var(--ok)' : 'var(--line2)'} strokeWidth={1.6} />
                <T x={p.x} y={b ? p.y - 8 : p.y + 1} size={12.5} weight={800} color={on ? '#fff' : 'var(--ink)'}>
                  {a!}
                </T>
                {b ? (
                  <T x={p.x} y={p.y + 9} size={12.5} weight={800} color={on ? '#fff' : 'var(--ink)'}>
                    {b}
                  </T>
                ) : null}
              </g>
            );
          })}
          <T x={cx} y={cy - 8} size={12} weight={700} color="var(--ink3)">
            review =
          </T>
          <T x={cx} y={cy + 9} size={12} weight={700} color="var(--ok)">
            where you learn
          </T>
        </g>
      </Fo>
      <Fo id="bars">
        <g opacity={fade(pb, 0, 0.2)}>
          <PanelTitle x={bx0} y={by[0]! - 46} text="Time budget (hours)" />
          {[0, 2, 4, 6, 8].map((h) => (
            <g key={h}>
              <line x1={bx0 + h * pxH} x2={bx0 + h * pxH} y1={by[0]! - 24} y2={by[2]! + 22} stroke="var(--line)" strokeDasharray="2 4" />
              <T x={bx0 + h * pxH} y={by[2]! + 36} size={11} color="var(--ink3)">
                {`${h} h`}
              </T>
            </g>
          ))}
          {bars.map((b, i) => {
            const w = b.h * pxH * easeInOut(b.p);
            return (
              <g key={i} opacity={b.p > 0 ? 1 : 0}>
                <T x={bx0} y={by[i]! - 15} size={12} weight={700} anchor="start" color="var(--ink2)">
                  {b.label}
                </T>
                <rect x={bx0} y={by[i]!} width={w} height={18} rx={5} fill={b.color} />
                <T x={bx0 + w + 8} y={by[i]! + 9} size={12} weight={800} anchor="start" color={b.color}>
                  {b.p >= 1 ? `${b.h} h` : ''}
                </T>
              </g>
            );
          })}
          <g opacity={fade(ps, 0.7, 0.95)}>
            <Lbl id="rv-26" x={bx0 + 3 * pxH + 40} y={by[2]! + 9} anchor="start" text={narrow ? '≈ 2.6 min each' : '≈ 2.6 min per question'} size={12} color="var(--bad)" weight={800} />
          </g>
        </g>
      </Fo>
      <Fo id="next">
        <g opacity={fade(pn, 0.1, 0.4)}>
          <Pill x={narrow ? 190 : 580} y={narrow ? 630 : 380} text="Next lesson: VSEPR (PhET simulations)" color="var(--brand)" size={narrow ? 12 : 13} />
        </g>
      </Fo>
      <g opacity={fade(pp, 0.5, 0.8) * (1 - fade(pb, 0, 0.2)) * (narrow ? 1 : 0)}>
        <T x={W / 2} y={340} size={12} color="var(--ink3)">
          the review steps (green) are where the learning happens
        </T>
      </g>
    </g>
  );
}

function PracticePlanner() {
  const [q, setQ] = useState(10);
  const [ticks, setTicks] = useState<boolean[]>([false, false, false, false]);
  const minutes = q * 6;
  const items = ['Read the explanation for every choice — including questions I got right', 'Wrote down what went wrong (content gap, misread, or reasoning slip)', 'Explained the right answer back in my own words', 'Logged the topic to revisit'];
  return (
    <div className="widget">
      <h3>Plan a practice block</h3>
      <p className="small muted">Uses his beginner benchmark of about an hour per ten questions (≈ 6 min each, review included). This is review advice, not timed exam pacing.</p>
      <label className="small" htmlFor="pp-q">
        Questions: <strong>{q}</strong>
      </label>
      <input id="pp-q" type="range" min={5} max={70} step={5} value={q} onChange={(e) => setQ(Number(e.target.value))} />
      <p className="result">
        {q} questions × ≈ 6 min ≈ <strong>{minutes >= 60 ? `${(minutes / 60).toFixed(1)} h` : `${minutes} min`}</strong>
        {q >= 40 ? ' — consider splitting it over several days.' : ''}
      </p>
      <fieldset className="checks">
        <legend className="small">After each block, did you…</legend>
        {items.map((c, i) => (
          <label key={c} className="check-row">
            <input type="checkbox" checked={ticks[i] ?? false} onChange={(e) => setTicks((t) => t.map((v, j) => (j === i ? e.target.checked : v)))} /> {c}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

export const reviewMethod: SceneDef = {
  id: 'review-method',
  title: 'The review loop and a realistic time budget',
  steps: RV_STEPS,
  how: 'The ring is one question’s life cycle; the moving dot walks around it. Green boxes are the review half. The bars compare hours.',
  repr: 'The six-minute-per-question rate is his beginner benchmark (an hour per ten questions including review), not a rule for test day.',
  view: (n) => (n ? { w: 380, h: 660 } : { w: 760, h: 410 }),
  Draw: ReviewMethod,
  Extra: PracticePlanner,
  source: 'lecture',
};

