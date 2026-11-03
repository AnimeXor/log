// Procedural 3-D block of skin (not BodyParts3D — the atlas has no microscopic skin layers).
// Units are arbitrary (block ≈ 1 unit wide ≈ 3 mm of real skin); epidermis exaggerated for visibility.
import * as THREE from 'three';
import { v3 } from '../kit';
import type { SceneFactory, CameraKey, Label3D } from '../Stage3D';
import type { TimelineStep } from '../../lib/useTimeline';
import { frac, seeded } from '../../lib/geometry';

export const SKIN3D_STEPS: TimelineStep[] = [
  { at: 0, label: 'The whole block', caption: 'A cut-away block of skin: epidermis on top, dermis in the middle, subcutaneous fat (hypodermis) below. Structures stand out of the cut face so you can see them in 3-D.' },
  { at: 3, label: 'Stratum corneum', caption: 'The outermost layer: flattened, dead, keratin-packed cells that are constantly shed.' },
  { at: 6, label: 'Granulosum & (thick skin) lucidum', caption: 'Below the corneum: the stratum granulosum, where cells lose their nuclei. In THICK skin a clear stratum lucidum lies between them (toggle Thick skin).' },
  { at: 9, label: 'Spinosum & basale', caption: 'Stratum spinosum (desmosome-linked cells, Langerhans cells) above the single dividing row of the stratum basale, which follows the wavy dermal papillae.' },
  { at: 12, label: 'Dermis', caption: 'Papillary dermis (capillary loops, Meissner corpuscles) over the dense reticular dermis: hair follicle with sebaceous gland and arrector pili, sweat-gland duct, vessels, nerves, Ruffini ending.' },
  { at: 15, label: 'Hypodermis', caption: 'Fat lobules, the sweat-gland coil, deep vessels and the onion-like Pacinian corpuscle.' },
  { at: 17.5, label: 'Sweat & evaporation', caption: 'Sweat leaves the pore, spreads on the surface and EVAPORATES — evaporation removes heat (heat of vaporization).' },
];

const KEYS: CameraKey[] = [
  { at: 0, pos: [1.35, 0.85, 2.15], target: [0, -0.22, -0.12] },
  { at: 3, pos: [0.25, 0.42, 0.7], target: [-0.2, 0.25, -0.05] },
  { at: 6, pos: [0.15, 0.32, 0.6], target: [-0.25, 0.2, -0.05] },
  { at: 9, pos: [0.15, 0.25, 0.65], target: [-0.25, 0.14, -0.05] },
  { at: 12, pos: [0.95, 0.2, 1.6], target: [0, -0.18, -0.1] },
  { at: 15, pos: [0.8, -0.35, 1.45], target: [0, -0.6, -0.1] },
  { at: 17.5, pos: [0.25, 0.65, 0.85], target: [-0.2, 0.3, -0.1] },
];

const W = 1.0;
const Z0 = -0.32;
const Z1 = 0.0; // cut face

interface Geo {
  top: number;
  corneum: number;
  lucidum: number;
  gran: number;
  dej: (x: number, z: number) => number;
  pap: number;
  ret: number;
  hypo: number;
}
const geoFor = (thick: boolean): Geo => {
  const top = 0.32;
  const corneum = thick ? 0.2 : 0.28;
  const lucidum = thick ? 0.185 : corneum;
  const gran = lucidum - 0.028;
  const base = thick ? 0.06 : 0.11;
  const amp = thick ? 0.045 : 0.032;
  return {
    top,
    corneum,
    lucidum,
    gran,
    dej: (x, z) => base + amp * Math.sin(x * 22) * Math.cos(z * 18),
    pap: base - 0.09,
    ret: -0.46,
    hypo: -0.82,
  };
};

