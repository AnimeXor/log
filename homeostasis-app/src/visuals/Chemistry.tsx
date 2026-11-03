import { useState, type ReactNode } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { progress, clamp } from '../lib/geometry';
import { C } from '../lib/palette';
import { Icon, Segmented, Slider } from '../components/ui';

/* ------------------------------------------------------------------ */
/* Urea resonance                                                      */
/* ------------------------------------------------------------------ */

const U_STEPS: TimelineStep[] = [
  { at: 0, label: 'Urea', caption: 'Urea: a carbonyl carbon (C=O) bonded to two NH₂ groups. Each nitrogen has 3 bonds + 1 lone pair (two dots).' },
  { at: 3, label: 'Count domains? Careful', caption: 'Simple domain counting (3 bonds + 1 lone pair = 4) would predict sp³. But that lone pair sits next to a C=O π system…' },
  { at: 6, label: 'Push electrons', caption: 'Curved arrows show ELECTRONS moving on paper: the N lone pair forms a C=N π bond while the C=O π electrons move onto oxygen.' },
  { at: 10, label: 'Charge-separated contributor', caption: 'The resulting resonance contributor has N⁺ (=C) and O⁻. Either nitrogen can do this, giving two equivalent charge-separated contributors.' },
  { at: 13, label: 'The real molecule = hybrid', caption: 'The real molecule is ONE hybrid: partial C–N double bonds, partial negative O. To overlap with the π system the N lone pair sits in a p orbital → N is sp², trigonal planar. The molecule is not flipping between drawings.' },
];

function Atom({ x, y, el, charge, color = '#222' }: { x: number; y: number; el: string; charge?: string; color?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={17} fill="var(--plate)" />
      <text x={x} y={y + 7} fontSize={22} fontWeight={700} textAnchor="middle" fill={color}>
        {el}
      </text>
      {charge ? (
        <g>
          <circle cx={x + 17} cy={y - 15} r={9} fill="#fff" stroke={charge === '+' ? '#285ea8' : '#b23a3a'} strokeWidth={1.5} />
          <text x={x + 17} y={y - 10.5} fontSize={14} fontWeight={800} textAnchor="middle" fill={charge === '+' ? '#285ea8' : '#b23a3a'}>
            {charge === '+' ? '+' : '−'}
          </text>
        </g>
      ) : null}
    </g>
  );
}
function Pair({ x, y, horizontal = true, hi }: { x: number; y: number; horizontal?: boolean; hi?: boolean }) {
  const d = 4.5;
  return (
    <g>
      {hi ? <circle cx={x} cy={y} r={11} fill="#ffe08a" opacity={0.8} /> : null}
      <circle cx={horizontal ? x - d : x} cy={horizontal ? y : y - d} r={2.6} fill="#222" />
      <circle cx={horizontal ? x + d : x} cy={horizontal ? y : y + d} r={2.6} fill="#222" />
    </g>
  );
}
function Bond({ x1, y1, x2, y2, order, partial }: { x1: number; y1: number; x2: number; y2: number; order: 1 | 2; partial?: boolean }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  const nx = (-dy / L) * 5;
  const ny = (dx / L) * 5;
  const sx = x1 + (dx / L) * 18;
  const sy = y1 + (dy / L) * 18;
  const ex = x2 - (dx / L) * 18;
  const ey = y2 - (dy / L) * 18;
  if (order === 1 && !partial) return <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#222" strokeWidth={3} />;
  return (
    <g>
      <line x1={sx - nx} y1={sy - ny} x2={ex - nx} y2={ey - ny} stroke="#222" strokeWidth={3} />
      <line x1={sx + nx} y1={sy + ny} x2={ex + nx} y2={ey + ny} stroke="#222" strokeWidth={3} strokeDasharray={partial ? '5 4' : undefined} />
    </g>
  );
}

