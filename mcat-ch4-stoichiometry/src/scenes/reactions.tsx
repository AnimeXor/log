import { useState } from 'react';
import { arcPt, easeInOut, lerp } from '../anim/easing';
import { Arrow, Atom, Electron, estimateWidth, Pill, T } from './svg';
import { fade, Fo, Lbl, Mark, PanelTitle, useArrows, type SceneDef, type SceneProps } from './kit';
import { EqLine, Heat, LedgerBars, MOLS, RADIUS, RxnArrow, RxnAtoms, type Centers, type RxnSpec } from './rearrange';

/* ═════════ Explain it back (Part 18) ═════════ */

const FACTS = [
  { id: 'g', text: '48 g glucose', color: 'var(--q-mass)' },
  { id: 'M', text: 'M = 180 g/mol', color: 'var(--q-mass)' },
  { id: 'mol', text: '0.27 mol', color: 'var(--q-moles)' },
  { id: 'NA', text: 'N_A = 6.022 × 10²³ /mol', color: 'var(--q-particles)' },
  { id: 'n', text: '1.6 × 10²³ molecules', color: 'var(--q-particles)' },
];

const EB_STEPS = [
  { id: 'familiar', dur: 4.5, tech: 'Flipping through familiar pages: every fact “looks right” — molar mass, Avogadro’s number, moles. Recognition feels like knowing.', simple: 'Everything looks familiar when you read it.', focus: ['facts'] },
  { id: 'ask', dur: 4.5, tech: 'Now someone asks you, on the spot: **how many glucose molecules are in 48 g?** Isolated facts don’t say which comes first or how they connect.', simple: 'Then someone asks a real question, and the facts don’t line up by themselves.', focus: ['facts', 'q'] },
  { id: 'connect', dur: 6, tech: 'Understanding = putting the pieces **in an order where one leads to the next**: grams ÷ molar mass → moles; moles × N_A → molecules (48/180 ≈ 0.27 mol → ≈ 1.6 × 10²³).', simple: 'Line the facts up so each one leads to the next: grams → moles → molecules.', focus: ['facts'] },
  { id: 'test', dur: 5, tech: 'Test it the way he suggests: cover it and **explain it out loud**. Every gap you hit is something to review.', simple: 'Hide it and explain it out loud. Wherever you get stuck is what you study next.', focus: ['facts'] },
];