/** A slab between two height functions over [-W/2, W/2] × [Z0, Z1], closed on all sides. */
function slab(top: (x: number, z: number) => number, bottom: (x: number, z: number) => number, nx = 48, nz = 20): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const X = (i: number) => -W / 2 + (i / nx) * W;
  const Z = (j: number) => Z0 + (j / nz) * (Z1 - Z0);
  const grid = (f: (x: number, z: number) => number, flip: boolean) => {
    const start = pos.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) pos.push(X(i), f(X(i), Z(j)), Z(j));
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = start + j * (nx + 1) + i;
        const b = a + 1;
        const c = a + nx + 1;
        const d = c + 1;
        if (flip) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
  };
  grid(top, false);
  grid(bottom, true);
  const side = (pts: [number, number][], flip: boolean) => {
    const start = pos.length / 3;
    for (const [x, z] of pts) {
      pos.push(x, bottom(x, z), z);
      pos.push(x, top(x, z), z);
    }
    for (let k = 0; k < pts.length - 1; k++) {
      const a = start + k * 2;
      if (flip) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  };
  side(Array.from({ length: nx + 1 }, (_, i) => [X(i), Z1] as [number, number]), false);
  side(Array.from({ length: nx + 1 }, (_, i) => [X(i), Z0] as [number, number]), true);
  side(Array.from({ length: nz + 1 }, (_, j) => [-W / 2, Z(j)] as [number, number]), false);
  side(Array.from({ length: nz + 1 }, (_, j) => [W / 2, Z(j)] as [number, number]), true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const tube = (pts: THREE.Vector3[], r: number, color: number, itemId: string, name: string) => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(16, pts.length * 8), r, 10, false), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  m.userData.itemId = itemId;
  m.name = name;
  return m;
};
const ellipsoid = (c: THREE.Vector3, s: [number, number, number], color: number, itemId: string, name: string, opacity = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color, roughness: 0.5, transparent: opacity < 1, opacity }));
  m.position.copy(c);
  m.scale.set(...s);
  m.userData.itemId = itemId;
  m.name = name;
  return m;
};

