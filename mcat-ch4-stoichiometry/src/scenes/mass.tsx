import { useMemo, useState } from 'react';
import { clamp, easeInOut, easeOut, lerp } from '../anim/easing';
import { element } from '../science/elements';
import { massContributions, molarMass, parseFormula, totalAtoms, FormulaError } from '../science/formula';
import { simplifySteps } from '../science/fraction';
import { Chem } from '../ui/Chem';
import { Atom, T } from './svg';
import { fade, Fo, Lbl, Mark, PanelTitle, type SceneDef, type SceneProps } from './kit';

const RAD: Record<string, number> = { H: 15, C: 21, O: 21, Mg: 22, Cl: 25 };

/* ═════════ Molar-mass builder (Part 2) ═════════ */

const MMB_STEPS = [
  { id: 'w-o', dur: 3.5, tech: 'Water, {H2O}. Start with the oxygen: 1 × 16 = 16.', simple: 'Water. Drop in the oxygen: it weighs 16.', focus: ['water', 'bar'] },
  { id: 'w-h1', dur: 3.5, tech: 'Add one hydrogen and the total is 17 — the class’s first answer. But the subscript 2 says there are **two** H atoms.', simple: 'Add one hydrogen: 17. But the little 2 means there are two hydrogens!', focus: ['water', 'bar'] },
  { id: 'w-h2', dur: 3, tech: 'With the second hydrogen: 2(1) + 16 = **18 u**.', simple: 'Add the second hydrogen: 18.', focus: ['water', 'bar'] },
  { id: 'g-c', dur: 4.5, tech: 'Glucose, {C6H12O6}. Six carbons: 6 × 12 = 72.', simple: 'Glucose. Six carbons, 12 each: 72.', focus: ['glucose', 'bar'] },
  { id: 'g-h', dur: 4.5, tech: 'Twelve hydrogens: 12 × 1 = 12. Running total 84.', simple: 'Twelve hydrogens, 1 each: 12 more. 84 so far.', focus: ['glucose', 'bar'] },
  { id: 'g-o', dur: 4.5, tech: 'Six oxygens: 6 × 16 = 96. Total 72 + 12 + 96 = **180 u** — not the 144 or 140 guessed in class.', simple: 'Six oxygens, 16 each: 96 more. Total 180.', focus: ['glucose', 'bar'] },
  { id: 'mgcl2', dur: 5, tech: 'An ionic compound works the same way: {MgCl2} = 24 + 2 × 35.5 = 95 per formula unit. For ionic compounds the sum is called the **formula weight**.', simple: 'Salts work the same way: MgCl₂ adds up to 95. For salts we call it the formula weight.', focus: ['mgcl2', 'bar'] },
];

interface Drop {
  el: string;
  x: number;
  y: number;
  p: number; // landing progress 0..1
  op: number;
}

function stagger(p: number, i: number, n: number, span = 0.75) {
  const w = (1 - span) / Math.max(1, n - 1);
  const a = i * w;
  return clamp((p - a) / span);
}

