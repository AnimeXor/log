import { useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, ArrowDefs, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { spline, stream, progress, lerp, ease, seeded } from '../lib/geometry';
import { C } from '../lib/palette';
import { Slider } from '../components/ui';

const STEPS: TimelineStep[] = [
  { at: 0, label: 'Blood too concentrated', caption: 'Plasma osmolarity rises (e.g., after salty food or sweating). Osmoreceptor neurons in the hypothalamus lose water and shrink slightly — that is the signal.' },
  { at: 3.5, label: 'Nerve signal down the stalk', caption: 'Neurons whose cell bodies sit in the hypothalamus (supraoptic & paraventricular nuclei) fire action potentials down their axons through the pituitary stalk — a NERVOUS signal, not a releasing hormone.' },
  { at: 7.5, label: 'Posterior pituitary releases ADH', caption: 'The axon terminals in the POSTERIOR pituitary release stored ADH (made back in the hypothalamic cell bodies) into nearby capillaries.' },
  { at: 11, label: 'ADH reaches the collecting duct', caption: 'ADH travels in the blood to the kidney, binds V2 receptors on collecting-duct principal cells, and aquaporin-2 channels are inserted into the lumen-facing membrane.' },
  { at: 15, label: 'Water returns → osmolarity falls', caption: 'Water (without matching solute) moves from the duct into the salty medulla and back to the blood. Concentration = solute ÷ volume: bigger volume, same solute → lower osmolarity.' },
  { at: 19, label: 'Negative feedback', caption: 'As osmolarity normalizes, osmoreceptors stop firing, ADH release falls, and aquaporins are pulled back out — urine becomes less concentrated again.' },
];
const SIMPLE = [
  'Blood gets too salty.',
  'The brain sends a nerve message down to the back part of the pituitary.',
  'The pituitary lets out ADH.',
  'ADH tells the kidney to open water doors.',
  'Water goes back into the blood, so the blood is less salty.',
  'Once it’s fixed, the brain turns ADH back down.',
];

const ITEMS: DiagramItem[] = [
  { id: 'hypo', name: 'Hypothalamus (SON & PVN)', essential: true, what: 'Brain region above the pituitary; contains osmoreceptors and the neurons that MAKE ADH.', mcat: 'ADH synthesized in hypothalamic neurons.' },
  { id: 'stalk', name: 'Pituitary stalk (infundibulum) axons', essential: true, what: 'Axons running from hypothalamus to posterior pituitary.', does: 'Carry action potentials and transport ADH-filled vesicles.' },
  { id: 'post', name: 'Posterior pituitary', essential: true, what: 'Neural tissue: axon terminals of hypothalamic neurons.', does: 'STORES and RELEASES ADH (and oxytocin).', mcat: 'Posterior pituitary releases but does not make ADH.' },
  { id: 'ant', name: 'Anterior pituitary', what: 'Glandular tissue controlled by hypothalamic releasing hormones via portal blood vessels — a different mechanism.' },
  { id: 'cd', name: 'Collecting duct', essential: true, what: 'Principal cells with V2 receptors.', does: 'ADH → AQP2 inserted → water reabsorbed.' },
  { id: 'gauge', name: 'Plasma osmolarity', essential: true, what: 'Normal ≈ 275–295 mOsm/kg.' },
];

const AXONS = [0, 1, 2].map((i) =>
  spline([
    [196 + i * 14, 150],
    [212 + i * 8, 200],
    [222 + i * 4, 250],
    [236 + i * 4, 300],
  ]),
);
const BLOOD = spline([[250, 312], [330, 330], [460, 340], [600, 330], [680, 300]]);

export function AdhPathway() {
  const tl = useTimeline({ duration: 23, steps: STEPS });
  const t = tl.time;
  const firing = t >= 3.5 && t < 20;
  const released = progress(t, 7.5, 10);
  const inserted = ease(progress(t, 11.5, 14)) * (1 - ease(progress(t, 20, 22.5)));
  const osm = lerp(310, 290, ease(progress(t, 15, 19)));
  const shrink = t < 15 ? 1 : lerp(1, 0, progress(t, 15, 19));
  const parts: ReactElement[] = [];
  if (firing)
    AXONS.forEach((ax, i) => {
      for (const { k, f } of stream(t, 3.5 + i * 0.2, ax.length, 90, 0.5)) {
        const p = ax.at(f);
        parts.push(<circle key={`ap${i}${k}`} cx={p.x} cy={p.y} r={5} fill={C.signal} stroke="#a37a12" />);
      }
    });
  if (t >= 7.5 && t < 21)
    for (const { k, f } of stream(t, 7.5, BLOOD.length, 80, 0.35)) {
      const p = BLOOD.at(f);
      parts.push(<circle key={`adh${k}`} cx={p.x + Math.sin(k) * 4} cy={p.y + Math.cos(k * 1.7) * 5} r={4.5} fill={C.adh} stroke="#fff" />);
    }
  const water: ReactElement[] = [];
  if (inserted > 0.3)
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.8 + i / 6) % 1;
      water.push(<circle key={i} cx={lerp(740, 800, ph)} cy={180 + i * 34} r={3.6} fill={C.water} opacity={inserted} />);
    }
  // C = n/V beaker
  const V = lerp(1, 1.07, ease(progress(t, 15, 19)));
  return (
    <DiagramShell
      title="ADH: brain → posterior pituitary → kidney"
      viewing="Left: midline (sagittal) cut through the base of the brain, facing left — hypothalamus above, pituitary below, front of the head to your LEFT. Right: a collecting duct in the kidney. The blood path between them is shortened."
      items={ITEMS}
      timeline={tl}
      simpleCaptions={SIMPLE}
      viewBoxWidth={860}
      arrowsToggle
      legend={[
        { color: C.signal, label: 'Action potentials' },
        { color: C.adh, label: 'ADH' },
        { color: C.water, label: 'Water' },
      ]}
    >
      <svg viewBox="0 0 860 470" className="svg" role="img" aria-label="ADH pathway from hypothalamus to posterior pituitary to kidney collecting duct">
        <ArrowDefs colors={{ g: '#666' }} />
        {/* brain base */}
        <path d="M20 40 Q120 0 300 30 Q380 60 360 150 Q340 180 270 170 Q240 200 230 220 L200 220 Q170 170 120 170 Q30 160 20 40Z" fill="#efdde4" stroke="#b58ba0" strokeWidth={2} />
        <Hot id="hypo" label="Hypothalamus">
          <path d="M150 120 Q200 100 250 130 Q260 160 230 175 Q200 180 170 165 Q140 150 150 120Z" fill="#e3b7cc" stroke="#9b5b78" strokeWidth={2} />
          <circle cx={190} cy={140} r={10 * (0.92 + 0.08 * (1 - shrink))} fill="#c77fa5" stroke="#7a3a5a" />
          <circle cx={218} cy={128} r={9} fill="#c77fa5" stroke="#7a3a5a" />
          <circle cx={206} cy={156} r={8} fill="#c77fa5" stroke="#7a3a5a" />
        </Hot>
        <Hot id="stalk" label="Pituitary stalk">
          {AXONS.map((a, i) => (
            <path key={i} d={a.d} stroke="#9b5b78" strokeWidth={3} fill="none" />
          ))}
        </Hot>
        <Hot id="ant" label="Anterior pituitary">
          <ellipse cx={196} cy={318} rx={34} ry={28} fill="#e7c9a6" stroke="#a5835b" strokeWidth={2} />
        </Hot>
        <Hot id="post" label="Posterior pituitary">
          <ellipse cx={246} cy={316} rx={28} ry={26} fill="#d8b3c8" stroke="#9b5b78" strokeWidth={2} />
          {Array.from({ length: Math.round((1 - released) * 6) }, (_, i) => (
            <circle key={i} cx={236 + (i % 3) * 9} cy={308 + Math.floor(i / 3) * 10} r={3.5} fill={C.adh} />
          ))}
        </Hot>
        {/* blood */}
        <path d={BLOOD.d} stroke="#f2c3c9" strokeWidth={20} fill="none" strokeLinecap="round" />
        <text x={460} y={378} fontSize={12} textAnchor="middle" className="svg-muted">bloodstream</text>
        {/* collecting duct */}
        <Hot id="cd" label="Collecting duct">
          <rect x={690} y={140} width={150} height={260} fill="url(#adh-med)" />
          <rect x={720} y={150} width={44} height={240} rx={10} fill="#fff6dc" stroke={C.filtrateDeep} strokeWidth={4} />
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={lerp(756, 762, inserted)} y={170 + i * 34} width={10} height={14} rx={3} fill={C.water} opacity={inserted} />
          ))}
        </Hot>
        <defs>
          <linearGradient id="adh-med" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6efde" />
            <stop offset="1" stopColor="#d68452" />
          </linearGradient>
        </defs>
        {water}
        {parts}
        {/* osmolarity gauge */}
        <Hot id="gauge" label="Plasma osmolarity">
          <g transform="translate(560 90)">
            <rect x={-70} y={-50} width={140} height={78} rx={12} fill="#fff" stroke="#ccc" />
            <text y={-26} fontSize={12} textAnchor="middle">plasma osmolarity</text>
            <text y={8} fontSize={24} fontWeight={800} textAnchor="middle" fill={osm > 296 ? '#b23a3a' : '#2c7a4b'}>{Math.round(osm)}</text>
          </g>
        </Hot>
        {/* C = n / V */}
        <g transform="translate(380 410)">
          <text x={0} y={0} fontSize={14} fontWeight={700}>C = n / V</text>
          <rect x={100} y={-34} width={100 * V} height={44} rx={6} fill="#f6d6d2" stroke={C.artery} />
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={108 + seeded(i) * (84 * V)} cy={-26 + seeded(i + 50) * 30} r={3} fill={C.na} />
          ))}
          <text x={100 + 100 * V + 10} y={-6} fontSize={12}>same n, larger V → lower C</text>
        </g>
        <Lbl id="hypo" x={120} y={96} text="Hypothalamus\n(makes ADH)" anchor="end" />
        <Lbl id="post" x={290} y={300} text="Posterior pituitary\n(releases ADH)" anchor="start" />
        <Lbl id="ant" x={110} y={362} text="Anterior pituitary\n(not this pathway)" anchor="middle" size={11.5} />
        <Lbl id="stalk" x={250} y={236} text="Axons in stalk" anchor="start" size={11.5} />
        <Lbl id="cd" x={765} y={128} text="Collecting duct" />
      </svg>
    </DiagramShell>
  );
}

