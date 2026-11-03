// Pure geometry helpers used by every animated diagram.
// A path is defined once (as control points) and yields BOTH the SVG `d` string that is drawn
// and an arc-length sampler, so animated particles always ride exactly on the drawn vessel/tubule.

export type Pt = readonly [number, number];

export interface Sample {
  x: number;
  y: number;
  /** Tangent angle in degrees. */
  angle: number;
}

export interface PathSampler {
  d: string;
  length: number;
  /** Position at fraction f (0..1) of total arc length. Values outside are clamped. */
  at(f: number): Sample;
}

interface Bez {
  p0: Pt;
  c1: Pt;
  c2: Pt;
  p1: Pt;
}

function bezPoint(b: Bez, t: number): [number, number] {
  const u = 1 - t;
  const a = u * u * u;
  const c = 3 * u * u * t;
  const e = 3 * u * t * t;
  const g = t * t * t;
  return [
    a * b.p0[0] + c * b.c1[0] + e * b.c2[0] + g * b.p1[0],
    a * b.p0[1] + c * b.c1[1] + e * b.c2[1] + g * b.p1[1],
  ];
}

const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

function buildSampler(dense: [number, number][], d: string): PathSampler {
  const cum: number[] = [0];
  for (let i = 1; i < dense.length; i++) {
    const a = dense[i - 1]!;
    const b = dense[i]!;
    cum.push(cum[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[cum.length - 1] ?? 0;
  return {
    d,
    length,
    at(f: number): Sample {
      if (dense.length === 0) return { x: 0, y: 0, angle: 0 };
      if (dense.length === 1 || length === 0) return { x: dense[0]![0], y: dense[0]![1], angle: 0 };
      const target = Math.min(Math.max(f, 0), 1) * length;
      // binary search
      let lo = 0;
      let hi = cum.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid]! < target) lo = mid;
        else hi = mid;
      }
      const a = dense[lo]!;
      const b = dense[hi]!;
      const seg = cum[hi]! - cum[lo]! || 1;
      const k = (target - cum[lo]!) / seg;
      return {
        x: a[0] + (b[0] - a[0]) * k,
        y: a[1] + (b[1] - a[1]) * k,
        angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      };
    },
  };
}

/** Smooth Catmull-Rom spline through all points (open curve). */
export function spline(points: readonly Pt[], tension = 1): PathSampler {
  if (points.length < 2) return buildSampler(points.map((p) => [p[0], p[1]]), '');
  const beziers: Bez[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    beziers.push({ p0: p1, c1, c2, p1: p2 });
  }
  let d = `M${fmt(points[0]![0])} ${fmt(points[0]![1])}`;
  const dense: [number, number][] = [[points[0]![0], points[0]![1]]];
  for (const b of beziers) {
    d += ` C${fmt(b.c1[0])} ${fmt(b.c1[1])} ${fmt(b.c2[0])} ${fmt(b.c2[1])} ${fmt(b.p1[0])} ${fmt(b.p1[1])}`;
    for (let s = 1; s <= 24; s++) dense.push(bezPoint(b, s / 24));
  }
  return buildSampler(dense, d);
}

/** Straight-segment polyline. */
export function polyline(points: readonly Pt[]): PathSampler {
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${fmt(p[0])} ${fmt(p[1])}`).join(' ');
  return buildSampler(points.map((p) => [p[0], p[1]]), d);
}

/** Linear interpolation and friends. */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** Maps v from [a,b] onto [0,1], clamped. */
export const progress = (v: number, a: number, b: number) => (b === a ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a)));
/** Smooth ease in/out (cubic). */
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Deterministic pseudo-random in [0,1) from an integer seed (no Math.random → scrubbing is reproducible). */
export function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
/** Fractional part, always positive. */
export const frac = (v: number) => v - Math.floor(v);

/** Interpolate between two equal-length point lists (used for shape morphs). */
export function morph(a: readonly Pt[], b: readonly Pt[], t: number): Pt[] {
  const n = Math.min(a.length, b.length);
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) out.push([lerp(a[i]![0], b[i]![0], t), lerp(a[i]![1], b[i]![1], t)]);
  return out;
}

/** Closed smooth outline through the points (returns only the SVG path string). */
export function closedSpline(points: readonly Pt[], tension = 1): string {
  const n = points.length;
  if (n < 3) return '';
  let d = `M${fmt(points[0]![0])} ${fmt(points[0]![1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n]!;
    const p1 = points[i]!;
    const p2 = points[(i + 1) % n]!;
    const p3 = points[(i + 2) % n]!;
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C${fmt(c1[0])} ${fmt(c1[1])} ${fmt(c2[0])} ${fmt(c2[1])} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return d + 'Z';
}

/**
 * Kidney (bean) outline. `medial` = +1 if the hilum faces +x, -1 if it faces -x.
 * Returns ordered points (clockwise from the superior pole) for closedSpline().
 */
export function beanPoints(cx: number, cy: number, w: number, h: number, medial: 1 | -1): Pt[] {
  const hw = w / 2;
  const hh = h / 2;
  const m = medial;
  // Lateral side is the convex border; medial side is indented at the hilum.
  const raw: Array<[number, number]> = [
    [0.05, -1],
    [-0.55, -0.88],
    [-0.92, -0.5],
    [-1, 0],
    [-0.92, 0.5],
    [-0.55, 0.88],
    [0.05, 1],
    [0.62, 0.82],
    [0.82, 0.45],
    [0.42, 0.2],
    [0.36, 0],
    [0.42, -0.2],
    [0.82, -0.45],
    [0.62, -0.82],
  ];
  return raw.map(([x, y]) => [cx + x * hw * m, cy + y * hh] as Pt);
}

/**
 * A deterministic particle stream along a path: particle k is emitted at t0 + k·gap and travels at
 * `speed` (path-units/s). Returns the particles currently on the path with their fraction f ∈ [0,1].
 * Fully reversible: the same `time` always yields the same particles.
 */
export function stream(time: number, t0: number, length: number, speed: number, gap: number, maxCount = Infinity): { k: number; f: number }[] {
  const out: { k: number; f: number }[] = [];
  if (time < t0 || length <= 0 || speed <= 0) return out;
  const travel = length / speed;
  const kMax = Math.min(Math.floor((time - t0) / gap), maxCount - 1);
  const kMin = Math.max(0, Math.ceil((time - t0 - travel) / gap));
  for (let k = kMin; k <= kMax; k++) {
    const f = (time - t0 - k * gap) / travel;
    if (f >= 0 && f <= 1) out.push({ k, f });
  }
  return out;
}

/**
 * Steady-state version for looping background flow: N evenly spaced particles cycling along a path.
 */
export function cycle(time: number, n: number, period: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(frac(time / period + i / n));
  return out;
}
