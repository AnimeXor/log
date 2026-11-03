import { useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline } from '../lib/useTimeline';
import { lerp, frac, seeded, clamp } from '../lib/geometry';
import { C } from '../lib/palette';
import { Segmented, Slider, Toggle } from '../components/ui';

const L_VAP = 2.4; // kJ per g at skin temperature (≈2,400 J/g)
const C_WATER = 4.18; // J per g per °C

const ITEMS: DiagramItem[] = [
  { id: 'sweat', name: 'Eccrine sweat gland', essential: true, what: 'Coiled gland in the deep dermis with a duct to a surface pore.', does: 'Secretes watery sweat when hot (sympathetic, cholinergic).' },
  { id: 'drops', name: 'Sweat on the skin surface', essential: true, what: 'Liquid water spread on the skin.', does: 'Cools ONLY as it evaporates: each gram absorbs ≈ 2.4 kJ (heat of vaporization) from the skin.', mcat: 'Heat of vaporization, not specific heat (A28).' },
  { id: 'vessel', name: 'Dermal blood vessels', what: 'Superficial dermal vessels.', does: 'Heat: dilate → more warm blood near the surface → more heat loss. Cold: constrict → heat kept in the core.', mcat: 'Added MCAT context — not mentioned in this lecture.' },
  { id: 'arrector', name: 'Arrector pili', essential: true, what: 'Tiny smooth muscle attached to a hair follicle.', does: 'Contracts in cold → hair stands up, skin “goosebumps.” Traps insulating air in furry animals; little benefit in humans.' },
  { id: 'muscle', name: 'Skeletal muscle (shivering)', essential: true, what: 'Rapid, involuntary, asynchronous contractions.', does: 'Hydrolyze lots of ATP with little external work → most of the energy becomes heat.' },
];

