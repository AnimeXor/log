import { useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { spline, stream, progress, type Pt, type PathSampler } from '../lib/geometry';
import { C } from '../lib/palette';
import { Toggle } from '../components/ui';

const STEPS: TimelineStep[] = [
  { at: 0, label: 'The pump sets the stage', caption: 'On the blood-facing (basolateral) side, the Na⁺/K⁺-ATPase uses ATP to push 3 Na⁺ out of the cell and 2 K⁺ in. This keeps Na⁺ LOW inside the cell.' },
  { at: 5, label: 'Na⁺ drags glucose & amino acids in', caption: 'Na⁺ rushes into the cell from the lumen down its gradient, and symporters use that energy to bring glucose (SGLT) and amino acids along (secondary active transport).' },
  { at: 10, label: 'Out the other side', caption: 'Glucose and amino acids leave across the basolateral membrane (e.g., GLUT2) into the interstitium and then the peritubular capillary.' },
  { at: 14, label: 'Water follows', caption: 'Water follows the solutes osmotically (aquaporin-1 and between cells). Because water and solute leave in proportion, the tubular fluid stays ~300 mOsm while its volume shrinks by ~2/3.' },
  { at: 19, label: 'H⁺ secreted, HCO₃⁻ recovered', caption: 'The Na⁺/H⁺ exchanger SECRETES H⁺ into the lumen. That H⁺ lets filtered bicarbonate be reclaimed (via CO₂ + carbonic anhydrase) and returned to blood.' },
  { at: 24, label: 'Organic ions & drugs secreted', caption: 'Organic anion/cation transporters take drugs and metabolites up from blood and SECRETE them into the lumen — no hormone needed.' },
];
const SIMPLE = [
  'A pump on the blood side keeps salt low inside the cell.',
  'Salt rushing in from the tube carries sugar and protein bits in with it.',
  'They exit on the blood side.',
  'Water follows the salt and sugar, so the fluid shrinks but stays equally “salty.”',
  'The cell spits H⁺ into the tube, which helps win back bicarbonate.',
  'The cell also dumps some drugs into the tube.',
];

const ITEMS: DiagramItem[] = [
  { id: 'lumen', name: 'Tubular lumen (filtrate)', essential: true, what: 'Inside of the PCT, containing freshly filtered plasma-like fluid.' },
  { id: 'brush', name: 'Brush border (microvilli)', what: 'Dense microvilli on the apical membrane.', does: 'Huge surface area for transport — fits the PCT’s workhorse role.' },
  { id: 'cell', name: 'PCT epithelial cell', essential: true, what: 'Cuboidal cell rich in mitochondria (lots of ATP for pumping).' },
  { id: 'pump', name: 'Na⁺/K⁺-ATPase (basolateral)', essential: true, what: 'Primary active transporter: 3 Na⁺ out of the cell, 2 K⁺ in, per ATP.', does: 'Creates the low intracellular Na⁺ that powers all the Na⁺-coupled transport.', mcat: 'Primary active transport; drives secondary active transport.' },
  { id: 'sglt', name: 'Na⁺–glucose symporter (SGLT)', essential: true, what: 'Apical secondary active transporter.', does: 'Na⁺ moving down its gradient pulls glucose into the cell against its gradient.', mcat: 'Saturable: above the transport maximum, glucose spills into urine (glucosuria).' },
  { id: 'aat', name: 'Na⁺–amino acid symporters', what: 'Apical cotransporters for amino acids.' },
  { id: 'nhe', name: 'Na⁺/H⁺ exchanger (NHE3)', essential: true, what: 'Apical antiporter: Na⁺ in, H⁺ out into the lumen.', does: 'H⁺ SECRETION → enables bicarbonate reclamation.' },
  { id: 'glut', name: 'GLUT2 / basolateral exits', what: 'Facilitated diffusion carriers moving glucose (and amino acids via other carriers) out to the interstitium.' },
  { id: 'aqp', name: 'Aquaporin-1 & paracellular path', essential: true, what: 'Water channels always present in PCT membranes, plus leaky tight junctions.', does: 'Let water follow solutes → isosmotic reabsorption.' },
  { id: 'oat', name: 'Organic anion/cation transporters', essential: true, what: 'Basolateral uptake + apical efflux carriers.', does: 'SECRETE drugs (e.g., penicillin) and metabolites into the lumen.', mcat: 'PCT secretion happens without hormonal signals (correction A9).' },
  { id: 'ptc', name: 'Peritubular capillary', essential: true, what: 'Capillary next to the PCT (fed by the efferent arteriole).', does: 'Carries reabsorbed material back into circulation; supplies secreted substances.' },
  { id: 'inter', name: 'Interstitium', what: 'Tissue fluid between the cell and the capillary.' },
];

type Flow = { id: string; pts: Pt[]; color: string; from: number; gap: number; speed: number; inward?: boolean; shape?: 'dot' | 'hex' | 'sq' | 'drop' };

const FLOWS: Flow[] = [
  // pump: Na out (basolateral), K in
  { id: 'naOut', pts: [[520, 230], [560, 226], [610, 230], [700, 250]], color: C.na, from: 0, gap: 0.5, speed: 70 },
  { id: 'kIn', pts: [[640, 214], [580, 210], [540, 214], [470, 200]], color: C.k, from: 0.3, gap: 0.75, speed: 70 },
  // SGLT: Na + glucose in
  { id: 'naSglt', pts: [[120, 120], [190, 122], [240, 124], [320, 140]], color: C.na, from: 5, gap: 0.6, speed: 75 },
  { id: 'glcIn', pts: [[110, 132], [190, 132], [240, 134], [340, 150], [480, 130], [540, 126]], color: C.glucose, from: 5, gap: 0.7, speed: 75, shape: 'hex' },
  { id: 'glcOut', pts: [[540, 126], [600, 126], [660, 140], [740, 150]], color: C.glucose, from: 10, gap: 0.7, speed: 75, shape: 'hex' },
  // amino acids
  { id: 'aaIn', pts: [[110, 190], [190, 192], [240, 192], [360, 200], [520, 290], [600, 296], [740, 310]], color: C.aa, from: 5.4, gap: 0.9, speed: 75, shape: 'sq' },
  // water (transcellular via AQP1 and paracellular)
  { id: 'h2o', pts: [[110, 330], [190, 330], [240, 330], [400, 340], [540, 340], [620, 342], [740, 350]], color: C.water, from: 14, gap: 0.3, speed: 95, shape: 'drop' },
  { id: 'h2oPara', pts: [[110, 427], [200, 427], [380, 427], [560, 427], [740, 440]], color: C.water, from: 14, gap: 0.45, speed: 95, shape: 'drop' },
  // NHE3: Na in, H out (inward to lumen = secretion)
  { id: 'naNhe', pts: [[110, 262], [190, 262], [240, 262], [330, 250]], color: C.na, from: 19, gap: 0.7, speed: 70 },
  { id: 'hOut', pts: [[330, 276], [240, 278], [190, 278], [110, 282]], color: C.h, from: 19, gap: 0.7, speed: 70, inward: true },
  { id: 'hco3', pts: [[360, 300], [450, 306], [540, 312], [620, 316], [740, 330]], color: C.hco3, from: 20, gap: 1.0, speed: 70 },
  // drug secretion
  { id: 'drugUp', pts: [[740, 400], [640, 400], [560, 398], [420, 396], [260, 398], [190, 400], [110, 402]], color: C.drug, from: 24, gap: 0.9, speed: 80, inward: true, shape: 'sq' },
];
const SAMPLERS: Record<string, PathSampler> = Object.fromEntries(FLOWS.map((f) => [f.id, spline(f.pts)]));

function Shape({ x, y, color, shape }: { x: number; y: number; color: string; shape?: Flow['shape'] }) {
  if (shape === 'hex') return <polygon points={Array.from({ length: 6 }, (_, i) => `${x + 5 * Math.cos((i * Math.PI) / 3)},${y + 5 * Math.sin((i * Math.PI) / 3)}`).join(' ')} fill={color} stroke="#fff" strokeWidth={0.8} />;
  if (shape === 'sq') return <rect x={x - 4} y={y - 4} width={8} height={8} rx={1.5} fill={color} stroke="#fff" strokeWidth={0.8} />;
  if (shape === 'drop') return <circle cx={x} cy={y} r={3.2} fill={color} opacity={0.9} />;
  return <circle cx={x} cy={y} r={4.2} fill={color} stroke="#fff" strokeWidth={0.8} />;
}

export function PctCell() {
  const tl = useTimeline({ duration: 30, steps: STEPS });
  const [shortcut, setShortcut] = useState(false);
  const t = tl.time;
  const parts: ReactElement[] = [];
  for (const f of FLOWS) {
    if (shortcut && f.inward) continue;
    const s = SAMPLERS[f.id]!;
    for (const { k, f: u } of stream(t, f.from, s.length, f.speed, f.gap)) {
      const p = s.at(u);
      parts.push(
        <g key={`${f.id}${k}`} opacity={u > 0.93 ? (1 - u) / 0.07 : 1}>
          <Shape x={p.x} y={p.y} color={f.color} shape={f.shape} />
        </g>,
      );
    }
  }
  const volLeft = Math.round(100 - 67 * progress(t, 14, 19));
  const pumpPulse = 0.5 + 0.5 * Math.sin(t * 6);
  return (
    <DiagramShell
      title="Inside one PCT cell: bulk recovery (and secretion)"
      viewing="One proximal tubule cell, enlarged, cut so you see its two faces: LEFT = apical (lumen-facing, brush border), RIGHT = basolateral (blood-facing). Transporters are drawn far larger than real and only key ones are shown."
      items={ITEMS}
      timeline={tl}
      simpleCaptions={SIMPLE}
      viewBoxWidth={840}
      legend={[
        { color: C.na, label: 'Na⁺' },
        { color: C.k, label: 'K⁺' },
        { color: C.glucose, label: 'Glucose' },
        { color: C.aa, label: 'Amino acids', shape: 'square' },
        { color: C.water, label: 'Water' },
        { color: C.h, label: 'H⁺ (secreted)' },
        { color: C.hco3, label: 'HCO₃⁻ (recovered)' },
        { color: C.drug, label: 'Drug / organic ion (secreted)', shape: 'square' },
      ]}
      controls={
        <>
          <Toggle label="Yusuf’s shortcut: hide inward (secretion) arrows" checked={shortcut} onChange={setShortcut} hint="He explicitly said this simplification is false." />
          <div className="readout" aria-live="polite">
            <div>
              Tubular osmolarity<b>≈ 300 mOsm</b>
            </div>
            <div>
              Filtered volume left<b>{volLeft}%</b>
            </div>
            <div>
              Glucose left in lumen<b>{t >= 10 ? '≈ 0%' : '100%'}</b>
            </div>
          </div>
          {shortcut ? (
            <div className="fb fb--bad" style={{ flex: '1 1 100%' }}>
              <b>Explicitly false shortcut (A9).</b> Yusuf asked students to pretend nothing enters the tubule except by hormone action — and said repeatedly that he knows this is false. H⁺ and drug secretion are now hidden; turn this off to restore the real mechanism.
            </div>
          ) : null}
        </>
      }
    >
      <svg viewBox="0 0 840 500" className="svg" role="img" aria-label="Proximal tubule cell with apical and basolateral transporters">
        <Hot id="lumen" label="Tubular lumen">
          <rect x={0} y={0} width={210} height={500} fill="#fff4cf" />
          <text x={16} y={30} fontSize={14} fontWeight={700} fill="#8a6a12">LUMEN</text>
          <text x={16} y={48} fontSize={12} fill="#8a6a12">(filtrate, ~300 mOsm)</text>
        </Hot>
        <Hot id="inter" label="Interstitium">
          <rect x={560} y={0} width={120} height={500} fill="#f4ecdf" />
        </Hot>
        <Hot id="ptc" label="Peritubular capillary">
          <rect x={680} y={0} width={160} height={500} fill="#f8d5da" />
          <rect x={680} y={0} width={10} height={500} fill={C.capillary} opacity={0.6} />
          <text x={760} y={30} fontSize={13} fontWeight={700} textAnchor="middle" fill="#86223f">BLOOD</text>
        </Hot>
        {/* neighbouring cells + tight junctions */}
        <rect x={210} y={430} width={350} height={70} fill="#e9c3ae" opacity={0.7} />
        <rect x={210} y={0} width={350} height={22} fill="#e9c3ae" opacity={0.7} />
        <Hot id="cell" label="PCT epithelial cell">
          <rect x={210} y={26} width={350} height={398} rx={14} fill="#f2d2c0" stroke="#a9725a" strokeWidth={2.5} />
          <ellipse cx={400} cy={360} rx={46} ry={34} fill="#b88cb8" opacity={0.65} />
          {[[300, 80], [460, 70], [480, 380], [300, 300], [440, 240]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx={22} ry={9} fill="#e49a72" stroke="#b9653d" transform={`rotate(${i * 37} ${x} ${y})`} opacity={0.7} />
          ))}
        </Hot>
        <Hot id="brush" label="Brush border">
          {Array.from({ length: 34 }, (_, i) => (
            <rect key={i} x={194} y={34 + i * 11.4} width={18} height={5} rx={2.5} fill="#e6b9a2" stroke="#a9725a" strokeWidth={0.6} />
          ))}
        </Hot>
        {/* apical transporters */}
        <Hot id="sglt" label="Na⁺–glucose symporter">
          <rect x={200} y={112} width={28} height={34} rx={8} fill="#5aa36d" stroke="#2d6a3f" strokeWidth={1.5} />
        </Hot>
        <Hot id="aat" label="Na⁺–amino acid symporter">
          <rect x={200} y={178} width={28} height={30} rx={8} fill="#3aa497" stroke="#1d6b62" strokeWidth={1.5} />
        </Hot>
        <Hot id="nhe" label="Na⁺/H⁺ exchanger">
          <rect x={200} y={252} width={28} height={36} rx={8} fill="#d86b9f" stroke="#8a2f5c" strokeWidth={1.5} />
        </Hot>
        <Hot id="aqp" label="Aquaporin-1">
          <rect x={202} y={318} width={22} height={26} rx={6} fill={C.water} stroke="#16608a" strokeWidth={1.5} />
          <rect x={548} y={328} width={22} height={26} rx={6} fill={C.water} stroke="#16608a" strokeWidth={1.5} />
          <rect x={210} y={424} width={350} height={6} fill={C.water} opacity={0.35} />
        </Hot>
        <Hot id="oat" label="Organic ion transporters">
          <rect x={548} y={384} width={24} height={28} rx={7} fill="#7d8796" stroke="#454c56" strokeWidth={1.5} />
          <rect x={198} y={386} width={24} height={28} rx={7} fill="#7d8796" stroke="#454c56" strokeWidth={1.5} />
        </Hot>
        {/* basolateral */}
        <Hot id="pump" label="Na⁺/K⁺-ATPase">
          <rect x={540} y={196} width={34} height={46} rx={10} fill="#f1a24c" stroke="#9b5b14" strokeWidth={2 + pumpPulse} />
          <text x={557} y={224} fontSize={11} textAnchor="middle" fontWeight={800} fill="#4a2c06">ATP</text>
        </Hot>
        <Hot id="glut" label="GLUT2">
          <rect x={546} y={112} width={26} height={30} rx={7} fill="#8ccf9b" stroke="#2d6a3f" strokeWidth={1.5} />
          <rect x={546} y={280} width={26} height={30} rx={7} fill="#8fd3c9" stroke="#1d6b62" strokeWidth={1.5} />
        </Hot>
        <text x={385} y={466} fontSize={11} textAnchor="middle" className="svg-muted">tight junction (paracellular water & ions)</text>
        {parts}
        <Lbl id="pump" x={620} y={190} text="Na⁺/K⁺-ATPase\n3 Na⁺ out · 2 K⁺ in" anchor="start" size={11.5} />
        <Lbl id="sglt" x={248} y={110} text="SGLT (Na⁺ + glucose)" anchor="start" size={11.5} />
        <Lbl id="aat" x={248} y={182} text="Na⁺ + amino acid" anchor="start" size={11.5} />
        <Lbl id="nhe" x={248} y={250} text="Na⁺/H⁺ exchanger" anchor="start" size={11.5} />
        <Lbl id="aqp" x={248} y={322} text="Aquaporin-1" anchor="start" size={11.5} />
        <Lbl id="oat" x={248} y={392} text="Drug secretion" anchor="start" size={11.5} />
        <Lbl id="glut" x={608} y={126} text="GLUT2" anchor="start" size={11.5} />
        <Lbl id="cell" x={385} y={46} text="PCT cell" size={12} />
        <Lbl id="ptc" x={760} y={480} text="Peritubular capillary" size={12} />
        <Lbl id="brush" x={110} y={478} text="Brush border" size={12} />
      </svg>
    </DiagramShell>
  );
}
