import * as THREE from 'three';
import type { Part } from './anatomy';
import { Path3 } from './anatomy';
import { stream } from '../lib/geometry';

export interface PartStyle {
  color: number;
  opacity?: number;
  itemId?: string;
  roughness?: number;
  /** Ghosts are never pickable and don't write depth. */
  ghost?: boolean;
  side?: THREE.Side;
}

export const COL = {
  kidney: 0xa94f45,
  adrenal: 0xd9a24a,
  ureter: 0xe2c06f,
  bladder: 0xe0a493,
  urine: 0xf0cf4a,
  urethra: 0xd99a8a,
  prostate: 0xb98270,
  artery: 0xc8303d,
  vein: 0x3558b8,
  bone: 0xe8dfca,
  muscle: 0xa8463f,
  skin: 0xe9c3a8,
  liver: 0x8f3b2c,
  heart: 0xb8434c,
  bronchi: 0xd9a3a8,
  brain: 0xe6cdd6,
  brainstem: 0xd8b7c4,
  hypothalamus: 0xc2508a,
  pituitary: 0x8d63c9,
  smooth: 0xc98b8b,
  skeletal: 0x9e3a35,
} as const;

export function addPart(group: THREE.Group, part: Part, style: PartStyle): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color: style.color,
    roughness: style.roughness ?? 0.62,
    metalness: 0,
    transparent: (style.opacity ?? 1) < 1,
    opacity: style.opacity ?? 1,
    depthWrite: !style.ghost && (style.opacity ?? 1) >= 0.7,
    side: style.side ?? THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(part.geometry, mat);
  mesh.name = part.meta.name;
  mesh.userData.partName = `${part.meta.name} (BodyParts3D ${part.meta.id})`;
  if (style.itemId && !style.ghost) mesh.userData.itemId = style.itemId;
  if (style.ghost) mesh.renderOrder = 10;
  group.add(mesh);
  return mesh;
}

/** A deterministic, scrubbable particle stream drawn as instanced spheres. */
export class Flow {
  readonly mesh: THREE.InstancedMesh;
  private path: Path3;
  private m = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  constructor(
    parent: THREE.Object3D,
    points: THREE.Vector3[],
    color: number,
    private opt: { t0: number; speed: number; gap: number; radius: number; fadeIn?: number; fadeOut?: number; max?: number; shape?: 'sphere' | 'octa' | 'box' },
  ) {
    this.path = new Path3(points);
    const geo =
      opt.shape === 'octa' ? new THREE.OctahedronGeometry(opt.radius * 1.3) : opt.shape === 'box' ? new THREE.BoxGeometry(opt.radius * 1.6, opt.radius * 1.6, opt.radius * 1.6) : new THREE.SphereGeometry(opt.radius, 10, 8);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0.25 });
    this.mesh = new THREE.InstancedMesh(geo, mat, opt.max ?? 160);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    parent.add(this.mesh);
  }
  get length() {
    return this.path.length;
  }
  setColor(hex: number) {
    const m = this.mesh.material as THREE.MeshStandardMaterial;
    m.color.setHex(hex);
    m.emissive.setHex(hex);
  }
  update(time: number, visible = true, skip?: (p: THREE.Vector3) => boolean) {
    let n = 0;
    if (visible) {
      for (const { f } of stream(time, this.opt.t0, this.path.length, this.opt.speed, this.opt.gap)) {
        this.path.at(f, this.v);
        if (skip?.(this.v)) continue;
        let sc = 1;
        if (this.opt.fadeIn && f < this.opt.fadeIn) sc = f / this.opt.fadeIn;
        if (this.opt.fadeOut && f > 1 - this.opt.fadeOut) sc = (1 - f) / this.opt.fadeOut;
        this.s.setScalar(Math.max(0.001, sc));
        this.m.compose(this.v, this.q, this.s);
        this.mesh.setMatrixAt(n++, this.m);
        if (n >= (this.opt.max ?? 160)) break;
      }
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Torus ring placed at `at`, oriented around the tangent `axis` (used for schematic sphincters). */
export function ring(parent: THREE.Object3D, at: THREE.Vector3, axis: THREE.Vector3, radius: number, tube: number, color: number, itemId: string): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 40), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  mesh.position.copy(at);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis.clone().normalize());
  mesh.userData.itemId = itemId;
  parent.add(mesh);
  return mesh;
}

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Centre of several parts (mean of their centres weighted by vertex count). */
export function centerOf(parts: { center: THREE.Vector3; meta: { vertexCount: number } }[]): THREE.Vector3 {
  const c = new THREE.Vector3();
  let n = 0;
  for (const p of parts) {
    c.addScaledVector(p.center, p.meta.vertexCount);
    n += p.meta.vertexCount;
  }
  return n ? c.divideScalar(n) : c;
}
