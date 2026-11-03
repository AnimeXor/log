import * as THREE from 'three';
import { loadAnatomy, centerline, partsWhere } from '../anatomy';
import { addPart, COL, Flow, v3, centerOf } from '../kit';
import type { SceneFactory, CameraKey, Label3D } from '../Stage3D';
import type { TimelineStep } from '../../lib/useTimeline';
import { progress } from '../../lib/geometry';

export const ADH3D_STEPS: TimelineStep[] = [
  { at: 0, label: 'Plasma too concentrated', caption: 'High plasma osmolarity is sensed by osmoreceptors in and near the HYPOTHALAMUS (magenta), just above the pituitary gland.' },
  { at: 4, label: 'Nerve signal down the stalk', caption: 'Hypothalamic neurons (supraoptic & paraventricular nuclei) fire action potentials down their axons through the pituitary stalk — a nervous signal.' },
  { at: 8, label: 'Posterior pituitary releases ADH', caption: 'Their axon terminals in the POSTERIOR pituitary (violet, back part of the gland) release stored ADH into the blood.' },
  { at: 11, label: 'Through the circulation', caption: 'ADH travels in venous blood to the heart and lungs, then out the aorta to the renal arteries (route shortened).' },
  { at: 18, label: 'At the collecting ducts', caption: 'In the kidneys ADH binds V2 receptors on collecting-duct cells → aquaporin-2 inserted → ducts become water-permeable.' },
  { at: 22, label: 'Water returns to the blood', caption: 'Water moves into the salty medulla and back into the blood (renal veins → IVC): plasma osmolarity falls; urine becomes concentrated.' },
  { at: 26, label: 'Negative feedback', caption: 'With osmolarity corrected, the osmoreceptors quiet down and ADH release falls.' },
];
export const ADH3D_SIMPLE = [
  'The brain notices the blood is too salty.',
  'It sends a nerve message down a short stalk.',
  'The back part of the pituitary lets ADH into the blood.',
  'ADH rides the blood to the kidneys.',
  'The kidneys open water doors.',
  'Water goes back into the blood.',
  'Once fixed, the brain turns ADH down.',
];

const KEYS: CameraKey[] = [
  { at: 0, pos: [0.16, 1.63, 0.08], target: [0, 1.612, 0.004] },
  { at: 4, pos: [0.09, 1.615, 0.05], target: [0, 1.612, 0.004] },
  { at: 8, pos: [0.07, 1.606, 0.045], target: [0, 1.607, 0.005] },
  { at: 11, pos: [0.1, 1.45, 1.3], target: [0, 1.38, 0] },
  { at: 16, pos: [0.05, 1.2, 0.85], target: [0, 1.18, 0] },
  { at: 18, pos: [0.0, 1.13, 0.42], target: [0, 1.11, -0.01] },
  { at: 26, pos: [0.14, 1.62, 0.1], target: [0, 1.612, 0.004] },
];