function ExplainBack({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pf = f.pid('familiar');
  const pa = f.pid('ask');
  const pc = f.pid('connect');
  const pt = f.pid('test');
  const order = easeInOut(fade(pc, 0, 0.6));
  /* chain slots: quantities (g, mol, molecules) sit on the main line; the two converters (M, N_A) sit beside the arrows they act on */
  const slots: [number, number][] = narrow
    ? [
        [110, 140],
        [270, 210],
        [110, 280],
        [262, 350],
        [130, 420],
      ]
    : [
        [100, 250],
        [245, 160],
        [380, 250],
        [530, 160],
        [660, 250],
      ];
  const scatter = narrow
    ? [
        [100, 130],
        [270, 190],
        [120, 280],
        [262, 340],
        [130, 420],
      ]
    : [
        [150, 140],
        [560, 120],
        [330, 300],
        [600, 290],
        [180, 330],
      ];
  const hide = (i: number) => (pt > 0 && i > 0 ? fade(pt, 0.1 + i * 0.05, 0.25 + i * 0.05) * (1 - fade(pt, 0.55 + i * 0.07, 0.7 + i * 0.07)) : 0);
  const widthOf = (i: number) => Math.min(narrow ? 220 : 180, FACTS[i]!.text.length * 7.2 + 26);
  const links = [
    { from: 0, to: 2, via: 1, op: '÷' },
    { from: 2, to: 4, via: 3, op: '×' },
  ];
  return (
    <g>
      <Fo id="q">
        <g opacity={fade(pa, 0, 0.3)}>
          <T x={W / 2} y={narrow ? 40 : 46} size={narrow ? 15 : 18} weight={800} color="var(--mcat)">
            “How many glucose molecules are in 48 g?”
          </T>
        </g>
      </Fo>
      <Fo id="facts">
        {pc > 0
          ? links.map((l, k) => {
              const a = fade(pc, 0.55 + k * 0.15, 0.75 + k * 0.15);
              if (a <= 0) return null;
              const [x1, y1] = slots[l.from]!;
              const [x2, y2] = slots[l.to]!;
              const [vx, vy] = slots[l.via]!;
              const w1 = widthOf(l.from);
              const w2 = widthOf(l.to);
              const ax1 = narrow ? x1 : x1 + w1 / 2 + 8;
              const ay1 = narrow ? y1 + 24 : y1;
              const ax2 = narrow ? x2 : x2 - w2 / 2 - 8;
              const ay2 = narrow ? y2 - 24 : y2;
              const mx = (ax1 + ax2) / 2;
              const my = (ay1 + ay2) / 2;
              return (
                <g key={k} opacity={a}>
                  <Arrow x1={ax1} y1={ay1} x2={ax2} y2={ay2} color="var(--ink2)" size={9} width={2.5} />
                  <line x1={narrow ? vx - widthOf(l.via) / 2 - 2 : vx} y1={narrow ? vy : vy + 20} x2={narrow ? mx + 14 : mx} y2={narrow ? my : my - 14} stroke="var(--ink3)" strokeWidth={1.5} strokeDasharray="4 4" />
                  <circle cx={mx} cy={my} r={13} fill="var(--brand)" />
                  <T x={mx} y={my + 1} size={16} weight={800} color="#fff">
                    {l.op}
                  </T>
                </g>
              );
            })
          : null}
        {FACTS.map((fa, i) => {
          const [sx, sy] = scatter[i]!;
          const [cx, cy] = slots[i]!;
          const x = lerp(sx!, cx, order);
          const y = lerp(sy!, cy, order) + (order < 1 ? Math.sin(f.t * 0.9 + i * 1.3) * 4 * (1 - order) : 0);
          const op = fade(pf, i * 0.12, 0.25 + i * 0.12);
          const h = hide(i);
          const w = widthOf(i);
          return (
            <g key={fa.id} opacity={op}>
              <rect x={x - w / 2} y={y - 18} width={w} height={36} rx={10} fill="var(--panel)" stroke={fa.color} strokeWidth={2} strokeDasharray={h > 0.5 ? '5 4' : undefined} />
              <g opacity={1 - h}>
                <T x={x} y={y} size={13} weight={700} color={fa.color}>
                  {fa.text}
                </T>
              </g>
              {h > 0 ? (
                <g opacity={h}>
                  <rect x={x - w / 2 + 3} y={y - 15} width={w - 6} height={30} rx={8} fill="var(--panel)" />
                  <T x={x} y={y + 1} size={18} weight={800} color="var(--mcat)">
                    ?
                  </T>
                </g>
              ) : null}
              <g opacity={fade(pf, 0.3, 0.6) * (1 - fade(pa, 0, 0.3))}>
                <Mark x={x + w / 2 + 4} y={y - 22} ok size={12} />
              </g>
            </g>
          );
        })}
        <g opacity={fade(pf, 0.5, 0.8) * (1 - fade(pa, 0, 0.3))}>
          <Lbl id="eb-fam" x={W / 2} y={narrow ? 490 : 395} text="“Looks familiar” ✓ ✓ ✓ … but can you use it?" size={14} color="var(--ink2)" weight={700} />
        </g>
        <g opacity={fade(pa, 0.4, 0.7) * (1 - fade(pc, 0, 0.2))}>
          <Lbl id="eb-gap" x={W / 2} y={narrow ? 490 : 395} text="Which fact comes first? How do they connect?" size={14} color="var(--bad)" weight={700} />
        </g>
        <g opacity={fade(pc, 0.85, 1) * (1 - fade(pt, 0, 0.1))}>
          <T x={W / 2} y={narrow ? 490 : 340} size={13} weight={700} color="var(--ink2)">
            {narrow ? 'g ÷ (g/mol) = mol · mol × (1/mol) = count' : 'grams ÷ (g/mol) = mol   ·   mol × (molecules/mol) = molecules'}
          </T>
        </g>
        <g opacity={fade(pt, 0.05, 0.25)}>
          <Lbl id="eb-out" x={W / 2} y={narrow ? 490 : 340} text={narrow ? 'Cover it — explain it out loud' : 'Cover it — explain it out loud — the gaps show you what to review'} size={14} color="var(--mcat)" weight={700} />
        </g>
      </Fo>
    </g>
  );
}

const EXPLAIN_PROMPTS = [
  {
    q: 'Explain, without notes, why one mole of hydrogen atoms and one mole of carbon atoms have different masses.',
    model: 'A mole is a fixed count (6.022 × 10²³). Each carbon atom is about 12 times heavier than a hydrogen atom, so the same count of carbon atoms weighs about 12 g versus about 1 g for hydrogen.',
    checks: ['Said a mole is a count, not a mass', 'Compared the mass of one atom of each', 'Gave the masses (≈1 g vs ≈12 g)'],
  },
  {
    q: 'Explain how you get from 48 g of glucose to a number of molecules.',
    model: 'Divide grams by molar mass (180 g/mol) to get moles: 48/180 = 4/15 ≈ 0.27 mol. Multiply moles by Avogadro’s number: 0.27 × 6.022 × 10²³ ≈ 1.6 × 10²³ molecules.',
    checks: ['Divided by molar mass first', 'Then multiplied by Avogadro’s number', 'Kept units and the substance name'],
  },
  {
    q: 'Explain why you balance with coefficients and never with subscripts.',
    model: 'A subscript is part of the substance’s identity — H₂O₂ is hydrogen peroxide, not water. A coefficient counts copies of a molecule, so changing it keeps every substance the same while matching the atom totals.',
    checks: ['Subscripts define the substance', 'Coefficients count copies', 'Gave an example (H₂O vs H₂O₂)'],
  },
];

function ExplainWhatIf() {
  const [k, setK] = useState(0);
  const [text, setText] = useState('');
  const [shown, setShown] = useState(false);
  const [ticks, setTicks] = useState<boolean[]>([false, false, false]);
  const p = EXPLAIN_PROMPTS[k]!;
  const go = (n: number) => {
    setK(n);
    setText('');
    setShown(false);
    setTicks([false, false, false]);
  };
  return (
    <div className="widget">
      <h3>Explain it back</h3>
      <p className="small muted">Added by this app. Write (or say) your answer first, then compare. Nothing you type leaves this page.</p>
      <div className="seg" role="group" aria-label="Choose a prompt">
        {EXPLAIN_PROMPTS.map((_, i) => (
          <button key={i} type="button" aria-pressed={i === k} onClick={() => go(i)}>
            Prompt {i + 1}
          </button>
        ))}
      </div>
      <p>
        <strong>{p.q}</strong>
      </p>
      <label className="small" htmlFor="eb-text">
        Your explanation
      </label>
      <textarea id="eb-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} style={{ width: '100%' }} />
      <div className="row">
        <button type="button" className="btn primary" onClick={() => setShown(true)} disabled={shown}>
          Compare with a model answer
        </button>
      </div>
      {shown ? (
        <div>
          <p className="result">{p.model}</p>
          <fieldset className="checks">
            <legend className="small">Did your explanation…</legend>
            {p.checks.map((c, i) => (
              <label key={c} className="check-row">
                <input type="checkbox" checked={ticks[i] ?? false} onChange={(e) => setTicks((t) => t.map((v, j) => (j === i ? e.target.checked : v)))} /> {c}
              </label>
            ))}
          </fieldset>
          <p className="small">{ticks.every(Boolean) ? 'All three — you can use this, not just recognize it.' : `${ticks.filter(Boolean).length} of 3. The missing pieces are what to review next.`}</p>
        </div>
      ) : null}
    </div>
  );
}

export const explainItBack: SceneDef = {
  id: 'explain-it-back',
  title: 'Recognizing a fact vs using it',
  steps: EB_STEPS,
  how: 'Each card is one fact from earlier parts. Colours follow the app’s code: amber mass, teal moles, violet particle counts.',
  repr: 'A study-skills diagram, not chemistry data. The worked numbers come from Parts 6–10.',
  view: (n) => (n ? { w: 380, h: 520 } : { w: 760, h: 420 }),
  Draw: ExplainBack,
  Extra: ExplainWhatIf,
  source: 'mixed',
  sourceNote: 'The recognition-vs-explanation point is from the lecture; the fact chain and prompts are added by this app.',
};

/* ═════════ Combination (Part 19) ═════════ */

const COMB_SPEC: RxnSpec = {
  reactants: [
    { id: 'h2a', mol: 'H2' },
    { id: 'h2b', mol: 'H2' },
    { id: 'o2', mol: 'O2' },
  ],
  products: [
    { id: 'w1', mol: 'H2O' },
    { id: 'w2', mol: 'H2O' },
  ],
  map: { 'o2.0': 'w1.0', 'o2.1': 'w2.0', 'h2a.0': 'w1.1', 'h2a.1': 'w1.2', 'h2b.0': 'w2.1', 'h2b.1': 'w2.2' },
};

const COMB_STEPS = [
  { id: 'skeleton', dur: 4.5, tech: 'Skeleton: {H2} + {O2} → {H2O}. The ledger shows 2 O on the left but only **1 O** on the right (odd).', simple: 'Hydrogen plus oxygen makes water — but the oxygen count doesn’t match yet.', focus: ['eq', 'ledger'] },
  { id: 'wrong', dur: 4.5, tech: 'Tempting but **wrong**: change the subscript to {H2O2}. The oxygen matches, but that is **hydrogen peroxide** — a different substance.', simple: 'Don’t change the small number: H₂O₂ is hydrogen peroxide, not water.', focus: ['mol'] },
  { id: 'fix-o', dur: 4.5, tech: 'Change a **coefficient** instead: **2**{H2O}. Now O is 2 = 2, but H is 2 vs 4.', simple: 'Put a 2 in front of water. Oxygen matches; hydrogen doesn’t yet.', focus: ['eq', 'ledger', 'mol'] },
  { id: 'fix-h', dur: 4, tech: '**2**{H2} on the left: 4 H = 4 H. Balanced: **2{H2} + {O2} → 2{H2O}**.', simple: 'Put a 2 in front of hydrogen. Now everything matches.', focus: ['eq', 'ledger', 'mol'] },
  { id: 'react', dur: 6, tech: 'Combination: two reactants, **one product**. Bonds break, the same six atoms find new partners — nothing is created or destroyed. (Tap an atom to track it.)', simple: 'Watch the atoms swap partners. The same atoms are there at the end.', focus: ['mol', 'ledger'] },
];

function waterGhost(x: number, y: number, op: number, mol = 'H2O') {
  const tpl = MOLS[mol]!;
  return (
    <g opacity={op}>
      {tpl.bonds.map(([i, j], k) => (
        <line key={k} x1={x + tpl.atoms[i]!.x} y1={y + tpl.atoms[i]!.y} x2={x + tpl.atoms[j]!.x} y2={y + tpl.atoms[j]!.y} stroke="var(--ink3)" strokeWidth={2} strokeDasharray="3 4" />
      ))}
      {tpl.atoms.map((a, k) => (
        <Atom key={k} el={a.el} x={x + a.x} y={y + a.y} r={RADIUS[a.el] ?? 14} />
      ))}
    </g>
  );
}

function Combination({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pw = f.pid('wrong');
  const po = f.pid('fix-o');
  const ph = f.pid('fix-h');
  const pr = f.pid('react');
  const two = po > 0.3;
  const twoH = ph > 0.3;
  const centers: Centers = narrow
    ? { h2a: { x: 70, y: 140 }, h2b: { x: 70, y: 200 }, o2: { x: 150, y: 170 }, w1: { x: 270, y: 140 }, w2: { x: 330, y: 200 } }
    : { h2a: { x: 110, y: 130 }, h2b: { x: 110, y: 200 }, o2: { x: 230, y: 165 }, w1: { x: 520, y: 140 }, w2: { x: 630, y: 190 } };
  const L = { H: twoH ? 4 : 2, O: 2 };
  const wrongNow = pw > 0.3 && po === 0;
  const R = { H: two ? 4 : 2, O: two || wrongNow ? 2 : 1 };
  const wrongOp = fade(pw, 0.1, 0.35) * (1 - fade(po, 0, 0.2));
  return (
    <g>
      <Fo id="eq">
        <EqLine
          x={W / 2}
          y={narrow ? 40 : 46}
          size={narrow ? 20 : 24}
          left={[
            { f: 'H2', c: twoH ? 2 : 1, hl: ph > 0 && ph < 1 },
            { f: 'O2', c: 1 },
          ]}
          right={[{ f: pw > 0.3 && po === 0 ? 'H2O2' : 'H2O', c: two ? 2 : 1, hl: po > 0 && po < 1 }]}
        />
        {wrongOp > 0 ? (
          <g opacity={wrongOp}>
            <Mark x={narrow ? 330 : 520} y={narrow ? 40 : 46} ok={false} size={18} />
          </g>
        ) : null}
      </Fo>
      <Fo id="mol">
        <RxnArrow x1={narrow ? 196 : 330} y1={narrow ? 170 : 165} x2={narrow ? 226 : 420} y2={narrow ? 170 : 165} />
        <RxnAtoms
          spec={COMB_SPEC}
          centers={centers}
          molOp={{ h2a: 1, h2b: fade(ph, 0.1, 0.4), o2: 1 }}
          ghostOp={{ w1: pw > 0.3 && po === 0 ? 0 : 1, w2: fade(po, 0.1, 0.4) }}
          pBreak={fade(pr, 0.05, 0.3)}
          pMove={fade(pr, 0.2, 0.8)}
          pForm={fade(pr, 0.75, 0.95)}
        />
        {wrongOp > 0 ? (
          <g>
            {waterGhost(centers.w1!.x, centers.w1!.y, wrongOp * 0.9, 'H2O2')}
            <Lbl id="cb-wrong" x={narrow ? 250 : centers.w1!.x + 40} y={centers.w1!.y + (narrow ? 96 : 52)} text="H₂O₂ = hydrogen peroxide ✗" size={13} color="var(--bad)" weight={800} />
          </g>
        ) : null}
        <g opacity={fade(pr, 0.9, 1)}>
          <Lbl id="cb-kind" x={narrow ? 190 : 575} y={narrow ? 250 : 250} text="2 reactants → 1 product: combination" size={13} color="var(--ink2)" weight={700} />
        </g>
      </Fo>
      <Fo id="ledger">
        <LedgerBars
          x={W / 2}
          y={narrow ? 300 : 300}
          rows={[
            { el: 'H', L: L.H, R: pr > 0 ? 4 : R.H },
            { el: 'O', L: L.O, R: R.O },
          ]}
          colW={narrow ? 120 : 130}
          barMax={50}
          maxCount={4}
        />
      </Fo>
    </g>
  );
}

export const combination: SceneDef = {
  id: 'combination',
  title: 'Combination: 2H₂ + O₂ → 2H₂O',
  steps: COMB_STEPS,
  how: 'Dashed outlines show the products we are aiming for. The ledger below compares atom counts: faint bars = left side (reactants), solid bars = right side (products).',
  repr: 'Atom bookkeeping, not the reaction mechanism: real hydrogen combustion runs through radical chain steps and needs ignition. Water is drawn bent (104.5°); sizes are not to scale.',
  view: (n) => (n ? { w: 380, h: 430 } : { w: 760, h: 420 }),
  Draw: Combination,
  mol3d: { keys: ['hydrogen', 'oxygen', 'water', 'hydrogen_peroxide'], caption: 'H₂, O₂, H₂O — and H₂O₂, the different substance you get by changing a subscript.' },
  source: 'lecture',
};

/* ═════════ Decomposition (Part 19) ═════════ */

const DEC_SPEC: RxnSpec = {
  reactants: [
    { id: 'w1', mol: 'H2O' },
    { id: 'w2', mol: 'H2O' },
  ],
  products: [
    { id: 'h2a', mol: 'H2' },
    { id: 'h2b', mol: 'H2' },
    { id: 'o2', mol: 'O2' },
  ],
  map: { 'w1.0': 'o2.0', 'w2.0': 'o2.1', 'w1.1': 'h2a.0', 'w1.2': 'h2a.1', 'w2.1': 'h2b.0', 'w2.2': 'h2b.1' },
};

const DEC_STEPS = [
  { id: 'start', dur: 4, tech: '**Decomposition** runs the other way: one starting substance breaks into two or more products. Illustration: water.', simple: 'Decomposition: one thing breaks apart into pieces.', focus: ['mol'] },
  { id: 'energy', dur: 4, tech: 'It needs an energy input — for water, an electric current (electrolysis).', simple: 'Breaking water apart takes energy, such as electricity.', focus: ['mol'] },
  { id: 'split', dur: 6, tech: '2{H2O} → 2{H2} + {O2}: the same six atoms, new partners. AB → A + B.', simple: 'Two waters become two hydrogen molecules and one oxygen molecule.', focus: ['mol', 'eq'] },
];

function Decomposition({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pe = f.pid('energy');
  const ps = f.pid('split');
  const centers: Centers = narrow
    ? { w1: { x: 80, y: 130 }, w2: { x: 80, y: 210 }, h2a: { x: 270, y: 110 }, h2b: { x: 270, y: 170 }, o2: { x: 290, y: 236 } }
    : { w1: { x: 170, y: 130 }, w2: { x: 170, y: 210 }, h2a: { x: 540, y: 110 }, h2b: { x: 540, y: 180 }, o2: { x: 640, y: 150 } };
  const bolt = fade(pe, 0.1, 0.4) * (1 - fade(ps, 0.6, 0.9));
  return (
    <g>
      <Fo id="eq">
        <EqLine x={W / 2} y={narrow ? 40 : 46} size={narrow ? 20 : 24} left={[{ f: 'H2O', c: 2 }]} right={[{ f: 'H2', c: 2 }, { f: 'O2', c: 1 }]} />
        <T x={W / 2} y={narrow ? 312 : 300} size={16} weight={800} color="var(--brand)">
          AB → A + B
        </T>
      </Fo>
      <Fo id="mol">
        <RxnArrow x1={narrow ? 160 : 290} y1={170} x2={narrow ? 210 : 440} y2={170} label={pe > 0.3 ? 'energy in' : undefined} />
        {bolt > 0 ? (
          <g opacity={bolt} transform={`translate(${narrow ? 185 : 365} ${narrow ? 205 : 210})`}>
            <polygon points="-6,-26 8,-26 0,-6 12,-6 -10,26 -2,2 -12,2" fill="var(--q-energy)" />
          </g>
        ) : null}
        <RxnAtoms spec={DEC_SPEC} centers={centers} molOp={{ w1: 1, w2: 1 }} ghostOp={{ h2a: fade(ps, 0, 0.15), h2b: fade(ps, 0, 0.15), o2: fade(ps, 0, 0.15) }} pBreak={fade(ps, 0.05, 0.3)} pMove={fade(ps, 0.2, 0.8)} pForm={fade(ps, 0.75, 0.95)} />
      </Fo>
      <Lbl id="dec-key" level="x" x={W / 2} y={narrow ? 344 : 332} text="illustration chosen by this app (electrolysis of water)" size={12} color="var(--ink3)" />
    </g>
  );
}

export const decomposition: SceneDef = {
  id: 'decomposition',
  title: 'Decomposition: one reactant, several products',
  steps: DEC_STEPS,
  how: 'Same conventions as combination: reactants left, products right, dashed outlines show where atoms are heading.',
  repr: 'The lecture’s decomposition board example can’t be identified from the captions; electrolysis of water is an illustration chosen by this app. In a real electrolysis cell H₂ and O₂ form at different electrodes.',
  view: (n) => (n ? { w: 380, h: 360 } : { w: 760, h: 350 }),
  Draw: Decomposition,
  source: 'app',
};

/* ═════════ Combustion (Part 20) ═════════ */

const CMB_SPEC: RxnSpec = {
  reactants: [
    { id: 'ch4', mol: 'CH4' },
    { id: 'o2a', mol: 'O2' },
    { id: 'o2b', mol: 'O2' },
  ],
  products: [
    { id: 'co2', mol: 'CO2' },
    { id: 'w1', mol: 'H2O' },
    { id: 'w2', mol: 'H2O' },
  ],
  map: { 'ch4.0': 'co2.1', 'ch4.1': 'w1.1', 'ch4.2': 'w1.2', 'ch4.3': 'w2.1', 'ch4.4': 'w2.2', 'o2a.0': 'co2.0', 'o2a.1': 'co2.2', 'o2b.0': 'w1.0', 'o2b.1': 'w2.0' },
};

const CMB_STEPS = [
  { id: 'skeleton', dur: 4.5, tech: 'Complete combustion of a **hydrocarbon** (C and H only) with plenty of {O2} gives {CO2} and {H2O}. Fuel here: methane, {CH4}. Carbon already matches: 1 = 1.', simple: 'Burn methane with oxygen: you get carbon dioxide and water. Carbon already matches.', focus: ['eq', 'ledger'] },
  { id: 'h', dur: 4, tech: 'Four H on the left → **2**{H2O} on the right.', simple: 'Four hydrogens need two waters.', focus: ['eq', 'ledger', 'mol'] },
  { id: 'o', dur: 4.5, tech: 'Now count product oxygen: 2 (in {CO2}) + 2 (in the waters) = 4 → **2**{O2}. Balanced: {CH4} + 2{O2} → {CO2} + 2{H2O}.', simple: 'The products have 4 oxygens, so use 2 O₂.', focus: ['eq', 'ledger', 'mol'] },
  { id: 'burn', dur: 6.5, tech: 'Bonds break and re-form; the products are much lower in energy, and the difference is released as **heat**.', simple: 'The atoms rearrange and heat comes out.', focus: ['mol'] },
  { id: 'agent', dur: 4.5, tech: '{O2} is the **oxidizing agent**: it accepts electrons as the fuel is oxidized.', simple: 'Oxygen is the oxidizing agent — it pulls electrons from the fuel.', focus: ['mol'] },
];

function Combustion({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const ph = f.pid('h');
  const po = f.pid('o');
  const pb = f.pid('burn');
  const pa = f.pid('agent');
  const twoW = ph > 0.3;
  const twoO = po > 0.3;
  const centers: Centers = narrow
    ? { ch4: { x: 70, y: 150 }, o2a: { x: 150, y: 120 }, o2b: { x: 150, y: 190 }, co2: { x: 290, y: 105 }, w1: { x: 250, y: 190 }, w2: { x: 320, y: 190 } }
    : { ch4: { x: 110, y: 160 }, o2a: { x: 230, y: 120 }, o2b: { x: 230, y: 200 }, co2: { x: 560, y: 115 }, w1: { x: 520, y: 205 }, w2: { x: 630, y: 205 } };
  const rows = [
    { el: 'C', L: 1, R: 1 },
    { el: 'H', L: 4, R: twoW ? 4 : 2 },
    { el: 'O', L: twoO ? 4 : 2, R: twoW ? 4 : 3 },
  ];
  return (
    <g>
      <Fo id="eq">
        <EqLine
          x={W / 2}
          y={36}
          size={narrow ? 18 : 24}
          left={[
            { f: 'CH4', c: 1 },
            { f: 'O2', c: twoO ? 2 : 1, hl: po > 0 && po < 1 },
          ]}
          right={[
            { f: 'CO2', c: 1 },
            { f: 'H2O', c: twoW ? 2 : 1, hl: ph > 0 && ph < 1 },
          ]}
        />
      </Fo>
      <Fo id="mol">
        <RxnArrow x1={narrow ? 196 : 330} y1={narrow ? 152 : 160} x2={narrow ? 222 : 430} y2={narrow ? 152 : 160} />
        <RxnAtoms
          spec={CMB_SPEC}
          centers={centers}
          molOp={{ ch4: 1, o2a: 1, o2b: fade(po, 0.1, 0.4) }}
          ghostOp={{ co2: 1, w1: 1, w2: fade(ph, 0.1, 0.4) }}
          pBreak={fade(pb, 0.05, 0.3)}
          pMove={fade(pb, 0.2, 0.75)}
          pForm={fade(pb, 0.7, 0.9)}
        />
        <Heat x={narrow ? 285 : 575} y={narrow ? 150 : 175} p={pb > 0.6 ? (pb - 0.6) * 2.5 + (f.t % 4) / 4 : 0} r0={narrow ? 68 : 72} r1={narrow ? 78 : 86} spread={narrow ? 0.75 : 1.1} />
        <g opacity={fade(pb, 0.75, 0.95)}>
          <Lbl id="cmb-heat" x={narrow ? 285 : 575} y={narrow ? 246 : 256} text="heat released" size={13} color="var(--q-energy)" weight={800} />
        </g>
        <g opacity={fade(pa, 0.1, 0.4)}>
          <Pill x={narrow ? 105 : 200} y={narrow ? 246 : 250} text={narrow ? 'O₂ = oxidizing agent' : 'O₂ = oxidizing agent (takes electrons)'} color="var(--q-volume)" size={narrow ? 12 : 13} />
        </g>
      </Fo>
      <Fo id="ledger">
        <LedgerBars x={W / 2} y={narrow ? 300 : 300} rows={rows} colW={narrow ? 100 : 120} barMax={44} maxCount={4} />
      </Fo>
    </g>
  );
}

export const combustion: SceneDef = {
  id: 'combustion',
  title: 'Combustion: CH₄ + 2O₂ → CO₂ + 2H₂O + heat',
  steps: CMB_STEPS,
  how: 'Reactants left, products right; dashed outlines are the products being built. The ledger compares each element left (faint) vs right (solid).',
  repr: 'Atom bookkeeping, not the radical mechanism of a flame. The fuel’s name isn’t spoken in the captions; methane is the reconstruction consistent with his counts.',
  view: (n) => (n ? { w: 380, h: 420 } : { w: 760, h: 420 }),
  Draw: Combustion,
  mol3d: { keys: ['methane', 'oxygen', 'co2', 'water'], caption: 'Methane, oxygen, carbon dioxide and water.' },
  source: 'mixed',
  sourceNote: 'Combustion products and balancing logic are from the lecture; the fuel CH₄ is reconstructed from his atom counts.',
};

/* ═════════ ATP and energy (Part 20) ═════════ */

const ATP_STEPS = [
  { id: 'burn', dur: 5, tech: 'Burning glucose: {C6H12O6} + 6{O2} → 6{CO2} + 6{H2O}. One big drop in energy, all released at once as **heat**.', simple: 'Burn sugar in a flame: all the energy comes out at once as heat.', focus: ['burn'] },
  { id: 'stairs', dur: 5, tech: 'A cell oxidizes the same fuel to the same products — same overall drop — but in **many controlled steps**.', simple: 'Your cells take the same drop as a staircase of small steps.', focus: ['stairs'] },
  { id: 'capture', dur: 6, tech: 'At some steps the energy released drives **ADP + Pᵢ → ATP**. Only part is captured; the rest still leaves as heat.', simple: 'Some steps are used to make ATP. The rest is heat.', focus: ['stairs'] },
  { id: 'atp', dur: 6, tech: 'ATP hydrolysis: **breaking** the P–O bond **costs** energy (uphill); forming new, more stable bonds and hydrating the products releases more. Net: ATP + {H2O} → ADP + Pᵢ, ΔG°′ ≈ −30.5 kJ/mol.', simple: 'Breaking a bond takes energy. ATP gives energy because the products end up more stable overall.', focus: ['atp'] },
];

function AtpEnergy({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pb = f.pid('burn');
  const ps = f.pid('stairs');
  const pc = f.pid('capture');
  const pa = f.pid('atp');
  const top = narrow ? 70 : 70;
  const bottom = narrow ? 250 : 300;
  const showEnergy = 1 - fade(pa, 0, 0.25);
  // burn panel
  const bx = narrow ? 70 : 120;
  const drop = easeInOut(fade(pb, 0.15, 0.6));
  // stairs panel
  const sx0 = narrow ? 150 : 300;
  const sx1 = narrow ? 300 : 560;
  const nSteps = 8;
  const stepW = (sx1 - sx0) / nSteps;
  const stepH = (bottom - top) / nSteps;
  const ballK = Math.min(nSteps, fade(ps, 0.1, 0.95) * nSteps + fade(pc, 0, 0.001) * nSteps);
  const capture = [1, 3, 5, 6];
  const atpCount = capture.filter((k) => fade(pc, 0.05, 0.9) * nSteps > k).length;
  // ATP panel
  const ax0 = narrow ? 40 : 120;
  const ax1 = narrow ? 350 : 660;
  const ay0 = narrow ? 120 : 150;
  const yHigh = ay0;
  const yBump = ay0 - (narrow ? 50 : 60);
  const yLow = ay0 + (narrow ? 110 : 140);
  const curve = (t: number) => {
    // energy profile: high → bump (bond breaking) → low
    const x = lerp(ax0, ax1, t);
    let y: number;
    if (t < 0.22) y = yHigh;
    else if (t < 0.4) y = lerp(yHigh, yBump, easeInOut((t - 0.22) / 0.18));
    else if (t < 0.72) y = lerp(yBump, yLow, easeInOut((t - 0.4) / 0.32));
    else y = yLow;
    return { x, y };
  };
  const drawn = fade(pa, 0.1, 0.8);
  const greenX = lerp(ax0, ax1, narrow ? 0.76 : 0.78);
  const netX = ax0 + 26;
  const pts = Array.from({ length: 41 }, (_, i) => curve((i / 40) * drawn));
  return (
    <g>
      <g opacity={showEnergy}>
        <line x1={narrow ? 20 : 40} x2={narrow ? 20 : 40} y1={top - 20} y2={bottom + 10} stroke="var(--line2)" strokeWidth={2} />
        <polygon points={`${narrow ? 20 : 40},${top - 28} ${narrow ? 15 : 35},${top - 18} ${narrow ? 25 : 45},${top - 18}`} fill="var(--line2)" />
        <T x={narrow ? 12 : 30} y={(top + bottom) / 2} size={12} weight={700} color="var(--ink3)" transform={`rotate(-90 ${narrow ? 12 : 30} ${(top + bottom) / 2})`}>
          energy
        </T>
        <Fo id="burn">
          <g opacity={fade(pb, 0, 0.2)}>
            <line x1={bx - 40} x2={bx + 40} y1={top} y2={top} stroke="var(--ink)" strokeWidth={3} />
            <T x={bx} y={top - 14} size={12} weight={700}>
              glucose + 6 O₂
            </T>
            <line x1={bx - 40} x2={bx + 40} y1={bottom} y2={bottom} stroke="var(--ink)" strokeWidth={3} />
            <T x={bx} y={bottom + 16} size={12} weight={700}>
              6 CO₂ + 6 H₂O
            </T>
            <circle cx={bx} cy={lerp(top - 10, bottom - 10, drop)} r={9} fill="var(--accent)" />
            <Heat x={bx} y={bottom - 10} p={fade(pb, 0.55, 1) > 0 ? fade(pb, 0.55, 1) + (f.t % 3) / 3 : 0} n={7} r0={20} r1={60} />
            <g opacity={fade(pb, 0.6, 0.9)}>
              <Lbl id="atp-burn" x={bx} y={bottom + 38} text="one drop: all heat" size={12} color="var(--q-energy)" weight={800} />
            </g>
          </g>
        </Fo>
        <Fo id="stairs">
          <g opacity={fade(ps, 0, 0.2)}>
            <T x={(sx0 + sx1) / 2} y={top - 26} size={13} weight={800} color="var(--ink2)">
              {narrow ? 'Cell: many small steps' : 'Cell: same drop, many controlled steps'}
            </T>
            {Array.from({ length: nSteps }, (_, k) => {
              const x = sx0 + k * stepW;
              const y = top + k * stepH;
              return <path key={k} d={`M${x},${y} L${x + stepW},${y} L${x + stepW},${y + stepH}`} fill="none" stroke="var(--ink)" strokeWidth={2.5} />;
            })}
            {(() => {
              const k = Math.min(nSteps - 1, Math.floor(ballK));
              const fr = ballK - Math.floor(ballK);
              const x = sx0 + (k + Math.min(1, fr * 1.4)) * stepW - 8;
              const y = top + k * stepH - 9 + (fr > 0.7 ? easeInOut((fr - 0.7) / 0.3) * stepH : 0);
              return <circle cx={Math.min(sx1 - 8, x)} cy={Math.min(bottom - 9, y)} r={9} fill="var(--accent)" />;
            })()}
            {capture.map((k, i) => {
              const on = i < atpCount;
              const x = sx0 + (k + 1) * stepW;
              const y = top + (k + 0.5) * stepH;
              return (
                <g key={k} opacity={on ? 1 : pc > 0 ? 0.25 : 0}>
                  <Arrow x1={x + 4} y1={y} x2={x + 26} y2={y - 14} color="var(--q-moles)" size={7} width={2} />
                  <Pill x={x + 46} y={y - 18} text="ATP" color="var(--q-moles)" size={11} />
                </g>
              );
            })}
            {pc > 0
              ? [0, 2, 4, 7].map((k) => {
                  const x = sx0 + (k + 0.6) * stepW;
                  const y = top + (k + 1) * stepH;
                  return <Heat key={k} x={x} y={y} p={fade(pc, 0.2, 1) > 0 ? 0.4 + ((f.t + k) % 3) / 3 : 0} n={3} r0={6} r1={22} />;
                })
              : null}
            <g opacity={fade(pc, 0.6, 0.9)}>
              <Lbl id="atp-cap" x={(sx0 + sx1) / 2} y={bottom + 38} text="some energy → ATP · the rest → heat" size={12} color="var(--q-moles)" weight={800} />
            </g>
          </g>
        </Fo>
      </g>
      <Fo id="atp">
        <g opacity={fade(pa, 0.05, 0.25)}>
          <T x={W / 2} y={narrow ? 36 : 44} size={14} weight={800} color="var(--ink2)">
            ATP + H₂O → ADP + Pᵢ (schematic energy diagram)
          </T>
          <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" />
          <T x={ax0 + 4} y={yHigh - 16} size={12} weight={700} anchor="start">
            ATP + H₂O
          </T>
          <g opacity={fade(pa, 0.25, 0.4)}>
            <Arrow x1={lerp(ax0, ax1, 0.31)} y1={yHigh} x2={lerp(ax0, ax1, 0.31)} y2={yBump + 6} color="var(--bad)" size={8} width={2.2} />
            <T x={lerp(ax0, ax1, 0.31) - (narrow ? 70 : 8)} y={yBump - 16} size={12} weight={800} color="var(--bad)" anchor={narrow ? 'start' : 'middle'}>
              breaking bonds costs energy
            </T>
          </g>
          <g opacity={fade(pa, 0.55, 0.75)}>
            <line x1={lerp(ax0, ax1, 0.4)} x2={greenX} y1={yBump} y2={yBump} stroke="var(--line2)" strokeDasharray="4 4" />
            <Arrow x1={greenX} y1={yBump} x2={greenX} y2={yLow - 4} color="var(--ok)" size={8} width={2.2} />
            <T x={greenX + 10} y={(yBump + yLow) / 2 - 8} size={narrow ? 11 : 12} weight={800} color="var(--ok)" anchor="start">
              {narrow ? 'new bonds' : 'forming new, more stable'}
            </T>
            <T x={greenX + 10} y={(yBump + yLow) / 2 + 8} size={narrow ? 11 : 12} weight={800} color="var(--ok)" anchor="start">
              {narrow ? 'release more' : 'bonds releases more'}
            </T>
          </g>
          <g opacity={fade(pa, 0.8, 0.95)}>
            <T x={ax1 - 10} y={yLow + 18} size={12} weight={700} anchor="end">
              ADP + Pᵢ
            </T>
            <line x1={ax0 + 10} x2={lerp(ax0, ax1, 0.62)} y1={yLow} y2={yLow} stroke="var(--line2)" strokeDasharray="4 4" />
            <Arrow x1={netX} y1={yHigh + 4} x2={netX} y2={yLow - 4} color="var(--q-energy)" size={8} width={2.5} />
            <T x={netX + 10} y={(yHigh + yLow) / 2 - 2} size={narrow ? 12 : 13} weight={800} color="var(--q-energy)" anchor="start">
              net ΔG°′
            </T>
            <T x={netX + 10} y={(yHigh + yLow) / 2 + 16} size={narrow ? 12 : 13} weight={800} color="var(--q-energy)" anchor="start">
              ≈ −30.5 kJ/mol
            </T>
          </g>
        </g>
      </Fo>
    </g>
  );
}

export const atpEnergy: SceneDef = {
  id: 'atp-energy',
  title: 'Burning vs respiration, and what ATP really does',
  steps: ATP_STEPS,
  how: 'Energy runs vertically (higher = more energy). The ball is the system dropping from reactants to products.',
  repr: 'Schematic and not to scale: the real staircase has dozens of steps, and roughly 30–32 ATP form per glucose. The ATP diagram shows the bookkeeping (bond breaking costs, bond forming pays), not a measured reaction profile. ΔG°′ ≈ −30.5 kJ/mol is an approximate textbook value added by this app.',
  view: (n) => (n ? { w: 380, h: 320 } : { w: 760, h: 380 }),
  Draw: AtpEnergy,
  source: 'mixed',
  sourceNote: 'Burning vs cells capturing energy as ATP is from the lecture. The overall respiration equation, the ATP energy diagram and the −30.5 kJ/mol value are added by this app (the lecture’s “energy in one bond” is corrected in the notes).',
};

/* ═════════ Replacement dance (Part 21) ═════════ */

const RD_STEPS = [
  { id: 'setup', dur: 4, tech: 'A copper strip in silver nitrate solution: Ag⁺ ions and NO₃⁻ ions move freely in the water.', simple: 'A piece of copper sits in a solution of silver ions and nitrate ions.', focus: ['beaker'] },
  { id: 'electrons', dur: 7, tech: 'Ag⁺ ions reach the copper surface. Each Cu atom gives up **two** electrons — one to each of **two** Ag⁺. The Ag⁺ become Ag atoms plated on the strip; the Cu becomes Cu²⁺ and drifts into solution.', simple: 'Each copper atom hands over two electrons, one to each of two silver ions. Silver metal forms; copper ions float away.', focus: ['beaker'] },
  { id: 'spectators', dur: 4, tech: 'The NO₃⁻ ions never change — they just keep the solution’s charge balanced.', simple: 'The nitrate ions don’t change.', focus: ['beaker'] },
  { id: 'equation', dur: 5, tech: 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag. Charges set the subscripts: **Cu²⁺** needs **two** NO₃⁻.', simple: 'Copper takes silver’s place. Copper is 2+, so it pairs with two nitrates.', focus: ['eqs'] },
  { id: 'single', dur: 5, tech: '**Single replacement:** A + BC → AC + B. A newcomer cuts in, takes a partner, and leaves the old one alone.', simple: 'Single replacement: one dancer cuts in and the other is left alone.', focus: ['dance'] },
  { id: 'double', dur: 5.5, tech: '**Double replacement:** AD + BC → AC + BD — two couples swap partners. Example (added by this app): CaCl₂ + 2AgNO₃ → 2AgCl(s) + Ca(NO₃)₂.', simple: 'Double replacement: two couples swap partners.', focus: ['dance'] },
];

function Nitrate({ x, y, r = 5.5, op = 1, ring = 0 }: { x: number; y: number; r?: number; op?: number; ring?: number }) {
  const pts = [0, 1, 2].map((k) => ({ x: x + Math.cos(-Math.PI / 2 + (k * 2 * Math.PI) / 3) * r * 2.1, y: y + Math.sin(-Math.PI / 2 + (k * 2 * Math.PI) / 3) * r * 2.1 }));
  return (
    <g opacity={op}>
      {pts.map((p, k) => (
        <line key={k} x1={x} y1={y} x2={p.x} y2={p.y} stroke="var(--ink2)" strokeWidth={1.4} />
      ))}
      <Atom el="N" x={x} y={y} r={r} label={false} />
      {pts.map((p, k) => (
        <Atom key={`o${k}`} el="O" x={p.x} y={p.y} r={r * 0.85} label={false} />
      ))}
      {ring > 0 ? <circle cx={x} cy={y} r={r * 3.4} fill="none" stroke="var(--q-moles)" strokeWidth={2} opacity={ring} /> : null}
    </g>
  );
}

function Dancer({ x, y, l, color, alone }: { x: number; y: number; l: string; color: string; alone?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={17} fill={color} />
      <text x={x} y={y + 0.5} fontSize={16} fontWeight={800} fill="#fff" textAnchor="middle" dominantBaseline="central">
        {l}
      </text>
      {alone ? (
        <T x={x} y={y + 30} size={11} weight={700} color="var(--ink3)">
          alone
        </T>
      ) : null}
    </g>
  );
}

/* positions are designed in a 370 × 270 reference beaker (x 30–400, y 60–330) and mapped onto the real one */
const RD_CU_SITES = [130, 240];
const RD_AG_START = [
  { x: 180, y: 92 },
  { x: 190, y: 172 },
  { x: 185, y: 210 },
  { x: 200, y: 296 },
];
const RD_CU_END = [
  { x: 165, y: 132 },
  { x: 160, y: 252 },
];
const RD_AG_EXTRA = [
  { x: 350, y: 168 },
  { x: 245, y: 140 },
];
const RD_NITRATES = [
  { x: 272, y: 84 },
  { x: 302, y: 150 },
  { x: 242, y: 212 },
  { x: 292, y: 284 },
  { x: 362, y: 232 },
  { x: 368, y: 92 },
];

function ReplacementDance({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pe = f.pid('electrons');
  const psp = f.pid('spectators');
  const peq = f.pid('equation');
  const pss = f.pid('single');
  const pdd = f.pid('double');
  const showArrows = useArrows();
  const bx0 = narrow ? 20 : 30;
  const bx1 = narrow ? 360 : 400;
  const by0 = narrow ? 50 : 60;
  const by1 = narrow ? 260 : 330;
  const mp = (q: { x: number; y: number }) => ({ x: bx0 + ((q.x - 30) * (bx1 - bx0)) / 370, y: by0 + ((q.y - 60) * (by1 - by0)) / 270 });
  const surf = bx0 + 40; // right face of the copper strip
  const wob = (i: number, a = 4) => ({ x: Math.sin(f.t * 0.7 + i * 2.1) * a, y: Math.cos(f.t * 0.6 + i * 1.7) * a });
  const beakerOp = 1 - fade(pss, 0, 0.25) * (narrow ? 1 : 0);
  return (
    <g>
      <Fo id="beaker">
        <g opacity={beakerOp}>
          <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} rx={14} fill="var(--q-volume)" opacity={0.08} />
          <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} rx={14} fill="none" stroke="var(--ink3)" strokeWidth={2} />
          <rect x={bx0 + 10} y={by0 - 18} width={30} height={by1 - by0 + 6} rx={4} fill="#b87333" />
          <T x={bx0 + 25} y={by1 + 18} size={12} weight={700} color="var(--ink2)">
            Cu strip
          </T>
          <T x={(bx0 + bx1) / 2 + 30} y={by1 + 18} size={12} weight={700} color="var(--ink2)">
            AgNO₃(aq)
          </T>
          {RD_NITRATES.map((n, i) => {
            const q = mp(n);
            const w = wob(i + 10);
            return <Nitrate key={i} x={q.x + w.x} y={q.y + w.y} ring={fade(psp, 0.1, 0.4) * (1 - fade(peq, 0, 0.3))} />;
          })}
          {RD_AG_EXTRA.map((a, i) => {
            const q = mp(a);
            const w = wob(i + 30);
            return <Atom key={`x${i}`} el="Ag" x={q.x + w.x} y={q.y + w.y} r={11} charge="+" label={false} />;
          })}
          {RD_CU_SITES.map((sy, ci) => {
            const site = { x: surf, y: mp({ x: 30, y: sy }).y };
            const q = fade(pe, ci === 0 ? 0.02 : 0.5, ci === 0 ? 0.48 : 0.96);
            const leave = easeInOut(fade(q, 0.62, 1));
            const end = mp(RD_CU_END[ci]!);
            const cuPos = { x: lerp(site.x, end.x, leave) + wob(ci + 40).x * leave, y: lerp(site.y, end.y, leave) + wob(ci + 40).y * leave };
            return (
              <g key={ci}>
                {[0, 1].map((k) => {
                  const ai = ci * 2 + k;
                  const st = mp(RD_AG_START[ai]!);
                  const w = wob(ai);
                  const dest = { x: surf + 11, y: site.y + (k === 0 ? -24 : 24) };
                  const move = easeInOut(fade(q, 0, 0.35));
                  const pos = { x: lerp(st.x + w.x, dest.x, move), y: lerp(st.y + w.y, dest.y, move) };
                  const eP = easeInOut(fade(q, 0.35 + k * 0.08, 0.55 + k * 0.08));
                  const gotE = eP >= 1;
                  const ePos = arcPt({ x: site.x - 2, y: site.y }, pos, eP, k === 0 ? 10 : -10);
                  return (
                    <g key={ai}>
                      <Atom el="Ag" x={pos.x} y={pos.y} r={11} charge={gotE ? undefined : '+'} label={false} highlight={q > 0 && q < 1} />
                      {eP > 0 && !gotE && showArrows ? <Electron x={ePos.x} y={ePos.y} r={4.5} /> : null}
                    </g>
                  );
                })}
                <Atom el="Cu" x={cuPos.x} y={cuPos.y} r={lerp(12, 9.5, fade(q, 0.5, 0.65))} charge={q > 0.62 ? '2+' : undefined} label={false} highlight={q > 0 && q < 1} />
              </g>
            );
          })}
          <g opacity={fade(pe, 0.1, 0.25) * (1 - fade(pe, 0.92, 1))}>
            <Lbl id="rd-e" x={(bx0 + bx1) / 2 + 20} y={by0 - 14} text="Cu → Cu²⁺ + 2e⁻   ·   2Ag⁺ + 2e⁻ → 2Ag" size={12} color="var(--ink2)" weight={700} />
          </g>
          <g opacity={fade(psp, 0.2, 0.5) * (1 - fade(peq, 0, 0.3))}>
            <Lbl id="rd-sp" x={(bx0 + bx1) / 2 + 20} y={by0 - 14} text="NO₃⁻: spectators (unchanged)" size={12} color="var(--q-moles)" weight={800} bg />
          </g>
        </g>
      </Fo>
      <Fo id="eqs">
        <g opacity={fade(peq, 0, 0.3) * (narrow ? 1 - fade(pss, 0, 0.2) : 1)}>
          {(() => {
            const x = narrow ? W / 2 : 590;
            const y = narrow ? 302 : 78;
            return (
              <g>
                <T x={x} y={y} size={narrow ? 15 : 16} weight={800}>
                  Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag
                </T>
                <T x={x} y={y + 26} size={13} weight={600} color="var(--ink2)">
                  net: Cu + 2Ag⁺ → Cu²⁺ + 2Ag
                </T>
                <g opacity={fade(peq, 0.4, 0.7)}>
                  <T x={x} y={y + 52} size={12} weight={700} color="var(--brand)">
                    Cu²⁺ + 2 NO₃⁻ → Cu(NO₃)₂ (not CuNO₃)
                  </T>
                </g>
              </g>
            );
          })()}
        </g>
      </Fo>
      <Fo id="dance">
        {(() => {
          const x0 = narrow ? 50 : 456;
          const yS = narrow ? 120 : 212;
          const yD = narrow ? 272 : 362;
          const gap = 44; // bond length between partners
          const right = narrow ? 210 : 176; // x offset of the right-hand couple
          const sIn = fade(pss, 0, 0.25);
          const s = easeInOut(fade(pss, 0.3, 0.8));
          const dIn = fade(pdd, 0, 0.25);
          const d = easeInOut(fade(pdd, 0.3, 0.8));
          const bondOld = 1 - fade(pdd, 0.25, 0.4);
          const bondNew = fade(pdd, 0.75, 0.9);
          // single replacement: A cuts in at B's place, B is pushed out and ends alone
          const aS = { x: lerp(x0 + 10, x0 + right, s), y: yS };
          const bS = { x: lerp(x0 + right, x0 + 70, s), y: yS + Math.sin(Math.PI * s) * 36 };
          const cS = { x: x0 + right + gap, y: yS };
          // double replacement: D and C trade places along opposite arcs
          const dPos = arcPt({ x: x0 + gap, y: yD }, { x: x0 + right + gap, y: yD }, d, -90);
          const cPos = arcPt({ x: x0 + right + gap, y: yD }, { x: x0 + gap, y: yD }, d, -90);
          return (
            <g>
              <g opacity={sIn}>
                <PanelTitle x={x0 - 10} y={yS - 52} text="Single: A + BC → AC + B" />
                <line x1={(s < 0.5 ? bS.x : aS.x) + 17} x2={cS.x - 17} y1={yS} y2={yS} stroke="var(--ink2)" strokeWidth={3} opacity={Math.abs(1 - 2 * s) > 0.6 ? 0.8 : 0} />
                <Dancer x={cS.x} y={cS.y} l="C" color="var(--q-moles)" />
                <Dancer x={bS.x} y={bS.y} l="B" color="#8d99a6" alone={s > 0.95} />
                <Dancer x={aS.x} y={aS.y} l="A" color="#b87333" />
              </g>
              <g opacity={dIn}>
                <PanelTitle x={x0 - 10} y={yD - 84} text="Double: AD + BC → AC + BD" />
                <line x1={x0 + 17} x2={x0 + gap - 17} y1={yD} y2={yD} stroke="var(--ink2)" strokeWidth={3} opacity={0.8 * Math.max(bondOld, bondNew)} />
                <line x1={x0 + right + 17} x2={x0 + right + gap - 17} y1={yD} y2={yD} stroke="var(--ink2)" strokeWidth={3} opacity={0.8 * Math.max(bondOld, bondNew)} />
                <Dancer x={x0} y={yD} l="A" color="#b87333" />
                <Dancer x={x0 + right} y={yD} l="B" color="#8d99a6" />
                <Dancer x={dPos.x} y={dPos.y} l="D" color="var(--q-particles)" />
                <Dancer x={cPos.x} y={cPos.y} l="C" color="var(--q-moles)" />
                <g opacity={fade(pdd, 0.8, 1)}>
                  <T x={x0 - 10} y={yD + 46} size={narrow ? 12 : 13} weight={700} anchor="start" color="var(--ink2)">
                    CaCl₂ + 2AgNO₃ → 2AgCl(s) + Ca(NO₃)₂
                  </T>
                  <T x={x0 - 10} y={yD + 66} size={11} anchor="start" color="var(--ink3)">
                    (example added by this app)
                  </T>
                </g>
              </g>
            </g>
          );
        })()}
      </Fo>
    </g>
  );
}

export const replacementDance: SceneDef = {
  id: 'replacement-dance',
  title: 'Single and double replacement',
  steps: RD_STEPS,
  how: 'Side view of a beaker: the copper strip at left, silver ions (grey, +) and nitrate ions (blue N with three red O) in the water. Blue dots are electrons. Then the letter “dancers” act out the general patterns.',
  repr: 'Ions are not to scale and far more numerous in reality; water molecules are omitted. In the double replacement, A pairs with C and B with D afterwards — partners are written together in the formulas even though dissolved ions are separate.',
  view: (n) => (n ? { w: 380, h: 400 } : { w: 760, h: 450 }),
  Draw: ReplacementDance,
  source: 'mixed',
  sourceNote: 'Cu + 2AgNO₃ and the A/B/C/D patterns are from the lecture (reconstructed from speech). The CaCl₂ example is added by this app.',
};

/* ═════════ Neutralization (Part 22) ═════════ */

const NT_STEPS = [
  { id: 'mix', dur: 4.5, tech: 'Mix NaOH(aq) (Na⁺ and OH⁻) with HCl(aq) (H⁺ and Cl⁻). An **acid** donates H⁺; a **base** accepts it.', simple: 'Pour a base (sodium hydroxide) into an acid (hydrochloric acid).', focus: ['beaker'] },
  { id: 'meet', dur: 6, tech: 'Each H⁺ meets an OH⁻ and they become a water molecule: **H⁺ + OH⁻ → H₂O**.', simple: 'Every H⁺ grabs an OH⁻ and they turn into water.', focus: ['beaker'] },
  { id: 'spectators', dur: 4, tech: 'Na⁺ and Cl⁻ keep drifting, unchanged: **spectator ions**. The salt NaCl stays dissolved.', simple: 'The sodium and chloride ions just watch.', focus: ['beaker'] },
  { id: 'equations', dur: 6, tech: 'NaOH + HCl → NaCl + H₂O. As ions: Na⁺ + OH⁻ + H⁺ + Cl⁻ → Na⁺ + Cl⁻ + H₂O. Cross out what appears on both sides → net ionic **H⁺ + OH⁻ → H₂O**.', simple: 'Cross out the spectators and only H⁺ + OH⁻ → water is left.', focus: ['eqs'] },
];

/** A line of tokens laid out left to right and centred on x; struck tokens get a red line drawn across them (progress `strike`). */
function TokenLine({ x, y, size, weight = 600, tokens, strike }: { x: number; y: number; size: number; weight?: number; tokens: { t: string; s?: boolean; c?: string }[]; strike: number }) {
  const gap = size * 0.42;
  const ws = tokens.map((k) => estimateWidth(k.t, size));
  const total = ws.reduce((a, b) => a + b, 0) + gap * (tokens.length - 1);
  let cur = x - total / 2;
  return (
    <g>
      {tokens.map((k, i) => {
        const w = ws[i]!;
        const cx = cur + w / 2;
        cur += w + gap;
        return (
          <g key={i}>
            <T x={cx} y={y} size={size} weight={weight} color={k.s && strike > 0 ? 'var(--ink3)' : k.c ?? 'var(--ink)'}>
              {k.t}
            </T>
            {k.s && strike > 0 ? <line x1={cx - w * 0.6} y1={y + size * 0.22} x2={cx - w * 0.6 + w * 1.2 * strike} y2={y + size * 0.22 - size * 0.45 * strike} stroke="var(--bad)" strokeWidth={2.4} strokeLinecap="round" /> : null}
          </g>
        );
      })}
    </g>
  );
}

type IonKind = 'na' | 'oh' | 'h' | 'cl';
/* Each row holds one of each ion. Before mixing the base (Na⁺, OH⁻) fills columns 0–1 and the acid (H⁺, Cl⁻) columns 2–3;
   after mixing every ion has its own column, chosen so each H⁺ ends next to an OH⁻ (no two ions ever share a slot). */
const NT_BEFORE: Record<IonKind, number>[] = [
  { na: 0, oh: 1, h: 2, cl: 3 },
  { na: 1, oh: 0, h: 3, cl: 2 },
  { na: 0, oh: 1, h: 2, cl: 3 },
  { na: 1, oh: 0, h: 3, cl: 2 },
];
const NT_AFTER: Record<IonKind, number>[] = [
  { oh: 0, h: 1, na: 2, cl: 3 },
  { cl: 0, na: 1, oh: 2, h: 3 },
  { na: 0, h: 1, oh: 2, cl: 3 },
  { h: 0, oh: 1, cl: 2, na: 3 },
];

function Neutralization({ f, narrow }: SceneProps) {
  const W = narrow ? 380 : 760;
  const pm = f.pid('mix');
  const pmt = f.pid('meet');
  const psp = f.pid('spectators');
  const peq = f.pid('equations');
  const bx0 = narrow ? 20 : 40;
  const bx1 = narrow ? 360 : 420;
  const by0 = narrow ? 40 : 50;
  const by1 = narrow ? 250 : 320;
  const colX = (c: number) => bx0 + (narrow ? 50 : 58) + c * ((bx1 - bx0 - (narrow ? 100 : 116)) / 3);
  const rowY = (r: number) => by0 + (narrow ? 44 : 52) + r * ((by1 - by0 - (narrow ? 78 : 92)) / 3);
  const mix = easeInOut(fade(pm, 0.25, 1));
  const wob = (i: number, a = 4) => ({ x: Math.sin(f.t * 0.8 + i * 2.3) * a, y: Math.cos(f.t * 0.7 + i * 1.9) * a });
  const spec = fade(psp, 0.1, 0.4) * (1 - fade(peq, 0.7, 1));
  const at = (r: number, k: IonKind, seed: number) => {
    const c0 = NT_BEFORE[r]![k];
    const c1 = NT_AFTER[r]![k];
    const a = { x: colX(c0), y: rowY(r) };
    const b = { x: colX(c1), y: rowY(r) };
    // the same lift bends rightward movers up and leftward movers down, so ions crossing in a row pass each other
    const p = c1 === c0 ? a : arcPt(a, b, mix, -26);
    const w = wob(seed);
    return { x: p.x + w.x, y: p.y + w.y };
  };
  return (
    <g>
      <Fo id="beaker">
        <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} rx={14} fill="var(--q-volume)" opacity={0.08} />
        <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} rx={14} fill="none" stroke="var(--ink3)" strokeWidth={2} />
        <g opacity={1 - fade(pm, 0, 0.3)}>
          <line x1={(bx0 + bx1) / 2} x2={(bx0 + bx1) / 2} y1={by0 + 4} y2={by1 - 4} stroke="var(--ink3)" strokeWidth={2} strokeDasharray="6 5" />
        </g>
        <g opacity={1 - fade(pm, 0.3, 0.6)}>
          <T x={(bx0 * 3 + bx1) / 4} y={by0 + 18} size={12} weight={700} color="var(--ink2)">
            NaOH(aq)
          </T>
          <T x={(bx0 + bx1 * 3) / 4} y={by0 + 18} size={12} weight={700} color="var(--ink2)">
            HCl(aq)
          </T>
        </g>
        {[0, 1, 2, 3].map((r) => {
          const q = easeInOut(fade(pmt, 0.05 + r * 0.18, 0.35 + r * 0.18));
          const oh = at(r, 'oh', r * 4 + 1);
          const hFree = at(r, 'h', r * 4 + 5);
          const hDock = { x: oh.x + 12, y: oh.y + 8 };
          const hp = q > 0 ? arcPt(hFree, hDock, q, -18) : hFree;
          const formed = q >= 0.999;
          const na = at(r, 'na', r * 4 + 2);
          const cl = at(r, 'cl', r * 4 + 3);
          return (
            <g key={r}>
              <Atom el="Na" x={na.x} y={na.y} r={11} charge="+" label={false} highlight={spec > 0.5} />
              <Atom el="Cl" x={cl.x} y={cl.y} r={15} charge="−" label={false} highlight={spec > 0.5} />
              <line x1={oh.x} y1={oh.y} x2={oh.x - 12} y2={oh.y + 8} stroke="var(--ink2)" strokeWidth={2} />
              {formed ? <line x1={oh.x} y1={oh.y} x2={oh.x + 12} y2={oh.y + 8} stroke="var(--ink2)" strokeWidth={2} /> : null}
              <Atom el="O" x={oh.x} y={oh.y} r={10} charge={formed ? undefined : '−'} label={false} />
              <Atom el="H" x={oh.x - 12} y={oh.y + 8} r={6.5} label={false} />
              {formed ? (
                <Atom el="H" x={hDock.x} y={hDock.y} r={6.5} label={false} />
              ) : (
                <g>
                  <circle cx={hp.x} cy={hp.y} r={8} fill="var(--q-eq)" />
                  <text x={hp.x} y={hp.y + 0.5} fontSize={8} fontWeight={800} fill="#fff" textAnchor="middle" dominantBaseline="central">
                    H⁺
                  </text>
                </g>
              )}
            </g>
          );
        })}
        <g opacity={spec}>
          <Lbl id="nt-sp" x={(bx0 + bx1) / 2} y={by1 + 20} text="Na⁺ and Cl⁻: spectator ions" size={13} color="var(--accent)" weight={800} />
        </g>
        <g opacity={fade(pmt, 0.1, 0.3) * (1 - fade(psp, 0, 0.2))}>
          <Lbl id="nt-meet" x={(bx0 + bx1) / 2} y={by1 + 20} text="H⁺ + OH⁻ → H₂O" size={14} color="var(--q-eq)" weight={800} />
        </g>
      </Fo>
      <Fo id="eqs">
        <g opacity={fade(peq, 0, 0.2)}>
          {(() => {
            const x = narrow ? W / 2 : 590;
            const y = narrow ? 300 : 110;
            const size = narrow ? 15 : 16;
            const strike = easeInOut(fade(peq, 0.4, 0.7));
            return (
              <g>
                <T x={x} y={y} size={size} weight={800}>
                  NaOH + HCl → NaCl + H₂O
                </T>
                <TokenLine x={x} y={y + 30} size={size} strike={strike} tokens={[{ t: 'Na⁺', s: true }, { t: '+' }, { t: 'OH⁻', c: 'var(--q-eq)' }, { t: '+' }, { t: 'H⁺', c: 'var(--q-eq)' }, { t: '+' }, { t: 'Cl⁻', s: true }, { t: '→' }]} />
                <TokenLine x={x} y={y + 60} size={size} strike={strike} tokens={[{ t: 'Na⁺', s: true }, { t: '+' }, { t: 'Cl⁻', s: true }, { t: '+' }, { t: 'H₂O', c: 'var(--q-eq)' }]} />
                <g opacity={fade(peq, 0.75, 0.95)}>
                  <Pill x={x} y={y + 104} text="net ionic: H⁺ + OH⁻ → H₂O" color="var(--q-eq)" size={14} />
                </g>
              </g>
            );
          })()}
        </g>
      </Fo>
    </g>
  );
}

export const neutralization: SceneDef = {
  id: 'neutralization',
  title: 'Neutralization: only H⁺ and OH⁻ change',
  steps: NT_STEPS,
  how: 'A beaker seen from the side. Purple-grey + = Na⁺, green − = Cl⁻, red/white − = OH⁻, pink = H⁺. Water molecules of the solvent are left out.',
  repr: 'H⁺ is shorthand: in water the proton travels on water molecules (H₃O⁺). Real solutions contain about 10²² ions per mL, not eight.',
  view: (n) => (n ? { w: 380, h: 430 } : { w: 760, h: 380 }),
  Draw: Neutralization,
  source: 'lecture',
};
