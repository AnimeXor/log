import { useMemo, useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, ArrowDefs, useDiagram, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { spline, clamp, lerp, progress, type PathSampler, type Pt } from '../lib/geometry';
import { C, osmColor } from '../lib/palette';
import { Slider, Toggle } from '../components/ui';

export type NephronPreset = 'build' | 'gradient' | 'loop' | 'hormones';

// ---- Zones (y in SVG units) ----
const CORTEX_END = 230;
const PAPILLA = 690;
/** Medullary interstitial osmolarity (mOsm) at depth y: 300 in cortex → 1,200 at papillary tip (textbook juxtamedullary values). */
export const interstitium = (y: number) => (y < CORTEX_END ? 300 : 300 + ((Math.min(y, PAPILLA) - CORTEX_END) / (PAPILLA - CORTEX_END)) * 900);
const yForOsm = (o: number) => CORTEX_END + ((o - 300) / 900) * (PAPILLA - CORTEX_END);

interface Seg {
  id: string;
  name: string;
  pts: Pt[];
  dur: number;
  width: number;
}

const G: Pt = [250, 96]; // glomerulus centre
const SEGS: Seg[] = [
  { id: 'bowman', name: 'Bowman’s capsule', pts: [[250, 96], [236, 112], [222, 126]], dur: 2, width: 0 },
  { id: 'pct', name: 'Proximal convoluted tubule', pts: [[222, 126], [196, 150], [160, 136], [146, 170], [178, 196], [220, 176], [256, 196], [300, 206], [340, 222], [352, 240]], dur: 6, width: 15 },
  { id: 'desc', name: 'Descending limb', pts: [[352, 240], [352, 400], [352, 560], [354, 650], [376, 680]], dur: 5, width: 8 },
  { id: 'asc', name: 'Ascending limb (thin → thick)', pts: [[376, 680], [398, 652], [400, 560], [400, 440], [402, 320], [402, 190], [372, 128], [300, 100]], dur: 6, width: 9 },
  { id: 'dct', name: 'Distal convoluted tubule', pts: [[300, 100], [326, 62], [380, 48], [420, 80], [462, 54], [504, 84], [548, 68], [600, 60]], dur: 4, width: 13 },
  { id: 'cd', name: 'Collecting duct', pts: [[600, 60], [600, 250], [600, 450], [600, 690]], dur: 6, width: 17 },
];
const SAMPLERS: PathSampler[] = SEGS.map((s) => spline(s.pts));
const STARTS: number[] = [];
SEGS.reduce((acc, s) => {
  STARTS.push(acc);
  return acc + s.dur;
}, 0);
const TOTAL = SEGS.reduce((a, s) => a + s.dur, 0);
const TAL_START_Y = 440; // thin → thick ascending at the inner/outer medulla border

function segAt(time: number): { i: number; u: number } {
  for (let i = SEGS.length - 1; i >= 0; i--) if (time >= STARTS[i]!) return { i, u: clamp((time - STARTS[i]!) / SEGS[i]!.dur) };
  return { i: 0, u: 0 };
}

export interface ParcelState {
  seg: string;
  segName: string;
  x: number;
  y: number;
  osm: number;
  vol: number;
  inter: number;
}

/** Tubular fluid osmolarity and % of filtered volume remaining at a point (illustrative textbook values). */
export function parcelState(time: number, adh: number): ParcelState {
  const { i, u } = segAt(time);
  const seg = SEGS[i]!;
  const p = SAMPLERS[i]!.at(u);
  const inter = interstitium(p.y);
  let osm = 300;
  let vol = 100;
  switch (seg.id) {
    case 'bowman':
      osm = 300;
      vol = 100;
      break;
    case 'pct':
      osm = 300;
      vol = lerp(100, 33, u);
      break;
    case 'desc':
      osm = Math.max(300, inter);
      vol = lerp(33, 20, progress(p.y, CORTEX_END, PAPILLA));
      break;
    case 'asc': {
      const drop = 200 * progress(u, 0, 0.12);
      osm = p.y < CORTEX_END ? lerp(Math.max(100, 300 - drop), 100, progress(p.y, CORTEX_END, 100)) : Math.max(100, inter - drop);
      vol = 20;
      break;
    }
    case 'dct':
      osm = 100;
      vol = 20;
      break;
    case 'cd': {
      const finalOsm = lerp(60, 1200, adh);
      const finalVol = lerp(10, 0.6, adh);
      if (p.y < CORTEX_END) {
        osm = lerp(100, lerp(100, 300, adh), progress(p.y, 60, CORTEX_END));
        vol = lerp(20, lerp(20, 6.7, adh), progress(p.y, 60, CORTEX_END));
      } else {
        const k = progress(p.y, CORTEX_END, PAPILLA);
        osm = lerp(lerp(100, 300, adh), finalOsm, k);
        if (adh > 0.05) osm = Math.min(osm, inter);
        vol = lerp(lerp(20, 6.7, adh), finalVol, k);
      }
      break;
    }
  }
  return { seg: seg.id, segName: seg.id === 'asc' ? (p.y > TAL_START_Y ? 'Thin ascending limb' : 'Thick ascending limb') : seg.name, x: p.x, y: p.y, osm, vol, inter };
}

const CAPTIONS: Record<NephronPreset, string[]> = {
  build: [
    'Filtrate starts in Bowman’s capsule, around the glomerulus (in the cortex).',
    'PROXIMAL convoluted tubule: “proximal” = nearest the start; “convoluted” = coiled. In reality it twists far more than a tidy sketch.',
    'Descending limb of the loop of Henle: the tube dives straight down into the medulla.',
    'Ascending limb: back up toward the cortex (thin part first, then the thick part). It returns right next to its own glomerulus.',
    'DISTAL convoluted tubule: “distal” = farther from the start. Coiled again, in the cortex.',
    'Collecting duct: shared by many nephrons; runs down through the medulla to the papilla → calyx → pelvis.',
  ],
  gradient: [
    'Bowman’s capsule and the PCT sit in the CORTEX, where the interstitium is ~300 mOsm (like plasma).',
    'PCT: still cortex. Fluid stays ~300 mOsm while its volume shrinks.',
    'Diving into the MEDULLA: the surrounding interstitium gets saltier with depth — ~300 → ~1,200 mOsm. The descending limb lets water out, so its fluid matches the surroundings.',
    'Coming back up: the ascending limb pumps salt OUT but is waterproof, so its fluid gets more dilute than the surroundings.',
    'Back in the cortex as the DCT: fluid is now dilute (~100 mOsm).',
    'The collecting duct crosses the same gradient once more. Whether water leaves depends on ADH (see section 13).',
  ],
  loop: [
    'Fluid enters the loop region after the PCT at ~300 mOsm.',
    'Still isotonic (~300 mOsm) as it reaches the medulla.',
    'DESCENDING limb: permeable to water, not much salt. At each deeper level water leaves into saltier interstitium → fluid concentrates toward ~1,200 mOsm.',
    'ASCENDING limb: impermeable to water. NaCl leaves (passively in the thin part, actively pumped in the thick part) → fluid dilutes to ~100 mOsm. That pumped salt builds the gradient.',
    'Fluid leaves the loop DILUTE (hypo-osmotic, ~100 mOsm) and enters the DCT.',
    'Without ADH the collecting duct keeps it dilute; with ADH, the gradient the loop built pulls water out.',
  ],
  hormones: [
    'Filtrate forms in Bowman’s capsule.',
    'PCT: bulk, isosmotic recovery (no hormone needed for most of it).',
    'Loop: builds the medullary gradient.',
    'Ascending limb → fluid becomes dilute.',
    'Late DCT & connecting tubule: ALDOSTERONE acts here and in the collecting duct — ↑ Na⁺ reabsorption, ↑ K⁺ secretion.',
    'Collecting duct: ADH sets water permeability. High ADH → water pulled into the salty medulla → concentrated, low-volume urine. Low ADH → dilute, high-volume urine.',
  ],
};
const SIMPLE: string[] = [
  'The fluid starts in the little cup.',
  'Twisty part #1 takes back most of the good stuff.',
  'The tube dives into the salty middle of the kidney; water gets pulled out.',
  'On the way up, salt gets pushed out but water can’t follow.',
  'Twisty part #2 near the top.',
  'The shared drainpipe — ADH decides how much water it lets go.',
];
const LABELS = ['Bowman’s capsule', 'PCT', 'Descending limb', 'Ascending limb', 'DCT', 'Collecting duct'];

const ITEMS: DiagramItem[] = [
  { id: 'glom', name: 'Glomerulus + Bowman’s capsule', essential: true, what: 'Renal corpuscle in the cortex where filtration occurs.' },
  { id: 'pct', name: 'Proximal convoluted tubule (PCT)', essential: true, what: 'First, coiled segment in the cortex.', does: 'Reabsorbs ~2/3 of filtered water & Na⁺ and essentially all glucose/amino acids, isosmotically; secretes H⁺ and organic ions/drugs.' },
  { id: 'desc', name: 'Descending limb (loop of Henle)', essential: true, what: 'Thin limb descending into the medulla.', does: 'Permeable to WATER, not much NaCl → water leaves; fluid concentrates.' },
  { id: 'tasc', name: 'Thin ascending limb', what: 'Inner-medullary ascending segment.', does: 'Water-impermeable; NaCl leaves passively.' },
  { id: 'tal', name: 'Thick ascending limb', essential: true, what: 'Outer-medullary/cortical ascending segment.', does: 'Water-impermeable; actively pumps NaCl out (NKCC2) → builds the gradient, dilutes the fluid.', mcat: 'Loop diuretics (furosemide) block NKCC2 here (added context).' },
  { id: 'md', name: 'Macula densa / JG apparatus', what: 'Where the end of the thick ascending limb/early DCT touches its own glomerulus’s arterioles.', does: 'Senses NaCl delivery; with JG cells regulates renin (Part 2).' },
  { id: 'dct', name: 'Distal convoluted tubule (DCT)', essential: true, what: 'Second coiled segment, back in the cortex.', does: 'Fine-tunes ions (NaCl, Ca²⁺); late DCT/connecting tubule respond to aldosterone.' },
  { id: 'cd', name: 'Collecting duct', essential: true, what: 'Shared duct receiving many nephrons; descends through the medulla to the papilla.', does: 'Final water recovery set by ADH (aquaporin-2); aldosterone ↑ Na⁺ reabsorption & K⁺ secretion in principal cells.' },
  { id: 'vr', name: 'Vasa recta', what: 'Straight hairpin capillaries beside long loops in the medulla.', does: 'Supply the medulla and preserve the gradient by countercurrent exchange.' },
  { id: 'ptc', name: 'Peritubular capillaries', what: 'Capillary network around cortical tubules (PCT, DCT).', does: 'Receive reabsorbed material.' },
  { id: 'aff', name: 'Afferent arteriole', what: 'Brings blood to the glomerulus.' },
  { id: 'eff', name: 'Efferent arteriole', what: 'Leaves the glomerulus; feeds peritubular capillaries and vasa recta.' },
  { id: 'cortex', name: 'Cortex', essential: true, what: 'Outer kidney zone; interstitium ~300 mOsm.' },
  { id: 'medulla', name: 'Medulla', essential: true, what: 'Inner zone; interstitial osmolarity rises with depth to ~1,200 mOsm (in the interstitium — outside the tubules).' },
];

function Arrow({ x, y, dx, dy, color, dashed, k }: { x: number; y: number; dx: number; dy: number; color: string; dashed?: boolean; k: string }) {
  return <line key={k} x1={x} y1={y} x2={x + dx} y2={y + dy} stroke={color} strokeWidth={3} strokeDasharray={dashed ? '4 3' : undefined} markerEnd={`url(#ah-${color === C.water ? 'w' : color === C.na ? 'n' : color === C.k ? 'k' : color === C.h ? 'h' : 'g'})`} strokeLinecap="round" />;
}

function Scene({ time, preset, adh, aldo, showGradient }: { time: number; preset: NephronPreset; adh: number; aldo: number; showGradient: boolean }) {
  const d = useDiagram();
  const reveal = (i: number) => (preset === 'build' ? progress(time, STARTS[i]! - 0.01, STARTS[i]! + 0.8) : 1);
  const parcel = parcelState(time, adh);
  const loopFocus = preset === 'loop';
  const dim = (id: string) => (loopFocus && !['desc', 'asc'].includes(id) ? 0.35 : 1);
  const arrows: ReactElement[] = [];
  const showArrows = d.arrows && preset !== 'build';
  if (showArrows) {
    // PCT: water + solutes out, H+ in
    if (!loopFocus) {
      [[150, 150], [190, 205], [262, 210]].forEach(([x, y], i) => {
        arrows.push(<Arrow key={`pw${i}`} k={`pw${i}`} x={x!} y={y!} dx={-10} dy={16} color={C.water} />);
        arrows.push(<Arrow key={`pn${i}`} k={`pn${i}`} x={x! + 10} y={y!} dx={-6} dy={18} color={C.na} />);
      });
      arrows.push(<Arrow key="ph" k="ph" x={214} y={232} dx={-4} dy={-22} color={C.h} />);
    }
    // descending: water out at several depths
    [300, 400, 500, 600].forEach((y, i) => arrows.push(<Arrow key={`dw${i}`} k={`dw${i}`} x={346} y={y} dx={-28} dy={0} color={C.water} />));
    // thin ascending: NaCl out passive (dashed); TAL: NaCl out active
    [560, 620].forEach((y, i) => arrows.push(<Arrow key={`ta${i}`} k={`ta${i}`} x={406} y={y} dx={26} dy={0} color={C.na} dashed />));
    [260, 320, 380, 430].forEach((y, i) => arrows.push(<Arrow key={`tl${i}`} k={`tl${i}`} x={408} y={y} dx={26} dy={0} color={C.na} />));
    if (!loopFocus) {
      // DCT NaCl out
      arrows.push(<Arrow key="dn" k="dn" x={430} y={74} dx={0} dy={22} color={C.na} />);
      // CD: water per ADH, Na+ in/K+ out per aldosterone
      const nW = Math.round(adh * 5);
      for (let i = 0; i < nW; i++) arrows.push(<Arrow key={`cw${i}`} k={`cw${i}`} x={590} y={150 + i * 110} dx={-30} dy={0} color={C.water} />);
      const nNa = 1 + Math.round(aldo * 3);
      for (let i = 0; i < nNa; i++) arrows.push(<Arrow key={`cn${i}`} k={`cn${i}`} x={610} y={110 + i * 60} dx={30} dy={0} color={C.na} />);
      const nK = Math.round(aldo * 3);
      for (let i = 0; i < nK; i++) arrows.push(<Arrow key={`ck${i}`} k={`ck${i}`} x={640} y={140 + i * 60} dx={-28} dy={0} color={C.k} />);
    }
  }
  return (
    <svg viewBox="0 0 860 720" className="svg" role="img" aria-label="Nephron within cortex and medulla showing the osmotic gradient and the route of filtrate">
      <ArrowDefs colors={{ w: C.water, n: C.na, k: C.k, h: C.h, g: '#555' }} />
      <defs>
        <linearGradient id="nr-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor={osmColor(300)} />
          <stop offset={CORTEX_END / 720} stopColor={osmColor(300)} />
          <stop offset={yForOsm(600) / 720} stopColor={osmColor(600)} />
          <stop offset={yForOsm(900) / 720} stopColor={osmColor(900)} />
          <stop offset={PAPILLA / 720} stopColor={osmColor(1200)} />
          <stop offset={1} stopColor={osmColor(1200)} />
        </linearGradient>
      </defs>
      {/* zones */}
      <Hot id="cortex" label="Cortex">
        <rect x={0} y={0} width={760} height={CORTEX_END} fill={showGradient ? osmColor(300) : '#f7ece3'} />
      </Hot>
      <Hot id="medulla" label="Medulla">
        <rect x={0} y={CORTEX_END} width={760} height={720 - CORTEX_END} fill={showGradient ? 'url(#nr-grad)' : '#efdcd2'} />
      </Hot>
      <line x1={0} x2={760} y1={CORTEX_END} y2={CORTEX_END} stroke="#8b6b5a" strokeDasharray="6 5" />
      <line x1={0} x2={760} y1={TAL_START_Y} y2={TAL_START_Y} stroke="#8b6b5a" strokeDasharray="2 6" opacity={0.6} />
      <text x={14} y={24} fontSize={14} fontWeight={700} fill="#6b4a3a">CORTEX</text>
      <text x={14} y={CORTEX_END + 22} fontSize={14} fontWeight={700} fill="#6b4a3a">OUTER MEDULLA</text>
      <text x={14} y={TAL_START_Y + 22} fontSize={14} fontWeight={700} fill="#6b4a3a">INNER MEDULLA</text>
      {/* osm scale */}
      {showGradient ? (
        <g>
          <rect x={780} y={CORTEX_END} width={18} height={PAPILLA - CORTEX_END} fill="url(#nr-grad)" stroke="#999" />
          {[300, 600, 900, 1200].map((o) => (
            <g key={o}>
              <line x1={776} x2={802} y1={yForOsm(o)} y2={yForOsm(o)} stroke="#555" />
              <text x={806} y={yForOsm(o) + 4} fontSize={12}>{o}</text>
            </g>
          ))}
          <text x={790} y={CORTEX_END - 26} fontSize={11} textAnchor="middle">interstitium</text>
          <text x={790} y={CORTEX_END - 12} fontSize={11} textAnchor="middle">mOsm</text>
        </g>
      ) : null}

      {/* capillaries */}
      <g opacity={preset === 'build' ? 0.5 : 0.85}>
        <Hot id="ptc" label="Peritubular capillaries">
          <path d="M120 120 C160 230 230 130 300 220 C330 260 280 160 340 150 M460 110 C500 40 540 130 560 40" fill="none" stroke={C.capillary} strokeWidth={4} opacity={0.6} />
        </Hot>
        <Hot id="vr" label="Vasa recta">
          <path d="M318 236 L318 660 Q376 712 440 660 L440 236" fill="none" stroke={C.capillary} strokeWidth={5} opacity={0.55} />
        </Hot>
      </g>
      {/* arterioles */}
      <Hot id="aff" label="Afferent arteriole">
        <path d="M330 0 C320 40 300 70 280 88" fill="none" stroke={C.artery} strokeWidth={9} strokeLinecap="round" />
      </Hot>
      <Hot id="eff" label="Efferent arteriole">
        <path d="M282 104 C300 130 300 180 318 236" fill="none" stroke={C.arteryDeep} strokeWidth={6} strokeLinecap="round" />
      </Hot>

      {/* nephron segments */}
      {SEGS.map((s, i) => {
        if (s.id === 'bowman') return null;
        const id = s.id === 'asc' ? 'tal' : s.id;
        const o = reveal(i) * dim(s.id);
        if (o <= 0) return null;
        const path = SAMPLERS[i]!;
        const len = path.length;
        const draw = preset === 'build' ? progress(time, STARTS[i]!, STARTS[i]! + s.dur * 0.6) : 1;
        if (s.id === 'asc') {
          // thin part (below TAL_START_Y) narrower than thick part
          return (
            <g key={s.id} opacity={o}>
              <defs>
                <clipPath id="nr-thin"><rect x={0} y={TAL_START_Y} width={860} height={300} /></clipPath>
                <clipPath id="nr-thick"><rect x={0} y={0} width={860} height={TAL_START_Y} /></clipPath>
              </defs>
              <Hot id="tasc" label="Thin ascending limb">
                <g clipPath="url(#nr-thin)">
                  <path d={path.d} fill="none" stroke="#a88b4a" strokeWidth={11} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
                  <path d={path.d} fill="none" stroke={C.filtrate} strokeWidth={6} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
                </g>
              </Hot>
              <Hot id="tal" label="Thick ascending limb">
                <g clipPath="url(#nr-thick)">
                  <path d={path.d} fill="none" stroke="#8a6a12" strokeWidth={17} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
                  <path d={path.d} fill="none" stroke={C.filtrate} strokeWidth={11} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
                </g>
              </Hot>
            </g>
          );
        }
        return (
          <Hot key={s.id} id={id} label={s.name}>
            <g opacity={o}>
              <path d={path.d} fill="none" stroke="#a88b4a" strokeWidth={s.width + 6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
              <path d={path.d} fill="none" stroke={s.id === 'cd' ? '#f1d58c' : C.filtrate} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
              {s.id === 'pct' ? <path d={path.d} fill="none" stroke="#fff6d8" strokeWidth={3} strokeDasharray="1 4" opacity={0.9} /> : null}
            </g>
          </Hot>
        );
      })}
      {/* other nephrons joining the collecting duct */}
      <g opacity={reveal(5) * dim('cd')}>
        <path d="M700 40 C660 60 640 100 606 110" fill="none" stroke={C.filtrate} strokeWidth={9} strokeLinecap="round" opacity={0.6} />
        <path d="M720 150 C680 170 650 190 606 200" fill="none" stroke={C.filtrate} strokeWidth={9} strokeLinecap="round" opacity={0.6} />
        <text x={706} y={34} fontSize={11} className="svg-muted">from other nephrons</text>
      </g>
      {/* corpuscle */}
      <Hot id="glom" label="Glomerulus and Bowman’s capsule">
        <circle cx={G[0]} cy={G[1]} r={36} fill="#fdf3d6" stroke="#a88b4a" strokeWidth={5} />
        <path d="M228 92 q8 -20 22 -4 q14 16 24 -6 q2 22 -18 26 q-22 6 -28 -16z" fill="#f3b7bf" stroke="#86223f" strokeWidth={3} />
      </Hot>
      {/* macula densa contact */}
      <Hot id="md" label="Macula densa / JG apparatus">
        <circle cx={300} cy={100} r={9} fill="none" stroke="#2f6fe0" strokeWidth={2.5} strokeDasharray="3 2" opacity={reveal(3)} />
      </Hot>
      {arrows}
      {/* parcel */}
      <g pointerEvents="none">
        <circle cx={parcel.x} cy={parcel.y} r={13} fill="none" stroke="#ffb300" strokeWidth={3.5} />
        <circle cx={parcel.x} cy={parcel.y} r={7.5} fill={osmColor(parcel.osm)} stroke="#5a3d10" strokeWidth={1.5} />
      </g>
      {/* labels */}
      <Lbl id="glom" x={196} y={44} text="Bowman’s capsule" anchor="end" leader={[222, 80]} size={12} />
      <Lbl id="pct" x={110} y={210} text="PCT" anchor="end" />
      <Lbl id="desc" x={300} y={470} text="Descending\nlimb" anchor="end" />
      <Lbl id="tasc" x={430} y={600} text="Thin ascending" anchor="start" />
      <Lbl id="tal" x={432} y={300} text="Thick ascending\nlimb" anchor="start" />
      <Lbl id="dct" x={470} y={28} text="DCT" />
      <Lbl id="cd" x={630} y={520} text="Collecting\nduct" anchor="start" />
      <Lbl id="vr" x={470} y={680} text="Vasa recta" anchor="start" leader={[440, 660]} />
      <Lbl id="ptc" x={110} y={110} text="Peritubular\ncapillaries" anchor="end" />
      <Lbl id="md" x={300} y={24} text="JG apparatus" leader={[300, 92]} size={11.5} />
      <Lbl id="aff" x={340} y={14} text="Afferent" anchor="start" size={11.5} />
      <Lbl id="eff" x={262} y={196} text="Efferent" anchor="end" size={11.5} />
      <Lbl id="cortex" x={700} y={210} text="Cortex" anchor="middle" />
      <Lbl id="medulla" x={700} y={420} text="Medulla" anchor="middle" />
    </svg>
  );
}

export function NephronRoute({ preset = 'build' }: { preset?: NephronPreset }) {
  const steps: TimelineStep[] = useMemo(() => SEGS.map((_s, i) => ({ at: STARTS[i]!, label: LABELS[i]!, caption: CAPTIONS[preset][i]! })), [preset]);
  const tl = useTimeline({ duration: TOTAL, steps });
  const [adh, setAdh] = useState(0.8);
  const [aldo, setAldo] = useState(0.5);
  const [grad, setGrad] = useState(preset !== 'build');
  const st = parcelState(tl.time, adh);
  const title: Record<NephronPreset, string> = {
    build: 'Build the nephron route (juxtamedullary nephron)',
    gradient: 'The nephron inside the cortex–medulla gradient',
    loop: 'Loop of Henle: water out going down, salt out coming up',
    hormones: 'Distal nephron: where aldosterone and ADH act',
  };
  return (
    <DiagramShell
      title={title[preset]}
      viewing="Schematic of one long-looped (juxtamedullary) nephron, straightened and hugely enlarged, drawn inside a strip of kidney: cortex at the top (toward the kidney surface), medulla below (toward the papilla and renal pelvis). Real tubules are far more convoluted; the TAL really does return to touch its own glomerulus."
      items={ITEMS}
      timeline={tl}
      simpleCaptions={SIMPLE}
      viewBoxWidth={860}
      arrowsToggle
      legend={[
        { color: C.filtrate, label: 'Tubular fluid (filtrate)', shape: 'line' },
        { color: C.water, label: 'Water leaving', shape: 'line' },
        { color: C.na, label: 'NaCl leaving (dashed = passive)', shape: 'line' },
        { color: C.k, label: 'K⁺ secreted', shape: 'line' },
        { color: C.h, label: 'H⁺ secreted', shape: 'line' },
        { color: '#ffb300', label: 'Tracked filtrate parcel', shape: 'ring' },
      ]}
      note="Illustrative textbook values for a juxtamedullary nephron (OpenStax A&P 25.6; Guyton-style figures): ~2/3 of filtered water leaves in the PCT; hairpin ≈ 1,200 mOsm; fluid leaving the loop ≈ 100 mOsm; final urine ≈ 50–1,200 mOsm depending on ADH. Volume does not fall 4-fold in the descending limb because urea and some NaCl also enter the thin limbs (urea recycling)."
      controls={
        <>
          <div className="readout" aria-live="polite" style={{ flex: '1 1 100%' }}>
            <div>
              Segment<b style={{ fontSize: '0.95rem' }}>{st.segName}</b>
            </div>
            <div>
              Tubular fluid<b>{Math.round(st.osm)} mOsm</b>
            </div>
            <div>
              Interstitium here<b>{Math.round(st.inter)} mOsm</b>
            </div>
            <div>
              Filtered volume left<b>{st.vol < 2 ? st.vol.toFixed(1) : Math.round(st.vol)}%</b>
            </div>
          </div>
          {preset === 'hormones' || preset === 'gradient' ? (
            <Slider label="ADH level" value={Math.round(adh * 100)} min={0} max={100} onChange={(v) => setAdh(v / 100)} format={(v) => `${v}%`} hint="Affects the collecting duct only" />
          ) : null}
          {preset === 'hormones' ? <Slider label="Aldosterone level" value={Math.round(aldo * 100)} min={0} max={100} onChange={(v) => setAldo(v / 100)} format={(v) => `${v}%`} hint="↑ Na⁺ reabsorption & K⁺ secretion (late DCT/CD)" /> : null}
          {preset === 'build' ? <Toggle label="Show medullary gradient" checked={grad} onChange={setGrad} /> : null}
        </>
      }
    >
      <Scene time={tl.time} preset={preset} adh={adh} aldo={aldo} showGradient={grad} />
    </DiagramShell>
  );
}
