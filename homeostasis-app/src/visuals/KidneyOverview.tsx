import { useEffect, useMemo } from 'react';
import { DiagramShell, Hot, Lbl, ArrowDefs, useDiagram, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { beanPoints, closedSpline, spline, stream, progress, lerp, ease, type Pt } from '../lib/geometry';
import { C } from '../lib/palette';

const STEPS: TimelineStep[] = [
  { at: 0, label: 'Arterial supply', caption: 'Oxygen-rich blood descends in the abdominal aorta. The renal arteries branch directly off the aorta, one to each kidney.' },
  { at: 5, label: 'Into each kidney', caption: 'Blood enters each kidney at its hilum (the medial notch). Inside, the renal artery branches repeatedly until each nephron receives its own afferent arteriole.' },
  { at: 10, label: 'Venous drainage', caption: 'Renal veins carry blood out of the kidneys into the inferior vena cava (IVC), which returns it to the heart. The IVC lies to the body’s right, so the LEFT renal vein is longer — it crosses in front of the aorta.' },
  { at: 16, label: 'Urine leaves', caption: 'Separately, urine made by about a million nephrons per kidney drains into the renal pelvis, then down each ureter (by peristalsis) to the bladder.' },
  { at: 21, label: 'Bladder stores', caption: 'The bladder stores urine and expands as it fills.' },
  { at: 25, label: 'Two outlet controls', caption: 'Two sphincters guard the outlet: the internal urethral sphincter (smooth muscle, involuntary) and the external urethral sphincter (skeletal muscle, voluntary).' },
];
const SIMPLE = [
  'The big artery (aorta) sends a branch to each kidney.',
  'Blood goes into each kidney through the notch on its inner side.',
  'Cleaned blood leaves through the renal veins into the big vein (IVC). The left vein is longer because the IVC sits on the right.',
  'Urine is a different fluid: it drains out of the kidney down a tube called the ureter.',
  'The bladder is a stretchy storage bag.',
  'Two “valves” keep urine in: an automatic inner one and a voluntary outer one.',
];

const ITEMS: DiagramItem[] = [
  { id: 'aorta', name: 'Abdominal aorta', essential: true, what: 'The main artery descending through the abdomen, just left of the midline.', does: 'Delivers oxygen-rich blood under high pressure to abdominal organs.', affects: 'Gives rise directly to the left and right renal arteries.', mcat: 'Renal arteries arise directly from the aorta — the kidneys receive a large share of cardiac output (~20–25% at rest).' },
  { id: 'ivc', name: 'Inferior vena cava (IVC)', essential: true, what: 'The large vein returning blood from the lower body to the right atrium. It lies to the right of the midline.', does: 'Receives both renal veins.', mcat: 'Because the IVC is on the right, the left renal vein must travel farther (Yusuf’s point at 02:50).' },
  { id: 'lra', name: 'Left renal artery', essential: true, what: 'Branch of the aorta supplying the left kidney.', from: 'Abdominal aorta (around L1–L2).', affects: 'Branches inside the kidney → … → afferent arterioles → glomeruli.' },
  { id: 'rra', name: 'Right renal artery', what: 'Branch of the aorta supplying the right kidney. It passes BEHIND the IVC, so it is the longer renal artery.', from: 'Abdominal aorta.', mcat: 'Mirror-image fact: right renal artery longer; left renal vein longer.' },
  { id: 'lrv', name: 'Left renal vein', essential: true, what: 'Drains the left kidney. Crosses in front of the aorta to reach the IVC.', affects: 'Empties into the IVC.', mcat: 'Longer than the right renal vein because the IVC is on the right side of the body.' },
  { id: 'rrv', name: 'Right renal vein', what: 'Short vein draining the right kidney directly into the adjacent IVC.' },
  { id: 'lk', name: 'Left kidney', essential: true, what: 'Bean-shaped retroperitoneal organ, roughly fist-sized; ~1 million nephrons.', does: 'Filters plasma, adjusts the filtrate by reabsorption and secretion, and produces urine; regulates volume, osmolarity, electrolytes, acid–base balance, and blood pressure (via renin).', mcat: 'Functional unit = nephron.' },
  { id: 'rk', name: 'Right kidney', what: 'Usually sits slightly lower than the left kidney because the liver lies above it.' },
  { id: 'adrenal', name: 'Adrenal glands', what: 'Endocrine glands capping each kidney.', does: 'The adrenal cortex makes aldosterone (salt), cortisol (sugar), and androgens (sex) — “salt, sugar, sex.”', mcat: 'Angiotensin II → adrenal cortex → aldosterone (Part 2, 06:05).' },
  { id: 'pelvis', name: 'Renal pelvis', what: 'The funnel-shaped collecting space at the center of the kidney.', from: 'Receives urine from nephrons via collecting ducts and calyces.', affects: 'Narrows into the ureter.' },
  { id: 'ureter', name: 'Ureters', essential: true, what: 'Muscular tubes carrying urine from each renal pelvis to the bladder.', does: 'Move urine by peristalsis (waves of smooth-muscle contraction).', mcat: 'Ureter (kidney → bladder) vs urethra (bladder → outside): a classic distractor pair.' },
  { id: 'bladder', name: 'Urinary bladder', essential: true, what: 'Hollow muscular organ in the pelvis.', does: 'Stores urine; its wall (detrusor, smooth muscle) contracts during urination.' },
  { id: 'isph', name: 'Internal urethral sphincter', essential: true, what: 'Ring of SMOOTH muscle at the bladder neck.', does: 'Involuntary (autonomic) control — you cannot consciously relax it on command.', mcat: 'Internal = involuntary = smooth muscle.' },
  { id: 'esph', name: 'External urethral sphincter', essential: true, what: 'Ring of SKELETAL muscle around the urethra below the internal sphincter.', does: 'Voluntary control (somatic motor neurons).', mcat: 'External = voluntary = skeletal muscle.' },
  { id: 'urethra', name: 'Urethra', what: 'Tube carrying urine from the bladder out of the body.' },
];

// --- geometry (anterior view; patient's RIGHT is on the viewer's LEFT) ---
const LK = { cx: 548, cy: 168, w: 112, h: 182 };
const RK = { cx: 252, cy: 190, w: 112, h: 182 };
const lkPts = beanPoints(LK.cx, LK.cy, LK.w, LK.h, -1);
const rkPts = beanPoints(RK.cx, RK.cy, RK.w, RK.h, 1);
const AO_X = 424;
const IVC_X = 376;

const P = {
  aorta: spline([[AO_X, -10], [AO_X, 300]]),
  lraIn: spline([[AO_X, 40], [AO_X, 138], [AO_X + 18, 150], [480, 154], [527, 160], [548, 160]]),
  rraIn: spline([[AO_X, 40], [AO_X, 148], [AO_X - 16, 160], [340, 172], [276, 182], [252, 184]]),
  lrvOut: spline([[548, 176], [527, 176], [470, 172], [AO_X, 176], [IVC_X + 6, 182], [IVC_X, 160], [IVC_X, -10]]),
  rrvOut: spline([[252, 198], [278, 198], [330, 194], [IVC_X - 6, 194], [IVC_X, 170], [IVC_X, -10]]),
  ivcLow: spline([[IVC_X, 330], [IVC_X, 200]]),
  lUreter: spline([[527, 196], [512, 236], [486, 320], [474, 420], [452, 520], [430, 560]]),
  rUreter: spline([[276, 214], [298, 256], [322, 340], [332, 430], [350, 520], [372, 560]]),
};
// Vessel drawing paths (static)
const D = {
  lra: spline([[AO_X + 10, 148], [480, 152], [529, 160]]).d,
  rra: spline([[AO_X - 10, 156], [340, 170], [272, 182]]).d,
  lrv: spline([[529, 176], [470, 172], [AO_X, 176], [IVC_X + 12, 180]]).d,
  rrv: spline([[272, 196], [330, 193], [IVC_X - 12, 192]]).d,
};

function Particles({ time }: { time: number }) {
  const out: JSX.Element[] = [];
  const red = (p: Pt, key: string, o = 1) => <circle key={key} cx={p[0]} cy={p[1]} r={3.4} fill={C.artery} stroke="#fff" strokeWidth={0.8} opacity={o} />;
  const blue = (p: Pt, key: string, o = 1) => <circle key={key} cx={p[0]} cy={p[1]} r={3.4} fill={C.vein} stroke="#fff" strokeWidth={0.8} opacity={o} />;
  // Aortic flow (always on)
  for (const { k, f } of stream(time, -20, P.aorta.length, 90, 0.35)) {
    const s = P.aorta.at(f);
    out.push(red([s.x, s.y], `ao${k}`, f > 0.92 ? (1 - f) / 0.08 : 1));
  }
  // Into kidneys from step 2 (t≥2)
  for (const [path, tag] of [[P.lraIn, 'l'], [P.rraIn, 'r']] as const) {
    for (const { k, f } of stream(time, 2, path.length, 90, 0.5)) {
      if (f < 0.32) continue; // hidden while still within the aorta stream above
      const s = path.at(f);
      out.push(red([s.x, s.y], `in${tag}${k}`, f > 0.9 ? (1 - f) / 0.1 : 1));
    }
  }
  // Venous return from step 3 (t≥10)
  for (const [path, tag] of [[P.lrvOut, 'l'], [P.rrvOut, 'r']] as const) {
    for (const { k, f } of stream(time, 9.4, path.length, 80, 0.55)) {
      const s = path.at(f);
      out.push(blue([s.x, s.y], `out${tag}${k}`, f < 0.06 ? f / 0.06 : 1));
    }
  }
  for (const { k, f } of stream(time, -20, P.ivcLow.length, 70, 0.6)) {
    const s = P.ivcLow.at(f);
    out.push(blue([s.x, s.y], `iv${k}`));
  }
  // Urine from step 4 (t≥16)
  for (const [path, tag] of [[P.lUreter, 'l'], [P.rUreter, 'r']] as const) {
    for (const { k, f } of stream(time, 16, path.length, 55, 0.7)) {
      const s = path.at(f);
      out.push(<ellipse key={`u${tag}${k}`} cx={s.x} cy={s.y} rx={3} ry={4.2} transform={`rotate(${s.angle - 90} ${s.x} ${s.y})`} fill={C.urine} stroke={C.filtrateDeep} strokeWidth={0.8} opacity={f > 0.94 ? (1 - f) / 0.06 : 1} />);
    }
  }
  return <g pointerEvents="none">{out}</g>;
}

function Scene({ time }: { time: number }) {
  const d = useDiagram();
  const fill = ease(progress(time, 16.8, 25));
  const bry = lerp(30, 54, fill);
  const brx = lerp(52, 76, fill);
  const bcy = 600 - bry;
  const sphHi = progress(time, 25, 26) * (time < 30 ? 1 : 1);
  const pulse = 0.5 + 0.5 * Math.sin(time * 5);
  const lk = useMemo(() => closedSpline(lkPts), []);
  const rk = useMemo(() => closedSpline(rkPts), []);
  const showArrows = d.arrows;

  return (
    <svg viewBox="0 0 800 680" className="svg" role="img" aria-label="Anterior view of the kidneys, renal vessels, ureters, and bladder">
      <ArrowDefs colors={{ a: C.artery, v: C.vein, u: C.filtrateDeep }} />
      <defs>
        <radialGradient id="ko-kid" cx="40%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#e7a08c" />
          <stop offset="60%" stopColor="#c86a5a" />
          <stop offset="100%" stopColor="#8f3d36" />
        </radialGradient>
        <linearGradient id="ko-ao" x1="0" x2="1">
          <stop offset="0" stopColor={C.arteryDeep} />
          <stop offset="0.45" stopColor={C.artery} />
          <stop offset="1" stopColor={C.arteryDeep} />
        </linearGradient>
        <linearGradient id="ko-ivc" x1="0" x2="1">
          <stop offset="0" stopColor={C.veinDeep} />
          <stop offset="0.45" stopColor={C.vein} />
          <stop offset="1" stopColor={C.veinDeep} />
        </linearGradient>
        <radialGradient id="ko-bl" cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor="#f7d9cf" />
          <stop offset="1" stopColor="#d9907e" />
        </radialGradient>
      </defs>

      {/* Vertebral column for level reference */}
      <g opacity={0.55}>
        {['T11', 'T12', 'L1', 'L2', 'L3', 'L4', 'L5'].map((lv, i) => (
          <g key={lv}>
            <rect x={373} y={22 + i * 50} width={54} height={40} rx={9} fill={C.bone} stroke="#cfc6b3" />
            <text x={312} y={47 + i * 50} fontSize={11} className="svg-muted" textAnchor="end">{lv}</text>
          </g>
        ))}
        <path d="M372 372 Q400 360 428 372 L418 450 Q400 470 382 450 Z" fill={C.bone} stroke="#cfc6b3" />
        <text x={312} y={412} fontSize={11} className="svg-muted" textAnchor="end">sacrum</text>
        <path d="M250 420 Q250 520 330 600 M550 420 Q550 520 470 600" fill="none" stroke="#d9cfbb" strokeWidth={10} strokeLinecap="round" />
      </g>

      {/* Ureters (posterior-most at hilum) */}
      <Hot id="ureter" label="Ureters">
        <path d={P.lUreter.d} fill="none" stroke="#e2c27a" strokeWidth={9} strokeLinecap="round" />
        <path d={P.rUreter.d} fill="none" stroke="#e2c27a" strokeWidth={9} strokeLinecap="round" />
        <path d={P.lUreter.d} fill="none" stroke="#f3dea6" strokeWidth={4} strokeLinecap="round" />
        <path d={P.rUreter.d} fill="none" stroke="#f3dea6" strokeWidth={4} strokeLinecap="round" />
      </Hot>

      {/* Kidneys */}
      <Hot id="lk" label="Left kidney">
        <path d={lk} fill="url(#ko-kid)" stroke="#7a332d" strokeWidth={1.5} />
      </Hot>
      <Hot id="rk" label="Right kidney">
        <path d={rk} fill="url(#ko-kid)" stroke="#7a332d" strokeWidth={1.5} />
      </Hot>
      {/* Renal pelvis funnels */}
      <Hot id="pelvis" label="Renal pelvis">
        <path d="M512 150 Q500 172 512 192 L530 204 L534 196 Q520 172 530 152 Z" fill={C.pelvis} stroke="#c9a868" />
        <path d="M288 172 Q300 194 288 214 L270 226 L266 218 Q280 194 270 174 Z" fill={C.pelvis} stroke="#c9a868" />
      </Hot>
      {/* Adrenal glands */}
      <Hot id="adrenal" label="Adrenal glands">
        <path d="M512 86 Q540 50 576 66 Q590 80 572 84 Q548 82 530 92 Z" fill="#e3b35c" stroke="#a97a2a" />
        <path d="M288 108 Q262 72 228 88 Q214 102 232 106 Q256 104 272 114 Z" fill="#e3b35c" stroke="#a97a2a" />
      </Hot>

      {/* Right renal artery runs BEHIND the IVC: drawn first */}
      <Hot id="rra" label="Right renal artery">
        <path d={D.rra} fill="none" stroke={C.arteryDeep} strokeWidth={11} strokeLinecap="round" />
        <path d={D.rra} fill="none" stroke={C.artery} strokeWidth={7} strokeLinecap="round" />
      </Hot>
      {/* IVC */}
      <Hot id="ivc" label="Inferior vena cava">
        <rect x={IVC_X - 15} y={-10} width={30} height={345} rx={10} fill="url(#ko-ivc)" />
        <path d={`M${IVC_X - 8} 332 Q${IVC_X - 40} 380 300 430 M${IVC_X + 8} 332 Q${IVC_X + 30} 360 ${AO_X + 50} 430`} fill="none" stroke={C.vein} strokeWidth={14} strokeLinecap="round" opacity={0.9} />
      </Hot>
      {/* Aorta */}
      <Hot id="aorta" label="Abdominal aorta">
        <rect x={AO_X - 13} y={-10} width={26} height={302} rx={10} fill="url(#ko-ao)" />
        <path d={`M${AO_X - 6} 288 Q${AO_X - 30} 340 ${IVC_X - 50} 420 M${AO_X + 6} 288 Q${AO_X + 34} 340 ${AO_X + 82} 420`} fill="none" stroke={C.artery} strokeWidth={12} strokeLinecap="round" />
      </Hot>
      <Hot id="lra" label="Left renal artery">
        <path d={D.lra} fill="none" stroke={C.arteryDeep} strokeWidth={11} strokeLinecap="round" />
        <path d={D.lra} fill="none" stroke={C.artery} strokeWidth={7} strokeLinecap="round" />
      </Hot>
      {/* Left renal vein passes IN FRONT of the aorta */}
      <Hot id="lrv" label="Left renal vein">
        <path d={D.lrv} fill="none" stroke={C.veinDeep} strokeWidth={13} strokeLinecap="round" />
        <path d={D.lrv} fill="none" stroke={C.vein} strokeWidth={9} strokeLinecap="round" />
      </Hot>
      <Hot id="rrv" label="Right renal vein">
        <path d={D.rrv} fill="none" stroke={C.veinDeep} strokeWidth={13} strokeLinecap="round" />
        <path d={D.rrv} fill="none" stroke={C.vein} strokeWidth={9} strokeLinecap="round" />
      </Hot>

      {/* Bladder + outlet */}
      <Hot id="bladder" label="Bladder">
        <ellipse cx={400} cy={bcy} rx={brx} ry={bry} fill="url(#ko-bl)" stroke="#b9705f" strokeWidth={2} />
        <ellipse cx={400} cy={bcy + bry * 0.25} rx={brx * 0.78} ry={bry * 0.62 * fill + 2} fill={C.urine} opacity={0.75} />
      </Hot>
      <Hot id="urethra" label="Urethra">
        <rect x={394} y={600} width={12} height={78} rx={5} fill="#e8b3a5" stroke="#b9705f" />
      </Hot>
      <Hot id="isph" label="Internal urethral sphincter">
        <rect x={386} y={598} width={28} height={11} rx={5} fill={C.smooth} stroke="#8d5050" strokeWidth={sphHi ? 1 + 2 * pulse * sphHi : 1} />
      </Hot>
      <Hot id="esph" label="External urethral sphincter">
        <rect x={383} y={634} width={34} height={13} rx={6} fill={C.skeletal} stroke="#6e221f" strokeWidth={sphHi ? 1 + 2 * pulse * sphHi : 1} />
        <path d="M386 640 h28 M386 644 h28" stroke="#e9a7a1" strokeWidth={0.8} />
      </Hot>

      {/* Flow arrows */}
      {showArrows ? (
        <g opacity={0.9}>
          <path d={`M${AO_X + 34} 30 v50`} stroke={C.artery} strokeWidth={2.5} markerEnd="url(#ah-a)" />
          <path d={`M${IVC_X - 34} 80 v-50`} stroke={C.vein} strokeWidth={2.5} markerEnd="url(#ah-v)" opacity={progress(time, 9.5, 10.5)} />
          <path d="M500 330 l-8 46" stroke={C.filtrateDeep} strokeWidth={2.5} markerEnd="url(#ah-u)" opacity={progress(time, 15.5, 16.5)} />
          <path d="M300 330 l8 46" stroke={C.filtrateDeep} strokeWidth={2.5} markerEnd="url(#ah-u)" opacity={progress(time, 15.5, 16.5)} />
        </g>
      ) : null}

      <Particles time={time} />

      {/* Labels */}
      <Lbl id="aorta" x={AO_X + 22} y={250} text="Aorta" anchor="start" />
      <Lbl id="ivc" x={IVC_X - 22} y={290} text="IVC" anchor="end" />
      <Lbl id="lk" x={612} y={168} text="Left kidney" anchor="start" />
      <Lbl id="rk" x={188} y={190} text="Right kidney" anchor="end" />
      <Lbl id="lra" x={486} y={136} text="L renal a." />
      <Lbl id="rra" x={320} y={156} text="R renal a." />
      <Lbl id="lrv" x={474} y={216} text="L renal v. (long)" />
      <Lbl id="rrv" x={312} y={218} text="R renal v." />
      <Lbl id="adrenal" x={590} y={58} text="Adrenal gland" anchor="start" />
      <Lbl id="pelvis" x={556} y={236} text="Renal pelvis" anchor="start" />
      <Lbl id="ureter" x={505} y={420} text="Ureter" anchor="start" />
      <Lbl id="bladder" x={490} y={bcy} text="Bladder" anchor="start" />
      <Lbl id="isph" x={300} y={606} text="Internal sphincter\n(smooth, involuntary)" anchor="end" leader={[384, 603]} size={11.5} />
      <Lbl id="esph" x={500} y={642} text="External sphincter\n(skeletal, voluntary)" anchor="start" leader={[418, 640]} size={11.5} />
      <Lbl id="urethra" x={300} y={668} text="Urethra" anchor="end" />
    </svg>
  );
}

export function KidneyOverview({ startStep = 0 }: { startStep?: number }) {
  const tl = useTimeline({ duration: 30, steps: STEPS, autoplay: false });
  useEffect(() => {
    if (startStep > 0) tl.seek(STEPS[startStep]?.at ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startStep]);
  return (
    <DiagramShell
      title="Kidneys, renal vessels, and urinary drainage"
      viewing="Anterior (front) view of the posterior abdominal wall: you are facing the person, so the patient’s RIGHT side is on YOUR LEFT. Vertebral levels (T11–L5) are shown for reference. Schematic: proportions approximate; ribs, liver, and other organs are omitted."
      orientation={<Compass />}
      items={ITEMS}
      timeline={tl}
      simpleCaptions={SIMPLE}
      viewBoxWidth={800}
      arrowsToggle
      legend={[
        { color: C.artery, label: 'Arterial blood' },
        { color: C.vein, label: 'Venous blood' },
        { color: C.urine, label: 'Urine' },
      ]}
      note="Blood and urine are separate fluids in separate tubes: blood leaves via the renal vein; urine leaves via the ureter."
    >
      <Scene time={tl.time} />
    </DiagramShell>
  );
}

export function Compass({ left = 'Patient R', right = 'Patient L', top = 'Superior', bottom = 'Inferior' }: { left?: string; right?: string; top?: string; bottom?: string }) {
  return (
    <svg viewBox="0 0 120 120" width={96} height={96} className="compass" aria-hidden="true">
      <circle cx={60} cy={60} r={20} fill="none" stroke="currentColor" opacity={0.3} />
      <path d="M60 30v60M30 60h60" stroke="currentColor" strokeWidth={1.5} />
      <text x={60} y={20} fontSize={11} textAnchor="middle" fill="currentColor">{top}</text>
      <text x={60} y={110} fontSize={11} textAnchor="middle" fill="currentColor">{bottom}</text>
      <text x={4} y={64} fontSize={10} fill="currentColor">{left}</text>
      <text x={116} y={64} fontSize={10} textAnchor="end" fill="currentColor">{right}</text>
    </svg>
  );
}
