// Loads the embedded BodyParts3D 4.0 meshes (via Human Atlas; CC BY 4.0) and offers geometric helpers.
// Coordinates are the atlas's: metres, +Y up, +X = patient's LEFT, +Z = ANTERIOR.
import * as THREE from 'three';
import b64 from './data/anatomy.bin.b64.txt?raw';
import meta from './data/anatomy-meta.json';

export interface PartMeta {
  id: string;
  name: string;
  fma: string;
  group: string;
  vertexCount: number;
  indexCount: number;
  min: [number, number, number];
  max: [number, number, number];
  pos: number;
  nor: number;
  idx: number;
}

export interface Part {
  meta: PartMeta;
  geometry: THREE.BufferGeometry;
  center: THREE.Vector3;
  /** Dequantized positions (shared with the geometry). */
  positions: Float32Array;
  index: Uint16Array;
}

export const PARTS_META = (meta as unknown as { parts: PartMeta[] }).parts;

let cache: Map<string, Part> | null = null;

function decodeBase64(s: string): ArrayBuffer {
  const bin = atob(s.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

/** Decodes all meshes once (≈ 2.8 MB). */
export function loadAnatomy(): Map<string, Part> {
  if (cache) return cache;
  const buf = decodeBase64(b64);
  const map = new Map<string, Part>();
  for (const m of PARTS_META) {
    const q = new Uint16Array(buf, m.pos, m.vertexCount * 3);
    const positions = new Float32Array(m.vertexCount * 3);
    for (let v = 0; v < m.vertexCount; v++)
      for (let k = 0; k < 3; k++) positions[v * 3 + k] = m.min[k]! + (q[v * 3 + k]! / 65535) * (m.max[k]! - m.min[k]!);
    const normals = new Int8Array(buf, m.nor, m.vertexCount * 3);
    const index = new Uint16Array(buf, m.idx, m.indexCount);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const center = new THREE.Vector3();
    for (let v = 0; v < m.vertexCount; v++) center.add(new THREE.Vector3(positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!));
    center.divideScalar(Math.max(1, m.vertexCount));
    map.set(m.id, { meta: m, geometry: g, center, positions, index });
  }
  cache = map;
  return map;
}

export function partsWhere(test: (m: PartMeta) => boolean): Part[] {
  return [...loadAnatomy().values()].filter((p) => test(p.meta));
}
export function partByName(name: string): Part | undefined {
  return [...loadAnatomy().values()].find((p) => p.meta.name === name);
}

/**
 * Approximate centreline of a tube-like mesh: slice the vertices along `axis`, take each slice's centroid,
 * then smooth. Returned points run from low to high projection on `axis`.
 */
export function centerline(parts: Part[], axis: THREE.Vector3, bins = 24, smooth = 2): THREE.Vector3[] {
  const a = axis.clone().normalize();
  const pts: { t: number; p: THREE.Vector3 }[] = [];
  let lo = Infinity;
  let hi = -Infinity;
  for (const part of parts) {
    const P = part.positions;
    for (let i = 0; i < P.length; i += 3) {
      const p = new THREE.Vector3(P[i], P[i + 1], P[i + 2]);
      const t = p.dot(a);
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
      pts.push({ t, p });
    }
  }
  const sums = Array.from({ length: bins }, () => ({ s: new THREE.Vector3(), n: 0 }));
  for (const { t, p } of pts) {
    const b = Math.min(bins - 1, Math.floor(((t - lo) / (hi - lo || 1)) * bins));
    sums[b]!.s.add(p);
    sums[b]!.n++;
  }
  const raw = sums.filter((s) => s.n > 0).map((s) => s.s.divideScalar(s.n));
  // moving-average smoothing (keep endpoints)
  return raw.map((p, i) => {
    if (i === 0 || i === raw.length - 1) return p;
    const acc = new THREE.Vector3();
    let n = 0;
    for (let k = Math.max(0, i - smooth); k <= Math.min(raw.length - 1, i + smooth); k++) {
      acc.add(raw[k]!);
      n++;
    }
    return acc.divideScalar(n);
  });
}

/** Arc-length sampler over a smooth 3-D curve through `points`. */
export class Path3 {
  private pts: THREE.Vector3[];
  private cum: number[];
  readonly length: number;
  constructor(points: THREE.Vector3[], samples = 240) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    this.pts = points.length > 1 ? curve.getSpacedPoints(samples) : points.slice();
    this.cum = [0];
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1]! + this.pts[i]!.distanceTo(this.pts[i - 1]!));
    this.length = this.cum[this.cum.length - 1] ?? 0;
  }
  at(f: number, out = new THREE.Vector3()): THREE.Vector3 {
    const n = this.pts.length;
    if (n === 0) return out.set(0, 0, 0);
    const t = Math.min(Math.max(f, 0), 1) * (n - 1);
    const i = Math.floor(t);
    const k = t - i;
    const a = this.pts[i]!;
    const b = this.pts[Math.min(n - 1, i + 1)]!;
    return out.copy(a).lerp(b, k);
  }
}

/** Intersect a mesh with the plane z = z0; returns the largest closed outline (x, y pairs). */
export function sectionZ(part: Part, z0: number): THREE.Vector2[] {
  const P = part.positions;
  const I = part.index;
  const segs: [THREE.Vector2, THREE.Vector2][] = [];
  const v = (i: number) => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  for (let t = 0; t < I.length; t += 3) {
    const a = v(I[t]!);
    const b = v(I[t + 1]!);
    const c = v(I[t + 2]!);
    const hits: THREE.Vector2[] = [];
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const dp = p.z - z0;
      const dq = q.z - z0;
      if ((dp < 0 && dq >= 0) || (dp >= 0 && dq < 0)) {
        const k = dp / (dp - dq);
        hits.push(new THREE.Vector2(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k));
      }
    }
    if (hits.length === 2) segs.push([hits[0]!, hits[1]!]);
  }
  if (!segs.length) return [];
  // chain segments into loops by nearest endpoints
  const key = (p: THREE.Vector2) => `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)}`;
  const adj = new Map<string, { p: THREE.Vector2; next: string[] }>();
  for (const [p, q] of segs) {
    const kp = key(p);
    const kq = key(q);
    if (kp === kq) continue;
    if (!adj.has(kp)) adj.set(kp, { p, next: [] });
    if (!adj.has(kq)) adj.set(kq, { p: q, next: [] });
    adj.get(kp)!.next.push(kq);
    adj.get(kq)!.next.push(kp);
  }
  const seen = new Set<string>();
  let best: THREE.Vector2[] = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop: THREE.Vector2[] = [];
    let cur: string | undefined = start;
    let prev = '';
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      const node: { p: THREE.Vector2; next: string[] } = adj.get(cur)!;
      loop.push(node.p);
      const nxt: string | undefined = node.next.find((n) => n !== prev && !seen.has(n));
      prev = cur;
      cur = nxt;
    }
    if (loop.length > best.length) best = loop;
  }
  return best;
}