/** Draws urea centred at (cx, cy). variant: neutral | left (N+ left) | right | hybrid */
function UreaStruct({ cx, cy, variant, hiPair, arrows, arrowP = 1 }: { cx: number; cy: number; variant: 'neutral' | 'left' | 'hybrid'; hiPair?: boolean; arrows?: boolean; arrowP?: number }) {
  const Cc = { x: cx, y: cy };
  const O = { x: cx, y: cy - 80 };
  const NL = { x: cx - 72, y: cy + 42 };
  const NR = { x: cx + 72, y: cy + 42 };
  const hyb = variant === 'hybrid';
  return (
    <g>
      <Bond x1={Cc.x} y1={Cc.y} x2={O.x} y2={O.y} order={variant === 'left' ? 1 : 2} partial={hyb} />
      <Bond x1={Cc.x} y1={Cc.y} x2={NL.x} y2={NL.y} order={variant === 'left' ? 2 : 1} partial={hyb} />
      <Bond x1={Cc.x} y1={Cc.y} x2={NR.x} y2={NR.y} order={1} partial={hyb} />
      {/* N–H bonds */}
      {[NL, NR].map((n, i) => {
        const s = i === 0 ? -1 : 1;
        return (
          <g key={i}>
            <line x1={n.x + s * 14} y1={n.y + 10} x2={n.x + s * 38} y2={n.y + 34} stroke="#222" strokeWidth={2.5} />
            <line x1={n.x + s * 14} y1={n.y - 10} x2={n.x + s * 38} y2={n.y - 32} stroke="#222" strokeWidth={2.5} />
            <text x={n.x + s * 48} y={n.y + 48} fontSize={18} textAnchor="middle">H</text>
            <text x={n.x + s * 48} y={n.y - 38} fontSize={18} textAnchor="middle">H</text>
          </g>
        );
      })}
      <Atom x={Cc.x} y={Cc.y} el="C" />
      <Atom x={O.x} y={O.y} el="O" color="#c0392b" charge={variant === 'left' ? '-' : undefined} />
      <Atom x={NL.x} y={NL.y} el="N" color="#285ea8" charge={variant === 'left' ? '+' : undefined} />
      <Atom x={NR.x} y={NR.y} el="N" color="#285ea8" />
      {/* lone pairs */}
      {variant !== 'hybrid' ? (
        <>
          <Pair x={O.x - 22} y={O.y - 4} horizontal={false} />
          <Pair x={O.x + 22} y={O.y - 4} horizontal={false} />
          {variant === 'left' ? <Pair x={O.x} y={O.y - 24} /> : null}
          {variant === 'neutral' ? <Pair x={NL.x} y={NL.y + 26} hi={hiPair} /> : null}
          <Pair x={NR.x} y={NR.y + 26} />
        </>
      ) : (
        <>
          <text x={O.x + 26} y={O.y - 14} fontSize={16} fill="#b23a3a" fontWeight={700}>δ−</text>
          <text x={NL.x - 34} y={NL.y + 6} fontSize={16} fill="#285ea8" fontWeight={700}>δ+</text>
          <text x={NR.x + 22} y={NR.y + 6} fontSize={16} fill="#285ea8" fontWeight={700}>δ+</text>
        </>
      )}
      {arrows ? (
        <g>
          <defs>
            <marker id="u-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0L10 5L0 10z" fill="#b4462f" />
            </marker>
          </defs>
          <path d={`M${NL.x} ${NL.y + 32} C${NL.x - 30} ${NL.y + 60} ${NL.x + 30} ${NL.y + 50} ${(NL.x + Cc.x) / 2 + 4} ${(NL.y + Cc.y) / 2 + 12}`} fill="none" stroke="#b4462f" strokeWidth={3} markerEnd="url(#u-ah)" strokeDasharray={200} strokeDashoffset={200 * (1 - clamp(arrowP * 2))} />
          <path d={`M${Cc.x - 8} ${(Cc.y + O.y) / 2} C${Cc.x - 50} ${(Cc.y + O.y) / 2 - 10} ${O.x - 50} ${O.y - 30} ${O.x - 18} ${O.y - 26}`} fill="none" stroke="#b4462f" strokeWidth={3} markerEnd="url(#u-ah)" strokeDasharray={200} strokeDashoffset={200 * (1 - clamp(arrowP * 2 - 1))} />
        </g>
      ) : null}
    </g>
  );
}

const U_ITEMS: DiagramItem[] = [
  { id: 'n', name: 'Amide-type nitrogen', essential: true, what: 'N bonded to the carbonyl carbon and two H.', does: 'Its lone pair is delocalized into C=O → sp², planar, very weakly basic.', mcat: 'Amide N is NOT basic like an amine N.' },
  { id: 'lp', name: 'Lone pair', essential: true, what: 'Two valence electrons not used in a bond.' },
  { id: 'co', name: 'Carbonyl (C=O)', what: 'π bond that can accept electron density, placing negative charge on the electronegative oxygen.' },
];

