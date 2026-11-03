import { useState } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { Slider, Toggle } from '../components/ui';
import { clamp, lerp, seeded } from '../lib/geometry';
import { C } from '../lib/palette';

const ITEMS: DiagramItem[] = [
  { id: 'blood', name: 'Blood plasma sample', essential: true, what: 'A fixed volume of plasma; each dot = dissolved particles (mostly Na⁺ and its anions).', does: 'Osmolarity = particles ÷ volume. More dots in the same volume = higher osmolarity.', mcat: 'Normal plasma osmolality ≈ 275–295 mOsm/kg.' },
  { id: 'hypo', name: 'Hypothalamus → posterior pituitary', essential: true, what: 'Osmoreceptors in the hypothalamus sense plasma osmolarity; neurons release ADH from the posterior pituitary.', does: 'Higher osmolarity → more ADH. Large volume loss also triggers ADH even if osmolarity is low.' },
  { id: 'cd', name: 'Collecting duct', essential: true, what: 'Final tubule segment, running through the salty medulla.', does: 'ADH inserts aquaporins → water leaves the duct into the medulla and returns to blood.' },
  { id: 'urine', name: 'Urine output', essential: true, what: 'What is left in the duct after water recovery.', does: 'Little water recovered → large volume of dilute urine. Lots recovered → small volume of concentrated urine.' },
];

/** ADH secretion (0–1): near zero below ~280 mOsm/kg, rising roughly linearly above (physiological threshold behaviour). */
export function adhFraction(osm: number, hypovolemia: boolean): number {
  const osmotic = clamp((osm - 280) / 20);
  return hypovolemia ? Math.max(osmotic, 0.9) : osmotic;
}

/** Model: ~600 mOsm/day solute must be excreted; urine osmolality spans ~50–1,200 mOsm/kg with ADH. */
export function urineFor(adh: number) {
  const Uosm = lerp(50, 1200, adh);
  const litersPerDay = 600 / Uosm;
  return { Uosm, litersPerDay };
}

