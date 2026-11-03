import { useState } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { Slider } from '../components/ui';
import { lerp, seeded } from '../lib/geometry';
import { C } from '../lib/palette';

const ITEMS: DiagramItem[] = [
  { id: 'fascia', name: 'Fascia', essential: true, what: 'Tough, poorly stretchable connective-tissue sheet enclosing a muscle compartment.', does: 'Holds muscles in place — but because it barely stretches, added volume inside raises pressure.', affects: 'Fasciotomy cuts it to relieve pressure.' },
  { id: 'muscle', name: 'Muscle fascicles', essential: true, what: 'Bundles of skeletal muscle fibres (cut in cross-section).', does: 'Swell after injury; need continuous capillary perfusion for oxygen.' },
  { id: 'artery', name: 'Artery', what: 'High-pressure vessel; the last to be compressed.' },
  { id: 'vein', name: 'Vein', essential: true, what: 'Low-pressure, thin-walled vessel.', does: 'Collapses FIRST as compartment pressure rises, so blood can enter but not leave → more swelling (vicious cycle).' },
  { id: 'nerve', name: 'Nerve', what: 'Peripheral nerve passing through the compartment.', does: 'Ischemic nerves cause pain, tingling, then numbness.' },
  { id: 'blood', name: 'Bleeding / edema', essential: true, what: 'Extra fluid (hemorrhage or swelling) added inside the closed compartment.' },
  { id: 'bone', name: 'Bone', what: 'Rigid boundary forming part of the compartment wall.' },
];

/**
 * Illustrative pressure–volume relation for a non-compliant compartment: pressure rises slowly at first,
 * then steeply as the fascia reaches its limit. Not patient data.
 */
function pressureFor(added: number, opened: boolean): number {
  if (opened) return 4 + added * 0.06;
  return 6 + 2.2 * (Math.exp(added / 26) - 1);
}

