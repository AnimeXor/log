import * as THREE from 'three';
import { loadAnatomy, centerline, sectionZ, PARTS_META } from '../src/three/anatomy';
import { convexHull, rayHits } from '../src/three/kidneySection';
import { cameraAt } from '../src/three/Stage3D';
import { createUrinaryScene, URINARY_STEPS } from '../src/three/scenes/urinary';
import { createRaasScene } from '../src/three/scenes/raas';
import { createAdhScene } from '../src/three/scenes/adh';
import { createSkinScene } from '../src/three/scenes/skin';
import { createAtlasScene } from '../src/three/scenes/atlas';

describe('embedded BodyParts3D anatomy', () => {
  const all = loadAnatomy();
  it('decodes every extracted mesh', () => {
    expect(all.size).toBe(PARTS_META.length);
    expect(all.size).toBeGreaterThan(150);
    for (const p of all.values()) {
      expect(p.positions.every(Number.isFinite)).toBe(true);
      expect(p.index.every((i) => i < p.meta.vertexCount)).toBe(true);
    }
  });
  it('keeps real anatomical relationships (coordinate frame: +X = patient left, +Z = anterior)', () => {
    const lk = all.get('FJ3145')!;
    const rk = all.get('FJ3147')!;
    expect(lk.meta.name).toBe('Left kidney');
    expect(lk.center.x).toBeGreaterThan(0);
    expect(rk.center.x).toBeLessThan(0);
    // right kidney sits lower than the left
    expect(rk.center.y).toBeLessThan(lk.center.y);
    // IVC is to the right of the aorta
    const ivc = [...all.values()].filter((p) => p.meta.group === 'ivc');
    const aorta = [...all.values()].filter((p) => p.meta.group === 'aorta');
    const mx = (ps: typeof ivc) => ps.reduce((s, p) => s + p.center.x, 0) / ps.length;
    expect(mx(ivc)).toBeLessThan(mx(aorta));
    // left renal vein crosses ANTERIOR to the aorta
    const lrvCross = all.get('FJ3477')!;
    const abdAorta = all.get('FJ1932')!;
    expect(lrvCross.center.z).toBeGreaterThan(abdAorta.center.z);
    // renal arteries arise at about L1
    const L1 = all.get('FJ3157')!.geometry.boundingBox!;
    const trunk = all.get('FJ3476')!.center;
    expect(trunk.y).toBeGreaterThan(L1.min.y - 0.01);
    expect(trunk.y).toBeLessThan(L1.max.y + 0.01);
  });
  it('centrelines run along the tube', () => {
    const aorta = [...all.values()].filter((p) => p.meta.group === 'aorta');
    const c = centerline(aorta, new THREE.Vector3(0, 1, 0), 20);
    expect(c.length).toBeGreaterThan(10);
    for (let i = 1; i < c.length; i++) expect(c[i]!.y).toBeGreaterThan(c[i - 1]!.y);
  });
  it('coronal section of the left kidney has a realistic outline', () => {
    const lk = all.get('FJ3145')!;
    const bb = lk.geometry.boundingBox!;
    const loop = sectionZ(lk, (bb.min.z + bb.max.z) / 2);
    expect(loop.length).toBeGreaterThan(40);
    let area = 0;
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i]!;
      const b = loop[(i + 1) % loop.length]!;
      area += a.x * b.y - b.x * a.y;
    }
    // ≈ 25–60 cm² for an adult kidney section
    expect(Math.abs(area / 2)).toBeGreaterThan(0.0025);
    expect(Math.abs(area / 2)).toBeLessThan(0.006);
    const hull = convexHull(loop);
    expect(hull.length).toBeGreaterThan(5);
  });
  it('ray/polygon helper finds both crossings of a square', () => {
    const sq = [new THREE.Vector2(0, 0), new THREE.Vector2(1, 0), new THREE.Vector2(1, 1), new THREE.Vector2(0, 1)];
    expect(rayHits(new THREE.Vector2(-1, 0.5), new THREE.Vector2(1, 0), sq).map((t) => +t.toFixed(3))).toEqual([1, 2]);
  });
});

describe('guided camera', () => {
  it('holds at the first key and glides to the next', () => {
    const keys = [
      { at: 0, pos: [0, 0, 1] as [number, number, number], target: [0, 0, 0] as [number, number, number] },
      { at: 5, pos: [1, 0, 1] as [number, number, number], target: [0, 0, 0] as [number, number, number] },
    ];
    expect(cameraAt(keys, 2).pos.x).toBe(0);
    expect(cameraAt(keys, 5).pos.x).toBe(0);
    expect(cameraAt(keys, 6).pos.x).toBeCloseTo(0.5);
    expect(cameraAt(keys, 9).pos.x).toBeCloseTo(1);
  });
});

describe('3-D scenes build and animate deterministically', () => {
  const factories = { urinary: createUrinaryScene, raas: createRaasScene, adh: createAdhScene, skin: createSkinScene, atlas: createAtlasScene };
  for (const [name, f] of Object.entries(factories)) {
    it(name, () => {
      const scene = new THREE.Scene();
      const rt = f({ scene });
      expect(rt.pickables.length).toBeGreaterThan(3);
      for (const l of rt.labels) expect([l.pos.x, l.pos.y, l.pos.z].every(Number.isFinite)).toBe(true);
      const snapshot = () => {
        const out: number[] = [];
        scene.traverse((o) => {
          if ((o as THREE.InstancedMesh).isInstancedMesh) out.push((o as THREE.InstancedMesh).count);
        });
        return out.join(',');
      };
      for (const t of [0, 5, 12, 20, 29, 33]) rt.update(t, { skin: true, bones: true, drug: 'none', sweat: true });
      rt.update(20, { skin: true, bones: true, drug: 'none', sweat: true });
      const a = snapshot();
      rt.update(3, { skin: true, bones: true, drug: 'none', sweat: true });
      rt.update(20, { skin: true, bones: true, drug: 'none', sweat: true });
      expect(snapshot()).toBe(a); // scrubbing back and forth gives the same state
    });
  }
  it('urinary steps are in order', () => {
    for (let i = 1; i < URINARY_STEPS.length; i++) expect(URINARY_STEPS[i]!.at).toBeGreaterThan(URINARY_STEPS[i - 1]!.at);
  });
});