export function Urea() {
  const tl = useTimeline({ duration: 16, steps: U_STEPS });
  const [orbital, setOrbital] = useState(false);
  const [vote, setVote] = useState<'sp3' | 'sp2' | null>(null);
  const t = tl.time;
  const s = tl.stepIndex;
  return (
    <DiagramShell
      title="Urea: why its nitrogens are sp²"
      viewing="2-D structural drawings (Lewis/skeletal style). In the orbital view, the molecule is seen edge-on so the p orbitals (above and below the molecular plane) are visible."
      items={U_ITEMS}
      timeline={tl}
      viewBoxWidth={860}
      controls={
        <>
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="toolbar__label">Predict first: hybridization of urea’s N?</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className={`btn btn--sm${vote === 'sp3' ? ' btn--primary' : ''}`} onClick={() => setVote('sp3')}>sp³</button>
              <button type="button" className={`btn btn--sm${vote === 'sp2' ? ' btn--primary' : ''}`} onClick={() => setVote('sp2')}>sp²</button>
            </div>
            {vote ? (
              <div className={`fb ${vote === 'sp2' ? 'fb--ok' : 'fb--bad'}`}>
                <Icon name={vote === 'sp2' ? 'check' : 'x'} size={16} />
                {vote === 'sp2' ? 'Correct — the minority vote in class.' : 'That was the majority class answer — but it’s sp².'} The lone pair is delocalized into the C=O π system, which requires an unhybridized p orbital.
              </div>
            ) : null}
          </div>
          <Segmented small label="View" value={orbital ? 'orb' : 'struct'} onChange={(v) => setOrbital(v === 'orb')} options={[{ value: 'struct', label: 'Structures' }, { value: 'orb', label: 'Orbital view' }]} />
        </>
      }
      note="Correction A16: adjacency to an sp² carbon is not by itself a guarantee of conjugation (orbitals must align), and the lecture’s 60/40 weighting is unsourced — don’t memorize it. Textbook/MCAT answer: amide/urea N = sp², planar."
    >
      {orbital ? (
        <svg viewBox="0 0 860 380" className="svg" role="img" aria-label="Side view of aligned p orbitals on N, C and O forming a delocalized pi system">
          <line x1={150} y1={200} x2={710} y2={200} stroke="#999" strokeDasharray="4 4" />
          <text x={720} y={204} fontSize={12} className="svg-muted">molecular plane (edge-on)</text>
          {[
            { x: 250, el: 'N', c: '#285ea8' },
            { x: 430, el: 'C', c: '#222' },
            { x: 610, el: 'O', c: '#c0392b' },
          ].map((a) => (
            <g key={a.el}>
              <ellipse cx={a.x} cy={140} rx={34} ry={56} fill={a.el === 'N' ? '#9ec3ff' : '#ffd29e'} stroke="#555" opacity={0.85} />
              <ellipse cx={a.x} cy={260} rx={34} ry={56} fill={a.el === 'N' ? '#d7e6ff' : '#fff0dc'} stroke="#555" opacity={0.85} />
              <circle cx={a.x} cy={200} r={18} fill="#fff" stroke="#333" />
              <text x={a.x} y={207} fontSize={20} fontWeight={700} textAnchor="middle" fill={a.c}>{a.el}</text>
            </g>
          ))}
          <path d="M250 84 Q430 40 610 84" fill="none" stroke="#b4462f" strokeWidth={3} strokeDasharray="6 4" />
          <path d="M250 316 Q430 360 610 316" fill="none" stroke="#b4462f" strokeWidth={3} strokeDasharray="6 4" />
          <text x={430} y={36} fontSize={14} textAnchor="middle" fill="#b4462f" fontWeight={700}>
            parallel p orbitals overlap → one delocalized π system over N–C–O
          </text>
          <text x={250} y={366} fontSize={13} textAnchor="middle">N: lone pair in p orbital (sp²)</text>
        </svg>
      ) : (
        <svg viewBox="0 0 860 380" className="svg" role="img" aria-label="Urea resonance structures with curved arrows">
          {s <= 2 ? (
            <>
              <Hot id="n" label="Amide nitrogen">
                <circle cx={128} cy={252} r={24} fill="transparent" />
              </Hot>
              <Hot id="lp" label="Lone pair">
                <circle cx={128} cy={278} r={13} fill="transparent" />
              </Hot>
              <Hot id="co" label="Carbonyl">
                <circle cx={200} cy={170} r={22} fill="transparent" />
              </Hot>
            </>
          ) : null}
          {s <= 2 ? (
            <g transform="translate(0 0)">
              <UreaStruct cx={200} cy={210} variant="neutral" hiPair={s >= 1} arrows={s >= 2} arrowP={progress(t, 6, 9.5)} />
              <text x={200} y={360} fontSize={14} textAnchor="middle">contributor 1 (neutral)</text>
            </g>
          ) : null}
          {s >= 3 && s < 4 ? (
            <>
              <UreaStruct cx={200} cy={210} variant="neutral" />
              <text x={360} y={214} fontSize={34} textAnchor="middle">↔</text>
              <UreaStruct cx={560} cy={210} variant="left" />
              <text x={200} y={360} fontSize={14} textAnchor="middle">contributor 1</text>
              <text x={560} y={360} fontSize={14} textAnchor="middle">contributor 2 (N⁺, O⁻)</text>
              <text x={760} y={190} fontSize={13} textAnchor="middle" className="svg-muted">(a 3rd, equivalent</text>
              <text x={760} y={208} fontSize={13} textAnchor="middle" className="svg-muted">one uses the right N)</text>
            </>
          ) : null}
          {s >= 4 ? (
            <>
              <UreaStruct cx={260} cy={210} variant="hybrid" />
              <text x={260} y={360} fontSize={14} textAnchor="middle">resonance HYBRID (the real molecule)</text>
              <g transform="translate(560 120)">
                <text x={0} y={0} fontSize={15} fontWeight={700}>What this means:</text>
                <text x={0} y={30} fontSize={14}>• C–N bonds: partial double</text>
                <text x={0} y={56} fontSize={14}>• N lone pairs spread out →</text>
                <text x={14} y={78} fontSize={14}>N is barely basic</text>
                <text x={0} y={104} fontSize={14}>• N is sp², planar</text>
                <text x={0} y={130} fontSize={14}>• One structure, not flipping</text>
              </g>
            </>
          ) : null}
          {s <= 2 ? <Lbl id="lp" x={60} y={310} text="lone pair" size={12} leader={[118, 282]} /> : null}
          {s <= 2 ? <Lbl id="co" x={290} y={150} text="C=O π bond" size={12} anchor="start" leader={[212, 170]} /> : null}
          {s <= 2 ? <Lbl id="n" x={40} y={252} text="N" size={12} anchor="start" /> : null}
        </svg>
      )}
    </DiagramShell>
  );
}