export function Compartment() {
  const [added, setAdded] = useState(0);
  const [opened, setOpened] = useState(false);
  const P = Math.min(pressureFor(added, opened), 90);
  const diastolic = 70;
  const deltaP = diastolic - P;
  const perfused = deltaP >= 30;
  const venousCollapse = Math.min(Math.max((P - 12) / 18, 0), 1);
  const arterialSqueeze = Math.min(Math.max((P - 45) / 40, 0), 0.6);
  const bulge = opened ? added / 100 : 0;
  const swell = (added / 100) * (opened ? 1 : 0.35);
  const status = P < 15 ? 'Normal range' : perfused ? 'Pressure rising — perfusion still adequate' : 'Perfusion compromised (ΔP < 30 mmHg) — ischemia risk';

  return (
    <DiagramShell
      title="Pressure inside a closed muscle compartment"
      viewing="Cross-section of a limb compartment (as if the limb were cut straight across). Highly schematic: one compartment, one artery, vein and nerve."
      items={ITEMS}
      viewBoxWidth={800}
      note="Model assumption: the pressure–volume curve is illustrative (steep once the fascia is taut). ΔP = diastolic pressure − compartment pressure; ΔP < 30 mmHg is a commonly used approximate clinical threshold for compromised perfusion. Context only — low-yield for the MCAT."
      controls={
        <>
          <Slider label="Bleeding / swelling added" value={added} min={0} max={100} onChange={setAdded} format={(v) => `${v}%`} />
          <button type="button" className={`btn btn--sm${opened ? ' btn--primary' : ' btn--accent'}`} onClick={() => setOpened((o) => !o)}>
            {opened ? 'Close fascia (reset)' : 'Perform fasciotomy'}
          </button>
          <div className="readout" aria-live="polite">
            <div>
              Compartment pressure<b>{P.toFixed(0)} mmHg</b>
            </div>
            <div>
              ΔP (diastolic 70 − P)<b style={{ color: perfused ? 'var(--ok)' : 'var(--bad)' }}>{deltaP.toFixed(0)} mmHg</b>
            </div>
            <div>
              Status<b style={{ fontSize: '0.9rem' }}>{status}</b>
            </div>
          </div>
        </>
      }
      caption={
        opened
          ? 'Fasciotomy: the fascia is opened, so swollen tissue can expand outward and pressure falls — perfusion returns.'
          : added === 0
            ? 'Normal: low pressure inside the fascial compartment; veins open; capillaries perfuse the muscle.'
            : 'Fluid is added to a space that cannot stretch → pressure climbs. Thin-walled veins collapse first, then capillary perfusion fails → ischemia; prolonged ischemia → necrosis.'
      }
    >
      <svg viewBox="0 0 800 460" className="svg" role="img" aria-label="Limb compartment cross-section with pressure gauge">
        <defs>
          <radialGradient id="cp-m" cx="50%" cy="45%" r="60%">
            <stop offset="0" stopColor="#d9736b" />
            <stop offset="1" stopColor="#a53f3a" />
          </radialGradient>
        </defs>
        {/* skin & subcutaneous */}
        <ellipse cx={330} cy={230} rx={300 + bulge * 10} ry={200} fill="#f1cdb9" stroke="#c99e86" strokeWidth={2} />
        <ellipse cx={330} cy={230} rx={282 + bulge * 10} ry={184} fill={C.fat} opacity={0.8} />
        <Hot id="bone" label="Bone">
          <ellipse cx={150} cy={250} rx={52} ry={46} fill={C.bone} stroke="#bfb39b" strokeWidth={3} />
          <ellipse cx={150} cy={250} rx={24} ry={20} fill="#efe1b8" />
        </Hot>
        {/* compartment */}
        <g>
          <Hot id="muscle" label="Muscle">
            <ellipse cx={360} cy={220} rx={200 + bulge * 40} ry={140 + bulge * 18} fill="url(#cp-m)" />
            {Array.from({ length: 34 }, (_, i) => {
              const a = seeded(i) * Math.PI * 2;
              const r = Math.sqrt(seeded(i + 99)) * 0.82;
              const x = 360 + Math.cos(a) * r * (200 + bulge * 40);
              const y = 220 + Math.sin(a) * r * (140 + bulge * 18);
              return <circle key={i} cx={x} cy={y} r={14 + swell * 4} fill="#c65b54" stroke="#8f3530" strokeWidth={1} opacity={0.9} />;
            })}
          </Hot>
          <Hot id="blood" label="Bleeding">
            {Array.from({ length: Math.round(added / 6) }, (_, i) => {
              const a = seeded(i + 300) * Math.PI * 2;
              const r = Math.sqrt(seeded(i + 400)) * 0.75;
              return <circle key={i} cx={360 + Math.cos(a) * r * 190} cy={220 + Math.sin(a) * r * 130} r={7} fill="#7a0f18" opacity={0.75} />;
            })}
          </Hot>
          <Hot id="fascia" label="Fascia">
            {opened ? (
              <path
                d={`M${360 + (200 + bulge * 40) * Math.cos(-1.25)} ${220 + (140 + bulge * 18) * Math.sin(-1.25)} A ${200 + bulge * 40} ${140 + bulge * 18} 0 1 0 ${360 + (200 + bulge * 40) * Math.cos(-1.9)} ${220 + (140 + bulge * 18) * Math.sin(-1.9)}`}
                fill="none"
                stroke={C.fascia}
                strokeWidth={9}
                strokeLinecap="round"
              />
            ) : (
              <ellipse cx={360} cy={220} rx={200} ry={140} fill="none" stroke={C.fascia} strokeWidth={9} />
            )}
          </Hot>
          {/* neurovascular bundle */}
          <Hot id="artery" label="Artery">
            <circle cx={420} cy={300} r={lerp(13, 9, arterialSqueeze)} fill={C.artery} stroke={C.arteryDeep} strokeWidth={4} />
          </Hot>
          <Hot id="vein" label="Vein">
            <ellipse cx={452} cy={300} rx={15} ry={lerp(12, 1.5, venousCollapse)} fill={C.vein} stroke={C.veinDeep} strokeWidth={2} />
          </Hot>
          <Hot id="nerve" label="Nerve">
            <circle cx={436} cy={330} r={10} fill={C.nerve} stroke="#a77d14" strokeWidth={2} />
          </Hot>
        </g>
        {/* inward pressure arrows */}
        {!opened && P > 15
          ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i / 8) * Math.PI * 2;
              const x = 360 + Math.cos(a) * 214;
              const y = 220 + Math.sin(a) * 152;
              const L = Math.min(P / 3, 26);
              return <line key={i} x1={x} y1={y} x2={x - Math.cos(a) * L} y2={y - Math.sin(a) * L} stroke="#2f6fe0" strokeWidth={3} markerEnd="url(#cp-ah)" />;
            })
          : null}
        <defs>
          <marker id="cp-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0L10 5L0 10z" fill="#2f6fe0" />
          </marker>
        </defs>
        {/* gauge */}
        <g transform="translate(690 120)">
          <rect x={-40} y={-90} width={80} height={300} rx={14} fill="#fff" stroke="#c9c2b4" />
          <rect x={-14} y={-70} width={28} height={250} rx={10} fill="#eee" />
          <rect x={-14} y={180 - (Math.min(P, 90) / 90) * 250} width={28} height={(Math.min(P, 90) / 90) * 250} rx={10} fill={perfused ? '#e4a23c' : '#c43c3c'} />
          <line x1={-22} x2={22} y1={180 - (40 / 90) * 250} y2={180 - (40 / 90) * 250} stroke="#b23a3a" strokeDasharray="4 3" />
          <text x={0} y={-100} textAnchor="middle" fontSize={13}>mmHg</text>
          <text x={26} y={180 - (40 / 90) * 250 + 4} fontSize={11} className="svg-muted">40</text>
          <text x={26} y={184} fontSize={11} className="svg-muted">0</text>
          <text x={26} y={-66} fontSize={11} className="svg-muted">90</text>
        </g>
        <Lbl id="fascia" x={360} y={62} text="Fascia (compartment wall)" />
        <Lbl id="muscle" x={300} y={180} text="Muscle" />
        <Lbl id="vein" x={560} y={290} text="Vein" anchor="start" leader={[468, 298]} />
        <Lbl id="artery" x={560} y={340} text="Artery" anchor="start" leader={[434, 304]} />
        <Lbl id="nerve" x={560} y={380} text="Nerve" anchor="start" leader={[446, 334]} />
        <Lbl id="bone" x={150} y={320} text="Bone" />
        {added > 0 ? <Lbl id="blood" x={250} y={250} text="Blood / edema" /> : null}
      </svg>
    </DiagramShell>
  );
}
