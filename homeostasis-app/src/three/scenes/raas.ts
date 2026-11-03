import * as THREE from 'three';
import { loadAnatomy, centerline, partsWhere, type Part } from '../anatomy';
import { addPart, COL, Flow, v3, centerOf } from '../kit';
import type { SceneFactory, CameraKey, Label3D } from '../Stage3D';
import type { TimelineStep } from '../../lib/useTimeline';
import { progress } from '../../lib/geometry';

export const RAAS3D_STEPS: TimelineStep[] = [
  { at: 0, label: 'Low renal perfusion', caption: 'Blood pressure reaching the kidneys falls. The organs that will relay the signal are all in view: kidneys, liver, lungs (bronchial tree), heart, adrenal glands, aorta and IVC.' },
  { at: 4, label: 'Renin leaves the kidney', caption: 'Juxtaglomerular cells at each glomerulus release RENIN (green) into the renal venous blood → renal vein → IVC.' },
  { at: 8, label: 'Angiotensinogen from the liver', caption: 'The liver continuously releases ANGIOTENSINOGEN (brown) into hepatic venous blood, which joins the IVC just below the heart.' },
  { at: 11, label: 'Angiotensin I in plasma', caption: 'In circulating plasma, renin cleaves angiotensinogen → ANGIOTENSIN I (orange), carried to the right heart.' },
  { at: 15, label: 'ACE in the lungs', caption: 'All cardiac output passes the pulmonary capillaries, whose endothelium is rich in ACE: angiotensin I → ANGIOTENSIN II (red).' },
  { at: 19, label: 'Out through the aorta', caption: 'Angiotensin II returns to the left heart and is pumped out the aorta to every arteriole (vasoconstriction ↑ resistance) and to the adrenal glands.' },
  { at: 23, label: 'Adrenal cortex → aldosterone', caption: 'In the adrenal cortex (zona glomerulosa) angiotensin II triggers ALDOSTERONE (gold) release.' },
  { at: 28, label: 'Aldosterone at the kidney', caption: 'Aldosterone reaches the distal nephron: ↑ Na⁺ reabsorption (water follows), ↑ K⁺ secretion → volume and pressure rise; renin release then falls (negative feedback).' },
];
export const RAAS3D_SIMPLE = [
  'Pressure at the kidneys drops.',
  'The kidneys release renin into the blood.',
  'The liver supplies angiotensinogen.',
  'Renin snips it into angiotensin I.',
  'The lungs snip it again into angiotensin II.',
  'Angiotensin II goes out to the whole body.',
  'It tells the adrenal glands to send aldosterone.',
  'Aldosterone tells the kidneys to keep salt and water.',
];

const KEYS: CameraKey[] = [
  { at: 0, pos: [0.05, 1.3, 1.05], target: [0, 1.2, 0] },
  { at: 4, pos: [-0.2, 1.12, 0.36], target: [-0.05, 1.11, 0] },
  { at: 8, pos: [-0.12, 1.26, 0.52], target: [-0.03, 1.21, 0.02] },
  { at: 11, pos: [0.0, 1.28, 0.62], target: [-0.01, 1.26, 0.02] },
  { at: 15, pos: [0.02, 1.33, 0.5], target: [-0.01, 1.31, 0] },
  { at: 19, pos: [0.25, 1.25, 0.6], target: [0.01, 1.22, -0.01] },
  { at: 23, pos: [0.2, 1.17, 0.26], target: [0.05, 1.15, -0.02] },
  { at: 28, pos: [0.2, 1.11, 0.32], target: [0.05, 1.11, -0.015] },
];