/* ------------------------------------------------------------------ */
/* Ammonia / ammonium and the pKa ladder                               */
/* ------------------------------------------------------------------ */

const LADDER: { name: string; pKa: number; range?: string; note?: string; color: string }[] = [
  { name: 'Carboxylic acids (R–COOH)', pKa: 4.5, range: '≈ 4–5 (lecture: 4–6)', color: '#c0392b' },
  { name: 'CO₂/HCO₃⁻ (blood buffer)', pKa: 6.1, range: '6.1 (apparent)', note: 'true H₂CO₃ pKa ≈ 3.6', color: C.hco3 },
  { name: 'Thiols (R–SH)', pKa: 8.3, range: '≈ 8–10', color: '#9a8a12' },
  { name: 'HCN', pKa: 9.2, range: '≈ 9.2', color: '#555' },
  { name: 'NH₄⁺ ⇌ NH₃', pKa: 9.25, range: '≈ 9.25 (lecture: 9.4)', color: C.nh3 },
  { name: 'Water', pKa: 15.7, range: '15.7 (org. chem convention; 14.0 using Kw)', color: C.water },
];

export function Ammonia() {
  const [pH, setPH] = useState(7.4);
  const pKa = 9.25;
  const ratio = Math.pow(10, pKa - pH); // [NH4+]/[NH3]
  const fracNH4 = ratio / (1 + ratio);
  const items: DiagramItem[] = [
    { id: 'ladder', name: 'pKa ladder', essential: true, what: 'Lower pKa = stronger acid (gives up H⁺ more readily). Each unit = 10-fold in Ka.', mcat: 'pKa is a property of the acid — not the solution’s pH (A17).' },
    { id: 'hh', name: 'Henderson–Hasselbalch curve', essential: true, what: 'Fraction protonated (NH₄⁺) vs pH.', does: 'pH = pKa + log([NH₃]/[NH₄⁺]). At pH = pKa, half and half.' },
    { id: 'urea', name: 'Urea vs ammonia', what: 'Urea’s nitrogens are delocalized into C=O, so urea is an extremely weak base (conjugate-acid pKa ≈ 0.1) vs NH₃ (≈ 9.25).' },
  ];
  const X = (ph: number) => 440 + (ph / 14) * 380;
  const Y = (f: number) => 320 - f * 240;
  const curve = Array.from({ length: 141 }, (_, i) => {
    const ph = i / 10;
    const r = Math.pow(10, pKa - ph);
    return `${i ? 'L' : 'M'}${X(ph).toFixed(1)} ${Y(r / (1 + r)).toFixed(1)}`;
  }).join(' ');
  return (
    <DiagramShell
      title="Ammonia vs ammonium, and the pKa ladder"
      items={items}
      viewBoxWidth={860}
      caption={
        <span>
          At pH {pH.toFixed(2)}: [NH₄⁺]/[NH₃] = 10^({pKa} − {pH.toFixed(2)}) ≈ <b>{ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(2)} : 1</b> → <b>{(fracNH4 * 100).toFixed(1)}% NH₄⁺</b>.
          {Math.abs(pH - 7.4) < 0.05 ? ' At blood pH almost all ammonia nitrogen is NH₄⁺.' : ''}
        </span>
      }
      controls={<Slider label="Solution pH" value={pH} min={0} max={14} step={0.05} onChange={setPH} format={(v) => v.toFixed(2)} hint="pH is the solution; pKa (9.25) is fixed for NH₄⁺" />}
      note="Values are approximate (25 °C). pKa(NH₄⁺) ≈ 9.25; the lecture used 9.4 — same conclusion."
    >
      <svg viewBox="0 0 860 400" className="svg" role="img" aria-label="pKa ladder and Henderson-Hasselbalch curve for ammonium">
        <Hot id="ladder" label="pKa ladder">
          <line x1={70} y1={30} x2={70} y2={370} stroke="#555" strokeWidth={3} />
          {[0, 2, 4, 6, 8, 10, 12, 14, 16].map((v) => (
            <g key={v}>
              <line x1={64} x2={76} y1={30 + (v / 16) * 340} y2={30 + (v / 16) * 340} stroke="#555" />
              <text x={56} y={34 + (v / 16) * 340} fontSize={11} textAnchor="end">{v}</text>
            </g>
          ))}
          <text x={70} y={20} fontSize={11} textAnchor="middle" fontWeight={700}>pKa</text>
          <text x={20} y={60} fontSize={11} transform="rotate(-90 20 60)" textAnchor="end" fill="#b23a3a">stronger acid ↑</text>
          {LADDER.map((l, i) => {
            const y = 30 + (l.pKa / 16) * 340;
            const ly = 44 + i * 54;
            return (
              <g key={l.name}>
                <circle cx={70} cy={y} r={6} fill={l.color} />
                <path d={`M76 ${y} L110 ${ly}`} stroke={l.color} />
                <text x={114} y={ly + 4} fontSize={12.5} fontWeight={700} fill={l.color}>{l.name}</text>
                <text x={114} y={ly + 20} fontSize={11} className="svg-muted">{l.range}{l.note ? ` · ${l.note}` : ''}</text>
              </g>
            );
          })}
        </Hot>
        <Hot id="hh" label="Henderson–Hasselbalch curve">
          <rect x={440} y={80} width={380} height={240} fill="#fff" stroke="#ccc" />
          <path d={curve} fill="none" stroke={C.nh3} strokeWidth={3} />
          <line x1={X(pKa)} x2={X(pKa)} y1={80} y2={320} stroke="#999" strokeDasharray="4 4" />
          <text x={X(pKa)} y={74} fontSize={11} textAnchor="middle">pKa 9.25</text>
          <line x1={X(pH)} x2={X(pH)} y1={80} y2={320} stroke="#b4462f" strokeWidth={2} />
          <circle cx={X(pH)} cy={Y(fracNH4)} r={7} fill="#b4462f" />
          {[0, 7, 14].map((v) => (
            <text key={v} x={X(v)} y={338} fontSize={11} textAnchor="middle">pH {v}</text>
          ))}
          <text x={430} y={Y(1) + 4} fontSize={11} textAnchor="end">100% NH₄⁺</text>
          <text x={430} y={Y(0) + 4} fontSize={11} textAnchor="end">0%</text>
          <text x={630} y={364} fontSize={13} textAnchor="middle" fontWeight={700}>fraction as NH₄⁺ (protonated) vs pH</text>
        </Hot>
        <g transform="translate(470 40)">
          <text fontSize={14} fontWeight={700} fill={C.nh3}>NH₄⁺ ⇌ NH₃ + H⁺</text>
          <text x={190} fontSize={12} className="svg-muted">weak acid ⇌ weak base</text>
        </g>
      </svg>
    </DiagramShell>
  );
}