function buildVariant(thick: boolean) {
  const g = geoFor(thick);
  const grp = new THREE.Group();
  const layers: { id: string; mesh: THREE.Mesh; mid: number }[] = [];
  const flat = (y: number) => () => y;
  const layer = (id: string, name: string, color: number, top: (x: number, z: number) => number, bottom: (x: number, z: number) => number, mid: number) => {
    const mesh = new THREE.Mesh(slab(top, bottom), new THREE.MeshStandardMaterial({ color, roughness: 0.75 }));
    mesh.userData.itemId = id;
    mesh.name = name;
    grp.add(mesh);
    layers.push({ id, mesh, mid });
  };
  const dej = g.dej;
  const spinBottom = (x: number, z: number) => dej(x, z) + 0.022;
  layer('corneum', 'Stratum corneum', 0xf0dfbd, flat(g.top), flat(g.corneum), (g.top + g.corneum) / 2);
  if (thick) layer('lucidum', 'Stratum lucidum', 0xfbf3df, flat(g.corneum), flat(g.lucidum), (g.corneum + g.lucidum) / 2);
  layer('granulosum', 'Stratum granulosum', 0xd9a77e, flat(g.lucidum), flat(g.gran), (g.lucidum + g.gran) / 2);
  layer('spinosum', 'Stratum spinosum', 0xf0c9ad, flat(g.gran), spinBottom, (g.gran + dej(-0.45, 0) + 0.02) / 2);
  layer('basale', 'Stratum basale', 0xb87a62, spinBottom, dej, dej(-0.45, 0) + 0.011);
  layer('papillary', 'Papillary dermis', 0xf4cfc4, dej, flat(g.pap), (dej(-0.45, 0) + g.pap) / 2);
  layer('reticular', 'Reticular dermis', 0xe7b3a3, flat(g.pap), flat(g.ret), (g.pap + g.ret) / 2);
  layer('hypo', 'Hypodermis (subcutaneous fat)', 0xf3dd9c, flat(g.ret), flat(g.hypo), (g.ret + g.hypo) / 2);

  // fat lobules at the cut face
  for (let i = 0; i < 26; i++) {
    const x = -0.46 + (i % 9) * 0.115 + (Math.floor(i / 9) % 2) * 0.05;
    const y = g.ret - 0.07 - Math.floor(i / 9) * 0.11;
    if (y < g.hypo + 0.03) continue;
    grp.add(ellipsoid(v3(x, y, -0.01), [0.05, 0.048, 0.04], 0xfbeab0, 'hypo', 'Fat lobule'));
  }
  // vessels: superficial and deep plexuses + capillary loops
  grp.add(tube([v3(-0.5, g.pap - 0.015, 0.02), v3(0, g.pap - 0.02, 0.025), v3(0.5, g.pap - 0.015, 0.02)], 0.009, 0xc8303d, 'vessels', 'Superficial arterial plexus'));
  grp.add(tube([v3(-0.5, g.pap - 0.04, -0.02), v3(0, g.pap - 0.045, -0.015), v3(0.5, g.pap - 0.04, -0.02)], 0.011, 0x3558b8, 'vessels', 'Superficial venous plexus'));
  grp.add(tube([v3(-0.5, g.ret - 0.02, 0.03), v3(0.5, g.ret - 0.02, 0.03)], 0.016, 0xc8303d, 'vessels', 'Deep arterial plexus'));
  grp.add(tube([v3(-0.5, g.ret - 0.055, 0.0), v3(0.5, g.ret - 0.055, 0.0)], 0.019, 0x3558b8, 'vessels', 'Deep venous plexus'));
  for (let k = 0; k < 7; k++) {
    // loops rise into dermal papillae (local maxima of dej along x at z≈0)
    const x = -0.43 + k * ((2 * Math.PI) / 22) * 1.0 + 0.07;
    if (x > 0.46) break;
    const peakY = dej(x, 0.0) - 0.012;
    grp.add(tube([v3(x - 0.012, g.pap - 0.015, 0.004), v3(x - 0.01, peakY - 0.02, 0.004), v3(x, peakY, 0.004), v3(x + 0.01, peakY - 0.02, 0.004), v3(x + 0.012, g.pap - 0.04, 0.004)], 0.004, 0xb8456b, 'vessels', 'Capillary loop in a dermal papilla'));
  }
  // sweat gland: coil in hypodermis/deep dermis + duct to a surface pore
  const sx = -0.27;
  const coil: THREE.Vector3[] = [];
  for (let t = 0; t <= 1; t += 0.02) {
    const a = t * Math.PI * 6;
    coil.push(v3(sx + 0.05 * Math.cos(a), g.ret - 0.03 - 0.05 * Math.sin(a * 0.5) - t * 0.04, 0.0 + 0.04 * Math.sin(a)));
  }
  grp.add(tube(coil, 0.013, 0x8cc6e0, 'sweat', 'Eccrine sweat gland (coil)'));
  const duct: THREE.Vector3[] = [];
  const ductTop = g.top;
  for (let y = coil[0]!.y; y <= ductTop + 1e-6; y += 0.02) {
    const inEpi = y > dej(sx, 0);
    duct.push(v3(sx + (inEpi ? 0.02 * Math.cos(y * 70) : 0.006 * Math.sin(y * 12)), y, inEpi ? 0.02 * Math.sin(y * 70) : 0.0));
  }
  duct.push(v3(sx, ductTop + 0.002, 0));
  grp.add(tube(duct, 0.009, 0x8cc6e0, 'sweat', 'Sweat duct (spirals through the epidermis)'));

  // hair follicle (thin skin only)
  if (!thick) {
    const b = v3(0.27, -0.36, -0.01);
    const s = v3(0.13, g.top, -0.01);
    grp.add(tube([b, b.clone().lerp(s, 0.5), s], 0.034, 0xdcb08c, 'hair', 'Hair follicle'));
    grp.add(tube([b.clone().add(v3(0, 0.01, 0)), s, s.clone().add(v3(-0.1, 0.32, 0))], 0.011, 0x3a2618, 'hair', 'Hair shaft'));
    grp.add(ellipsoid(b, [0.05, 0.045, 0.045], 0xc98a6a, 'hair', 'Hair bulb'));
    for (let i = 0; i < 3; i++) grp.add(ellipsoid(v3(0.21 + i * 0.012, g.pap - 0.05 + i * 0.03, 0.035), [0.03, 0.026, 0.026], 0xf2dc8a, 'sebaceous', 'Sebaceous gland'));
    grp.add(tube([v3(0.235, -0.2, 0.0), v3(0.33, -0.08, 0.01), v3(0.4, dej(0.4, 0) - 0.01, 0.01)], 0.011, 0xc98b8b, 'arrector', 'Arrector pili (smooth muscle)'));
  }
  // nerves & receptors
  grp.add(tube([v3(-0.5, g.ret + 0.02, -0.01), v3(-0.1, g.ret + 0.03, 0.0), v3(0.5, g.ret + 0.02, -0.01)], 0.008, 0xe3b23c, 'nerve', 'Cutaneous nerve'));
  const mx = -0.4;
  grp.add(ellipsoid(v3(mx, dej(mx, 0) + 0.008, 0.008), [0.016, 0.006, 0.016], 0x7fd1b9, 'merkel', 'Merkel cell–nerve disc'));
  grp.add(tube([v3(mx, dej(mx, 0), 0.008), v3(mx + 0.02, g.ret + 0.03, 0.0)], 0.004, 0xe3b23c, 'nerve', 'Nerve fibre'));
  // Meissner in a papilla
  let px = -0.1;
  let best = -Infinity;
  for (let x = -0.2; x < 0.0; x += 0.002) if (dej(x, 0.0) > best) [best, px] = [dej(x, 0.0), x];
  grp.add(ellipsoid(v3(px, best - 0.03, 0.006), [0.012, 0.024, 0.012], 0xf6e3a6, 'meissner', 'Meissner corpuscle'));
  grp.add(tube([v3(px, best - 0.05, 0.006), v3(px + 0.02, g.ret + 0.03, 0.0)], 0.004, 0xe3b23c, 'nerve', 'Nerve fibre'));
  grp.add(ellipsoid(v3(0.04, (g.pap + g.ret) / 2, 0.012), [0.06, 0.016, 0.016], 0xf3dfb0, 'ruffini', 'Ruffini ending'));
  const pc = v3(0.02, g.ret - 0.2, 0.01);
  [0.07, 0.056, 0.042, 0.028].forEach((r, i) => grp.add(ellipsoid(pc, [r * 1.4, r, r], i === 0 ? 0xf5e8c8 : 0xe9d39a, 'pacinian', 'Pacinian corpuscle (lamellae)', i === 0 ? 0.55 : 0.4)));
  grp.add(ellipsoid(pc, [0.012, 0.008, 0.008], 0xe3b23c, 'pacinian', 'Pacinian corpuscle: central nerve ending'));
  grp.add(tube([pc, v3(0.1, g.hypo + 0.02, 0.0)], 0.005, 0xe3b23c, 'nerve', 'Nerve fibre'));
  return { grp, layers, g };
}