export const createAdhScene: SceneFactory = ({ scene }) => {
  const all = loadAnatomy();
  const byId = (id: string) => all.get(id)!;
  const g = (name: string) => partsWhere((m) => m.group === name);
  const root = new THREE.Group();
  scene.add(root);
  const skin: THREE.Mesh[] = [];
  for (const p of g('brain')) addPart(root, p, { color: COL.brain, itemId: 'brain', opacity: 0.22, ghost: true });
  for (const p of g('brainstem')) addPart(root, p, { color: COL.brainstem, itemId: 'brainstem', opacity: 0.6 });
  const hypo = g('hypothalamus').map((p) => addPart(root, p, { color: COL.hypothalamus, itemId: 'hypo' }));
  // pituitary: colour the posterior lobe (back of the gland) via vertex colours — approximate boundary
  const pit = g('pituitary')[0]!;
  const pb = pit.geometry.boundingBox!;
  const zCut = pb.min.z + (pb.max.z - pb.min.z) * 0.42;
  const cols = new Float32Array(pit.meta.vertexCount * 3);
  const post = new THREE.Color(COL.pituitary);
  const ant = new THREE.Color(0xd9b38a);
  for (let i = 0; i < pit.meta.vertexCount; i++) {
    const c = pit.positions[i * 3 + 2]! < zCut ? post : ant;
    cols.set([c.r, c.g, c.b], i * 3);
  }
  const pitGeo = pit.geometry.clone();
  pitGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const pitMesh = new THREE.Mesh(pitGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  pitMesh.userData.itemId = 'pit';
  pitMesh.name = 'Pituitary gland (posterior lobe coloured violet — approximate)';
  root.add(pitMesh);
  for (const p of g('heart')) addPart(root, p, { color: COL.heart, itemId: 'heart', opacity: 0.45 });
  for (const p of [...g('aorta'), ...g('renalArtery')]) addPart(root, p, { color: COL.artery, itemId: 'vessels', opacity: 0.45 });
  for (const p of [...g('ivc'), ...g('renalVein')]) addPart(root, p, { color: COL.vein, itemId: 'vessels', opacity: 0.45 });
  const kidneys = g('kidney').map((p) => addPart(root, p, { color: COL.kidney, itemId: 'kidney' }));
  for (const p of g('skin')) skin.push(addPart(root, p, { color: COL.skin, opacity: 0.08, ghost: true }));

  // ---- paths ----
  const hypoC = centerOf(g('hypothalamus'));
  const postLobe = v3((pb.min.x + pb.max.x) / 2, (pb.min.y + pb.max.y) / 2, pb.min.z + (pb.max.z - pb.min.z) * 0.22);
  const stalk = v3(hypoC.x, (hypoC.y + pb.max.y) / 2, (hypoC.z + postLobe.z) / 2 + 0.001);
  const axon = [hypoC, stalk, postLobe];
  const Y = v3(0, 1, 0);
  const X = v3(1, 0, 0);
  const aorta = centerline(g('aorta'), Y, 30).reverse();
  const ra = byId('FJ2439').center;
  const lv = byId('FJ2428').center;
  const lk = byId('FJ3145');
  const rk = byId('FJ3147');
  const lTrunk = centerline([byId('FJ3476')], X, 8);
  const rTrunk = centerline([byId('FJ3576')], X, 8).reverse();
  const archTop = v3(0, 1.38, 0);
  const route = (trunk: THREE.Vector3[], kid: THREE.Vector3) => [
    postLobe,
    v3(-0.03, 1.5, 0.0),
    v3(-0.02, 1.37, 0.01),
    ra,
    v3(-0.05, 1.32, -0.01),
    lv,
    archTop,
    aorta[0]!,
    ...aorta.filter((p) => p.y > trunk[0]!.y + 0.004),
    ...trunk,
    kid,
  ];
  const ivc = centerline(g('ivc'), Y, 24);
  const lVein = centerline([byId('FJ3478'), byId('FJ3477')], X, 12).reverse();
  const water = [lk.center, ...lVein, ...ivc.filter((p) => p.y > lVein[lVein.length - 1]!.y + 0.006)];
  const water2 = [rk.center, ...centerline([byId('FJ3578'), byId('FJ3577')], X, 10), ...ivc.filter((p) => p.y > 1.11)];

  const flows = {
    ap: new Flow(root, axon, 0xf2c14e, { t0: 4, speed: 0.012, gap: 0.3, radius: 0.0009, max: 30 }),
    adh: new Flow(root, route(lTrunk, lk.center), 0x12d6e6, { t0: 8.5, speed: 0.14, gap: 0.25, radius: 0.0036, max: 80, fadeOut: 0.06 }),
    adh2: new Flow(root, route(rTrunk, rk.center), 0x12d6e6, { t0: 8.8, speed: 0.14, gap: 0.35, radius: 0.0036, max: 60, fadeOut: 0.06 }),
    w1: new Flow(root, water, 0x2b9fd8, { t0: 22, speed: 0.04, gap: 0.25, radius: 0.002, max: 60, fadeIn: 0.1 }),
    w2: new Flow(root, water2, 0x2b9fd8, { t0: 22.2, speed: 0.04, gap: 0.3, radius: 0.002, max: 60, fadeIn: 0.1 }),
  };
  // the AP flow lives inside tiny structures: draw the axon tract as a thin line
  const tract = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(axon), 20, 0.0005, 6, false),
    new THREE.MeshStandardMaterial({ color: 0xa0507a, roughness: 0.6 }),
  );
  tract.userData.itemId = 'stalk';
  tract.name = 'Hypothalamo-hypophyseal tract (schematic)';
  root.add(tract);

  const labels: Label3D[] = [
    { id: 'hypo', text: 'Hypothalamus (makes ADH)', pos: hypoC.clone().add(v3(0, 0.006, 0)) },
    { id: 'pit', text: 'Posterior pituitary (releases ADH)', pos: postLobe.clone().add(v3(0, -0.006, -0.002)) },
    { id: 'stalk', text: 'Axons in stalk', pos: stalk.clone().add(v3(0.004, 0, 0)), show: (t) => t < 11 },
    { id: 'brainstem', text: 'Brainstem / cerebellum', pos: v3(0, 1.585, -0.04), show: (t) => t < 11 },
    { id: 'heart', text: 'Heart', pos: lv.clone().add(v3(0.03, 0.02, 0.05)), show: (t) => t >= 11 && t < 26 },
    { id: 'kidney', text: 'Kidneys: collecting ducts (V2 → AQP2)', pos: lk.center.clone().add(v3(0.03, 0.05, 0.01)), show: (t) => t >= 11 && t < 26 },
  ];

  return {
    pickables: root.children.filter((o) => o.userData.itemId),
    labels,
    cameraKeys: KEYS,
    home: { pos: [0.06, 1.3, 1.6], target: [0, 1.3, 0] },
    update(time, opts) {
      for (const m of skin) m.visible = !!opts.skin;
      const hg = time < 26 ? 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 4)) * (time < 11 ? 1 : 0.4) : Math.max(0, 0.3 - (time - 26) * 0.12);
      for (const m of hypo) {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(0xc2508a);
        mat.emissiveIntensity = hg;
      }
      const feedback = time >= 26;
      flows.ap.update(time, time < 11 || (!feedback && time < 26));
      flows.adh.update(time, !feedback || time < 27);
      flows.adh2.update(time, !feedback || time < 27);
      flows.w1.update(time);
      flows.w2.update(time);
      const k = progress(time, 18.5, 20) * (feedback ? Math.max(0, 1 - (time - 26) / 2) : 1);
      for (const m of kidneys) {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(0x0b98a5);
        mat.emissiveIntensity = 0.16 * k;
      }
    },
  };
};