/* ------------------------------------------------------------------ */
/* Conjugate acid–base strength                                        */
/* ------------------------------------------------------------------ */

const PAIRS: { acid: string; base: string; pKa: number; note: string }[] = [
  { acid: 'HBr', base: 'Br⁻', pKa: -9, note: 'strong acid (pKa ≈ −9, approximate)' },
  { acid: 'HCl', base: 'Cl⁻', pKa: -6.3, note: 'strong acid (pKa ≈ −6, approximate)' },
  { acid: 'CH₃COOH', base: 'CH₃COO⁻', pKa: 4.76, note: 'weak acid' },
  { acid: 'NH₄⁺', base: 'NH₃', pKa: 9.25, note: 'weak acid' },
  { acid: 'H₂O', base: 'OH⁻', pKa: 14.0, note: 'very weak acid (pKa 14.0 via Kw; 15.7 in the other convention)' },
];

export function Conjugate() {
  const [i, setI] = useState(1);
  const p = PAIRS[i]!;
  const pKb = 14 - p.pKa;
  const acidStrength = clamp((16 - p.pKa) / 26); // visual only
  const baseStrength = clamp((16 - pKb) / 26);
  const items: DiagramItem[] = [
    { id: 'acid', name: 'Acid', essential: true, what: 'H⁺ donor. Strength ↑ as pKa ↓.' },
    { id: 'base', name: 'Conjugate base', essential: true, what: 'What remains after the acid loses H⁺. Strength ↑ as pKb ↓.', mcat: 'pKa + pKb = 14 (water, 25 °C).' },
  ];
  const bar = (x: number, f: number, color: string, label: string, val: string): ReactNode => (
    <g>
      <rect x={x} y={60} width={120} height={260} rx={10} fill="#f1efe9" stroke="#ccc" />
      <rect x={x} y={60 + 260 * (1 - f)} width={120} height={260 * f} rx={10} fill={color} />
      <text x={x + 60} y={350} textAnchor="middle" fontSize={14} fontWeight={700}>{label}</text>
      <text x={x + 60} y={372} textAnchor="middle" fontSize={13}>{val}</text>
    </g>
  );
  return (
    <DiagramShell
      title="Stronger acid ↔ weaker conjugate base"
      items={items}
      viewBoxWidth={760}
      caption={
        <span>
          <b>{p.acid}</b> ({p.note}) → conjugate base <b>{p.base}</b>. Ka × Kb = Kw ⇒ pKb = 14 − ({p.pKa}) = <b>{pKb.toFixed(2)}</b>.{' '}
          {pKb > 14 ? `${p.base} is a negligible base in water.` : pKb < 2 ? `${p.base} is a strong base.` : `${p.base} is a weak base.`}
        </span>
      }
      controls={
        <Segmented
          label="Acid"
          value={String(i)}
          onChange={(v) => setI(Number(v))}
          options={PAIRS.map((q, j) => ({ value: String(j), label: `${q.acid} / ${q.base}` }))}
        />
      }
      note="Bars show relative strength on a log scale (visual only). Strong-acid pKa values are approximate and vary by source."
    >
      <svg viewBox="0 0 760 390" className="svg" role="img" aria-label="Bar comparison of acid strength and conjugate base strength">
        <Hot id="acid" label="Acid">{bar(180, acidStrength, '#c0392b', `Acid: ${p.acid}`, `pKa ${p.pKa}`)}</Hot>
        <Hot id="base" label="Conjugate base">{bar(460, baseStrength, '#285ea8', `Base: ${p.base}`, `pKb ${pKb.toFixed(2)}`)}</Hot>
        <text x={380} y={196} fontSize={34} textAnchor="middle">⇌</text>
        <text x={380} y={226} fontSize={13} textAnchor="middle">− H⁺ / + H⁺</text>
        <text x={380} y={34} fontSize={14} textAnchor="middle" fontWeight={700}>pKa + pKb = 14</text>
      </svg>
    </DiagramShell>
  );
}
