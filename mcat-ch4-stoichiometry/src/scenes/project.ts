import MOLS from '../data/molecules3d.json';

interface Atom3 {
  el: string;
  x: number;
  y: number;
  z: number;
  charge?: number;
  label?: string | null;
}
interface Mol3 {
  name: string;
  atoms: Atom3[];
  bonds: number[][];
}

const DB = MOLS as unknown as Record<string, Mol3>;

export interface P2 {
  i: number;
  el: string;
  x: number;
  y: number;
  z: number;
  label?: string;
}

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * Orthographic projection of a molecule from molecules3d.json (RDKit coordinates, Å).
 * The view looks down the normal of the atoms whose labels start with `ringPrefix` entries,
 * then tilts by `tilt` degrees about the screen x-axis and spins by `spin` degrees.
 * Returns screen coordinates in Å (multiply by a scale); y grows downward.
 */
export function projectMolecule(key: string, ringLabels: string[], tilt = 0, spin = 0): { atoms: P2[]; bonds: [number, number, number][] } {
  const m = DB[key];
  if (!m) throw new Error(`unknown molecule ${key}`);
  const pts: V[] = m.atoms.map((a) => [a.x, a.y, a.z]);
  const ring = m.atoms.map((a, i) => ({ a, i })).filter(({ a }) => a.label && ringLabels.some((r) => a.label!.startsWith(r)));
  const rp = ring.map(({ i }) => pts[i]!);
  const c: V = rp.length ? [rp.reduce((s, p) => s + p[0], 0) / rp.length, rp.reduce((s, p) => s + p[1], 0) / rp.length, rp.reduce((s, p) => s + p[2], 0) / rp.length] : [0, 0, 0];
  // Newell normal of the ring polygon (in label order)
  let n: V = [0, 0, 0];
  for (let k = 0; k < rp.length; k++) {
    const p = rp[k]!;
    const q = rp[(k + 1) % rp.length]!;
    n = [n[0] + (p[1] - q[1]) * (p[2] + q[2]), n[1] + (p[2] - q[2]) * (p[0] + q[0]), n[2] + (p[0] - q[0]) * (p[1] + q[1])];
  }
  n = norm(Math.hypot(...n) > 1e-6 ? n : [0, 0, 1]);
  const first = rp[0] ? sub(rp[0], c) : ([1, 0, 0] as V);
  const u = norm(sub(first, [n[0] * dot(first, n), n[1] * dot(first, n), n[2] * dot(first, n)]));
  const v = cross(n, u);
  const ts = (tilt * Math.PI) / 180;
  const ss = (spin * Math.PI) / 180;
  const atoms: P2[] = m.atoms.map((a, i) => {
    const d = sub(pts[i]!, c);
    let X = dot(d, u);
    let Y = dot(d, v);
    const Z = dot(d, n);
    const X2 = X * Math.cos(ss) - Y * Math.sin(ss);
    const Y2 = X * Math.sin(ss) + Y * Math.cos(ss);
    X = X2;
    Y = Y2 * Math.cos(ts) - Z * Math.sin(ts);
    const Z2 = Y2 * Math.sin(ts) + Z * Math.cos(ts);
    return { i, el: a.el, x: X, y: -Y, z: Z2, label: a.label ?? undefined };
  });
  const bonds = m.bonds.map((b) => [b[0]!, b[1]!, b[2] ?? 1] as [number, number, number]);
  return { atoms, bonds };
}
