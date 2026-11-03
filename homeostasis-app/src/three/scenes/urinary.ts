import * as THREE from 'three';
import { loadAnatomy, centerline, partsWhere, type Part } from '../anatomy';
import { addPart, COL, Flow, ring, v3 } from '../kit';
import { createSectionCap } from '../kidneySection';
import type { SceneFactory, CameraKey, Label3D } from '../Stage3D';
import type { TimelineStep } from '../../lib/useTimeline';
import { ease, progress, lerp } from '../../lib/geometry';

export const URINARY_STEPS: TimelineStep[] = [
  { at: 0, label: 'Where the kidneys sit', caption: 'Real 3-D anatomy (BodyParts3D, adult male). The kidneys lie against the back wall of the abdomen beside the spine, roughly T12–L3; the right kidney sits a little lower than the left (the liver is above it).' },
  { at: 4, label: 'Arterial supply', caption: 'Blood descends the abdominal aorta. The renal arteries branch DIRECTLY off the aorta at about L1 — one to each kidney.' },
  { at: 9, label: 'Into the hilum', caption: 'At the hilum each renal artery divides into anterior and posterior divisions and segmental branches, which keep branching inside the kidney until each nephron gets an afferent arteriole.' },
  { at: 13, label: 'Venous drainage', caption: 'Renal veins carry blood to the inferior vena cava, which lies to the RIGHT of the aorta. So the LEFT renal vein is longer and crosses in FRONT of the aorta.' },
  { at: 18, label: 'Urine to the bladder', caption: 'Urine leaves each renal pelvis down a ureter (moved by peristalsis) and collects in the bladder, which expands as it fills.' },
  { at: 23, label: 'Two sphincters', caption: 'At the outlet: the INTERNAL urethral sphincter (smooth muscle, involuntary) at the bladder neck, and the EXTERNAL urethral sphincter (skeletal muscle, voluntary) just below the prostate.' },
  { at: 27, label: 'Cut the kidneys', caption: 'Now slice both kidneys along a coronal plane (parallel to the front of the body) and remove the front halves. The cut outline is the real kidney surface.' },
  { at: 31, label: 'Cortex, medulla, pelvis', caption: 'Inside: outer CORTEX, inner MEDULLA arranged as pyramids pointing at the central sinus, and calyces draining into the renal PELVIS → ureter. (Internal pattern drawn to fit the real outline.)' },
];
export const URINARY_SIMPLE = [
  'Two bean-shaped kidneys sit at the back of the belly beside the spine.',
  'The big artery sends a branch straight into each kidney.',
  'The branches split into smaller and smaller pipes inside.',
  'Used blood goes out through veins into the big vein on the right side.',
  'Pee flows down two tubes into the bladder, which stretches.',
  'Two muscle rings keep pee in: an automatic one and one you control.',
  'Let’s slice the kidneys open like a bean.',
  'Outer crust = cortex, inner cones = medulla, center funnel = pelvis.',
];

const KEYS: CameraKey[] = [
  { at: 0, pos: [0.0, 1.12, 0.95], target: [0, 1.0, 0] },
  { at: 4, pos: [0.16, 1.2, 0.42], target: [0.0, 1.12, -0.01] },
  { at: 9, pos: [0.2, 1.14, 0.2], target: [0.05, 1.115, -0.015] },
  { at: 13, pos: [-0.05, 1.05, 0.38], target: [0.0, 1.11, 0.0] },
  { at: 18, pos: [0.0, 1.02, 0.6], target: [0, 0.98, -0.01] },
  { at: 23, pos: [0.16, 0.86, 0.24], target: [0.0, 0.86, 0.0] },
  { at: 27, pos: [0.0, 1.11, 0.42], target: [0.0, 1.105, -0.015] },
  { at: 31, pos: [0.085, 1.118, 0.26], target: [0.062, 1.116, -0.02] },
];

