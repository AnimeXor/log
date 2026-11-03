import { useMemo, useState } from 'react';
import { DiagramShell, Hot, Lbl, ArrowDefs, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { closedSpline, spline, stream, progress, lerp, ease, type Pt } from '../lib/geometry';
import { C } from '../lib/palette';
import { Toggle } from '../components/ui';
import { Compass } from './KidneyOverview';

const STEPS: TimelineStep[] = [
  { at: 0, label: 'Intact kidney', caption: 'Start with the whole left kidney seen from the front. Its medial notch (hilum, on your left) is where vessels and the ureter connect.' },
  { at: 3, label: 'The cutting plane', caption: 'Imagine slicing it along a coronal plane — a plane parallel to your screen — splitting it into a front half and a back half.' },
  { at: 6, label: 'Remove the front half', caption: 'Lift the front half away toward you. What remains is the cut face of the back half: this is the classic “kidney section.”' },
  { at: 9.5, label: 'Cortex vs medulla', caption: 'Outer band = renal CORTEX. Inner cone-shaped regions = renal PYRAMIDS of the MEDULLA; cortex dips between them as renal columns.' },
  { at: 14, label: 'One nephron spans both', caption: 'Each nephron starts in the cortex, loops down into a pyramid (medulla) and returns; its collecting duct runs down to the pyramid’s tip (papilla). ~1 million nephrons per kidney (drawing enlarged).' },
  { at: 19, label: 'Drainage points inward', caption: 'Urine drips from each papilla into a minor calyx → major calyx → the central renal pelvis → ureter.' },
  { at: 25, label: 'Blood supply', caption: 'The renal artery branches (segmental → interlobar between pyramids → arcuate along the pyramid bases → cortical radiate into the cortex) until each nephron gets an afferent arteriole.' },
];
const SIMPLE = [
  'Here is a whole kidney.',
  'We cut it like slicing a bean lengthwise.',
  'Take away the front half to look inside.',
  'Outside crust = cortex. Inner cones = medulla.',
  'A tiny tube starts in the crust, dips into a cone, and comes back.',
  'Pee drips out of the cone tips into cups that funnel into the ureter.',
  'Blood vessels branch smaller and smaller to reach every tube.',
];

const ITEMS: DiagramItem[] = [
  { id: 'cortex', name: 'Renal cortex', essential: true, what: 'Outer layer of the kidney (beneath the capsule).', does: 'Contains glomeruli/Bowman’s capsules, proximal and distal convoluted tubules.', mcat: 'Cortex = outer; filtration happens here.' },
  { id: 'medulla', name: 'Renal medulla (pyramids)', essential: true, what: 'Inner region organized into cone-shaped renal pyramids.', does: 'Contains loops of Henle and collecting ducts; its interstitium becomes very concentrated with depth (up to ~1,200 mOsm).', mcat: 'Medulla = inner; site of the concentration gradient.' },
  { id: 'column', name: 'Renal column', what: 'Extension of cortex between adjacent pyramids.', does: 'Carries interlobar vessels toward the cortex.' },
  { id: 'papilla', name: 'Renal papilla', what: 'Tip of a pyramid, pointing toward the renal sinus.', does: 'Collecting (papillary) ducts open here; urine drips into a minor calyx.' },
  { id: 'minor', name: 'Minor calyx', what: 'Cup that surrounds a papilla.', affects: 'Merges with others to form a major calyx.' },
  { id: 'major', name: 'Major calyx', what: 'Larger channel formed by several minor calyces.', affects: 'Drains into the renal pelvis.' },
  { id: 'pelvis', name: 'Renal pelvis', essential: true, what: 'Funnel-shaped central collecting space.', from: 'Major calyces.', affects: 'Narrows into the ureter at the hilum.' },
  { id: 'ureter', name: 'Ureter', essential: true, what: 'Muscular tube from renal pelvis to bladder.' },
  { id: 'sinus', name: 'Renal sinus (fat)', what: 'Central cavity around calyces/pelvis, packed with fat and vessels.' },
  { id: 'artery', name: 'Renal artery & branches', essential: true, what: 'Renal a. → segmental → interlobar (in columns) → arcuate (corticomedullary junction) → cortical radiate → afferent arterioles.', mcat: 'Each nephron’s afferent arteriole ultimately comes from the renal artery.' },
  { id: 'vein', name: 'Renal vein', what: 'Drains the kidney via veins paralleling the arteries; exits at the hilum to the IVC.' },
  { id: 'capsule', name: 'Renal capsule', what: 'Thin fibrous outer covering of the kidney.' },
  { id: 'nephron', name: 'Nephron (enlarged)', essential: true, what: 'Functional unit: renal corpuscle + tubule. Begins in the cortex, loops into the medulla, returns, and drains via a collecting duct to the papilla.', mcat: '~1 million per kidney.' },
];

// --- geometry: LEFT kidney, anterior view → hilum (medial) faces the viewer's LEFT ---
const K = { cx: 440, cy: 300, w: 330, h: 480 };
// Section outline: same bean, but with the narrow hilum slit of a real kidney (the sinus is enclosed).
const SECTION_RAW: Array<[number, number]> = [
  [0.05, -1], [-0.55, -0.88], [-0.92, -0.5], [-1, 0], [-0.92, 0.5], [-0.55, 0.88], [0.05, 1],
  [0.6, 0.84], [0.84, 0.5], [0.8, 0.24], [0.6, 0.13], [0.56, 0], [0.6, -0.13], [0.8, -0.24], [0.84, -0.5], [0.6, -0.84],
];
const outline: Pt[] = SECTION_RAW.map(([x, y]) => [K.cx - x * (K.w / 2), K.cy + y * (K.h / 2)] as Pt);
const S: Pt = [392, 300]; // renal sinus centre
const ERX = 163;
const ERY = 236;
function rayEllipse(theta: number): number {
  const dx = Math.cos(theta);
  const dy = Math.sin(theta);
  const ox = S[0] - K.cx;
  const oy = S[1] - K.cy;
  const a = (dx * dx) / (ERX * ERX) + (dy * dy) / (ERY * ERY);
  const b = 2 * ((ox * dx) / (ERX * ERX) + (oy * dy) / (ERY * ERY));
  const c = (ox * ox) / (ERX * ERX) + (oy * oy) / (ERY * ERY) - 1;
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}
const deg = (d: number) => (d * Math.PI) / 180;
const at = (theta: number, r: number): Pt => [S[0] + r * Math.cos(theta), S[1] + r * Math.sin(theta)];
const ANGLES = [-80, -54, -27, 0, 27, 54, 80];
const CORTEX = 38;
const APEX = 72;
const PYR = ANGLES.map((a) => {
  const th = deg(a);
  const R = rayEllipse(th);
  const half = deg(12.5);
  const base1 = at(th - half, rayEllipse(th - half) - CORTEX);
  const base2 = at(th + half, rayEllipse(th + half) - CORTEX);
  const baseMid = at(th, R - CORTEX + 8);
  const apex = at(th, APEX);
  const side1 = at(th - deg(9), APEX + 40);
  const side2 = at(th + deg(9), APEX + 40);
  return { th, R, base1, base2, baseMid, apex, side1, side2 };
});

function pyramidPath(p: (typeof PYR)[number]) {
  return `M${p.apex[0]} ${p.apex[1]} Q${p.side1[0]} ${p.side1[1]} ${p.base1[0]} ${p.base1[1]} Q${p.baseMid[0]} ${p.baseMid[1]} ${p.base2[0]} ${p.base2[1]} Q${p.side2[0]} ${p.side2[1]} ${p.apex[0]} ${p.apex[1]}Z`;
}

// calyces: each papilla → minor calyx cup → major calyx (upper/middle/lower) → pelvis
const PELVIS_IN: Pt = [378, 302];
const HILUM: Pt = [336, 318];
const MAJORS: Pt[] = [
  [398, 252],
  [414, 300],
  [398, 350],
];
function majorFor(i: number) {
  return i <= 2 ? 0 : i >= 4 ? 2 : 1;
}
const URINE_PATHS = PYR.map((p, i) => {
  const cup = at(p.th, 62);
  const m = MAJORS[majorFor(i)]!;
  return spline([p.apex, cup, m, PELVIS_IN, HILUM, [306, 370], [290, 470], [284, 620]]);
});

// arteries: renal a. enters hilum, branches to interlobar arteries between pyramids
const ART_MAIN = spline([[150, 250], [250, 262], [330, 276], [372, 284]]);
const INTERLOBAR = ANGLES.slice(0, -1).map((a, i) => {
  const th = deg((a + ANGLES[i + 1]!) / 2);
  const R = rayEllipse(th);
  return spline([[372, 284], at(th, 52), at(th, 96), at(th, R - CORTEX - 2)]);
});
const ARCUATE = PYR.map((p) => `M${p.base1[0]} ${p.base1[1]} Q${p.baseMid[0]} ${p.baseMid[1]} ${p.base2[0]} ${p.base2[1]}`);
const RADIATE = ANGLES.flatMap((a) => [-6, 0, 6].map((o) => {
  const th = deg(a + o);
  const R = rayEllipse(th);
  return `M${at(th, R - CORTEX - 2)[0]} ${at(th, R - CORTEX - 2)[1]} L${at(th, R - 8)[0]} ${at(th, R - 8)[1]}`;
}));

// enlarged nephron in the lateral pyramid (angle 0)
function nephronPath(): string {
  const th = 0;
  const R = rayEllipse(th);
  const top = R - 18; // corpuscle in cortex
  const p = (r: number, off: number): Pt => {
    const base = at(th, r);
    return [base[0] - Math.sin(th) * off, base[1] + Math.cos(th) * off];
  };
  return spline([p(top, -18), p(top - 10, -26), p(top - 24, -14), p(top - 14, -4), p(top - 40, -8), p(124, -6), p(108, 0), p(124, 6), p(top - 40, 10), p(top - 16, 16), p(top - 26, 28), p(top - 12, 34), p(top - 30, 38)]).d;
}
const NEPHRON_D = nephronPath();
const CD_D = (() => {
  const R = rayEllipse(0);
  return spline([[S[0] + R - 48, S[1] + 38], [S[0] + R - 70, S[1] + 26], [S[0] + 110, S[1] + 8], [S[0] + APEX, S[1]]]).d;
})();

export function KidneySection() {
  const tl = useTimeline({ duration: 32, steps: STEPS });
  const [veins, setVeins] = useState(false);
  const t = tl.time;
  const outlineD = useMemo(() => closedSpline(outline), []);
  const cutP = ease(progress(t, 3, 5.6));
  const lift = ease(progress(t, 6, 8.8));
  const hiCortex = progress(t, 9.5, 10.5) * (t < 14 ? 1 : 0.0);
  const hiMed = progress(t, 11.5, 12.5) * (t < 14 ? 1 : 0);
  const neph = progress(t, 14, 17.5);
  const artP = progress(t, 25, 30);
  const showSection = t >= 5.9;

  return (
    <DiagramShell
      title="Coronal section of the kidney"
      viewing="Left kidney, anterior view: you face the patient, so the kidney’s medial side (hilum) points to YOUR LEFT, toward the midline. The section is a coronal cut (parallel to your screen) — you are looking at the cut face of the back half. Schematic; nephron drawn hugely enlarged (a real nephron is microscopic)."
      orientation={<Compass left="Medial" right="Lateral" />}
      items={ITEMS}
      timeline={tl}
      simpleCaptions={SIMPLE}
      viewBoxWidth={800}
      arrowsToggle
      controls={<Toggle label="Show venous drainage" checked={veins} onChange={setVeins} />}
      legend={[
        { color: C.cortex, label: 'Cortex', shape: 'square' },
        { color: C.medulla, label: 'Medulla (pyramids)', shape: 'square' },
        { color: C.pelvis, label: 'Calyces / pelvis (urine)', shape: 'square' },
        { color: C.artery, label: 'Arteries', shape: 'line' },
        { color: C.vein, label: 'Veins', shape: 'line' },
      ]}
    >
      <svg viewBox="0 0 800 620" className="svg" role="img" aria-label="Coronal section of the left kidney showing cortex, medullary pyramids, calyces, pelvis and vessels">
        <ArrowDefs colors={{ u: C.filtrateDeep }} />
        <defs>
          <radialGradient id="ks-ext" cx="55%" cy="35%" r="80%">
            <stop offset="0" stopColor="#e8a593" />
            <stop offset="0.6" stopColor="#c76a59" />
            <stop offset="1" stopColor="#8b3b33" />
          </radialGradient>
          <radialGradient id="ks-pyr" cx="0%" cy="50%" r="100%">
            <stop offset="0" stopColor="#c2635c" />
            <stop offset="1" stopColor={C.medullaDeep} />
          </radialGradient>
          <pattern id="ks-stri" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
            <path d="M0 2.5h5" stroke="#6d2a2a" strokeWidth="0.6" opacity="0.35" />
          </pattern>
          <clipPath id="ks-clip">
            <path d={outlineD} />
          </clipPath>
        </defs>

        {/* ---- Section (back half) ---- */}
        {showSection ? (
          <g>
            <Hot id="capsule" label="Renal capsule">
              <path d={outlineD} fill={C.cortex} stroke="#7a332d" strokeWidth={3} />
            </Hot>
            <g clipPath="url(#ks-clip)">
              <Hot id="cortex" label="Renal cortex">
                <path d={outlineD} fill={C.cortex} />
                <path d={outlineD} fill="url(#ks-stri)" opacity={0.15} />
                {hiCortex > 0 ? <path d={outlineD} fill="#fff3a0" opacity={0.35 * hiCortex} /> : null}
              </Hot>
            </g>
            <Hot id="sinus" label="Renal sinus">
              <path d="M330 262 Q350 214 400 222 Q456 246 462 300 Q456 354 400 378 Q350 386 330 338 Z" fill="#f6e7bd" stroke="#dcc27a" strokeDasharray="3 3" />
            </Hot>
            {/* columns are the cortex visible between pyramids */}
            <Hot id="column" label="Renal column">
              <circle cx={at(deg(40), 140)[0]} cy={at(deg(40), 140)[1]} r={10} fill="transparent" />
            </Hot>
            <Hot id="medulla" label="Renal medulla">
              {PYR.map((p, i) => (
                <g key={i}>
                  <path d={pyramidPath(p)} fill="url(#ks-pyr)" stroke="#6b2828" strokeWidth={1} />
                  <path d={pyramidPath(p)} fill="url(#ks-stri)" transform={`rotate(${(p.th * 180) / Math.PI} ${p.apex[0]} ${p.apex[1]})`} opacity={0.0} />
                  {/* radial striations (collecting ducts) */}
                  {[-6, -3, 0, 3, 6].map((o) => (
                    <line key={o} x1={at(p.th + deg(o * 0.5), 104)[0]} y1={at(p.th + deg(o * 0.5), 104)[1]} x2={at(p.th + deg(o * 1.4), p.R - CORTEX - 10)[0]} y2={at(p.th + deg(o * 1.4), p.R - CORTEX - 10)[1]} stroke="#5e2222" strokeWidth={0.7} opacity={0.45} />
                  ))}
                  {hiMed > 0 ? <path d={pyramidPath(p)} fill="#fff3a0" opacity={0.35 * hiMed} /> : null}
                </g>
              ))}
            </Hot>
            <Hot id="papilla" label="Renal papilla">
              {PYR.map((p, i) => (
                <circle key={i} cx={p.apex[0]} cy={p.apex[1]} r={5} fill="#8a3434" />
              ))}
            </Hot>
            {/* calyces + pelvis */}
            <Hot id="minor" label="Minor calyx">
              {PYR.map((p, i) => {
                const c1 = at(p.th - deg(16), APEX + 8);
                const c2 = at(p.th + deg(16), APEX + 8);
                const back = at(p.th, APEX - 16);
                return <path key={i} d={`M${c1[0]} ${c1[1]} Q${back[0]} ${back[1]} ${c2[0]} ${c2[1]}`} fill="none" stroke="#e3bf72" strokeWidth={8} strokeLinecap="round" />;
              })}
            </Hot>
            <Hot id="major" label="Major calyx">
              {PYR.map((p, i) => {
                const m = MAJORS[majorFor(i)]!;
                const c = at(p.th, APEX - 14);
                return <path key={i} d={`M${c[0]} ${c[1]} Q${(c[0] + m[0]) / 2} ${(c[1] + m[1]) / 2 + 2} ${m[0]} ${m[1]}`} fill="none" stroke="#e3bf72" strokeWidth={10} strokeLinecap="round" />;
              })}
              {MAJORS.map((m, i) => (
                <path key={`m${i}`} d={`M${m[0]} ${m[1]} Q${390} ${300} ${PELVIS_IN[0]} ${PELVIS_IN[1]}`} fill="none" stroke="#e3bf72" strokeWidth={18} strokeLinecap="round" />
              ))}
            </Hot>
            <Hot id="pelvis" label="Renal pelvis">
              <path d="M400 262 Q414 300 400 342 L344 334 Q330 316 342 290 Z" fill="#ecc777" stroke="#b9934a" />
            </Hot>
            <Hot id="ureter" label="Ureter">
              <path d="M340 326 Q306 360 294 430 Q286 520 284 620" fill="none" stroke="#d9b977" strokeWidth={18} strokeLinecap="round" />
              <path d="M340 326 Q306 360 294 430 Q286 520 284 620" fill="none" stroke={C.pelvis} strokeWidth={12} strokeLinecap="round" />
            </Hot>

            {/* enlarged nephron */}
            <Hot id="nephron" label="Nephron (enlarged)">
              <path d={NEPHRON_D} fill="none" stroke={C.filtrate} strokeWidth={3.6} strokeLinecap="round" strokeDasharray={1400} strokeDashoffset={1400 * (1 - neph)} opacity={neph > 0 ? 1 : 0} />
              <path d={CD_D} fill="none" stroke={C.filtrateDeep} strokeWidth={4} strokeLinecap="round" strokeDasharray={600} strokeDashoffset={600 * (1 - progress(t, 16.5, 18.5))} opacity={neph > 0 ? 1 : 0} />
              {neph > 0.05 ? (
                <circle cx={at(0, rayEllipse(0) - 18)[0]} cy={at(0, rayEllipse(0) - 18)[1] - 18} r={8} fill="#f3c9c0" stroke={C.capillary} strokeWidth={2} />
              ) : null}
            </Hot>

            {/* arteries */}
            <Hot id="artery" label="Renal artery and branches">
              <path d={ART_MAIN.d} fill="none" stroke={C.arteryDeep} strokeWidth={14} strokeLinecap="round" />
              <path d={ART_MAIN.d} fill="none" stroke={C.artery} strokeWidth={10} strokeLinecap="round" />
              <g opacity={artP > 0 ? 1 : 0.0}>
                {INTERLOBAR.map((p, i) => (
                  <path key={i} d={p.d} fill="none" stroke={C.artery} strokeWidth={3.2} strokeLinecap="round" strokeDasharray={400} strokeDashoffset={400 * (1 - progress(artP, 0, 0.45))} />
                ))}
                {ARCUATE.map((d, i) => (
                  <path key={`a${i}`} d={d} fill="none" stroke={C.artery} strokeWidth={2.4} strokeDasharray={200} strokeDashoffset={200 * (1 - progress(artP, 0.4, 0.75))} />
                ))}
                {RADIATE.map((d, i) => (
                  <path key={`r${i}`} d={d} fill="none" stroke={C.artery} strokeWidth={1.4} opacity={progress(artP, 0.7, 1)} />
                ))}
              </g>
            </Hot>
            {veins ? (
              <Hot id="vein" label="Renal vein">
                <path d="M150 300 Q250 302 330 300 Q360 298 378 296" fill="none" stroke={C.veinDeep} strokeWidth={16} strokeLinecap="round" />
                <path d="M150 300 Q250 302 330 300 Q360 298 378 296" fill="none" stroke={C.vein} strokeWidth={12} strokeLinecap="round" />
                {INTERLOBAR.map((p, i) => (
                  <path key={i} d={p.d} transform="translate(4 6)" fill="none" stroke={C.vein} strokeWidth={2.6} opacity={0.85} />
                ))}
              </Hot>
            ) : null}

            {/* urine particles */}
            {URINE_PATHS.map((path, i) =>
              stream(t, 19 + i * 0.15, path.length, 70, 0.9).map(({ k, f }) => {
                const s = path.at(f);
                return <circle key={`${i}-${k}`} cx={s.x} cy={s.y} r={3.3} fill={C.urine} stroke={C.filtrateDeep} strokeWidth={0.8} pointerEvents="none" />;
              }),
            )}
          </g>
        ) : null}

        {/* ---- Front half / intact kidney ---- */}
        {t < 9 ? (
          <g
            transform={`translate(${lerp(0, -40, lift)} ${lerp(0, -30, lift)}) scale(${lerp(1, 1.12, lift)})`}
            style={{ transformOrigin: '440px 300px' }}
            opacity={1 - lift}
            pointerEvents="none"
          >
            <path d={outlineD} fill="url(#ks-ext)" stroke="#7a332d" strokeWidth={2} />
            <path d="M330 276 Q250 262 150 250" stroke={C.artery} strokeWidth={10} fill="none" strokeLinecap="round" />
            <path d="M330 300 Q250 302 150 300" stroke={C.vein} strokeWidth={12} fill="none" strokeLinecap="round" />
            <path d="M340 326 Q306 360 294 430 Q286 520 284 620" fill="none" stroke="#e2c27a" strokeWidth={14} strokeLinecap="round" />
            <ellipse cx={500} cy={190} rx={60} ry={30} fill="#fff" opacity={0.12} />
          </g>
        ) : null}

        {/* cutting blade */}
        {t >= 3 && t < 6.5 ? (
          <g pointerEvents="none" opacity={1 - progress(t, 5.8, 6.5)}>
            <line x1={440} y1={lerp(30, 30, cutP)} x2={440} y2={lerp(30, 575, cutP)} stroke="#2f6fe0" strokeWidth={3} strokeDasharray="8 6" />
            <rect x={300} y={lerp(14, 559, cutP)} width={280} height={18} rx={4} fill="#2f6fe0" opacity={0.25} />
            <text x={600} y={lerp(28, 573, cutP)} fontSize={14} fill="#2f6fe0">coronal plane</text>
          </g>
        ) : null}

        {/* labels */}
        {showSection ? (
          <>
            <Lbl id="cortex" x={650} y={120} text="Cortex" anchor="start" leader={[592, 150]} />
            <Lbl id="medulla" x={660} y={420} text="Medulla\n(pyramid)" anchor="start" leader={[at(deg(27), 130)[0], at(deg(27), 130)[1]]} />
            <Lbl id="column" x={660} y={500} text="Renal column" anchor="start" leader={[at(deg(40), 140)[0], at(deg(40), 140)[1]]} />
            <Lbl id="papilla" x={470} y={548} text="Papilla" anchor="middle" leader={[at(deg(54), APEX)[0], at(deg(54), APEX)[1]]} />
            <Lbl id="minor" x={560} y={590} text="Minor calyx" anchor="middle" leader={[at(deg(80), APEX + 6)[0], at(deg(80), APEX + 6)[1]]} />
            <Lbl id="major" x={230} y={175} text="Major calyx" anchor="middle" leader={[398, 252]} />
            <Lbl id="pelvis" x={170} y={400} text="Renal pelvis" anchor="middle" leader={[360, 322]} />
            <Lbl id="ureter" x={270} y={560} text="Ureter" anchor="end" />
            <Lbl id="artery" x={150} y={236} text="Renal artery" anchor="start" />
            {veins ? <Lbl id="vein" x={150} y={326} text="Renal vein" anchor="start" /> : null}
            <Lbl id="sinus" x={330} y={120} text="Renal sinus (fat)" anchor="middle" leader={[380, 228]} />
            <Lbl id="capsule" x={560} y={40} text="Capsule" anchor="start" leader={[530, 80]} />
            {neph > 0.2 ? <Lbl id="nephron" x={720} y={240} text="One nephron\n(enlarged)" anchor="middle" leader={[at(0, rayEllipse(0) - 18)[0] + 6, at(0, rayEllipse(0) - 18)[1] - 22]} /> : null}
          </>
        ) : (
          <>
            <text x={440} y={604} textAnchor="middle" fontSize={14} className="svg-muted">Left kidney (anterior view) — hilum faces medially (left)</text>
          </>
        )}
      </svg>
    </DiagramShell>
  );
}

/** Bladder outlet: two sphincters in series; urine flows only if BOTH are open. */
export function Sphincters() {
  const [internalOpen, setInternal] = useState(false);
  const [externalOpen, setExternal] = useState(false);
  const flowing = internalOpen && externalOpen;
  const tl = useTimeline({ duration: 1000, loop: true, autoplay: true });
  const t = tl.time;
  const urethra = spline([[400, 300], [400, 380], [400, 470], [400, 560]]);
  const items: DiagramItem[] = [
    { id: 'detrusor', name: 'Bladder wall (detrusor)', essential: true, what: 'Smooth muscle of the bladder wall.', does: 'Contracts during urination (parasympathetic).' },
    { id: 'isph', name: 'Internal urethral sphincter', essential: true, what: 'Smooth muscle ring at the bladder neck.', does: 'INVOLUNTARY (autonomic) — relaxes as part of the micturition reflex, not on conscious command.', mcat: 'Internal = smooth = involuntary.' },
    { id: 'esph', name: 'External urethral sphincter', essential: true, what: 'Skeletal muscle ring around the urethra (in the pelvic floor).', does: 'VOLUNTARY (somatic, pudendal nerve) — lets you hold urine.', mcat: 'External = skeletal = voluntary.' },
    { id: 'urethra', name: 'Urethra', what: 'Carries urine from bladder out of the body.' },
  ];
  return (
    <DiagramShell
      title="Bladder outlet: two sphincters in series"
      items={items}
      viewBoxWidth={800}
      note="Schematic. The internal sphincter is opened by the autonomic micturition reflex (shown as a toggle so you can explore the logic; you cannot consciously flip it). Urine passes only when BOTH sphincters are open."
      controls={
        <>
          <Toggle label="Internal sphincter relaxed (autonomic reflex)" checked={internalOpen} onChange={setInternal} />
          <Toggle label="External sphincter relaxed (your voluntary choice)" checked={externalOpen} onChange={setExternal} />
        </>
      }
      caption={
        <span>
          {flowing
            ? 'Both open → urine flows. Voiding needs the involuntary reflex AND your voluntary consent.'
            : internalOpen
              ? 'Internal opened by reflex, but you are holding the EXTERNAL (skeletal, voluntary) sphincter closed → no flow.'
              : externalOpen
                ? 'You relaxed the external sphincter, but the internal (smooth, involuntary) sphincter is still closed → no flow.'
                : 'Both closed → urine is stored.'}
        </span>
      }
    >
      <svg viewBox="0 0 800 560" className="svg" role="img" aria-label="Bladder with internal and external urethral sphincters">
        <Hot id="detrusor" label="Bladder wall">
          <path d="M260 120 Q260 40 400 40 Q540 40 540 120 L540 200 Q540 290 420 300 L380 300 Q260 290 260 200 Z" fill="#e9a99a" stroke="#a65a4c" strokeWidth={10} />
          <path d="M285 130 Q285 70 400 70 Q515 70 515 130 L515 195 Q515 270 415 280 L385 280 Q285 270 285 195 Z" fill={C.urine} opacity={0.85} />
        </Hot>
        <Hot id="urethra" label="Urethra">
          <rect x={386} y={298} width={28} height={262} fill="#f0c4b8" stroke="#a65a4c" strokeWidth={2} />
        </Hot>
        <Hot id="isph" label="Internal urethral sphincter">
          <rect x={internalOpen ? 360 : 368} y={300} width={internalOpen ? 80 : 64} height={26} rx={10} fill={C.smooth} stroke="#7b4444" strokeWidth={2} />
          <rect x={internalOpen ? 390 : 400} y={300} width={internalOpen ? 20 : 0} height={26} fill={C.urine} opacity={0.8} />
        </Hot>
        <Hot id="esph" label="External urethral sphincter">
          <rect x={externalOpen ? 352 : 362} y={420} width={externalOpen ? 96 : 76} height={30} rx={10} fill={C.skeletal} stroke="#5b1d1a" strokeWidth={2} />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={externalOpen ? 356 : 366} x2={externalOpen ? 444 : 434} y1={426 + i * 6} y2={426 + i * 6} stroke="#f0a8a2" strokeWidth={0.8} />
          ))}
          <rect x={externalOpen ? 390 : 400} y={420} width={externalOpen ? 20 : 0} height={30} fill={C.urine} opacity={0.8} />
        </Hot>
        {flowing ? <rect x={392} y={300} width={16} height={260} fill={C.urine} opacity={0.55} pointerEvents="none" /> : null}
        {flowing
          ? stream(t, 0, urethra.length, 120, 0.12).map(({ k, f }) => {
              const s = urethra.at(f);
              return <circle key={k} cx={s.x + Math.sin(k) * 4} cy={s.y} r={4} fill={C.urine} stroke={C.filtrateDeep} pointerEvents="none" />;
            })
          : null}
        {internalOpen && !externalOpen
          ? [0, 1, 2, 3].map((k) => <circle key={k} cx={396 + (k % 2) * 8} cy={340 + k * 18} r={4} fill={C.urine} stroke={C.filtrateDeep} />)
          : null}
        <Lbl id="detrusor" x={580} y={110} text="Bladder (detrusor)" anchor="start" />
        <Lbl id="isph" x={250} y={318} text="Internal sphincter\nsmooth · involuntary" anchor="end" leader={[364, 312]} />
        <Lbl id="esph" x={560} y={432} text="External sphincter\nskeletal · voluntary" anchor="start" leader={[446, 434]} />
        <Lbl id="urethra" x={250} y={520} text="Urethra" anchor="end" leader={[384, 520]} />
        <text x={620} y={300} fontSize={22} fontWeight={700} fill={flowing ? '#2c7a4b' : '#b23a3a'}>
          {flowing ? 'Flow ✓' : 'No flow'}
        </text>
      </svg>
    </DiagramShell>
  );
}