export function Osmoregulation() {
  const [osm, setOsm] = useState(290);
  const [hypovol, setHypovol] = useState(false);
  const adh = adhFraction(osm, hypovol);
  const { Uosm, litersPerDay } = urineFor(adh);
  const dots = Math.round((osm - 240) * 0.9);
  const aqp = Math.round(adh * 8);
  const urineH = clamp(litersPerDay / 12) * 150 + 6;
  const urineColor = `hsl(${lerp(52, 38, adh)}, ${lerp(60, 85, adh)}%, ${lerp(88, 55, adh)}%)`;
  const verdict =
    hypovol && osm < 285
      ? 'Low osmolarity, but severe volume loss: ADH is released anyway → water is conserved (Yusuf’s qualification).'
      : osm < 282
        ? 'Blood too dilute → ADH falls → collecting duct stays water-tight → extra water leaves as dilute urine.'
        : osm > 295
          ? 'Blood too concentrated → ADH rises → aquaporins inserted → water returns to blood → small volume of concentrated urine.'
          : 'Normal range → moderate ADH.';

  return (
    <DiagramShell
      title="Blood osmolarity sets urine concentration"
      items={ITEMS}
      viewBoxWidth={800}
      note="Model assumptions: ADH secretion threshold ≈ 280 mOsm/kg, maximal by ≈ 300; constant ~600 mOsm/day solute excretion; urine osmolality range ~50–1,200 mOsm/kg. Real values vary between people and states."
      controls={
        <>
          <Slider label="Blood (plasma) osmolarity" value={osm} min={260} max={320} onChange={setOsm} format={(v) => `${v} mOsm/kg`} hint="Normal ≈ 275–295" />
          <Toggle label="Severe volume loss (e.g., hemorrhage)" checked={hypovol} onChange={setHypovol} />
          <div className="readout" aria-live="polite">
            <div>
              ADH release<b>{Math.round(adh * 100)}%</b>
            </div>
            <div>
              Urine osmolality<b>{Math.round(Uosm)} mOsm/kg</b>
            </div>
            <div>
              Urine volume<b>{litersPerDay.toFixed(1)} L/day</b>
            </div>
          </div>
        </>
      }
      caption={verdict}
    >
      <svg viewBox="0 0 800 420" className="svg" role="img" aria-label="Plasma osmolarity, ADH release, collecting duct aquaporins and urine output">
        <defs>
          <marker id="os-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0L10 5L0 10z" fill="#666" />
          </marker>
        </defs>
        {/* Blood sample */}
        <Hot id="blood" label="Blood plasma">
          <rect x={30} y={90} width={180} height={230} rx={22} fill="#f6d6d2" stroke={C.artery} strokeWidth={3} />
          {Array.from({ length: Math.max(dots, 1) }, (_, i) => (
            <circle key={i} cx={46 + seeded(i) * 148} cy={108 + seeded(i + 500) * 196} r={3.4} fill={C.na} />
          ))}
        </Hot>
        <text x={120} y={344} textAnchor="middle" fontSize={14} fontWeight={700}>{osm} mOsm/kg</text>
        <text x={120} y={364} textAnchor="middle" fontSize={12} className="svg-muted">same volume, {osm > 290 ? 'more' : osm < 280 ? 'fewer' : 'normal'} particles</text>
        <line x1={215} y1={200} x2={262} y2={200} stroke="#666" strokeWidth={2} markerEnd="url(#os-ah)" />
        {/* Hypothalamus / pituitary */}
        <Hot id="hypo" label="Hypothalamus and posterior pituitary">
          <path d="M270 120 Q330 70 390 120 Q400 160 360 170 L345 230 Q335 250 320 230 L310 170 Q262 160 270 120Z" fill="#e8c9d6" stroke="#9b5b78" strokeWidth={2} />
          <ellipse cx={332} cy={252} rx={24} ry={18} fill="#d5a6bd" stroke="#9b5b78" strokeWidth={2} />
          {Array.from({ length: Math.round(adh * 10) }, (_, i) => (
            <circle key={i} cx={322 + (i % 4) * 8} cy={276 + Math.floor(i / 4) * 10} r={3.6} fill={C.adh} />
          ))}
        </Hot>
        <text x={330} y={344} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.adh}>ADH {Math.round(adh * 100)}%</text>
        <line x1={395} y1={250} x2={455} y2={250} stroke="#666" strokeWidth={2} markerEnd="url(#os-ah)" />
        {/* Collecting duct */}
        <Hot id="cd" label="Collecting duct">
          <rect x={470} y={60} width={120} height={300} fill="url(#os-med)" />
          <rect x={505} y={60} width={50} height={300} rx={10} fill="#fff6dc" stroke={C.filtrateDeep} strokeWidth={4} />
          {Array.from({ length: aqp }, (_, i) => (
            <g key={i}>
              <rect x={500} y={80 + i * 34} width={10} height={14} rx={3} fill={C.water} />
              <line x1={498} y1={87 + i * 34} x2={478} y2={87 + i * 34} stroke={C.water} strokeWidth={2.5} markerEnd="url(#os-ah)" />
            </g>
          ))}
        </Hot>
        <defs>
          <linearGradient id="os-med" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6efde" />
            <stop offset="1" stopColor="#d68452" />
          </linearGradient>
        </defs>
        <text x={530} y={52} textAnchor="middle" fontSize={12} className="svg-muted">aquaporins: {aqp}</text>
        <line x1={530} y1={362} x2={530} y2={378} stroke="#666" strokeWidth={2} />
        <line x1={530} y1={378} x2={630} y2={378} stroke="#666" strokeWidth={2} markerEnd="url(#os-ah)" />
        {/* Urine cup */}
        <Hot id="urine" label="Urine output">
          <path d="M650 200 L660 360 Q700 372 740 360 L750 200" fill="#fff" stroke="#888" strokeWidth={3} />
          <path d={`M${655 + (1 - urineH / 160) * 5} ${360 - urineH} L660 360 Q700 372 740 360 L${745 - (1 - urineH / 160) * 5} ${360 - urineH} Z`} fill={urineColor} />
        </Hot>
        <text x={700} y={190} textAnchor="middle" fontSize={13} fontWeight={700}>
          {litersPerDay.toFixed(1)} L/day
        </text>
        <text x={700} y={396} textAnchor="middle" fontSize={12} className="svg-muted">{Uosm > 600 ? 'concentrated' : Uosm < 200 ? 'dilute' : 'intermediate'}</text>
        <Lbl id="blood" x={120} y={78} text="Blood" />
        <Lbl id="hypo" x={330} y={58} text="Hypothalamus →\nposterior pituitary" />
        <Lbl id="cd" x={612} y={150} text="Collecting\nduct" anchor="start" />
      </svg>
    </DiagramShell>
  );
}