export interface UrinaryOpts {
  skin: boolean;
  bones: boolean;
  psoas: boolean;
  keepCut: boolean;
  [k: string]: unknown;
}

function axisPath(parts: Part[], axis: THREE.Vector3, reverse = false, bins = 20) {
  const pts = centerline(parts, axis, bins);
  return reverse ? pts.reverse() : pts;
}

/** Vessels are translucent so the blood flowing inside them is visible. */
const VESSEL = 0.5;

export const createUrinaryScene: SceneFactory = ({ scene }) => {
  const all = loadAnatomy();
  const byId = (id: string) => all.get(id)!;
  const root = new THREE.Group();
  scene.add(root);
  const meshes: Record<string, THREE.Mesh[]> = {};
  const add = (key: string, part: Part, style: Parameters<typeof addPart>[2]) => {
    const m = addPart(root, part, style);
    (meshes[key] ||= []).push(m);
    return m;
  };

  const groups = (g: string) => partsWhere((m) => m.group === g);
  const lk = byId('FJ3145');
  const rk = byId('FJ3147');
  const kidneyMats: THREE.MeshStandardMaterial[] = [];
  for (const [k, id] of [
    [lk, 'lk'],
    [rk, 'rk'],
  ] as const) {
    const m = add('kidney', k, { color: COL.kidney, itemId: id, roughness: 0.5, side: THREE.DoubleSide });
    kidneyMats.push(m.material as THREE.MeshStandardMaterial);
  }
  for (const p of groups('adrenal')) add('adrenal', p, { color: COL.adrenal, itemId: 'adrenal' });
  for (const p of groups('ureter')) add('ureter', p, { color: COL.ureter, itemId: 'ureter', opacity: 0.6 });
  const bladder = byId(groups('bladder')[0]!.meta.id);
  const bladderMesh = add('bladder', bladder, { color: COL.bladder, itemId: 'bladder', opacity: 0.55 });
  for (const p of groups('urethra')) add('urethra', p, { color: COL.urethra, itemId: 'urethra' });
  for (const p of groups('prostate')) add('prostate', p, { color: COL.prostate, itemId: 'prostate', opacity: 0.45 });
  for (const p of groups('aorta')) add('aorta', p, { color: COL.artery, itemId: 'aorta', opacity: VESSEL });
  for (const p of groups('iliacArtery')) add('aorta', p, { color: COL.artery, itemId: 'aorta', opacity: VESSEL });
  for (const p of groups('renalArtery')) add('renalArtery', p, { color: COL.artery, itemId: p.meta.name.includes('left') || p.meta.name.startsWith('Left') ? 'lra' : 'rra', opacity: VESSEL });
  for (const p of groups('suprarenalVessel')) add('suprarenal', p, { color: p.meta.name.includes('vein') ? COL.vein : COL.artery, itemId: 'suprarenal', opacity: 0.85 });
  for (const p of groups('ivc')) add('ivc', p, { color: COL.vein, itemId: 'ivc', opacity: VESSEL });
  for (const p of groups('iliacVein')) add('ivc', p, { color: COL.vein, itemId: 'ivc', opacity: VESSEL });
  for (const p of groups('renalVein')) add('renalVein', p, { color: COL.vein, itemId: p.meta.name.startsWith('Left') ? 'lrv' : 'rrv', opacity: VESSEL });
  for (const p of [...groups('vertebra'), ...groups('pelvisBone'), ...groups('rib')]) add('bones', p, { color: COL.bone, itemId: 'bones', roughness: 0.8 });
  for (const p of groups('psoas')) add('psoas', p, { color: COL.muscle, itemId: 'psoas', opacity: 0.55, roughness: 0.7 });
  for (const p of groups('skin')) add('skin', p, { color: COL.skin, opacity: 0.1, ghost: true });

  // ---- urine inside the bladder (scaled copy of the real bladder about its base) ----
  const bb = bladder.geometry.boundingBox!;
  const base = v3((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2);
  const urine = new THREE.Mesh(bladder.geometry, new THREE.MeshStandardMaterial({ color: COL.urine, roughness: 0.3, transparent: true, opacity: 0.9 }));
  root.add(urine);

  // ---- flow paths from the real vessel centrelines ----
  const Y = v3(0, 1, 0);
  const X = v3(1, 0, 0);
  const aortaPts = axisPath(groups('aorta'), Y, true, 30).filter((p) => p.y > 1.03);
  const ivcPts = axisPath(groups('ivc'), Y, false, 26);
  const trunkL = byId('FJ3476');
  const trunkR = byId('FJ3576');
  const lTrunk = axisPath([trunkL], X, false, 10);
  const rTrunk = axisPath([trunkR], X, true, 10);
  const yL = lTrunk[0]!.y;
  const yR = rTrunk[0]!.y;
  const aortaTo = (y: number) => aortaPts.filter((p) => p.y >= y + 0.004);
  const lArt = [...aortaTo(yL), ...lTrunk, byId('FJ3461').center, lk.center];
  const rArt = [...aortaTo(yR), ...rTrunk, byId('FJ3563').center, rk.center];
  const lVeinPts = axisPath([byId('FJ3478'), byId('FJ3477')], X, true, 16);
  const rVeinPts = axisPath([byId('FJ3578'), byId('FJ3577')], X, false, 12);
  const ivcFrom = (y: number) => ivcPts.filter((p) => p.y > y + 0.006);
  const lVen = [lk.center, ...lVeinPts, ...ivcFrom(lVeinPts[lVeinPts.length - 1]!.y)];
  const rVen = [rk.center, ...rVeinPts, ...ivcFrom(rVeinPts[rVeinPts.length - 1]!.y)];
  const bladderC = bladder.center.clone();
  const lUr = [...axisPath([byId('FJ3144')], Y, true, 22), bladderC];
  const rUr = [...axisPath([byId('FJ3146')], Y, true, 22), bladderC];

  const R = 0.0016;
  const flows = {
    aorta: new Flow(root, aortaPts, COL.artery, { t0: -60, speed: 0.05, gap: 0.22, radius: R }),
    lArt: new Flow(root, lArt, COL.artery, { t0: 4, speed: 0.05, gap: 0.35, radius: R, fadeOut: 0.15 }),
    rArt: new Flow(root, rArt, COL.artery, { t0: 4, speed: 0.05, gap: 0.35, radius: R, fadeOut: 0.15 }),
    lVen: new Flow(root, lVen, 0x2848a8, { t0: 13, speed: 0.045, gap: 0.4, radius: R, fadeIn: 0.12 }),
    rVen: new Flow(root, rVen, 0x2848a8, { t0: 13, speed: 0.045, gap: 0.4, radius: R, fadeIn: 0.12 }),
    ivc: new Flow(root, ivcPts, 0x2848a8, { t0: -60, speed: 0.04, gap: 0.35, radius: R }),
    lUr: new Flow(root, lUr, COL.urine, { t0: 18, speed: 0.035, gap: 0.6, radius: R * 1.1, fadeOut: 0.08 }),
    rUr: new Flow(root, rUr, COL.urine, { t0: 18.2, speed: 0.035, gap: 0.6, radius: R * 1.1, fadeOut: 0.08 }),
  };

  // ---- sphincters on the real urethra centreline ----
  const ure = byId(groups('urethra')[0]!.meta.id);
  const ub = ure.geometry.boundingBox!;
  const urAxis = v3(0, -1, 0.35);
  const urPts = centerline([ure], urAxis, 18);
  const neck = urPts[0]!;
  const prostateMinY = groups('prostate')[0]?.geometry.boundingBox?.min.y ?? ub.max.y - 0.02;
  const below = urPts.find((p) => p.y < prostateMinY - 0.002) ?? urPts[Math.floor(urPts.length / 3)]!;
  const nextAfter = (p: THREE.Vector3) => urPts[Math.min(urPts.indexOf(p) + 1, urPts.length - 1)]!;
  const isph = ring(root, neck, nextAfter(neck).clone().sub(neck), 0.0068, 0.0024, COL.smooth, 'isph');
  const esph = ring(root, below, nextAfter(below).clone().sub(below), 0.0055, 0.0024, COL.skeletal, 'esph');

  // ---- coronal cut of both kidneys ----
  const caps = [
    { k: lk, mat: kidneyMats[0]!, cap: createSectionCap(lk, lTrunk[lTrunk.length - 1]!) },
    { k: rk, mat: kidneyMats[1]!, cap: createSectionCap(rk, rTrunk[rTrunk.length - 1]!) },
  ];
  for (const c of caps) {
    root.add(c.cap.mesh);
    c.cap.mesh.userData.itemId = c.k === lk ? 'section' : 'section';
  }
  // Each side gets a clip BOX (intersection of 5 half-spaces): only geometry in front of the cut plane AND
  // inside that kidney's region is removed — so the renal pelvis, ureter and hilar vessels are cut too,
  // while the aorta, IVC and the other kidney stay whole.
  const boxes = caps.map((c) => {
    const kb = c.k.geometry.boundingBox!;
    const left = c.k === lk;
    const zPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
    const xlo = left ? kb.min.x - 0.014 : kb.min.x - 0.008;
    const xhi = left ? kb.max.x + 0.008 : kb.max.x + 0.014;
    const ylo = kb.min.y - 0.006;
    const yhi = kb.max.y + 0.004;
    const planesBox = [
      zPlane,
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), xlo),
      new THREE.Plane(new THREE.Vector3(1, 0, 0), -xhi),
      new THREE.Plane(new THREE.Vector3(0, -1, 0), ylo),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -yhi),
    ];
    const sideMeshes = [
      ...(meshes.kidney ?? []).filter((m) => m.userData.itemId === (left ? 'lk' : 'rk')),
      ...(meshes.renalArtery ?? []).filter((m) => m.userData.itemId === (left ? 'lra' : 'rra')),
      ...(meshes.renalVein ?? []).filter((m) => m.userData.itemId === (left ? 'lrv' : 'rrv')),
      ...(meshes.ureter ?? []).filter((m) => m.name.startsWith(left ? 'Left' : 'Right')),
    ];
    for (const m of sideMeshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.clippingPlanes = planesBox;
      mat.clipIntersection = true;
      mat.side = THREE.DoubleSide;
    }
    const inside = (v: THREE.Vector3) => v.z > zPlane.constant && v.x > xlo && v.x < xhi && v.y > ylo && v.y < yhi;
    return { zPlane, inside };
  });
  const insideAnyCut = (v: THREE.Vector3) => boxes.some((b) => b.zPlane.constant < 5 && b.inside(v));

  // ---- labels ----
  const after = (t0: number) => (t: number) => t >= t0;
  const cutOn = (t: number, o: Record<string, unknown>) => t >= 29 || !!o.keepCut;
  const capL = caps[0]!.cap;
  const labels: Label3D[] = [
    { id: 'aorta', text: 'Abdominal aorta', pos: v3(0.012, 1.19, 0.03) },
    { id: 'ivc', text: 'Inferior vena cava', pos: v3(-0.016, 1.16, 0.03) },
    { id: 'lk', text: 'Left kidney', pos: v3(0.07, 1.16, -0.005) },
    { id: 'rk', text: 'Right kidney', pos: v3(-0.07, 1.14, 0.008) },
    { id: 'adrenal', text: 'Adrenal gland', pos: v3(0.05, 1.185, -0.02), show: after(3) },
    { id: 'lra', text: 'L renal artery', pos: lTrunk[Math.floor(lTrunk.length / 2)]!.clone().add(v3(0, 0.006, 0.004)), show: after(3) },
    { id: 'lrv', text: 'L renal vein (longer)', pos: byId('FJ3477').center.clone().add(v3(0, -0.006, 0.01)), show: after(12) },
    { id: 'rrv', text: 'R renal vein', pos: byId('FJ3577').center.clone().add(v3(0, -0.006, 0.006)), show: after(12) },
    { id: 'ureter', text: 'Ureter', pos: centerline([byId('FJ3144')], Y, 6)[2]!.clone() },
    { id: 'bladder', text: 'Bladder', pos: bladderC.clone().add(v3(0.03, 0.02, 0.02)) },
    { id: 'urethra', text: 'Urethra', pos: urPts[urPts.length - 3]!.clone() },
    { id: 'isph', text: 'Internal sphincter (smooth)', pos: neck.clone().add(v3(-0.01, 0.002, 0.004)), show: after(22) },
    { id: 'esph', text: 'External sphincter (skeletal)', pos: below.clone().add(v3(0.012, -0.002, 0.004)), show: after(22) },
    { id: 'bones', text: 'L1', pos: byId('FJ3157').center.clone().add(v3(0, 0, 0.03)) },
    { id: 'cortex', text: 'Cortex', pos: capL.anchors.cortex, show: cutOn },
    { id: 'medulla', text: 'Medulla (pyramid)', pos: capL.anchors.medulla, show: cutOn },
    { id: 'pelvis', text: 'Renal pelvis', pos: capL.anchors.pelvis, show: cutOn },
  ];

  const pickables = root.children.filter((o) => (o as THREE.Mesh).isMesh && o.userData.itemId);

  return {
    pickables,
    labels,
    cameraKeys: KEYS,
    home: { pos: KEYS[0]!.pos, target: KEYS[0]!.target },
    update(time, o) {
      const opts = o as UrinaryOpts;
      for (const m of meshes.skin ?? []) m.visible = !!opts.skin;
      // during the sphincter step the pelvic bones turn see-through so the bladder neck is visible
      const seeThrough = time >= 22.5 && time < 27;
      for (const m of meshes.bones ?? []) {
        m.visible = !!opts.bones;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat.transparent !== seeThrough) {
          mat.transparent = seeThrough;
          mat.opacity = seeThrough ? 0.18 : 1;
          mat.depthWrite = !seeThrough;
          mat.needsUpdate = true;
        }
      }
      for (const m of meshes.psoas ?? []) m.visible = !!opts.psoas;
      // cut
      const cutK = opts.keepCut ? 1 : ease(progress(time, 27.3, 30.5));
      const interior = opts.keepCut ? 1 : ease(progress(time, 29.5, 31.5));
      caps.forEach((c, i) => {
        const gb = c.k.geometry.boundingBox!;
        const zMid = (gb.min.z + gb.max.z) / 2;
        if (cutK <= 0.0001) {
          boxes[i]!.zPlane.constant = 10;
          c.cap.mesh.visible = false;
        } else {
          const z0 = lerp(gb.max.z - 0.0005, zMid, cutK);
          boxes[i]!.zPlane.constant = z0;
          c.cap.update(z0, interior);
        }
      });
      // flows
      flows.aorta.update(time);
      flows.ivc.update(time);
      flows.lArt.update(time, true, insideAnyCut);
      flows.rArt.update(time, true, insideAnyCut);
      flows.lVen.update(time, true, insideAnyCut);
      flows.rVen.update(time, true, insideAnyCut);
      flows.lUr.update(time, true, insideAnyCut);
      flows.rUr.update(time, true, insideAnyCut);
      // bladder filling
      const fill = ease(progress(time, 18.5, 26));
      const sOuter = lerp(0.86, 1.06, fill);
      bladderMesh.position.copy(base).multiplyScalar(1 - sOuter);
      bladderMesh.scale.setScalar(sOuter);
      const sIn = lerp(0.25, 0.92, fill) * sOuter;
      urine.position.copy(base).multiplyScalar(1 - sIn);
      urine.scale.setScalar(sIn);
      urine.visible = fill > 0.001 || time > 18;
      // sphincter emphasis
      const pulse = time >= 23 && time < 27 ? 1 + 0.12 * Math.sin(time * 6) : 1;
      isph.scale.setScalar(pulse);
      esph.scale.setScalar(pulse);
    },
  };
};