export const createRaasScene: SceneFactory = ({ scene }) => {
  const all = loadAnatomy();
  const byId = (id: string) => all.get(id)!;
  const g = (name: string) => partsWhere((m) => m.group === name);
  const root = new THREE.Group();
  scene.add(root);
  const skinMeshes: THREE.Mesh[] = [];
  const add = (p: Part, color: number, itemId: string, opacity = 1) => addPart(root, p, { color, itemId, opacity });
  for (const p of g('kidney')) add(p, COL.kidney, 'kidney');
  for (const p of g('adrenal')) add(p, COL.adrenal, 'adrenal');
  for (const p of g('liver')) add(p, COL.liver, 'liver', 0.82);
  for (const p of g('heart')) add(p, COL.heart, 'heart', 0.5);
  for (const p of g('bronchi')) add(p, COL.bronchi, 'lung', 0.85);
  for (const p of [...g('aorta'), ...g('renalArtery'), ...g('iliacArtery')]) add(p, COL.artery, 'aorta', 0.45);
  for (const p of [...g('ivc'), ...g('renalVein'), ...g('iliacVein')]) add(p, COL.vein, 'ivc', 0.45);
  for (const p of g('vertebra')) add(p, COL.bone, 'bones', 0.6);
  for (const p of g('skin')) skinMeshes.push(addPart(root, p, { color: COL.skin, opacity: 0.08, ghost: true }));
  const kidneyMeshes = root.children.filter((o) => o.userData.itemId === 'kidney') as THREE.Mesh[];
  const adrenalMeshes = root.children.filter((o) => o.userData.itemId === 'adrenal') as THREE.Mesh[];
  const lungMeshes = root.children.filter((o) => o.userData.itemId === 'lung') as THREE.Mesh[];

  // ---- landmarks from real geometry ----
  const Y = v3(0, 1, 0);
  const X = v3(1, 0, 0);
  const ivc = centerline(g('ivc'), Y, 30); // bottom → top
  const aorta = centerline(g('aorta'), Y, 34).reverse(); // top → bottom
  const rk = byId('FJ3147');
  const lk = byId('FJ3145');
  const rVein = centerline([byId('FJ3578'), byId('FJ3577')], X, 12);
  const liverC = centerOf(g('liver'));
  const heart = g('heart');
  const ra = byId('FJ2439').center;
  const la = byId('FJ2438').center;
  const lv = byId('FJ2428').center;
  const rLung = centerOf(g('bronchi').filter((p) => p.center.x < -0.02));
  const lLung = centerOf(g('bronchi').filter((p) => p.center.x > 0.02));
  const ladr = byId('FJ3129').center;
  const lTrunk = centerline([byId('FJ3476')], X, 8);
  const ivcTop = ivc[ivc.length - 1]!;
  const hepJoin = ivc.find((p) => p.y > 1.22) ?? ivcTop;
  const above = (pts: THREE.Vector3[], y: number) => pts.filter((p) => p.y >= y);
  const archTop = v3(0.0, Math.max(...heart.map((p) => p.geometry.boundingBox!.max.y)) + 0.02, 0.0);
  const aortaTop = aorta[0]!;

  const reninPath = [rk.center, ...rVein, ...above(ivc, rVein[rVein.length - 1]!.y + 0.006), ra];
  const agtPath = [liverC, hepJoin, ivcTop, ra];
  const ang1Path = [ivcTop, ra, rLung.clone().lerp(ra, 0.3), rLung, lLung, la];
  const ang2Path = [rLung, la, lv, archTop, aortaTop, ...aorta.filter((p) => p.y > 1.13), ladr];
  const ang2Kidney = [lv, archTop, aortaTop, ...aorta.filter((p) => p.y > lTrunk[0]!.y + 0.004), ...lTrunk, lk.center];
  // aldosterone: leaves the adrenal (front), shortened route to the hilum of the left kidney (drawn outside the opaque organs)
  const hil = lTrunk[lTrunk.length - 1]!;
  const aldoPath = [ladr.clone().add(v3(0, -0.004, 0.016)), ladr.clone().add(v3(-0.012, -0.02, 0.03)), hil.clone().add(v3(0.0, 0.008, 0.02)), hil.clone().add(v3(0.006, 0, 0.008))];

  const R = 0.0038;
  const flows = {
    renin: new Flow(root, reninPath, 0x5e8a1c, { t0: 4, speed: 0.07, gap: 0.45, radius: R, max: 60 }),
    agt: new Flow(root, agtPath, 0xa7542e, { t0: 8, speed: 0.06, gap: 0.45, radius: R * 1.3, max: 60, shape: 'box' }),
    ang1: new Flow(root, ang1Path, 0xc97843, { t0: 11, speed: 0.08, gap: 0.4, radius: R, max: 60 }),
    ang2: new Flow(root, ang2Path, 0xd2452a, { t0: 15.5, speed: 0.1, gap: 0.4, radius: R, max: 80 }),
    ang2k: new Flow(root, ang2Kidney, 0xd2452a, { t0: 17, speed: 0.1, gap: 0.6, radius: R, max: 60, fadeOut: 0.1 }),
    aldo: new Flow(root, aldoPath, 0xb3640f, { t0: 23.5, speed: 0.03, gap: 0.35, radius: R * 1.1, max: 40, shape: 'octa', fadeOut: 0.15 }),
  };

  const labels: Label3D[] = [
    { id: 'liver', text: 'Liver → angiotensinogen', pos: liverC.clone().add(v3(-0.03, 0.04, 0.05)) },
    { id: 'kidney', text: 'Kidneys (JG cells → renin)', pos: rk.center.clone().add(v3(-0.03, 0.05, 0.01)) },
    { id: 'lung', text: 'Lungs (ACE on capillaries)', pos: rLung.clone().add(v3(-0.03, 0.06, 0.03)) },
    { id: 'heart', text: 'Heart', pos: lv.clone().add(v3(0.02, 0.02, 0.05)) },
    { id: 'adrenal', text: 'Adrenal cortex → aldosterone', pos: ladr.clone().add(v3(0.02, 0.02, 0.0)) },
    { id: 'aorta', text: 'Aorta', pos: aorta[Math.floor(aorta.length * 0.55)]!.clone().add(v3(0.01, 0, 0.02)) },
    { id: 'ivc', text: 'IVC', pos: ivc[Math.floor(ivc.length * 0.4)]!.clone().add(v3(-0.012, 0, 0.02)) },
  ];

  const glow = (meshes: THREE.Mesh[], hex: number, k: number) => {
    for (const m of meshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(hex);
      mat.emissiveIntensity = k;
    }
  };

  return {
    pickables: root.children.filter((o) => o.userData.itemId),
    labels,
    cameraKeys: KEYS,
    home: { pos: KEYS[0]!.pos, target: KEYS[0]!.target },
    update(time, opts) {
      for (const m of skinMeshes) m.visible = !!opts.skin;
      const drug = String(opts.drug ?? 'none');
      flows.renin.update(time);
      flows.agt.update(time);
      flows.ang1.update(time);
      if (drug === 'acei') {
        // ACE blocked: angiotensin I keeps circulating unconverted; no angiotensin II, no aldosterone
        flows.ang2.setColor(0xc97843);
        flows.ang2k.setColor(0xc97843);
        flows.ang2.update(time);
        flows.ang2k.update(time);
        flows.aldo.update(time, false);
      } else {
        flows.ang2.setColor(0xd2452a);
        flows.ang2k.setColor(0xd2452a);
        flows.ang2.update(time);
        flows.ang2k.update(time);
        flows.aldo.update(time, drug !== 'arb');
      }
      const lungGlow = drug === 'acei' ? 0 : progress(time, 15, 16) * (time < 20 ? 0.5 + 0.3 * Math.sin(time * 5) : 0.25);
      glow(lungMeshes, 0x6a53e0, lungGlow);
      glow(adrenalMeshes, 0xb3640f, drug === 'none' ? progress(time, 23, 24) * 0.6 : 0);
      glow(kidneyMeshes, 0x5e8a1c, progress(time, 3.5, 4.5) * (time < 9 ? 0.45 : 0.15));
      if (time >= 28 && drug === 'none') glow(kidneyMeshes, 0xb3640f, 0.35);
    },
  };
};