function MolarMassBuilder({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const cx = W / 2;
  const phase = P('mgcl2') > 0 ? 'mgcl2' : P('g-c') > 0 ? 'glucose' : 'water';
  const outWater = fade(P('g-c'), 0, 0.25);
  const outGlu = fade(P('mgcl2'), 0, 0.25);

  const drops: Drop[] = [];
  // water
  if (outWater < 1) {
    const xs = narrow ? [130, 205, 260] : [320, 405, 465];
    const y = 170;
    const els = ['O', 'H', 'H'];
    const pp = [P('w-o'), P('w-h1'), P('w-h2')];
    els.forEach((el, i) => drops.push({ el, x: xs[i]!, y, p: easeOut(clamp(pp[i]! / 0.6)), op: 1 - outWater }));
  }
  // glucose rows
  if (P('g-c') > 0 && outGlu < 1) {
    const rows: [string, number, number, number][] = narrow
      ? [['C', 6, 110, 42], ['H', 12, 172, 27], ['O', 6, 234, 42]]
      : [['C', 6, 110, 46], ['H', 12, 170, 34], ['O', 6, 230, 46]];
    const pp = [P('g-c'), P('g-h'), P('g-o')];
    rows.forEach(([el, n, y, sp], r) => {
      for (let i = 0; i < n; i++) {
        const x = cx - ((n - 1) * sp) / 2 + i * sp;
        drops.push({ el, x, y, p: easeOut(stagger(clamp(pp[r]! / 0.85), i, n)), op: fade(P('g-c'), 0, 0.2) * (1 - outGlu) });
      }
    });
  }
  // MgCl2
  if (P('mgcl2') > 0) {
    const xs = narrow ? [120, 195, 265] : [325, 405, 480];
    ['Mg', 'Cl', 'Cl'].forEach((el, i) => drops.push({ el, x: xs[i]!, y: 170, p: easeOut(stagger(clamp(P('mgcl2') / 0.8), i, 3, 0.5)), op: fade(P('mgcl2'), 0, 0.2) }));
  }

  // bar
  const bx0 = narrow ? 30 : 90;
  const bx1 = narrow ? 350 : 690;
  const by = narrow ? 330 : 318;
  const scale = phase === 'water' ? 20 : 200;
  const scaleBlend = phase === 'water' ? 20 : lerp(20, 200, easeInOut(fade(P('g-c'), 0, 0.3)));
  const sc = phase === 'mgcl2' ? 200 : scaleBlend;
  const xOf = (v: number) => bx0 + (v / sc) * (bx1 - bx0);
  const active = drops.filter((d) => (phase === 'water' ? ['O', 'H'].includes(d.el) && outWater < 1 : phase === 'glucose' ? d.op > 0 && P('g-c') > 0 && outGlu < 1 : ['Mg', 'Cl'].includes(d.el)));
  const segs: { el: string; w: number }[] = [];
  let total = 0;
  for (const d of active) {
    const land = clamp((d.p - 0.8) / 0.2);
    const m = element(d.el).rounded * land;
    total += m;
    const last = segs[segs.length - 1];
    if (last && last.el === d.el) last.w += m;
    else segs.push({ el: d.el, w: m });
  }
  let acc = 0;
  const ticks = scale === 20 ? [0, 4, 8, 12, 16, 20] : [0, 40, 80, 120, 160, 200];
  const formula = phase === 'water' ? 'H2O' : phase === 'glucose' ? 'C6H12O6' : 'MgCl2';
  const missing = P('w-h1') > 0.55 && P('w-h2') < 0.2;
  const ghostsOp = fade(P('g-o'), 0.7, 1) * (1 - outGlu);

  const legend: { k: string; text: string; op: number; color: string }[] = [];
  const addLegend = (k: string, text: string, op: number, color: string) => legend.push({ k, text, op, color });
  if (phase === 'water') {
    addLegend('wo', 'O: 1 × 16 = 16', fade(P('w-o'), 0.6, 1), 'O');
    addLegend('wh', P('w-h2') > 0.6 ? 'H: 2 × 1 = 2' : 'H: 1 × 1 = 1 (one H missing)', fade(P('w-h1'), 0.6, 1), 'H');
  } else if (phase === 'glucose') {
    addLegend('gc', 'C: 6 × 12 = 72', fade(P('g-c'), 0.8, 1), 'C');
    addLegend('gh', 'H: 12 × 1 = 12', fade(P('g-h'), 0.8, 1), 'H');
    addLegend('go', 'O: 6 × 16 = 96', fade(P('g-o'), 0.8, 1), 'O');
  } else {
    addLegend('mg', 'Mg: 1 × 24 = 24', fade(P('mgcl2'), 0.3, 0.5), 'Mg');
    addLegend('cl', 'Cl: 2 × 35.5 = 71', fade(P('mgcl2'), 0.6, 0.8), 'Cl');
  }
  const done = phase === 'water' ? P('w-h2') > 0.95 : phase === 'glucose' ? P('g-o') > 0.95 : P('mgcl2') > 0.9;
  const unit = phase === 'mgcl2' ? 'u per formula unit' : 'u per molecule';

  return (
    <g>
      <T x={cx} y={42} size={30} weight={800}>
        {`{${formula}}`}
      </T>
      <Lbl id="mmb-kind" x={cx} y={72} text={phase === 'mgcl2' ? 'ionic compound → formula weight' : phase === 'glucose' ? 'covalent molecule → molecular weight' : 'covalent molecule → molecular weight'} size={13} color="var(--ink2)" />
      <Fo id={phase}>
        {drops.map((d, i) =>
          d.op > 0.01 && d.p > 0 ? <Atom key={`${d.el}${i}`} el={d.el} x={d.x} y={lerp(d.y - 60, d.y, d.p)} r={RAD[d.el] ?? 18} opacity={d.op * Math.min(1, d.p * 3)} charge={d.el === 'Mg' ? '2+' : d.el === 'Cl' ? '−' : undefined} /> : null,
        )}
        {missing ? (
          <g opacity={Math.min(1, (P('w-h1') - 0.55) * 4) * (1 - fade(P('w-h2'), 0, 0.2))}>
            <circle cx={narrow ? 260 : 465} cy={170} r={16} fill="none" stroke="var(--bad)" strokeWidth={2.5} strokeDasharray="4 4" />
            <Lbl id="mmb-miss" x={narrow ? 260 : 465} y={128} text="second H?" size={14} color="var(--bad)" weight={700} />
          </g>
        ) : null}
      </Fo>
      <Fo id="bar">
        <PanelTitle x={bx0} y={by - 44} text="Mass bar (u)" />
        <rect x={bx0} y={by - 16} width={bx1 - bx0} height={32} rx={8} fill="var(--bg3)" />
        {segs.map((s, i) => {
          const x = xOf(acc);
          acc += s.w;
          const w = Math.max(0, xOf(acc) - x);
          return <rect key={i} x={x} y={by - 16} width={w} height={32} fill={element(s.el).color} stroke="var(--atom-stroke)" strokeWidth={1} rx={i === 0 ? 8 : 0} />;
        })}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} x2={xOf(t)} y1={by + 18} y2={by + 26} stroke="var(--line2)" strokeWidth={1.5} />
            <T x={xOf(t)} y={by + 38} size={12} color="var(--ink3)">
              {String(t)}
            </T>
          </g>
        ))}
        {ghostsOp > 0
          ? [140, 144].map((g, k) => (
              <g key={g} opacity={ghostsOp}>
                <line x1={xOf(g)} x2={xOf(g)} y1={by - 26} y2={by + 16} stroke="var(--bad)" strokeWidth={2} strokeDasharray="3 3" />
                <T x={xOf(g) + (k === 0 ? -6 : 6)} y={by - 34} size={12} color="var(--bad)" weight={700} anchor={k === 0 ? 'end' : 'start'}>
                  {`${g} ✗`}
                </T>
              </g>
            ))
          : null}
        <T x={Math.min(bx1 - 4, Math.max(bx0 + 30, xOf(total)))} y={by - 30} size={18} weight={800} color="var(--q-mass)">
          {`${Math.round(total)} u`}
        </T>
        <g opacity={done ? 1 : 0}>
          <Mark x={Math.min(bx1 - 4, Math.max(bx0 + 30, xOf(total))) + (narrow ? 0 : 44)} y={by - (narrow ? 56 : 30)} ok size={18} />
        </g>
        {legend.map((l, i) => {
          const lx = narrow ? 40 : bx0 + i * 200;
          const ly = narrow ? by + 70 + i * 28 : by + 70;
          return (
            <g key={l.k} opacity={l.op}>
              <Atom el={l.color} x={lx + 10} y={ly} r={10} label={false} />
              <T x={lx + 28} y={ly} size={15} anchor="start" weight={600} color={l.text.includes('missing') ? 'var(--bad)' : 'var(--ink)'}>
                {l.text}
              </T>
            </g>
          );
        })}
        <g opacity={done ? 1 : 0}>
          <T x={narrow ? 40 : bx0} y={narrow ? by + 70 + legend.length * 28 + 6 : by + 102} size={15} anchor="start" weight={800} color="var(--q-mass)">
            {`Total = ${phase === 'water' ? 18 : phase === 'glucose' ? 180 : 95} ${unit}`}
          </T>
        </g>
      </Fo>
    </g>
  );
}

