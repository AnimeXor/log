import { useState, type ReactNode } from 'react';
import { arcPt, easeInOut, lerp } from '../anim/easing';
import { molarMass } from '../science/formula';
import { Atom, Bond, Electron, Pill, T } from './svg';
import { fade, Fo, Lbl, Mark, PanelTitle, type SceneDef, type SceneProps } from './kit';

type MA = { el: string; x: number; y: number; r: number };
type MB = [number, number, number];
interface AcidDef {
  atoms: MA[];
  bonds: MB[];
  /** index of each acidic H and the O it is bonded to */
  acidic: { h: number; o: number }[];
  names: [string, string, string];
}

const H2SO4: AcidDef = {
  atoms: [
    { el: 'S', x: 0, y: 0, r: 15 },
    { el: 'O', x: 0, y: -42, r: 12 },
    { el: 'O', x: 0, y: 42, r: 12 },
    { el: 'O', x: -42, y: 0, r: 12 },
    { el: 'O', x: 42, y: 0, r: 12 },
    { el: 'H', x: -66, y: -18, r: 8 },
    { el: 'H', x: 66, y: -18, r: 8 },
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 2],
    [0, 3, 1],
    [0, 4, 1],
    [3, 5, 1],
    [4, 6, 1],
  ],
  acidic: [
    { h: 5, o: 3 },
    { h: 6, o: 4 },
  ],
  names: ['{H2SO4}', '{HSO4^-}', '{SO4^2-}'],
};

const H2CO3: AcidDef = {
  atoms: [
    { el: 'C', x: 0, y: -6, r: 14 },
    { el: 'O', x: 0, y: -48, r: 12 },
    { el: 'O', x: -38, y: 16, r: 12 },
    { el: 'O', x: 38, y: 16, r: 12 },
    { el: 'H', x: -64, y: 2, r: 8 },
    { el: 'H', x: 64, y: 2, r: 8 },
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1],
    [0, 3, 1],
    [2, 4, 1],
    [3, 5, 1],
  ],
  acidic: [
    { h: 4, o: 2 },
    { h: 5, o: 3 },
  ],
  names: ['{H2CO3}', '{HCO3^-}', '{CO3^2-}'],
};

/** Window within a step during which the k-th proton/electron leaves. */
/** two-decimal rounding that treats 24.305 as 24.31 (binary floats store it as 24.30499…) */
const r2 = (v: number) => (Math.round(v * 100 + 1e-6) / 100).toFixed(2);

const win = (q: number, k: number) => easeInOut(fade(q, 0.12 + k * 0.38, 0.45 + k * 0.38));

function Proton({ x, y, r = 9 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="var(--q-eq)" />
      <text x={x} y={y + 0.5} fontSize={r * 1.05} fontWeight={800} fill="#fff" textAnchor="middle" dominantBaseline="central">
        H⁺
      </text>
    </g>
  );
}

/** An acid molecule that releases its acidic protons into a tally. */
function AcidPanel({ def, cx, cy, q, slotY, glow, t }: { def: AcidDef; cx: number; cy: number; q: number; slotY: number; glow: number; t: number }) {
  const leave = def.acidic.map((_, k) => win(q, k));
  const gone = new Set(def.acidic.filter((_, k) => (leave[k] ?? 0) > 0.02).map((a) => a.h));
  const nameIdx = leave.filter((v) => v > 0.6).length as 0 | 1 | 2;
  const slots = def.acidic.map((_, k) => ({ x: cx + (k - (def.acidic.length - 1) / 2) * 30, y: slotY }));
  return (
    <g>
      {def.bonds.map(([a, b, o], i) => {
        const A = def.atoms[a]!;
        const B = def.atoms[b]!;
        const k = def.acidic.findIndex((ac) => ac.h === b || ac.h === a);
        const op = k >= 0 ? 1 - fade(leave[k] ?? 0, 0, 0.2) : 1;
        return <Bond key={i} a={{ x: cx + A.x, y: cy + A.y }} b={{ x: cx + B.x, y: cy + B.y }} order={o} ra={A.r} rb={B.r} opacity={op} />;
      })}
      {def.atoms.map((a, i) => {
        if (gone.has(i)) return null;
        const k = def.acidic.findIndex((ac) => ac.o === i);
        const charge = k >= 0 && (leave[k] ?? 0) > 0.2 ? '−' : undefined;
        return <Atom key={i} el={a.el} x={cx + a.x} y={cy + a.y} r={a.r} charge={charge} />;
      })}
      {glow > 0
        ? def.acidic.map((ac, k) => {
            if ((leave[k] ?? 0) > 0.02) return null;
            const h = def.atoms[ac.h]!;
            return <circle key={k} cx={cx + h.x} cy={cy + h.y} r={14} fill="none" stroke="var(--q-eq)" strokeWidth={3} opacity={glow * (0.55 + 0.45 * Math.sin(t * 5))} />;
          })
        : null}
      {def.acidic.map((ac, k) => {
        const p = leave[k] ?? 0;
        if (p <= 0.02) return null;
        const h = def.atoms[ac.h]!;
        const pt = arcPt({ x: cx + h.x, y: cy + h.y }, slots[k]!, p, (k === 0 ? 1 : -1) * 40);
        return <Proton key={k} x={pt.x} y={pt.y} r={lerp(8, 10, p)} />;
      })}
      <T x={cx} y={cy + 82} size={17} weight={700}>
        {def.names[nameIdx]}
      </T>
    </g>
  );
}