/** V1 (vascular) vs V2 (renal) receptor responses across ADH concentrations (illustrative dose–response). */
export function Vasopressin() {
  const [c, setC] = useState(0.5);
  const v2 = c / (c + 0.5);
  const v1 = (c * c) / (c * c + 25);
  const items: DiagramItem[] = [
    { id: 'v1', name: 'V1 receptor (vascular smooth muscle)', essential: true, what: 'Gq → IP₃/Ca²⁺ → contraction.', does: 'Vasoconstriction → ↑ resistance → ↑ blood pressure.', mcat: 'The “vaso-pressor” action; dominant when vasopressin is given as a drug in shock (A20).' },
    { id: 'v2', name: 'V2 receptor (collecting duct)', essential: true, what: 'Gs → cAMP → AQP2 insertion.', does: 'Water reabsorption (antidiuresis).' },
  ];
  const r = lerp(36, 18, v1);
  return (
    <DiagramShell
      title="One hormone, two receptors: why ADH is also “vasopressin”"
      items={items}
      viewBoxWidth={860}
      caption={
        <span>
          ADH level {c.toFixed(1)} (arbitrary units): kidney V2 response <b>{Math.round(v2 * 100)}%</b>, vascular V1 response <b>{Math.round(v1 * 100)}%</b>.{' '}
          {c < 2 ? 'Everyday (physiological) levels mainly act on the kidney.' : 'High (pharmacological or severe-hypovolemia) levels also constrict arterioles — the pressor effect.'}
        </span>
      }
      controls={<Slider label="ADH / vasopressin concentration" value={c} min={0} max={20} step={0.1} onChange={setC} format={(v) => v.toFixed(1)} hint="0–2 ≈ everyday range; higher = shock/drug doses (illustrative scale)" />}
      note="Illustrative dose–response curves: V2-mediated antidiuresis is near-maximal at concentrations far below those needed for strong V1 vasoconstriction. Oxytocin (structurally similar, also from the posterior pituitary) is the first-line uterotonic — vasopressin is not the standard treatment for uterine atony (A21)."
    >
      <svg viewBox="0 0 860 330" className="svg" role="img" aria-label="Arteriole constricting via V1 receptors and collecting duct inserting aquaporins via V2 receptors">
        <Hot id="v1" label="V1 receptor">
          <circle cx={200} cy={160} r={90} fill={C.smooth} opacity={0.9} />
          <circle cx={200} cy={160} r={r + 10} fill="#f6d1d6" />
          <circle cx={200} cy={160} r={r} fill={C.artery} opacity={0.85} />
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return <rect key={i} x={200 + Math.cos(a) * 92 - 4} y={160 + Math.sin(a) * 92 - 4} width={8} height={8} fill={C.adh} opacity={0.3 + 0.7 * v1} />;
          })}
          <text x={200} y={290} fontSize={14} textAnchor="middle" fontWeight={700}>Arteriole (V1): radius {r.toFixed(0)}</text>
        </Hot>
        <Hot id="v2" label="V2 receptor">
          <rect x={520} y={60} width={220} height={200} rx={16} fill="#efd5c6" stroke="#a9725a" strokeWidth={2} />
          <rect x={480} y={60} width={40} height={200} fill="#fff4cf" />
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={i < Math.round(v2 * 6) ? 512 : 560 + (i % 2) * 20} y={78 + i * 30} width={14} height={14} rx={3} fill={C.water} opacity={i < Math.round(v2 * 6) ? 1 : 0.4} />
          ))}
          <text x={630} y={290} fontSize={14} textAnchor="middle" fontWeight={700}>Collecting duct (V2): {Math.round(v2 * 6)} AQP2 inserted</text>
        </Hot>
        <Lbl id="v1" x={200} y={40} text="V1 → vasoconstriction" />
        <Lbl id="v2" x={630} y={40} text="V2 → water reabsorption" />
      </svg>
    </DiagramShell>
  );
}