export function Thermo() {
  const tl = useTimeline({ duration: 1e6, loop: true, autoplay: true });
  const [mode, setMode] = useState<'hot' | 'cold'>('hot');
  const [rh, setRh] = useState(40);
  const [vaso, setVaso] = useState(true);
  const t = tl.time;
  const sweatRate = 10; // g/min (heavy exercise sweating, illustrative)
  const evapFrac = clamp(1 - (rh / 100) * 0.95);
  const heatLoss = sweatRate * evapFrac * L_VAP; // kJ/min
  const dripped = sweatRate * (1 - evapFrac);
  const parts: ReactElement[] = [];
  const surf = 120;

  if (mode === 'hot') {
    for (let i = 0; i < 12; i++) {
      const ph = frac(t / 3 + seeded(i));
      const x = 120 + i * 58 + seeded(i + 9) * 20;
      const evaporates = seeded(i + 40) < evapFrac;
      if (ph < 0.35) {
        parts.push(<ellipse key={`d${i}`} cx={x} cy={surf - 4} rx={lerp(2, 9, ph / 0.35)} ry={lerp(1.5, 6, ph / 0.35)} fill={C.water} opacity={0.85} />);
      } else if (evaporates) {
        const k = (ph - 0.35) / 0.65;
        parts.push(
          <g key={`v${i}`} opacity={1 - k}>
            <path d={`M${x} ${surf - 10 - k * 80} q6 -8 0 -16 q-6 -8 0 -16`} stroke="#9fc9e0" strokeWidth={3} fill="none" />
            <path d={`M${x + 12} ${surf - 6 - k * 70} l0 -18`} stroke={C.heat} strokeWidth={3} markerEnd="url(#th-ah)" />
          </g>,
        );
        parts.push(<ellipse key={`s${i}`} cx={x} cy={surf - 4} rx={lerp(9, 0, k)} ry={lerp(6, 0, k)} fill={C.water} opacity={0.6} />);
      } else {
        const k = (ph - 0.35) / 0.65;
        parts.push(<ellipse key={`r${i}`} cx={x + k * 30} cy={surf - 4 + k * 4} rx={9} ry={6} fill={C.water} opacity={0.85 - k * 0.5} />);
      }
    }
    // sweat in duct
    for (let i = 0; i < 6; i++) {
      const ph = frac(t / 2 + i / 6);
      parts.push(<circle key={`du${i}`} cx={300 + Math.sin(ph * 20) * 3} cy={lerp(330, surf, ph)} r={3} fill={C.water} />);
    }
  }
  const shiver = mode === 'cold' ? Math.sin(t * 60) * 2.5 : 0;
  const hairAngle = mode === 'cold' ? -10 : -55;
  const vesselR = mode === 'hot' ? (vaso ? 14 : 9) : vaso ? 5 : 9;

  return (
    <DiagramShell
      title="Thermoregulation in the skin"
      viewing="Simplified vertical section of skin over skeletal muscle. Not to scale."
      items={ITEMS}
      viewBoxWidth={860}
      caption={
        mode === 'hot'
          ? `Hot: sweat ≈ ${sweatRate} g/min reaches the skin. At ${rh}% humidity about ${Math.round(evapFrac * 100)}% evaporates → removes ≈ ${heatLoss.toFixed(0)} kJ/min. The ${dripped.toFixed(1)} g/min that drips off removes almost nothing.`
          : 'Cold: skeletal muscles shiver (ATP turnover → heat); arrector pili raise hairs (goosebumps — useful insulation in furry animals, minor in humans); dermal vessels constrict to keep warm blood in the core.'
      }
      controls={
        <>
          <Segmented label="Environment" value={mode} onChange={setMode} options={[{ value: 'hot', label: 'Hot' }, { value: 'cold', label: 'Cold' }]} />
          {mode === 'hot' ? <Slider label="Relative humidity" value={rh} min={0} max={100} onChange={setRh} format={(v) => `${v}%`} hint="Humid air slows evaporation" /> : null}
          <Toggle label="Show vessel response (added MCAT context)" checked={vaso} onChange={setVaso} />
        </>
      }
      note={`Compare: warming 1 g of water by 1 °C absorbs ${C_WATER} J (specific heat); evaporating 1 g absorbs ≈ ${L_VAP * 1000} J (heat of vaporization) — about 575× more. Sweat rate and evaporation model are illustrative (evaporation fraction ≈ 1 − 0.95·RH).`}
    >
      <svg viewBox="0 0 860 460" className="svg" role="img" aria-label="Skin and muscle showing sweating and evaporation, or shivering and goosebumps">
        <defs>
          <marker id="th-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0L10 5L0 10z" fill={C.heat} />
          </marker>
        </defs>
        <rect x={0} y={0} width={860} height={surf} fill={mode === 'hot' ? '#fff1e6' : '#e8f1fb'} />
        <text x={20} y={30} fontSize={14} fontWeight={700} fill={mode === 'hot' ? C.heat : C.cold}>{mode === 'hot' ? 'Hot environment' : 'Cold environment'}</text>
        <rect x={0} y={surf} width={860} height={26} fill="#f3d6c2" />
        <rect x={0} y={surf + 26} width={860} height={214} fill="#efc7b8" />
        <Hot id="muscle" label="Skeletal muscle">
          <g transform={`translate(${shiver} 0)`}>
            <rect x={0} y={360} width={860} height={100} fill={C.muscle} />
            {Array.from({ length: 10 }, (_, i) => (
              <line key={i} x1={0} x2={860} y1={368 + i * 9} y2={368 + i * 9} stroke="#8f3530" strokeWidth={1} opacity={0.5} />
            ))}
          </g>
          {mode === 'cold'
            ? Array.from({ length: 6 }, (_, i) => {
                const ph = frac(t / 1.5 + i / 6);
                return <path key={i} d={`M${80 + i * 140} ${360 - ph * 120} l0 -16`} stroke={C.heat} strokeWidth={3} markerEnd="url(#th-ah)" opacity={1 - ph} />;
              })
            : null}
        </Hot>
        <Hot id="vessel" label="Dermal vessel">
          <line x1={0} x2={860} y1={200} y2={200} stroke={C.artery} strokeWidth={vaso ? vesselR : 9} strokeLinecap="round" opacity={0.85} />
        </Hot>
        <Hot id="sweat" label="Sweat gland">
          <path d={`M300 ${surf} q-6 30 0 60 q8 40 0 80 q-6 30 0 60`} stroke="#9ad0e8" strokeWidth={7} fill="none" />
          {Array.from({ length: 5 }, (_, i) => (
            <ellipse key={i} cx={282 + (i % 3) * 18} cy={334 + Math.floor(i / 3) * 14} rx={12} ry={8} fill="#9ad0e8" stroke="#3f88aa" />
          ))}
        </Hot>
        <Hot id="arrector" label="Arrector pili">
          <path d="M620 300 L560 128" stroke="#e7c2a4" strokeWidth={16} strokeLinecap="round" />
          <line x1={560} y1={surf} x2={560 + 110 * Math.cos((hairAngle * Math.PI) / 180)} y2={surf + 110 * Math.sin((hairAngle * Math.PI) / 180)} stroke="#3a2618" strokeWidth={5} strokeLinecap="round" />
          <path d={`M600 250 Q${mode === 'cold' ? 640 : 660} 200 680 ${surf + 22}`} stroke={C.smooth} strokeWidth={mode === 'cold' ? 10 : 7} fill="none" strokeLinecap="round" />
          {mode === 'cold' ? <path d={`M640 ${surf} q20 -14 40 0`} fill="#f3d6c2" stroke="#c99e86" /> : null}
        </Hot>
        <Hot id="drops" label="Sweat on skin">
          <rect x={100} y={surf - 14} width={700} height={14} fill="transparent" />
        </Hot>
        {parts}
        <Lbl id="sweat" x={330} y={330} text="Sweat gland" anchor="start" />
        <Lbl id="arrector" x={700} y={200} text="Arrector pili\n+ hair" anchor="start" />
        <Lbl id="muscle" x={430} y={420} text={mode === 'cold' ? 'Muscle (shivering)' : 'Skeletal muscle'} />
        {vaso ? <Lbl id="vessel" x={60} y={188} text={mode === 'hot' ? 'Vessels dilate' : 'Vessels constrict'} anchor="start" /> : null}
        {mode === 'hot' ? <Lbl id="drops" x={760} y={surf - 30} text="Evaporating sweat" anchor="end" /> : null}
      </svg>
    </DiagramShell>
  );
}
