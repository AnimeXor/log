import { useMemo, useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, ArrowDefs, useDiagram, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { spline, seeded, progress, type PathSampler, type Pt } from '../lib/geometry';
import { C } from '../lib/palette';
import { Segmented, Toggle } from '../components/ui';

type PType = 'rbc' | 'wbc' | 'albumin' | 'water' | 'na' | 'glucose' | 'urea';
const SMALL: PType[] = ['water', 'na', 'glucose', 'urea'];
const NAMES: Record<PType, string> = { rbc: 'Red blood cell', wbc: 'White blood cell', albumin: 'Albumin (large protein)', water: 'Water', na: 'Na⁺', glucose: 'Glucose', urea: 'Urea' };

function typeOf(k: number): PType {
  const r = seeded(k);
  if (r < 0.28) return 'rbc';
  if (r < 0.38) return 'albumin';
  if (r < 0.6) return 'water';
  if (r < 0.75) return 'na';
  if (r < 0.86) return 'glucose';
  if (r < 0.97) return 'urea';
  return 'wbc';
}
/** Small, freely filtered particles: ~1 in 4 drawn crossing (real filtration fraction ≈ 20% of plasma). */
const isFiltered = (k: number) => SMALL.includes(typeOf(k)) && seeded(k + 1000) < 0.26;

const O: Pt = [430, 330];
const R_PARIETAL = 190;
const URINARY: Pt = [O[0] + 134, O[1] + 134];

const BLOOD = spline([
  [-20, 190], [120, 196], [240, 212], [300, 232],
  [340, 272], [318, 330], [352, 370], [392, 330], [380, 270],
  [430, 228], [492, 222], [522, 270], [482, 300],
  [526, 336], [540, 396], [492, 424], [452, 380],
  [420, 430], [364, 446], [326, 404], [372, 392], [400, 350],
  [432, 300], [380, 250], [320, 214], [270, 190], [160, 152], [-20, 128],
]);
// Where in the blood path the tuft (inside capsule) begins and ends.
const TUFT_START = 0.17;
const TUFT_END = 0.84;

const AFF_D = spline([[-20, 190], [120, 196], [240, 212], [300, 232], [340, 272]]).d;
const EFF_D = spline([[380, 250], [320, 214], [270, 190], [160, 152], [-20, 128]]).d;
const PCT = spline([URINARY, [640, 520], [720, 560], [840, 590]]);

const STEPS: TimelineStep[] = [
  { at: 0, label: 'Blood arrives', caption: 'Blood ARRIVES through the wider AFFERENT arteriole (afferent = arrives) and enters the glomerulus — a tuft of capillaries inside Bowman’s capsule.' },
  { at: 6, label: 'Pressure pushes', caption: 'Blood pressure in the glomerular capillaries pushes plasma against the filtration barrier (capillary wall + basement membrane + podocyte slits).' },
  { at: 11, label: 'What crosses', caption: 'Water and small solutes (Na⁺, glucose, urea) cross into Bowman’s space at the same concentration as plasma. About a fifth of the plasma entering is filtered.' },
  { at: 17, label: 'What stays', caption: 'Blood cells and large proteins like albumin are too big (and albumin is negatively charged) — they stay in the capillaries.' },
  { at: 23, label: 'Exits efferent — not a vein', caption: 'The remaining blood EXITS through the narrower EFFERENT arteriole (efferent = exits) — still an arteriole — which then feeds the peritubular capillaries, then venules → renal vein.' },
  { at: 29, label: 'Filtrate → PCT', caption: 'The filtrate in Bowman’s space flows out the opposite pole into the proximal convoluted tubule. It is now filtrate, not blood.' },
];
const SIMPLE = [
  'Blood comes in the “arrive” door.',
  'Pressure squeezes it against a very fine filter.',
  'Water and tiny bits squeeze through into the cup.',
  'Cells and big proteins are too big — they stay in the blood.',
  'The rest of the blood leaves by the “exit” door (still an artery-type vessel).',
  'The squeezed-out fluid flows into the next tube.',
];

const ITEMS: DiagramItem[] = [
  { id: 'aff', name: 'Afferent arteriole', essential: true, what: 'Arteriole bringing blood INTO the glomerulus (Afferent = Arrives).', from: 'Branches of the renal artery (… → cortical radiate artery).', affects: 'Its diameter sets glomerular pressure: dilation ↑ GFR, constriction ↓ GFR.', mcat: 'Wider than the efferent; JG cells (renin) sit in its wall.' },
  { id: 'eff', name: 'Efferent arteriole', essential: true, what: 'Arteriole carrying blood OUT of the glomerulus (Efferent = Exits).', affects: 'Feeds the peritubular capillaries / vasa recta, then venules → renal vein.', mcat: 'Not a vein! Constricting it raises glomerular pressure and GFR.' },
  { id: 'glom', name: 'Glomerulus (capillary tuft)', essential: true, what: 'Ball of fenestrated capillaries between two arterioles.', does: 'Site of filtration, driven by high hydrostatic pressure.' },
  { id: 'bspace', name: 'Bowman’s space', essential: true, what: 'Space between the two layers of Bowman’s capsule.', does: 'Receives the filtrate.', affects: 'Continuous with the PCT lumen.' },
  { id: 'parietal', name: 'Bowman’s capsule (parietal layer)', essential: true, what: 'Outer wall of the capsule (simple squamous epithelium).' },
  { id: 'podo', name: 'Podocytes (visceral layer)', what: 'Epithelial cells wrapping the capillaries with interdigitating foot processes.', does: 'Filtration slits between foot processes form the last layer of the barrier.' },
  { id: 'pct', name: 'Proximal convoluted tubule', essential: true, what: 'First tubule segment, leaving the capsule at the urinary pole.', does: 'Begins bulk reabsorption (next sections).' },
];

const COLORS: Record<PType, string> = { rbc: C.rbc, wbc: '#ece7f5', albumin: C.protein, water: C.water, na: C.na, glucose: C.glucose, urea: C.urea };

function Particle({ type, x, y, angle, hi }: { type: PType; x: number; y: number; angle: number; hi?: boolean }) {
  const ring = hi ? <circle cx={x} cy={y} r={14} fill="none" stroke="#ffb300" strokeWidth={3} /> : null;
  switch (type) {
    case 'rbc':
      return (
        <g>
          {ring}
          <ellipse cx={x} cy={y} rx={7.5} ry={4.6} transform={`rotate(${angle} ${x} ${y})`} fill={C.rbc} stroke="#7d1621" strokeWidth={1} />
          <ellipse cx={x} cy={y} rx={3.6} ry={1.8} transform={`rotate(${angle} ${x} ${y})`} fill="#9e2430" opacity={0.6} />
        </g>
      );
    case 'wbc':
      return (
        <g>
          {ring}
          <circle cx={x} cy={y} r={8.5} fill={COLORS.wbc} stroke="#8a7fa8" />
          <path d={`M${x - 4} ${y} q2 -4 4 0 q2 4 4 0`} stroke="#6c5aa0" strokeWidth={2} fill="none" />
        </g>
      );
    case 'albumin':
      return (
        <g>
          {ring}
          <path d={`M${x - 6} ${y - 2} q3 -6 7 -3 q6 -1 5 5 q2 5 -4 6 q-5 3 -8 -2 q-4 -2 0 -6z`} fill={C.protein} stroke="#5d2c63" strokeWidth={0.8} />
        </g>
      );
    case 'glucose':
      return (
        <g>
          {ring}
          <polygon points={hex(x, y, 4.2)} fill={C.glucose} stroke="#1b6a39" strokeWidth={0.8} />
        </g>
      );
    case 'na':
      return (
        <g>
          {ring}
          <circle cx={x} cy={y} r={3.4} fill={C.na} stroke="#9a4a0a" strokeWidth={0.6} />
        </g>
      );
    case 'urea':
      return (
        <g>
          {ring}
          <rect x={x - 3} y={y - 3} width={6} height={6} rx={1} fill={C.urea} />
        </g>
      );
    default:
      return (
        <g>
          {ring}
          <circle cx={x} cy={y} r={2.6} fill={C.water} opacity={0.9} />
        </g>
      );
  }
}
function hex(x: number, y: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`;
  }).join(' ');
}

const SPEED = 62;
const PREROLL = 40;
/** Filtrate moves more slowly than blood (wider space, lower flow). */
const SPACE_SLOW = 0.45;
const GAP = 0.22;

interface Pos {
  x: number;
  y: number;
  angle: number;
  stage: 'afferent' | 'glomerulus' | 'crossing' | 'space' | 'pct' | 'efferent';
}

function useExitPaths() {
  return useMemo(() => new Map<number, { leave: number; path: PathSampler }>(), []);
}

function exitFor(cache: Map<number, { leave: number; path: PathSampler }>, k: number) {
  let e = cache.get(k);
  if (!e) {
    const leave = TUFT_START + 0.06 + (TUFT_END - TUFT_START - 0.12) * seeded(k + 2000);
    const p = BLOOD.at(leave);
    const ang = Math.atan2(p.y - O[1], p.x - O[0]);
    const r1 = 168;
    const inSpace: Pt = [O[0] + Math.cos(ang) * r1, O[1] + Math.sin(ang) * r1];
    // travel around the space toward the urinary pole (angle π/4)
    const target = Math.PI / 4;
    let d = target - ang;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const mid = ang + d / 2;
    const midPt: Pt = [O[0] + Math.cos(mid) * 172, O[1] + Math.sin(mid) * 172];
    const path = spline([[p.x, p.y], inSpace, midPt, URINARY, [640, 520], [720, 560], [840, 590]]);
    e = { leave, path };
    cache.set(k, e);
  }
  return e;
}

function position(time: number, k: number, cache: Map<number, { leave: number; path: PathSampler }>): Pos | null {
  const s = (time + PREROLL - k * GAP) * SPEED; // pre-roll so vessels are already full at t = 0
  if (s < 0) return null;
  const L1 = BLOOD.length;
  if (isFiltered(k)) {
    const { leave, path } = exitFor(cache, k);
    const sLeave = leave * L1;
    if (s < sLeave) {
      const a = BLOOD.at(s / L1);
      return { ...a, stage: s / L1 < TUFT_START ? 'afferent' : 'glomerulus' };
    }
    const s2 = (s - sLeave) * SPACE_SLOW;
    if (s2 > path.length) return null;
    const b = path.at(s2 / path.length);
    const frac2 = s2 / path.length;
    return { ...b, stage: frac2 < 0.08 ? 'crossing' : frac2 < 0.6 ? 'space' : 'pct' };
  }
  if (s > L1) return null;
  const f = s / L1;
  const a = BLOOD.at(f);
  return { ...a, stage: f < TUFT_START ? 'afferent' : f < TUFT_END ? 'glomerulus' : 'efferent' };
}

const STAGE_TEXT: Record<Pos['stage'], string> = {
  afferent: 'travelling in the afferent arteriole toward the glomerulus',
  glomerulus: 'inside a glomerular capillary, pressed against the filtration barrier',
  crossing: 'crossing the filtration barrier (fenestrae → basement membrane → podocyte slit)',
  space: 'in Bowman’s space — it is now part of the filtrate',
  pct: 'flowing into the proximal convoluted tubule',
  efferent: 'leaving through the efferent arteriole (still in blood)',
};

function trackedK(type: PType): number {
  for (let k = 4; k < 4000; k++) {
    if (typeOf(k) !== type) continue;
    if (SMALL.includes(type) ? isFiltered(k) : true) {
      if (k * GAP - PREROLL > 0.5) return k;
    }
  }
  return 40;
}

function Scene({ time, track, barrierHi }: { time: number; track: PType | 'none'; barrierHi: boolean }) {
  const d = useDiagram();
  const cache = useExitPaths();
  const parts: ReactElement[] = [];
  const kMax = Math.floor((time + PREROLL) / GAP);
  const L1 = BLOOD.length;
  const maxTravel = L1 / SPEED + 700 / (SPEED * SPACE_SLOW);
  const kMin = Math.max(0, Math.floor((time + PREROLL - maxTravel) / GAP));
  const tk = track === 'none' ? -1 : trackedK(track);
  for (let k = kMin; k <= kMax; k++) {
    if (k === tk) continue;
    const p = position(time, k, cache);
    if (!p) continue;
    parts.push(<Particle key={k} type={typeOf(k)} x={p.x} y={p.y} angle={p.angle} />);
  }
  let trail: ReactElement | null = null;
  let tracked: ReactElement | null = null;
  if (tk >= 0) {
    const pts: string[] = [];
    for (let dt = 6; dt >= 0; dt -= 0.1) {
      const q = position(time - dt, tk, cache);
      if (q) pts.push(`${q.x.toFixed(1)},${q.y.toFixed(1)}`);
    }
    if (pts.length > 1) trail = <polyline points={pts.join(' ')} fill="none" stroke="#ffb300" strokeWidth={3} strokeDasharray="2 5" strokeLinecap="round" opacity={0.9} />;
    const p = position(time, tk, cache);
    if (p) tracked = <Particle type={typeOf(tk)} x={p.x} y={p.y} angle={p.angle} hi />;
  }
  const pressureGlow = progress(time, 6, 7) * (time < 17 ? 1 : 0.4);
  return (
    <svg viewBox="0 0 840 640" className="svg" role="img" aria-label="Renal corpuscle: afferent and efferent arterioles, glomerulus, Bowman’s capsule, filtration into Bowman’s space and the PCT">
      <ArrowDefs colors={{ a: C.artery, f: C.filtrateDeep }} />
      <defs>
        <radialGradient id="cp-space" cx="50%" cy="50%" r="50%">
          <stop offset="0.75" stopColor="#fdf3d6" />
          <stop offset="1" stopColor="#f6e2a8" />
        </radialGradient>
      </defs>
      {/* Bowman's capsule */}
      <Hot id="parietal" label="Bowman’s capsule">
        <circle cx={O[0]} cy={O[1]} r={R_PARIETAL} fill="none" stroke="#c9b7a2" strokeWidth={12} />
        <circle cx={O[0]} cy={O[1]} r={R_PARIETAL} fill="none" stroke="#e8dccb" strokeWidth={7} />
      </Hot>
      <Hot id="bspace" label="Bowman’s space">
        <circle cx={O[0]} cy={O[1]} r={R_PARIETAL - 6} fill="url(#cp-space)" />
      </Hot>
      {/* PCT */}
      <Hot id="pct" label="Proximal convoluted tubule">
        <path d={PCT.d} fill="none" stroke="#c9b7a2" strokeWidth={50} strokeLinecap="butt" />
        <path d={PCT.d} fill="none" stroke="#f6e2a8" strokeWidth={36} strokeLinecap="butt" />
        <path d={PCT.d} fill="none" stroke="#fdf3d6" strokeWidth={22} strokeLinecap="butt" />
      </Hot>
      {/* vascular pole opening */}
      <path d="M262 176 Q270 216 286 246" stroke="#fdf3d6" strokeWidth={16} fill="none" />
      {/* Podocyte coat + capillaries */}
      <Hot id="podo" label="Podocytes">
        <path d={BLOOD.d} fill="none" stroke="#d8c8e6" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" clipPath="url(#cp-inside)" />
        <path d={BLOOD.d} fill="none" stroke="#b9a3d0" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 7" clipPath="url(#cp-inside)" opacity={0.7} />
      </Hot>
      <clipPath id="cp-inside">
        <circle cx={O[0]} cy={O[1]} r={R_PARIETAL - 14} />
      </clipPath>
      <Hot id="glom" label="Glomerulus">
        <path d={BLOOD.d} fill="none" stroke="#86223f" strokeWidth={31} strokeLinecap="round" strokeLinejoin="round" clipPath="url(#cp-inside)" />
        <path d={BLOOD.d} fill="none" stroke="#f3b7bf" strokeWidth={25} strokeLinecap="round" strokeLinejoin="round" clipPath="url(#cp-inside)" />
        {pressureGlow > 0 ? <path d={BLOOD.d} fill="none" stroke="#ff8a3d" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" clipPath="url(#cp-inside)" opacity={0.25 * pressureGlow} /> : null}
      </Hot>
      {/* arterioles outside capsule */}
      <clipPath id="cp-outside">
        <path d={`M0 0H840V640H0Z M${O[0] + R_PARIETAL - 8} ${O[1]} A${R_PARIETAL - 8} ${R_PARIETAL - 8} 0 1 0 ${O[0] - R_PARIETAL + 8} ${O[1]} A${R_PARIETAL - 8} ${R_PARIETAL - 8} 0 1 0 ${O[0] + R_PARIETAL - 8} ${O[1]}Z`} clipRule="evenodd" />
      </clipPath>
      <Hot id="aff" label="Afferent arteriole">
        <path d={AFF_D} fill="none" stroke={C.arteryDeep} strokeWidth={42} clipPath="url(#cp-outside)" />
        <path d={AFF_D} fill="none" stroke="#f3b7bf" strokeWidth={32} clipPath="url(#cp-outside)" />
      </Hot>
      <Hot id="eff" label="Efferent arteriole">
        <path d={EFF_D} fill="none" stroke={C.arteryDeep} strokeWidth={30} clipPath="url(#cp-outside)" />
        <path d={EFF_D} fill="none" stroke="#f3b7bf" strokeWidth={22} clipPath="url(#cp-outside)" />
      </Hot>

      {/* particles */}
      <g pointerEvents="none">
        {parts}
        {trail}
        {tracked}
      </g>

      {d.arrows ? (
        <g pointerEvents="none">
          <path d="M60 236 h70" stroke={C.artery} strokeWidth={3} markerEnd="url(#ah-a)" />
          <path d="M130 108 h-70" stroke={C.artery} strokeWidth={3} markerEnd="url(#ah-a)" />
          <path d="M650 560 l60 26" stroke={C.filtrateDeep} strokeWidth={3} markerEnd="url(#ah-f)" />
        </g>
      ) : null}
      {barrierHi ? <circle cx={492} cy={262} r={30} fill="none" stroke="#2f6fe0" strokeWidth={3} strokeDasharray="5 4" /> : null}

      <Lbl id="aff" x={70} y={262} text="Afferent arteriole\n(Arrives)" anchor="start" />
      <Lbl id="eff" x={70} y={92} text="Efferent arteriole (Exits)" anchor="start" />
      <Lbl id="glom" x={436} y={500} text="Glomerulus" leader={[436, 450]} />
      <Lbl id="bspace" x={660} y={250} text="Bowman’s space" anchor="start" leader={[610, 290]} />
      <Lbl id="parietal" x={660} y={150} text="Bowman’s capsule" anchor="start" leader={[566, 196]} />
      <Lbl id="podo" x={200} y={560} text="Podocytes (visceral layer)" anchor="middle" leader={[338, 430]} />
      <Lbl id="pct" x={760} y={630} text="PCT" anchor="middle" />
    </svg>
  );
}

function Barrier({ time }: { time: number }) {
  // Cross-section of the filtration barrier: lumen (top) → endothelium → GBM → podocyte foot processes → Bowman's space.
  const items: { type: PType; x: number; delay: number }[] = [
    { type: 'water', x: 70, delay: 0 },
    { type: 'na', x: 150, delay: 0.6 },
    { type: 'glucose', x: 230, delay: 1.2 },
    { type: 'albumin', x: 330, delay: 0.3 },
    { type: 'urea', x: 430, delay: 1.6 },
    { type: 'rbc', x: 520, delay: 0.9 },
    { type: 'water', x: 610, delay: 2.1 },
    { type: 'na', x: 690, delay: 2.6 },
  ];
  const cyc = 5;
  return (
    <svg viewBox="0 0 760 320" className="svg" role="img" aria-label="Filtration barrier layers and which particles cross">
      <rect x={0} y={0} width={760} height={110} fill="#f8d5da" />
      <text x={10} y={22} fontSize={13} fontWeight={700} fill="#86223f">Capillary lumen (blood)</text>
      {/* endothelium with fenestrae */}
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={i * 78 + 12} y={110} width={62} height={16} rx={4} fill="#c96a7c" />
      ))}
      <text x={762} y={122} fontSize={11} textAnchor="end">fenestrated endothelium</text>
      {/* GBM */}
      <rect x={0} y={130} width={760} height={30} fill="#d9cfa8" />
      {Array.from({ length: 24 }, (_, i) => (
        <text key={i} x={14 + i * 31} y={150} fontSize={12} fill="#6b5b1a">−</text>
      ))}
      <text x={762} y={176} fontSize={11} textAnchor="end">basement membrane (− charged)</text>
      {/* podocyte foot processes */}
      {Array.from({ length: 19 }, (_, i) => (
        <rect key={i} x={i * 40 + 4} y={164} width={30} height={22} rx={10} fill="#b9a3d0" />
      ))}
      <text x={762} y={202} fontSize={11} textAnchor="end">podocyte foot processes + slit diaphragms</text>
      <rect x={0} y={210} width={760} height={110} fill="#fdf3d6" />
      <text x={10} y={310} fontSize={13} fontWeight={700} fill="#8a6a12">Bowman’s space (filtrate)</text>
      {items.map((it, i) => {
        const ph = ((time + it.delay) % cyc) / cyc;
        const small = SMALL.includes(it.type);
        let y: number;
        if (small) y = 40 + ph * 240;
        else if (it.type === 'albumin') y = ph < 0.6 ? 40 + (ph / 0.6) * 95 : 135 - Math.sin(((ph - 0.6) / 0.4) * Math.PI) * 18;
        else y = ph < 0.6 ? 40 + (ph / 0.6) * 58 : 98 - Math.sin(((ph - 0.6) / 0.4) * Math.PI) * 12;
        return (
          <g key={i}>
            <Particle type={it.type} x={it.x + (small ? Math.sin(ph * 12) * 2 : 0)} y={y} angle={0} />
            <text x={it.x} y={y - 12} fontSize={10} textAnchor="middle" fill="#333">{it.type === 'albumin' ? 'albumin ✕' : it.type === 'rbc' ? 'RBC ✕' : NAMES[it.type]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Corpuscle() {
  const tl = useTimeline({ duration: 36, steps: STEPS });
  const [track, setTrack] = useState<PType | 'none'>('none');
  const [zoom, setZoom] = useState(false);
  const tk = track === 'none' ? -1 : trackedK(track);
  const cache = useExitPaths();
  const p = tk >= 0 ? position(tl.time, tk, cache) : null;
  const status =
    track === 'none'
      ? null
      : p
        ? `Tracking one ${NAMES[track]}: ${STAGE_TEXT[p.stage]}.`
        : tl.time + PREROLL < tk * GAP
          ? `Tracking one ${NAMES[track]}: not yet arrived — press Play.`
          : `Tracking one ${NAMES[track]}: it has left the scene ${SMALL.includes(track) ? 'down the PCT as filtrate' : 'via the efferent arteriole — it was never filtered'}.`;
  return (
    <DiagramShell
      title="Renal corpuscle: glomerular filtration"
      viewing="A single renal corpuscle (glomerulus + Bowman’s capsule) cut through its middle, hugely magnified (real diameter ≈ 0.2 mm). Vascular pole (arterioles) at upper left; urinary pole (PCT) at lower right. Particle sizes are not to scale."
      items={ITEMS}
      timeline={tl}
      simpleCaptions={SIMPLE}
      viewBoxWidth={840}
      arrowsToggle
      legend={[
        { color: C.rbc, label: 'Red blood cell' },
        { color: C.protein, label: 'Albumin' },
        { color: C.water, label: 'Water' },
        { color: C.na, label: 'Na⁺' },
        { color: C.glucose, label: 'Glucose' },
        { color: C.urea, label: 'Urea', shape: 'square' },
      ]}
      note="Model: small solutes are filtered freely, so their concentration in Bowman’s space equals plasma; ~1 in 4 drawn crossing (real filtration fraction ≈ 20%). Normal filtrate is essentially cell-free with very little protein."
      controls={
        <>
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="toolbar__label">Track one particle</span>
            <Segmented<PType | 'none'>
              small
              label="Track one particle"
              value={track}
              onChange={setTrack}
              options={[
                { value: 'none', label: 'Off' },
                { value: 'glucose', label: 'Glucose' },
                { value: 'water', label: 'Water' },
                { value: 'na', label: 'Na⁺' },
                { value: 'rbc', label: 'RBC' },
                { value: 'albumin', label: 'Albumin' },
              ]}
            />
          </div>
          <Toggle label="Zoom into the filtration barrier" checked={zoom} onChange={setZoom} />
          {status ? <div className="readout" aria-live="polite"><div style={{ maxWidth: 520 }}>{status}</div></div> : null}
        </>
      }
      footer={
        zoom ? (
          <div style={{ borderTop: '1px solid var(--line)', background: 'var(--plate)' }}>
            <div style={{ padding: '8px 14px', fontWeight: 650 }}>Zoom: the three-layer filtration barrier (the “net”)</div>
            <Barrier time={tl.time} />
            <p className="diagram__note">Water and small solutes pass all three layers. RBCs are stopped at the capillary wall; albumin is held back at the basement membrane/slit diaphragm by size and negative charge.</p>
          </div>
        ) : null
      }
    >
      <Scene time={tl.time} track={track} barrierHi={zoom} />
    </DiagramShell>
  );
}