function MolarMassWhatIf() {
  const [src, setSrc] = useState('C6H12O6');
  const [precise, setPrecise] = useState(false);
  const result = useMemo(() => {
    try {
      const p = parseFormula(src.trim());
      if (!p.order.length) return null;
      const rows = massContributions(src.trim(), precise ? 'precise' : 'rounded');
      return { rows, total: molarMass(src.trim(), precise ? 'precise' : 'rounded'), atoms: totalAtoms(src.trim()) };
    } catch (e) {
      return { error: e instanceof FormulaError ? e.message : 'Not a formula I can read.' };
    }
  }, [src, precise]);
  const presets = ['H2O', 'C6H12O6', 'CO2', 'MgCl2', 'H2SO4', 'H2CO3', 'NaCl', 'Ca(NO3)2', 'C9H20', 'NH3'];
  return (
    <div className="widget">
      <h3>What if? Build any molar mass</h3>
      <p className="small muted">Added by this app. Type a formula (parentheses allowed, e.g. Ca(NO3)2). Supported elements: the ones used in this chapter.</p>
      <div className="row">
        <div className="field">
          <label htmlFor="mmf">Formula</label>
          <input id="mmf" value={src} onChange={(e) => setSrc(e.target.value)} spellCheck={false} autoCapitalize="off" autoComplete="off" />
        </div>
        <label className="switch">
          <input type="checkbox" checked={precise} onChange={(e) => setPrecise(e.target.checked)} /> Precise IUPAC weights
        </label>
      </div>
      <div className="chips" role="group" aria-label="Example formulas">
        {presets.map((p) => (
          <button key={p} type="button" className="chip-btn" aria-pressed={src === p} onClick={() => setSrc(p)}>
            <Chem f={p} />
          </button>
        ))}
      </div>
      {result && 'error' in result ? (
        <p className="bad" role="status">
          {result.error}
        </p>
      ) : result ? (
        <div className="scroll" tabIndex={0} role="region" aria-label="Molar mass table (scrolls sideways on small screens)">
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Element</th>
                <th scope="col">Count</th>
                <th scope="col">Mass per atom (u)</th>
                <th scope="col">Contribution (u)</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r) => (
                <tr key={r.element}>
                  <td>{r.element}</td>
                  <td>{r.count}</td>
                  <td>{r.perAtom}</td>
                  <td>{precise ? r.subtotal.toFixed(3) : r.subtotal}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" colSpan={3}>
                  Molar mass ({result.atoms} atoms)
                </th>
                <td>
                  <strong>{precise ? result.total.toFixed(3) : result.total} g/mol</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export const molarMassBuilder: SceneDef = {
  id: 'molar-mass-builder',
  title: 'Add up every atom: water, glucose, MgCl₂',
  steps: MMB_STEPS,
  how: 'Atoms drop in one at a time; each one adds its rounded atomic weight to the mass bar below. The bar’s scale changes from 0–20 u for water to 0–200 u for glucose.',
  repr: 'Atom discs are not to scale. Rounded atomic weights (H 1, C 12, O 16, Mg 24, Cl 35.5) are the lecture’s mental-math values. MgCl₂ is drawn as three ions only to count them; in the solid they are part of a lattice.',
  view: (n) => (n ? { w: 380, h: 520 } : { w: 760, h: 440 }),
  Draw: MolarMassBuilder,
  Extra: MolarMassWhatIf,
  source: 'lecture',
  sourceNote: 'Water (the 17 → 18 slip), glucose (144/140 guesses → 180) and MgCl₂ as formula weight are all from the lecture.',
};

/* ═════════ Three columns (Part 7) ═════════ */

const TC_STEPS = [
  { id: 'head', dur: 3.5, tech: 'Given: **48 g of glucose**. A chemist wants the amount in moles, so first build the molar mass with three columns: which element, how many copies, how much per copy.', simple: 'We have 48 g of glucose and want moles. First, a neat table: which atom, how many, how heavy each.', focus: ['table'] },
  { id: 'c', dur: 3.5, tech: 'Carbon: 6 copies × 12 = 72.', simple: 'Carbon: 6 × 12 = 72.', focus: ['table'] },
  { id: 'h', dur: 3.5, tech: 'Hydrogen: 12 copies × 1 = 12.', simple: 'Hydrogen: 12 × 1 = 12.', focus: ['table'] },
  { id: 'o', dur: 3.5, tech: 'Oxygen: 6 copies × 16 = 96.', simple: 'Oxygen: 6 × 16 = 96.', focus: ['table'] },
  { id: 'sum', dur: 3.5, tech: '72 + 12 + 96 = **180** — 180 u per molecule, so 180 g per **mole**. (“180 grams per what? Per mole.”)', simple: 'Add the column: 180 grams in one mole.', focus: ['table'] },
  { id: 'compare', dur: 5, tech: 'Compare your sample with one mole: 48 g out of 180 g is 48/180 of a mole — a little more than a quarter (finished in Parts 8–10).', simple: 'Your 48 g is a little more than a quarter of a full mole (180 g).', focus: ['compare'] },
];

function ThreeColumns({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const tx = narrow ? 14 : 110;
  const cols = narrow ? [64, 76, 90, 122] : [120, 130, 160, 130];
  const heads = narrow ? ['Element', 'Count', 'Each (u)', 'Contribution'] : ['Element', 'How many copies?', 'Mass per copy', 'Contribution'];
  const rowH = narrow ? 46 : 48;
  const ty = narrow ? 30 : 34;
  const rows: { el: string; n: number; m: number; id: string }[] = [
    { el: 'C', n: 6, m: 12, id: 'c' },
    { el: 'H', n: 12, m: 1, id: 'h' },
    { el: 'O', n: 6, m: 16, id: 'o' },
  ];
  const colX = cols.reduce<number[]>((a, _w, i) => (a.push((a[i - 1] ?? tx) + (i ? cols[i - 1]! : 0)), a), []);
  const tw = cols.reduce((a, b) => a + b, 0);
  const sumOp = fade(P('sum'), 0, 0.4);
  // compare
  const cy0 = narrow ? 300 : 300;
  const bx0 = narrow ? 30 : 160;
  const bx1 = narrow ? 350 : 600;
  const cp = P('compare');
  const fillW = ((bx1 - bx0) * 48) / 180 * easeInOut(fade(cp, 0.15, 0.7));
  const headOp = fade(P('head'), 0, 0.4);

  return (
    <g>
      <Fo id="table">
        <g opacity={headOp}>
          <rect x={tx} y={ty} width={tw} height={rowH} rx={10} fill="var(--brand-soft)" />
          {heads.map((h, i) => (
            <T key={h} x={colX[i]! + cols[i]! / 2} y={ty + rowH / 2} size={narrow ? 12.5 : 14} weight={800} color="var(--brand)">
              {h}
            </T>
          ))}
        </g>
        {rows.map((r, ri) => {
          const p = P(r.id);
          const y = ty + rowH * (ri + 1);
          const c1 = fade(p, 0, 0.25);
          const c2 = fade(p, 0.2, 0.45);
          const c3 = fade(p, 0.4, 0.65);
          const c4 = fade(p, 0.65, 0.95);
          const active = p > 0 && p < 1;
          return (
            <g key={r.el}>
              <line x1={tx} x2={tx + tw} y1={y + rowH} y2={y + rowH} stroke="var(--line)" opacity={c1} />
              {active ? <rect x={tx} y={y + 2} width={tw} height={rowH - 4} rx={8} fill="var(--accent)" opacity={0.08} /> : null}
              <g opacity={c1}>
                <Atom el={r.el} x={colX[0]! + cols[0]! / 2} y={y + rowH / 2} r={14} />
              </g>
              <T x={colX[1]! + cols[1]! / 2} y={y + rowH / 2} size={18} weight={700} opacity={c2} color="var(--q-particles)">
                {String(r.n)}
              </T>
              <T x={colX[1]! + cols[1]! + 1} y={y + rowH / 2} size={16} opacity={c3} color="var(--ink3)">
                ×
              </T>
              <T x={colX[2]! + cols[2]! / 2} y={y + rowH / 2} size={18} weight={700} opacity={c3} color="var(--q-mass)">
                {String(r.m)}
              </T>
              <T x={colX[3]! + cols[3]! / 2} y={y + rowH / 2} size={19} weight={800} opacity={c4}>
                {`= ${r.n * r.m}`}
              </T>
            </g>
          );
        })}
        <g opacity={sumOp}>
          <line x1={colX[3]! + 10} x2={colX[3]! + cols[3]! - 10} y1={ty + rowH * 4 + 6} y2={ty + rowH * 4 + 6} stroke="var(--ink)" strokeWidth={2} />
          <T x={colX[3]! + cols[3]! / 2} y={ty + rowH * 4 + 30} size={20} weight={800} color="var(--q-mass)">
            180
          </T>
          <T x={colX[3]! - 8} y={ty + rowH * 4 + 30} size={narrow ? 13 : 15} anchor="end" weight={600} color="var(--ink2)">
            {narrow ? 'g/mol (u per molecule)' : 'grams per mole  ·  (u per molecule)'}
          </T>
        </g>
      </Fo>
      <Fo id="compare">
        <g opacity={fade(cp, 0, 0.2)}>
          <PanelTitle x={bx0} y={cy0 - 10} text="Your sample vs. one mole" />
          <rect x={bx0} y={cy0 + 6} width={bx1 - bx0} height={34} rx={8} fill="var(--bg3)" stroke="var(--q-mass)" strokeDasharray="5 4" />
          <rect x={bx0} y={cy0 + 6} width={fillW} height={34} rx={8} fill="var(--q-mass)" />
          <T x={bx1} y={cy0 + 58} size={14} anchor="end" color="var(--ink2)" weight={600}>
            1 mol glucose = 180 g
          </T>
          <T x={bx0} y={cy0 + 58} size={14} anchor="start" color="var(--q-mass)" weight={800} opacity={fade(cp, 0.5, 0.8)}>
            your 48 g
          </T>
          {[0.25, 1 / 3].map((fr, i) => (
            <g key={i} opacity={fade(cp, 0.6, 0.9)}>
              <line x1={bx0 + (bx1 - bx0) * fr} x2={bx0 + (bx1 - bx0) * fr} y1={cy0} y2={cy0 + 46} stroke="var(--q-moles)" strokeWidth={2} />
              <T x={bx0 + (bx1 - bx0) * fr + (i === 0 ? -4 : 4)} y={cy0 - (narrow ? 0 : 0) - 2 + (i === 0 ? 70 : 70) + 16} size={12} color="var(--q-moles)" weight={700} anchor={i === 0 ? 'end' : 'start'}>
                {i === 0 ? '¼ mol' : '⅓ mol'}
              </T>
            </g>
          ))}
          <T x={W / 2} y={cy0 + (narrow ? 126 : 120)} size={narrow ? 16 : 18} weight={800} opacity={fade(cp, 0.7, 1)}>
            {'48 g ÷ 180 g/mol = 48/180 mol'}
          </T>
        </g>
      </Fo>
    </g>
  );
}

export const threeColumns: SceneDef = {
  id: 'three-columns',
  title: 'Three columns build 180 g/mol, then compare 48 g',
  steps: TC_STEPS,
  how: 'A table fills in left to right, one row per element. Below it, a bar represents one full mole of glucose (180 g); the filled part is your 48 g sample.',
  repr: 'Rounded atomic weights (C 12, H 1, O 16). Bar lengths are drawn to scale (48/180 of the full bar).',
  view: (n) => (n ? { w: 380, h: 450 } : { w: 760, h: 440 }),
  Draw: ThreeColumns,
  source: 'lecture',
};

/* ═════════ Percent composition (Part 17) ═════════ */

const PC_STEPS = [
  { id: 'bar', dur: 4, tech: 'Glucose’s 180 u, split by element: carbon contributes 72, hydrogen 12 and oxygen 96 (from the Part 7 columns).', simple: 'Split glucose’s 180 into its parts: carbon 72, hydrogen 12, oxygen 96.', focus: ['bar'] },
  { id: 'frac', dur: 5, tech: 'Carbon’s share is 72/180. No calculator: divide top and bottom by 6 → 12/30, then by 3 → **4/10**.', simple: 'Carbon’s share: 72 out of 180. Shrink it: 12/30, then 4/10.', focus: ['frac'] },
  { id: 'pct', dur: 4, tech: '4/10 = 0.4 = **40% carbon by mass**. The same columns give hydrogen 12/180 ≈ 6.7% and oxygen 96/180 ≈ 53.3%.', simple: '4/10 is 40%. Carbon is 40% of glucose’s weight.', focus: ['bar', 'frac'] },
  { id: 'atoms', dur: 5, tech: 'A different question: share by **atom count**. Hydrogen is 12 of 24 atoms (50%) but only 6.7% of the mass — it is the lightest atom.', simple: 'Count atoms instead and hydrogen is half of them — but it’s so light it is only a sliver of the weight.', focus: ['bar'] },
  { id: 'back', dur: 3.5, tech: 'Percent composition means **by mass** unless stated otherwise: carbon = 40% of glucose.', simple: 'Percent composition is about weight: carbon is 40%.', focus: ['bar', 'frac'] },
];

function PercentComposition({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const bx0 = narrow ? 24 : 80;
  const bx1 = narrow ? 356 : 680;
  const by = narrow ? 92 : 96;
  const byAtoms = easeInOut(fade(P('atoms'), 0.1, 0.6)) * (1 - easeInOut(fade(P('back'), 0, 0.5)));
  const mass = { C: 72, H: 12, O: 96 };
  const count = { C: 6, H: 12, O: 6 };
  const shares = (['C', 'H', 'O'] as const).map((el) => ({ el, v: lerp(mass[el] / 180, count[el] / 24, byAtoms) }));
  let acc = 0;
  const barOp = fade(P('bar'), 0, 0.3);
  const pctOp = fade(P('pct'), 0.2, 0.6);
  const fy = narrow ? 270 : 284;
  const steps = simplifySteps(72, 180, [6, 3]).slice(0, 3); // the lecture stops at 4/10 = 0.4
  const fp = P('frac');
  const fracShow = (i: number) => fade(fp, 0.1 + i * 0.28, 0.3 + i * 0.28);
  return (
    <g>
      <Fo id="bar">
        <g opacity={barOp}>
          <PanelTitle x={bx0} y={by - 50} text={byAtoms > 0.5 ? 'Share by atom count (24 atoms)' : 'Share by mass (180 u)'} />
          {shares.map((s) => {
            const x = bx0 + acc * (bx1 - bx0);
            acc += s.v;
            const w = s.v * (bx1 - bx0);
            const pct = s.v * 100;
            return (
              <g key={s.el}>
                <rect x={x} y={by - 22} width={w} height={44} fill={element(s.el).color} stroke="var(--atom-stroke)" />
                {w > 34 ? (
                  <T x={x + w / 2} y={by} size={15} weight={800} color={element(s.el).ink}>
                    {s.el}
                  </T>
                ) : null}
                <T x={x + w / 2} y={by + 38} size={narrow ? 12 : 14} weight={700} color={s.el === 'C' ? 'var(--q-mass)' : 'var(--ink2)'}>
                  {byAtoms > 0.5 ? `${count[s.el]} atoms` : `${mass[s.el]} u`}
                </T>
                <g opacity={Math.max(pctOp, byAtoms)}>
                  <T x={x + w / 2} y={by + 58} size={narrow ? 12 : 14} weight={800} color={s.el === 'C' ? 'var(--accent)' : 'var(--ink3)'}>
                    {`${pct.toFixed(pct % 1 < 0.05 || pct % 1 > 0.95 ? 0 : 1)}%`}
                  </T>
                </g>
              </g>
            );
          })}
          <rect x={bx0} y={by - 22} width={bx1 - bx0} height={44} fill="none" stroke="var(--ink)" strokeWidth={1.5} rx={2} />
          <g opacity={fade(P('atoms'), 0.5, 0.8) * (1 - fade(P('back'), 0, 0.4))}>
            <Lbl id="pc-h" x={W / 2} y={by + 86} text="hydrogen: 50% of the atoms, but only 6.7% of the mass" size={narrow ? 12.5 : 14} color="var(--bad)" weight={700} />
          </g>
        </g>
      </Fo>
      <Fo id="frac">
        <g opacity={fade(fp, 0, 0.15)}>
          <PanelTitle x={bx0} y={fy - 56} text="Carbon’s share, no calculator" />
          {steps.map((st, i) => {
            const x = narrow ? 44 + i * 82 : 170 + i * 140;
            const op = i === 0 ? fade(fp, 0, 0.2) : fracShow(i - 1);
            return (
              <g key={i} opacity={op}>
                <T x={x} y={fy - 16} size={24} weight={800}>
                  {String(st.num)}
                </T>
                <line x1={x - 26} x2={x + 26} y1={fy + 2} y2={fy + 2} stroke="var(--ink)" strokeWidth={2.5} />
                <T x={x} y={fy + 22} size={24} weight={800}>
                  {String(st.den)}
                </T>
                {i > 0 ? (
                  <g>
                    <T x={x - (narrow ? 41 : 70)} y={fy + 3} size={narrow ? 16 : 20} color="var(--ink3)">
                      =
                    </T>
                    <T x={x - (narrow ? 41 : 70)} y={fy - 30} size={12} color="var(--q-moles)" weight={700}>
                      {`÷${st.dividedBy}`}
                    </T>
                  </g>
                ) : null}
              </g>
            );
          })}
          <g opacity={pctOp}>
            <T x={narrow ? 44 + 2 * 82 + 34 : 170 + 2 * 140 + 44} y={fy + 3} size={narrow ? 20 : 24} weight={800} color="var(--accent)" anchor="start">
              {narrow ? '= 0.4 = 40%' : '= 0.4 = 40% carbon'}
            </T>
          </g>
        </g>
      </Fo>
    </g>
  );
}

function PercentWhatIf() {
  const [src, setSrc] = useState('C6H12O6');
  const [el, setEl] = useState('C');
  let rows: ReturnType<typeof massContributions> = [];
  let total = 0;
  let err = '';
  try {
    rows = massContributions(src, 'rounded');
    total = molarMass(src, 'rounded');
  } catch (e) {
    err = e instanceof Error ? e.message : 'Unreadable formula';
  }
  const row = rows.find((r) => r.element === el) ?? rows[0];
  const presets = ['C6H12O6', 'H2O', 'CO2', 'NH3', 'H2SO4', 'CH4', 'C2H4O2'];
  return (
    <div className="widget">
      <h3>What if? Percent by mass for any compound</h3>
      <p className="small muted">Added by this app. Rounded atomic weights, as in the lecture.</p>
      <div className="chips" role="group" aria-label="Compound">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            className="chip-btn"
            aria-pressed={src === p}
            onClick={() => {
              setSrc(p);
              const first = parseFormula(p).order[0];
              if (first && !parseFormula(p).order.includes(el)) setEl(first);
            }}
          >
            <Chem f={p} />
          </button>
        ))}
      </div>
      {err ? (
        <p className="bad">{err}</p>
      ) : (
        <>
          <div className="chips" role="group" aria-label="Element">
            {rows.map((r) => (
              <button key={r.element} type="button" className="chip-btn" aria-pressed={row?.element === r.element} onClick={() => setEl(r.element)}>
                {element(r.element).name}
              </button>
            ))}
          </div>
          {row ? (
            <p className="result">
              %{row.element} = ({row.count} × {row.perAtom}) ÷ {total} × 100% = {row.subtotal} ÷ {total} × 100% = <strong>{((row.subtotal / total) * 100).toFixed(1)}%</strong>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

export const percentComposition: SceneDef = {
  id: 'percent-composition',
  title: 'What share of glucose’s mass is carbon?',
  steps: PC_STEPS,
  how: 'A single bar represents one glucose molecule’s 180 u, divided by element in proportion to mass. In step 4 the same bar is redrawn in proportion to atom count, to show why “percent composition” must say by what.',
  repr: 'Bar widths are exact proportions. Hydrogen and oxygen percentages were not calculated in the lecture; they come from the same column totals.',
  view: (n) => (n ? { w: 380, h: 330 } : { w: 760, h: 350 }),
  Draw: PercentComposition,
  Extra: PercentWhatIf,
  source: 'mixed',
  sourceNote: 'Carbon = 72/180 → 12/30 → 4/10 = 40% is from the lecture; the atom-count comparison and H/O percentages are added by this app.',
};