function MgPanel({ cx, cy, q, slotY, glow, t }: { cx: number; cy: number; q: number; slotY: number; glow: number; t: number }) {
  const leave = [win(q, 0), win(q, 1)];
  const nLeft = leave.filter((v) => v > 0.6).length;
  const r = lerp(24, 12, easeInOut(fade(q, 0.15, 0.85)));
  const slots = [0, 1].map((k) => ({ x: cx + (k - 0.5) * 30, y: slotY }));
  const orbitOp = 1 - fade(q, 0.75, 0.9);
  return (
    <g>
      <circle cx={cx} cy={cy} r={40} fill="none" stroke="var(--line2)" strokeDasharray="3 4" opacity={orbitOp} />
      <Atom el="Mg" x={cx} y={cy} r={r} charge={nLeft === 0 ? undefined : nLeft === 1 ? '+' : '2+'} />
      {[0, 1].map((k) => {
        const p = leave[k] ?? 0;
        const ang = t * 1.4 + k * Math.PI;
        const on = { x: cx + 40 * Math.cos(ang), y: cy + 40 * Math.sin(ang) };
        const pt = p > 0 ? arcPt(on, slots[k]!, p, (k === 0 ? 1 : -1) * 30) : on;
        return (
          <g key={k}>
            {glow > 0 && p <= 0.02 ? <circle cx={on.x} cy={on.y} r={11} fill="none" stroke="var(--q-eq)" strokeWidth={2.5} opacity={glow * (0.55 + 0.45 * Math.sin(t * 5))} /> : null}
            <Electron x={pt.x} y={pt.y} r={lerp(5, 7, p)} />
          </g>
        );
      })}
      <T x={cx} y={cy + 82} size={17} weight={700}>
        {leave[1]! > 0.6 ? '{Mg^2+} + 2e⁻' : leave[0]! > 0.6 ? '{Mg^+} + e⁻' : 'Mg'}
      </T>
    </g>
  );
}

/* ═════════ Equivalents (Part 11) ═════════ */

const EQ_STEPS = [
  { id: 'ask', dur: 4.5, tech: 'Equivalents start with one question: **what part of the reaction do you care about?** For an acid it is the H⁺ it can donate; for a metal being oxidized it is the electrons it gives up.', simple: 'First ask: what do I care about? For acids, protons. For metals like magnesium, electrons.', focus: ['acid1', 'acid2', 'mg'] },
  { id: 'h2so4', dur: 5, tech: '{H2SO4} donates its two acidic protons, one at a time: {H2SO4} → {HSO4^-} → {SO4^2-}. One mole of {H2SO4} supplies **2 mol of H⁺ = 2 equivalents** (complete neutralization).', simple: 'Sulfuric acid gives away 2 protons. So one mole of it counts as 2 equivalents.', focus: ['acid1'] },
  { id: 'h2co3', dur: 5, tech: 'Carbonic acid, {H2CO3}, also has two acidic protons: **2 eq per mol** when both are removed by a base.', simple: 'Carbonic acid can also give 2 protons: 2 equivalents per mole.', focus: ['acid2'] },
  { id: 'mg', dur: 5, tech: 'Same count of two, different target: Mg → {Mg^2+} + 2e⁻. One mole of Mg gives **2 mol of electrons**. The ion is much smaller than the atom once its outer electrons are gone.', simple: 'Magnesium gives away 2 electrons instead of protons. Still 2 equivalents per mole.', focus: ['mg'] },
  { id: 'ew', dur: 6, tech: '**Equivalent weight = molar mass ÷ n.** {H2CO3}: 62.02 g/mol ÷ 2 eq/mol = **31.01 g/eq** — the mass that supplies one mole of H⁺.', simple: 'Equivalent weight = molar mass divided by the number of protons (or electrons). Carbonic acid: 62 ÷ 2 ≈ 31 grams.', focus: ['ew'] },
];