export const RAAS3D_ITEMS = [
  { id: 'kidney', name: 'Kidneys', essential: true, what: 'Juxtaglomerular cells release renin when perfusion pressure falls; the distal nephron is aldosterone’s target.' },
  { id: 'liver', name: 'Liver', essential: true, what: 'Real liver segment meshes. Continuously secretes angiotensinogen into the blood.' },
  { id: 'lung', name: 'Lungs (bronchial tree shown)', essential: true, what: 'BodyParts3D contains the airway tree but not the lung surface. ACE lines the pulmonary capillaries around these airways; the whole cardiac output passes through them.' },
  { id: 'heart', name: 'Heart', essential: true, what: 'Right heart → lungs → left heart → aorta: the route every plasma molecule takes.' },
  { id: 'adrenal', name: 'Adrenal glands', essential: true, what: 'Adrenal cortex (zona glomerulosa) releases aldosterone in response to angiotensin II.' },
  { id: 'aorta', name: 'Aorta & renal arteries', essential: true, what: 'Carry angiotensin II to arterioles (vasoconstriction) and organs.' },
  { id: 'ivc', name: 'IVC & renal veins', essential: true, what: 'Return renin (from the kidneys) and angiotensinogen (from the liver, via hepatic veins) to the heart.' },
  { id: 'bones', name: 'Vertebrae (landmarks)', what: 'T10–L5 for orientation.' },
];