export const URINARY_ITEMS = [
  { id: 'aorta', name: 'Abdominal aorta (+ common iliac arteries)', essential: true, what: 'Main artery descending just left of the midline.', does: 'Gives off the renal arteries directly at about L1.', mcat: 'Renal arteries arise directly from the aorta.' },
  { id: 'ivc', name: 'Inferior vena cava', essential: true, what: 'Large vein to the right of the midline returning lower-body blood to the heart.', does: 'Receives both renal veins.' },
  { id: 'lk', name: 'Left kidney', essential: true, what: 'Real BodyParts3D mesh. Sits slightly higher than the right kidney.', mcat: 'Functional unit = nephron (~1 million per kidney).' },
  { id: 'rk', name: 'Right kidney', essential: true, what: 'Sits slightly lower than the left because of the liver above it.' },
  { id: 'adrenal', name: 'Adrenal glands', essential: true, what: 'Endocrine glands capping the kidneys.', does: 'Adrenal cortex releases aldosterone in response to angiotensin II.' },
  { id: 'lra', name: 'Left renal artery & branches', essential: true, what: 'Trunk from the aorta dividing into anterior/posterior divisions and segmental branches at the hilum.' },
  { id: 'rra', name: 'Right renal artery & branches', what: 'Longer than the left renal artery: it passes behind the IVC.' },
  { id: 'lrv', name: 'Left renal vein', essential: true, what: 'Crosses in front of the aorta to reach the right-sided IVC.', mcat: 'Longer than the right renal vein.' },
  { id: 'rrv', name: 'Right renal vein', what: 'Short; drains almost directly into the adjacent IVC.' },
  { id: 'suprarenal', name: 'Suprarenal (adrenal) vessels', what: 'Small arteries and veins of the adrenal glands.' },
  { id: 'ureter', name: 'Ureters', essential: true, what: 'Muscular tubes from renal pelvis to bladder; urine moves by peristalsis.' },
  { id: 'bladder', name: 'Urinary bladder', essential: true, what: 'Stores urine; distends as it fills (shown by scaling the real mesh — schematic).' },
  { id: 'urethra', name: 'Urethra', essential: true, what: 'Carries urine from the bladder out of the body (male: through the prostate and penis).' },
  { id: 'prostate', name: 'Prostate', what: 'Gland surrounding the first part of the male urethra.' },
  { id: 'isph', name: 'Internal urethral sphincter', essential: true, what: 'Smooth-muscle ring at the bladder neck (drawn as a schematic ring).', does: 'Involuntary (autonomic).' },
  { id: 'esph', name: 'External urethral sphincter', essential: true, what: 'Skeletal-muscle ring around the urethra below the prostate (schematic ring).', does: 'Voluntary (somatic).' },
  { id: 'bones', name: 'Vertebrae, ribs 11–12, pelvis', what: 'Skeletal landmarks: kidneys span ≈ T12–L3; renal arteries at ≈ L1.' },
  { id: 'psoas', name: 'Psoas major', what: 'Muscle the kidneys rest on, beside the spine.' },
  { id: 'section', name: 'Cut surface (coronal section)', what: 'Exact intersection of the kidney mesh with the cutting plane; internal anatomy drawn schematically to fit it.' },
  { id: 'cortex', name: 'Renal cortex', essential: true, what: 'Outer band: glomeruli, PCT, DCT.' },
  { id: 'medulla', name: 'Renal medulla (pyramids)', essential: true, what: 'Inner pyramids: loops of Henle and collecting ducts; hypertonic interstitium.' },
  { id: 'pelvis', name: 'Renal pelvis', essential: true, what: 'Central funnel collecting urine from the calyces; becomes the ureter.' },
];