function Equivalents({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const glow = fade(P('ask'), 0.2, 0.5) * (1 - fade(P('h2so4'), 0, 0.15));
  const L = narrow
    ? { a1: { x: 100, y: 108 }, a2: { x: 284, y: 108 }, mg: { x: 190, y: 384 }, title: 30, slot: 246, pill: 282, mgTitle: 304, mgSlot: 518, mgPill: 552, ew: 626 }
    : { a1: { x: 130, y: 128 }, a2: { x: 380, y: 128 }, mg: { x: 630, y: 128 }, title: 40, slot: 270, pill: 306, mgTitle: 40, mgSlot: 270, mgPill: 306, ew: 384 };
  const titles: [string, string, string] = narrow ? ['Sulfuric acid', 'Carbonic acid', 'Magnesium'] : ['Sulfuric acid, {H2SO4}', 'Carbonic acid, {H2CO3}', 'Magnesium metal'];
  const tally = (cx: number, y: number, what: string, n: number, show: number, pillY: number) => (
    <g>
      <T x={cx} y={y - 26} size={12} weight={700} color="var(--q-eq)">
        {what}
      </T>
      {[0, 1].map((k) => (
        <circle key={k} cx={cx + (k - 0.5) * 30} cy={y} r={11} fill="none" stroke="var(--q-eq)" strokeDasharray="3 3" opacity={0.5} />
      ))}
      <g opacity={show}>
        <Pill x={cx} y={pillY} text={`${n} eq per mol`} color="var(--q-eq)" size={13} />
      </g>
    </g>
  );
  const p1 = P('h2so4');
  const p2 = P('h2co3');
  const p3 = P('mg');
  const pe = P('ew');
  const mH2CO3 = molarMass('H2CO3');
  const mH2SO4 = molarMass('H2SO4');
  const mMg = molarMass('Mg');
  return (
    <g>
      <Fo id="acid1">
        <T x={L.a1.x} y={L.title} size={14} weight={800} color="var(--ink2)">
          {titles[0]}
        </T>
        {tally(L.a1.x, L.slot, 'H⁺ released', 2, fade(p1, 0.85, 1), L.pill)}
        <AcidPanel def={H2SO4} cx={L.a1.x} cy={L.a1.y} q={p1} slotY={L.slot} glow={glow} t={f.t} />
      </Fo>
      <Fo id="acid2">
        <T x={L.a2.x} y={L.title} size={14} weight={800} color="var(--ink2)">
          {titles[1]}
        </T>
        {tally(L.a2.x, L.slot, 'H⁺ released', 2, fade(p2, 0.85, 1), L.pill)}
        <AcidPanel def={H2CO3} cx={L.a2.x} cy={L.a2.y} q={p2} slotY={L.slot} glow={glow} t={f.t} />
      </Fo>
      <Fo id="mg">
        <T x={L.mg.x} y={L.mgTitle} size={14} weight={800} color="var(--ink2)">
          {titles[2]}
        </T>
        {tally(L.mg.x, L.mgSlot, 'e⁻ released', 2, fade(p3, 0.85, 1), L.mgPill)}
        <MgPanel cx={L.mg.x} cy={L.mg.y} q={p3} slotY={L.mgSlot} glow={glow} t={f.t} />
        <g opacity={glow}>
          <Lbl id="eq-care-e" x={L.mg.x + (narrow ? 0 : 0)} y={L.mg.y - 58} text="care about: electrons" size={12} color="var(--q-eq)" weight={700} />
        </g>
      </Fo>
      <g opacity={glow}>
        <Lbl id="eq-care-h" x={narrow ? 190 : 255} y={narrow ? 62 : 72} text="care about: acidic protons (H⁺)" size={12} color="var(--q-eq)" weight={700} />
      </g>
      <Fo id="ew">
        <g opacity={fade(pe, 0, 0.25)}>
          <PanelTitle x={narrow ? 16 : 40} y={L.ew - 30} text="Equivalent weight = molar mass ÷ n" />
          {narrow ? (
            <>
              <T x={W / 2} y={L.ew + 2} size={16} weight={700}>
                {`{H2CO3}: ${r2(mH2CO3)} g/mol ÷ 2 eq/mol`}
              </T>
              <g opacity={fade(pe, 0.3, 0.55)}>
                <T x={W / 2} y={L.ew + 30} size={19} weight={800} color="var(--q-eq)">
                  {`= ${r2(mH2CO3 / 2)} g/eq`}
                </T>
              </g>
            </>
          ) : (
            <g>
              <T x={W / 2 - 70} y={L.ew + 2} size={19} weight={700}>
                {`{H2CO3}: ${r2(mH2CO3)} g/mol ÷ 2 eq/mol`}
              </T>
              <g opacity={fade(pe, 0.3, 0.55)}>
                <T x={W / 2 + 175} y={L.ew + 2} size={20} weight={800} color="var(--q-eq)" anchor="start">
                  {`= ${r2(mH2CO3 / 2)} g/eq`}
                </T>
              </g>
            </g>
          )}
          <g opacity={fade(pe, 0.55, 0.8)}>
            <T x={W / 2} y={L.ew + (narrow ? 60 : 36)} size={13} color="var(--ink2)">
              {`{H2SO4}: ${r2(mH2SO4)} ÷ 2 = ${r2(mH2SO4 / 2)} g/eq · Mg: ${r2(mMg)} ÷ 2 = ${r2(mMg / 2)} g/eq`}
            </T>
          </g>
          <g opacity={fade(pe, 0.8, 1)}>
            <Lbl id="eq-units" level="x" x={W / 2} y={L.ew + (narrow ? 84 : 60)} text="(g/mol) ÷ (eq/mol) = g/eq — the “mol” cancels" size={12} color="var(--ink3)" />
          </g>
        </g>
      </Fo>
    </g>
  );
}

const EQ_OPTIONS: { key: string; label: string; formula: string; n: number; unit: 'H⁺' | 'e⁻'; note: string }[] = [
  { key: 'hcl', label: 'HCl (hydrochloric acid)', formula: 'HCl', n: 1, unit: 'H⁺', note: 'One acidic H.' },
  { key: 'h2so4', label: 'H₂SO₄ (sulfuric acid)', formula: 'H2SO4', n: 2, unit: 'H⁺', note: 'Two acidic H (complete neutralization).' },
  { key: 'h2co3', label: 'H₂CO₃ (carbonic acid)', formula: 'H2CO3', n: 2, unit: 'H⁺', note: 'Two acidic H when a base removes both.' },
  { key: 'h3po4', label: 'H₃PO₄ (phosphoric acid)', formula: 'H3PO4', n: 3, unit: 'H⁺', note: 'Three acidic H (complete neutralization).' },
  { key: 'acetic', label: 'CH₃COOH (acetic acid)', formula: 'C2H4O2', n: 1, unit: 'H⁺', note: 'Four H atoms, but only the O–H hydrogen is acidic. The three C–H hydrogens are not.' },
  { key: 'mg', label: 'Mg → Mg²⁺ + 2e⁻', formula: 'Mg', n: 2, unit: 'e⁻', note: 'Two electrons per atom.' },
  { key: 'al', label: 'Al → Al³⁺ + 3e⁻', formula: 'Al', n: 3, unit: 'e⁻', note: 'Three electrons per atom.' },
];

function EquivalentsWhatIf() {
  const [key, setKey] = useState('acetic');
  const [grams, setGrams] = useState(60);
  const o = EQ_OPTIONS.find((x) => x.key === key) ?? EQ_OPTIONS[0]!;
  let M = 0;
  try {
    M = molarMass(o.formula);
  } catch {
    M = 0;
  }
  const ew = M / o.n;
  return (
    <div className="widget">
      <h3>What if? Pick a substance</h3>
      <p className="small muted">Added by this app. Molar masses use the app’s atomic weights (H 1.008, C 12.011, O 15.999, …).</p>
      <div className="row">
        <div className="field">
          <label htmlFor="eq-sub">Substance</label>
          <select id="eq-sub" value={key} onChange={(e) => setKey(e.target.value)}>
            {EQ_OPTIONS.map((x) => (
              <option key={x.key} value={x.key}>
                {x.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="eq-g">Mass (g)</label>
          <input id="eq-g" type="number" min={0} step="any" value={grams} onChange={(e) => setGrams(Math.max(0, Number(e.target.value) || 0))} />
        </div>
      </div>
      <p className="result">
        n = <strong>{o.n}</strong> {o.unit} per particle · M = {r2(M)} g/mol · equivalent weight = {r2(M)} ÷ {o.n} = <strong>{r2(ew)} g/eq</strong>
        <br />
        {grams} g = {(grams / M).toFixed(3)} mol = <strong>{((grams / M) * o.n).toFixed(3)} eq</strong> of {o.unit}
      </p>
      <p className="small">{o.note}</p>
    </div>
  );
}

export const equivalents: SceneDef = {
  id: 'equivalents',
  title: 'Equivalents: count the part you care about',
  steps: EQ_STEPS,
  how: 'Each panel is a flat 2D structure (not to scale). The pink tokens are the units being counted: H⁺ from acids, e⁻ from magnesium. They fly into the tally below each panel.',
  repr: 'The protons shown are those a strong base removes in complete neutralization; in plain water carbonic acid barely ionizes and the second H of H₂SO₄ leaves only partly. Bond-line positions are schematic; the Mg²⁺ ion is drawn about half the atom’s radius (72 pm vs 160 pm).',
  view: (n) => (n ? { w: 380, h: 720 } : { w: 760, h: 460 }),
  Draw: Equivalents,
  Extra: EquivalentsWhatIf,
  mol3d: { keys: ['sulfuric_acid', 'carbonic_acid', 'bicarbonate'], caption: 'Sulfuric acid, carbonic acid and bicarbonate (one proton removed) in 3D.' },
  source: 'lecture',
};

/* ═════════ Normality beakers (Part 13) ═════════ */

const NB_STEPS = [
  { id: 'molarity', dur: 4.5, tech: '**Molarity (M)** = moles of solute ÷ liters of **final solution**. Dissolve the solute, then add solvent up to the 1.00 L mark.', simple: 'Molarity = moles of stuff per liter of the finished solution.', focus: ['left'] },
  { id: 'hcl', dur: 5, tech: 'Left: **1 M HCl**. Each HCl has one acidic H, so 1 mol/L × 1 eq/mol = **1 N**.', simple: 'Hydrochloric acid has one proton per molecule: 1 M is 1 N.', focus: ['left'] },
  { id: 'h2co3', dur: 5.5, tech: 'Right: only **0.5 M {H2CO3}** — half as many molecules — but each has **two** acidic H. 0.5 mol/L × 2 eq/mol = **1 N**.', simple: 'Carbonic acid: half as many molecules, but two protons each. Still 1 N.', focus: ['right'] },
  { id: 'compare', dur: 4.5, tech: 'Same normality, different molarity: **N = n × M**. That is why 1 N {H2CO3} is only 0.5 M.', simple: 'Same proton count, different molecule count. Normality = protons per molecule × molarity.', focus: ['left', 'right', 'formula'] },
  { id: 'h2so4', dur: 5, tech: 'Run it backwards: **2 N {H2SO4}** ÷ 2 eq/mol = **1 M**. Six icons, twelve acidic H.', simple: 'Sulfuric acid at 2 N is 1 M, because each molecule has 2 protons.', focus: ['right', 'formula'] },
  { id: 'capacity', dur: 6.5, tech: 'Caution: normality is **capacity**, not free [H⁺]. In water most {H2CO3} stays intact. Only when a base (OH⁻) is added are all its acidic protons used up — 1 eq per liter.', simple: 'Normality counts the protons the acid could give, not the ones floating free right now. A base pulls them all out.', focus: ['right'] },
];

/** icon positions inside a beaker (relative to beaker centre-x, liquid top) */
const SLOTS6 = [
  [-50, 46],
  [0, 40],
  [50, 48],
  [-48, 112],
  [2, 106],
  [52, 114],
];
const SLOTS3 = [
  [-46, 50],
  [44, 56],
  [0, 106],
];

function HClIcon({ x, y, hOn = 1, ring = 0 }: { x: number; y: number; hOn?: number; ring?: number }) {
  return (
    <g>
      <Bond a={{ x, y }} b={{ x: x + 20, y: y - 8 }} ra={12} rb={7} opacity={hOn} width={2.5} />
      <Atom el="Cl" x={x} y={y} r={12} label={false} />
      {hOn > 0.02 ? <Atom el="H" x={x + 20} y={y - 8} r={7} label={false} opacity={hOn} /> : null}
      {ring > 0 ? <circle cx={x + 20} cy={y - 8} r={11} fill="none" stroke="var(--q-eq)" strokeWidth={2.5} opacity={ring} /> : null}
    </g>
  );
}

/** Small carbonic or sulfuric acid icon; acidic H at left and right. */
function AcidIcon({ x, y, kind, hOn = [1, 1], rings = [0, 0] }: { x: number; y: number; kind: 'co3' | 'so4'; hOn?: number[]; rings?: number[] }) {
  const cEl = kind === 'co3' ? 'C' : 'S';
  const os = kind === 'co3' ? [[0, -16], [-14, 8], [14, 8]] : [[0, -16], [0, 16], [-16, 0], [16, 0]];
  const hs = kind === 'co3' ? [[-26, 2], [26, 2]] : [[-28, -6], [28, -6]];
  const hO = kind === 'co3' ? [1, 2] : [2, 3];
  return (
    <g>
      {os.map(([ox, oy], i) => (
        <Bond key={`b${i}`} a={{ x, y }} b={{ x: x + ox!, y: y + oy! }} order={i === 0 || (kind === 'so4' && i === 1) ? 2 : 1} ra={8} rb={6} width={2} gap={3.5} />
      ))}
      {hs.map(([hx, hy], i) => {
        const o = os[hO[i]!]!;
        return <Bond key={`h${i}`} a={{ x: x + o[0]!, y: y + o[1]! }} b={{ x: x + hx!, y: y + hy! }} ra={6} rb={5} width={2} opacity={hOn[i] ?? 1} />;
      })}
      <Atom el={cEl} x={x} y={y} r={8} label={false} />
      {os.map(([ox, oy], i) => (
        <Atom key={`o${i}`} el="O" x={x + ox!} y={y + oy!} r={6.5} label={false} />
      ))}
      {hs.map(([hx, hy], i) =>
        (hOn[i] ?? 1) > 0.02 ? <Atom key={`a${i}`} el="H" x={x + hx!} y={y + hy!} r={5} label={false} opacity={hOn[i] ?? 1} /> : null,
      )}
      {hs.map(([hx, hy], i) => ((rings[i] ?? 0) > 0 ? <circle key={`r${i}`} cx={x + hx!} cy={y + hy!} r={9} fill="none" stroke="var(--q-eq)" strokeWidth={2.5} opacity={rings[i]} /> : null))}
    </g>
  );
}

function Beaker({ cx, top, w, h, fill, label, children, inside = false }: { cx: number; top: number; w: number; h: number; fill: number; label?: string; children?: ReactNode; inside?: boolean }) {
  const left = cx - w / 2;
  const bottom = top + h;
  const markY = top + 30;
  const levelY = lerp(bottom, markY, fill);
  return (
    <g>
      {fill > 0 ? <rect x={left + 3} y={levelY} width={w - 6} height={bottom - levelY - 3} rx={6} fill="var(--q-volume)" opacity={0.14} /> : null}
      {fill > 0 ? <line x1={left + 3} x2={left + w - 3} y1={levelY} y2={levelY} stroke="var(--q-volume)" strokeWidth={2} opacity={0.6} /> : null}
      <path d={`M${left - 8},${top} L${left},${top + 8} L${left},${bottom - 10} Q${left},${bottom} ${left + 10},${bottom} L${left + w - 10},${bottom} Q${left + w},${bottom} ${left + w},${bottom - 10} L${left + w},${top}`} fill="none" stroke="var(--ink2)" strokeWidth={2.5} strokeLinejoin="round" />
      <line x1={left + w - 26} x2={left + w} y1={markY} y2={markY} stroke="var(--q-volume)" strokeWidth={2} />
      <T x={inside ? left + w - 4 : left + w + 6} y={inside ? markY - 9 : markY} size={inside ? 10.5 : 12} weight={700} color="var(--q-volume)" anchor={inside ? 'end' : 'start'}>
        1.00 L
      </T>
      {children}
      {label ? (
        <T x={cx} y={top - 18} size={15} weight={800}>
          {label}
        </T>
      ) : null}
    </g>
  );
}

function NormalityBeakers({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const pm = P('molarity');
  const ph = P('hcl');
  const pc = P('h2co3');
  const pk = P('compare');
  const ps = P('h2so4');
  const pcap = P('capacity');
  const bw = narrow ? 150 : 180;
  const bh = narrow ? 180 : 190;
  const top = narrow ? 92 : 100;
  const Lx = narrow ? 98 : 170;
  const Rx = narrow ? 282 : 590;
  const liqTop = top + 30;
  const tallyY = top + bh + (narrow ? 32 : 34);
  const bob = (i: number) => Math.sin(f.t * 1.3 + i * 1.7) * 3;
  // which acid is in the right beaker
  const so4 = fade(ps, 0.05, 0.35) * (1 - fade(pcap, 0, 0.2));
  const co3 = 1 - so4;
  const rightN = so4 > 0.5 ? 12 : 6;
  // counting progress
  const hclCount = Math.floor(fade(ph, 0.15, 0.8) * 6 + 0.0001);
  const co3Count = Math.floor(fade(pc, 0.2, 0.85) * 6 + 0.0001);
  const so4Count = Math.floor(fade(ps, 0.4, 0.9) * 12 + 0.0001);
  // base neutralization in the capacity step
  const baseP = (k: number) => easeInOut(fade(pcap, 0.25 + k * 0.1, 0.4 + k * 0.1));
  const neutral = [0, 1, 2, 3, 4, 5].map(baseP);
  const tallyDots = (cx: number, n: number, filled: number, max: number) => {
    const cols = Math.min(max, 6);
    const gap = narrow ? 18 : 22;
    return Array.from({ length: max }, (_, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const x = cx + (col - (cols - 1) / 2) * gap;
      const y = tallyY + row * gap;
      const on = i < filled && i < n;
      return <circle key={i} cx={x} cy={y} r={7} fill={on ? 'var(--q-eq)' : 'none'} stroke="var(--q-eq)" strokeWidth={1.5} strokeDasharray={on ? undefined : '2 3'} opacity={i < n ? 1 : 0} />;
    });
  };
  const readY = tallyY + (narrow ? 66 : 70);
  const rightRead = so4 > 0.5 ? ['1 mol/L × 2 eq/mol', '= 2 N'] : ['0.5 mol/L × 2 eq/mol', '= 1 N'];
  return (
    <g>
      <T x={W / 2} y={18} size={narrow ? 11.5 : 13} color="var(--ink3)">
        each molecule icon = 1/6 mol · each pink dot = 1/6 mol of acidic H
      </T>
      <Fo id="left">
        <Beaker inside={narrow} cx={Lx} top={top} w={bw} h={bh} fill={easeInOut(fade(pm, 0.3, 0.9))} label={ph > 0 ? '1 M HCl' : 'HCl solution'}>
          <g opacity={fade(pm, 0.05, 0.3)}>
            {SLOTS6.map(([dx, dy], i) => {
              const ringOn = ph > 0 && i < hclCount && pk === 0 ? 1 : 0;
              const yy = lerp(top + bh - 30, liqTop + dy!, easeInOut(fade(pm, 0.05, 0.5)));
              return <HClIcon key={i} x={Lx + dx! * (bw / 180) - 8} y={yy + bob(i)} ring={ringOn} />;
            })}
          </g>
        </Beaker>
        <g opacity={fade(pm, 0.5, 0.8) * (1 - fade(ph, 0, 0.2))}>
          <Lbl id="nb-final" x={Lx} y={tallyY + 4} text="volume of the final solution" size={12} color="var(--q-volume)" weight={700} />
        </g>
        <g opacity={fade(ph, 0.1, 0.3)}>{tallyDots(Lx, 6, hclCount, 6)}</g>
        <g opacity={fade(ph, 0.8, 1)}>
          <T x={Lx} y={readY} size={narrow ? 13 : 15} weight={700}>
            1 mol/L × 1 eq/mol
          </T>
          <T x={Lx} y={readY + 22} size={narrow ? 15 : 17} weight={800} color="var(--q-eq)">
            = 1 N
          </T>
        </g>
      </Fo>
      <Fo id="right">
        <Beaker inside={narrow} cx={Rx} top={top} w={bw} h={bh} fill={fade(pc, 0, 0.3)} label={pc > 0 ? (so4 > 0.5 ? '1 M H₂SO₄' : '0.5 M H₂CO₃') : undefined}>
          {pc > 0 ? (
            <g>
              <g opacity={co3 * fade(pc, 0.05, 0.3)}>
                {SLOTS3.map(([dx, dy], i) => {
                  const r1 = pcap > 0 ? 0 : (i * 2 < co3Count ? 1 : 0) * (1 - fade(pk, 0, 0.1));
                  const r2 = pcap > 0 ? 0 : (i * 2 + 1 < co3Count ? 1 : 0) * (1 - fade(pk, 0, 0.1));
                  const hOn = [1 - fade(neutral[i * 2] ?? 0, 0.75, 0.85), 1 - fade(neutral[i * 2 + 1] ?? 0, 0.75, 0.85)];
                  return <AcidIcon key={i} x={Rx + dx! * (bw / 180)} y={liqTop + dy! + bob(i + 3)} kind="co3" rings={[r1, r2]} hOn={hOn} />;
                })}
              </g>
              <g opacity={so4}>
                {SLOTS6.map(([dx, dy], i) => {
                  const r1 = i * 2 < so4Count ? 1 : 0;
                  const r2 = i * 2 + 1 < so4Count ? 1 : 0;
                  const ix = Rx + dx! * (bw / 180);
                  const iy = liqTop + dy! + bob(i + 5);
                  return (
                    <g key={i} transform={`translate(${ix} ${iy}) scale(0.74) translate(${-ix} ${-iy})`}>
                      <AcidIcon x={ix} y={iy} kind="so4" rings={[r1, r2]} />
                    </g>
                  );
                })}
              </g>
              {pcap > 0
                ? SLOTS3.flatMap(([dx, dy], i) =>
                    [0, 1].map((s) => {
                      const k = i * 2 + s;
                      const p = neutral[k] ?? 0;
                      if (p <= 0) return null;
                      const hx = Rx + dx! * (bw / 180) + (s === 0 ? -26 : 26);
                      const hy = liqTop + dy! + 2 + bob(i + 3);
                      const start = { x: Rx + (s === 0 ? -1 : 1) * (bw / 2 + 24), y: top - 6 };
                      const meet = { x: hx + (s === 0 ? -14 : 14), y: hy - 4 };
                      const pos = p < 0.75 ? arcPt(start, meet, p / 0.75, 20) : meet;
                      const water = fade(p, 0.75, 0.9);
                      const drift = fade(p, 0.9, 1);
                      const wpos = { x: lerp(meet.x, Rx + (k - 2.5) * (bw / 7), drift), y: lerp(meet.y, top + bh - 16, drift) };
                      return (
                        <g key={`oh${k}`}>
                          {water < 1 ? (
                            <g opacity={1 - water}>
                              <Atom el="O" x={pos.x} y={pos.y} r={7} label={false} charge="−" />
                              <Atom el="H" x={pos.x + (s === 0 ? -8 : 8)} y={pos.y - 7} r={4.5} label={false} />
                            </g>
                          ) : null}
                          {water > 0 ? (
                            <g opacity={water}>
                              <Atom el="O" x={wpos.x} y={wpos.y} r={7} label={false} />
                              <Atom el="H" x={wpos.x - 8} y={wpos.y + 5} r={4.5} label={false} />
                              <Atom el="H" x={wpos.x + 8} y={wpos.y + 5} r={4.5} label={false} />
                            </g>
                          ) : null}
                        </g>
                      );
                    }),
                  )
                : null}
            </g>
          ) : null}
        </Beaker>
        <g opacity={fade(pc, 0.15, 0.35)}>
          {pcap > 0 ? tallyDots(Rx, 6, neutral.filter((v) => v > 0.8).length, 6) : so4 > 0.5 ? tallyDots(Rx, 12, so4Count, 12) : tallyDots(Rx, 6, co3Count, 6)}
        </g>
        <g opacity={fade(pc, 0.85, 1) * (pcap > 0 ? fade(pcap, 0.85, 1) : 1)}>
          <T x={Rx} y={readY + (rightN === 12 ? 22 : 0)} size={narrow ? 13 : 15} weight={700}>
            {pcap > 0 ? '6 dots neutralized' : rightRead[0]!}
          </T>
          <T x={Rx} y={readY + 22 + (rightN === 12 ? 22 : 0)} size={narrow ? 15 : 17} weight={800} color="var(--q-eq)">
            {pcap > 0 ? 'capacity = 1 N' : rightRead[1]!}
          </T>
        </g>
        <g opacity={fade(pcap, 0.02, 0.2) * (1 - fade(pcap, 0.3, 0.45))}>
          <Lbl id="nb-intact" x={Rx} y={top - 48} text="in water: almost all H₂CO₃ stays intact" size={12} color="var(--ink2)" weight={700} bg />
        </g>
        <g opacity={fade(pcap, 0.25, 0.4) * (1 - fade(pcap, 0.85, 0.95))}>
          <Lbl id="nb-base" x={Rx} y={top - 48} text="add base: OH⁻ + H⁺ → H₂O" size={12} color="var(--q-volume)" weight={700} bg />
        </g>
      </Fo>
      <Fo id="formula">
        <g opacity={fade(pk, 0.2, 0.5)}>
          {narrow ? (
            <g>
              <Pill x={W / 2} y={readY + 70} text="N = n × M" color="var(--brand)" size={15} />
              <T x={W / 2} y={readY + 102} size={13} weight={600} color="var(--ink2)">
                {so4 > 0.5 ? 'M = N ÷ n = 2 ÷ 2 = 1 M' : 'same 1 N · different molarity'}
              </T>
              <Mark x={W / 2 + 70} y={readY + 70} ok size={14} opacity={fade(pk, 0.5, 0.8)} />
            </g>
          ) : (
            <g>
              <Pill x={W / 2 - 5} y={top + bh / 2} text="N = n × M" color="var(--brand)" size={16} />
              <T x={W / 2 - 5} y={top + bh / 2 + 34} size={13} weight={600} color="var(--ink2)">
                {so4 > 0.5 ? 'M = N ÷ n = 2 ÷ 2 = 1 M' : 'same N, different M'}
              </T>
            </g>
          )}
        </g>
      </Fo>
    </g>
  );
}

function SolutionWhatIf() {
  const [mol, setMol] = useState(20);
  const [liters, setLiters] = useState(10);
  const [n, setN] = useState(1);
  const [meq, setMeq] = useState(4);
  const [ion, setIon] = useState(2);
  const M = liters > 0 ? mol / liters : 0;
  return (
    <div className="widget">
      <h3>What if? Build a solution</h3>
      <p className="small muted">Added by this app. The 20 mol / 10 L preset reconstructs the class example (captions give 10 L and an answer of 2 M; the starting amount is missing).</p>
      <div className="row">
        <div className="field">
          <label htmlFor="nb-mol">Solute (mol)</label>
          <input id="nb-mol" type="number" min={0} step="any" value={mol} onChange={(e) => setMol(Math.max(0, Number(e.target.value) || 0))} />
        </div>
        <div className="field">
          <label htmlFor="nb-l">Final solution (L)</label>
          <input id="nb-l" type="number" min={0.001} step="any" value={liters} onChange={(e) => setLiters(Math.max(0.001, Number(e.target.value) || 0.001))} />
        </div>
        <div className="field">
          <label htmlFor="nb-n">Equivalents per mol (n)</label>
          <select id="nb-n" value={n} onChange={(e) => setN(Number(e.target.value))}>
            <option value={1}>1 (HCl, NaOH)</option>
            <option value={2}>2 (H₂SO₄, H₂CO₃, Ca²⁺)</option>
            <option value={3}>3 (H₃PO₄)</option>
          </select>
        </div>
      </div>
      <p className="result">
        M = {mol} mol ÷ {liters} L = <strong>{M.toFixed(3)} M</strong> · N = n × M = {n} × {M.toFixed(3)} = <strong>{(n * M).toFixed(3)} N</strong>
      </p>
      <div className="row">
        <button type="button" className="btn" onClick={() => { setMol(20); setLiters(10); setN(1); }}>
          Class example: 20 mol in 10 L
        </button>
        <button type="button" className="btn" onClick={() => { setMol(0.5); setLiters(1); setN(2); }}>
          0.5 M H₂CO₃
        </button>
        <button type="button" className="btn" onClick={() => { setMol(1); setLiters(1); setN(2); }}>
          1 M H₂SO₄
        </button>
      </div>
      <h3 style={{ marginTop: '1rem' }}>Milliequivalents → millimoles</h3>
      <div className="row">
        <div className="field">
          <label htmlFor="nb-meq">mEq/L</label>
          <input id="nb-meq" type="number" min={0} step="any" value={meq} onChange={(e) => setMeq(Math.max(0, Number(e.target.value) || 0))} />
        </div>
        <div className="field">
          <label htmlFor="nb-ion">Ion charge (eq/mol)</label>
          <select id="nb-ion" value={ion} onChange={(e) => setIon(Number(e.target.value))}>
            <option value={1}>1 (Na⁺, K⁺, Cl⁻)</option>
            <option value={2}>2 (Ca²⁺, Mg²⁺)</option>
            <option value={3}>3 (PO₄³⁻)</option>
          </select>
        </div>
      </div>
      <p className="result">
        {meq} mEq/L ÷ {ion} eq/mol = <strong>{(meq / ion).toFixed(2)} mmol/L</strong>
      </p>
    </div>
  );
}

export const normalityBeakers: SceneDef = {
  id: 'normality-beakers',
  title: 'Normality vs molarity: two 1 N beakers',
  steps: NB_STEPS,
  how: 'Two one-liter beakers seen from the side. Each molecule icon stands for 1/6 mol, so the icon counts are proportional to molarity; pink dots tally the acidic protons (equivalents).',
  repr: 'Icons are not to scale and their motion is schematic. Real 1 L solutions hold about 10²³ molecules. In the last step, hydroxide ions come in from a base; each one takes one acidic H to make water.',
  view: (n) => (n ? { w: 380, h: 540 } : { w: 760, h: 460 }),
  Draw: NormalityBeakers,
  Extra: SolutionWhatIf,
  source: 'mixed',
  sourceNote: '1 N HCl = 1 M, 1 N H₂CO₃ = 0.5 M and 2 N H₂SO₄ = 1 M are from the lecture. The weak-acid capacity step is a scientific clarification added by this app.',
};