export const ADH3D_ITEMS = [
  { id: 'hypo', name: 'Hypothalamus', essential: true, what: 'Real BodyParts3D mesh. Contains osmoreceptors and the neurons that SYNTHESIZE ADH (supraoptic & paraventricular nuclei).' },
  { id: 'pit', name: 'Pituitary gland', essential: true, what: 'Single mesh in the source; the violet back part marks the posterior lobe (approximate boundary).', does: 'Posterior pituitary STORES and RELEASES ADH (and oxytocin) from hypothalamic axon terminals.' },
  { id: 'stalk', name: 'Hypothalamo-hypophyseal tract', essential: true, what: 'Axons running through the pituitary stalk (drawn as a schematic line).', does: 'Carry action potentials and ADH-filled vesicles down to the posterior lobe.' },
  { id: 'brain', name: 'Cerebral white matter', what: 'Shown faintly for orientation.' },
  { id: 'brainstem', name: 'Brainstem, cerebellum, thalamus, corpus callosum', what: 'Landmarks around the hypothalamus.' },
  { id: 'heart', name: 'Heart', what: 'ADH passes through the heart and lungs before reaching systemic arteries.' },
  { id: 'vessels', name: 'Aorta, IVC and renal vessels', what: 'Route of ADH to the kidneys and of reabsorbed water back to the heart.' },
  { id: 'kidney', name: 'Kidneys', essential: true, what: 'Collecting-duct principal cells: V2 receptors → aquaporin-2 → water reabsorbed.' },
];