export const createSkinScene: SceneFactory = ({ scene }) => {
  const thin = buildVariant(false);
  const thick = buildVariant(true);
  scene.add(thin.grp, thick.grp);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2b9fd8, roughness: 0.1, transparent: true, opacity: 0.85 }), 40);
  const vapor = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshStandardMaterial({ color: 0xbfd9ea, transparent: true, opacity: 0.6 }), 60);
  const flakes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.004, 0.04), new THREE.MeshStandardMaterial({ color: 0xf0dfbd }), 12);
  for (const m of [drops, vapor, flakes]) {
    m.frustumCulled = false;
    scene.add(m);
  }
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const Sv = new THREE.Vector3();
  const Pv = new THREE.Vector3();

  const labelFor = (v: { layers: { id: string; mid: number }[] }) => v.layers;
  const labels: Label3D[] = [];
  const seen = new Set<string>();
  for (const [variant, isThick] of [
    [thin, false],
    [thick, true],
  ] as const) {
    for (const l of labelFor(variant)) {
      const id = l.id;
      const key = `${id}${isThick ? 'T' : ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      labels.push({ id, key, text: (l as { id: string; mid: number; mesh?: THREE.Mesh }).mesh?.name ?? id, pos: v3(-0.5, l.mid, Z1 + 0.002), show: (_t, o) => !!o.thick === isThick });
    }
  }
  const ex = (variant: typeof thin, id: string) => variant.grp.children.find((c) => c.userData.itemId === id);
  const extra: [string, string, boolean | null][] = [
    ['hair', 'Hair follicle', false],
    ['sebaceous', 'Sebaceous gland', false],
    ['arrector', 'Arrector pili', false],
    ['sweat', 'Sweat gland', null],
    ['meissner', 'Meissner', null],
    ['ruffini', 'Ruffini', null],
    ['pacinian', 'Pacinian', null],
    ['merkel', 'Merkel', null],
    ['vessels', 'Vessels', null],
  ];
  for (const [id, text, onlyThick] of extra) {
    const o = ex(thin, id) ?? ex(thick, id);
    if (!o) continue;
    const p = o.position.lengthSq() > 0 ? o.position.clone() : new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    labels.push({ id, text, pos: p.add(v3(0, 0.02, 0.05)), show: onlyThick === null ? undefined : (_t, op) => !!op.thick === onlyThick });
  }

  const allPick = [...thin.grp.children, ...thick.grp.children];
  const highlight = (variant: typeof thin, id: string | null, k: number) => {
    for (const l of variant.layers) {
      const m = l.mesh.material as THREE.MeshStandardMaterial;
      m.emissive.setHex(0xffd27a);
      m.emissiveIntensity = l.id === id ? k : 0;
    }
  };
  const stepLayer = (t: number): string | null =>
    t < 3 ? null : t < 6 ? 'corneum' : t < 9 ? 'granulosum' : t < 12 ? 'spinosum' : t < 15 ? 'reticular' : t < 17.5 ? 'hypo' : null;

  return {
    pickables: allPick,
    labels,
    cameraKeys: KEYS,
    home: { pos: KEYS[0]!.pos, target: KEYS[0]!.target },
    update(time, opts) {
      const isThick = !!opts.thick;
      thin.grp.visible = !isThick;
      thick.grp.visible = isThick;
      const v = isThick ? thick : thin;
      highlight(v, stepLayer(time), 0.25 + 0.15 * Math.sin(time * 5));
      if (isThick && time >= 6 && time < 9) {
        const luc = v.layers.find((l) => l.id === 'lucidum');
        if (luc) ((luc.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.35);
      }
      // sweat droplets & evaporation at the pore
      const pore = v3(-0.27, v.g.top + 0.004, 0);
      let nd = 0;
      let nv = 0;
      if (opts.sweat) {
        for (let i = 0; i < 8; i++) {
          const ph = frac(time / 4 + i / 8);
          const ang = seeded(i) * Math.PI * 2;
          const r = 0.03 + ph * 0.12;
          const life = ph < 0.6 ? 1 : 1 - (ph - 0.6) / 0.4;
          Pv.set(pore.x + Math.cos(ang) * r, pore.y + 0.006, pore.z + Math.sin(ang) * r * 0.6 - 0.12);
          Sv.setScalar(Math.max(0.05, life * (0.6 + 0.4 * Math.min(1, ph * 4))));
          M.compose(Pv, Q, Sv);
          drops.setMatrixAt(nd++, M);
          for (let k = 0; k < 3; k++) {
            const vph = frac(time / 2.2 + i / 8 + k / 3);
            if (ph < 0.55) continue;
            Pv.set(pore.x + Math.cos(ang) * r + Math.sin(vph * 6 + k) * 0.01, pore.y + 0.02 + vph * 0.25, pore.z + Math.sin(ang) * r * 0.6 - 0.12);
            Sv.setScalar(1 - vph);
            M.compose(Pv, Q, Sv);
            vapor.setMatrixAt(nv++, M);
          }
        }
      }
      drops.count = nd;
      vapor.count = nv;
      drops.instanceMatrix.needsUpdate = true;
      vapor.instanceMatrix.needsUpdate = true;
      // shedding corneocytes (desquamation)
      let nf = 0;
      for (let i = 0; i < 6; i++) {
        const ph = frac(time / 7 + i / 6);
        Pv.set(-0.4 + seeded(i + 7) * 0.8, v.g.top + 0.003 + ph * 0.12, -0.28 + seeded(i + 20) * 0.22);
        Q.setFromEuler(new THREE.Euler(ph * 1.2, i, ph * 0.8));
        Sv.setScalar(1 - ph * 0.5);
        M.compose(Pv, Q, Sv);
        flakes.setMatrixAt(nf++, M);
      }
      Q.identity();
      flakes.count = nf;
      flakes.instanceMatrix.needsUpdate = true;
    },
  };
};

export const SKIN3D_ITEMS = [
  { id: 'corneum', name: 'Stratum corneum', essential: true, what: 'Dead, flattened keratinized cells; shed continuously (flakes).' },
  { id: 'lucidum', name: 'Stratum lucidum', essential: true, what: 'Clear layer in THICK skin only (palms, soles).' },
  { id: 'granulosum', name: 'Stratum granulosum', essential: true, what: 'Cells flatten, gain granules and lose nuclei.' },
  { id: 'spinosum', name: 'Stratum spinosum', essential: true, what: 'Desmosome-linked keratinocytes; Langerhans cells.' },
  { id: 'basale', name: 'Stratum basale', essential: true, what: 'Single dividing layer on the wavy basement membrane; melanocytes and Merkel cells.' },
  { id: 'papillary', name: 'Papillary dermis', essential: true, what: 'Loose connective tissue in dermal papillae; capillary loops, Meissner corpuscles.' },
  { id: 'reticular', name: 'Reticular dermis', essential: true, what: 'Dense irregular connective tissue; follicles, glands, larger vessels, Ruffini endings.' },
  { id: 'hypo', name: 'Hypodermis', essential: true, what: 'Subcutaneous fat lobules; Pacinian corpuscles; sweat-gland coils.' },
  { id: 'hair', name: 'Hair follicle & shaft', what: 'Thin skin only.' },
  { id: 'sebaceous', name: 'Sebaceous gland', what: 'Oil gland opening into the follicle.' },
  { id: 'arrector', name: 'Arrector pili', what: 'Smooth muscle; raises the hair (goosebumps).' },
  { id: 'sweat', name: 'Eccrine sweat gland', essential: true, what: 'Coil in the deep dermis/hypodermis; duct spirals through the epidermis to a pore.' },
  { id: 'vessels', name: 'Blood vessels', what: 'Superficial & deep plexuses; capillary loops feed the avascular epidermis.' },
  { id: 'nerve', name: 'Nerves', what: 'Sensory fibres to the receptors.' },
  { id: 'merkel', name: 'Merkel cell', what: 'Sustained light pressure, edges, texture (basal epidermis).' },
  { id: 'meissner', name: 'Meissner corpuscle', what: 'Light touch (dermal papilla).' },
  { id: 'ruffini', name: 'Ruffini ending', what: 'Skin stretch (reticular dermis).' },
  { id: 'pacinian', name: 'Pacinian corpuscle', what: 'Deep pressure & vibration; layered lamellae around a nerve ending.' },
];
