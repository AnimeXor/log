/** Deterministic timelines: every scene state is a pure function of time t (seconds). */
export interface Stage { id: string; label: string; start: number; end: number; caption: string; simple?: string }

export function clamp(x: number, lo = 0, hi = 1): number {
  return Math.min(hi, Math.max(lo, x));
}
/** Progress of t through [a, b], clamped to 0..1. */
export function seg(t: number, a: number, b: number): number {
  if (b <= a) return t >= b ? 1 : 0;
  return clamp((t - a) / (b - a));
}
/** Smoothstep easing for UI-like transitions explicitly labeled as illustrative. */
export function ease(x: number): number {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
}
export function lerp(a: number, b: number, x: number): number {
  return a + (b - a) * x;
}
export function stageAt(stages: readonly Stage[], t: number): number {
  if (!stages.length) return -1;
  for (let i = stages.length - 1; i >= 0; i--) if (t >= stages[i].start) return i;
  return 0;
}
export function validateStages(stages: readonly Stage[], duration: number): string[] {
  const errs: string[] = [];
  stages.forEach((s, i) => {
    if (s.end < s.start) errs.push(`${s.id}: end before start`);
    if (i > 0 && s.start < stages[i - 1].start) errs.push(`${s.id}: out of order`);
    if (s.end > duration + 1e-9) errs.push(`${s.id}: ends after duration`);
  });
  if (stages.length && stages[0].start !== 0) errs.push('first stage must start at 0');
  return errs;
}
/** Advance time by a real elapsed delta, independent of frame rate; large gaps (tab in background) are clamped. */
export function advance(t: number, dtMs: number, speed: number, duration: number, loop: boolean): { t: number; ended: boolean } {
  const dt = Math.min(Math.max(dtMs, 0), 100) / 1000 * speed;
  let next = t + dt;
  if (next >= duration) {
    if (loop) next = next % duration;
    else return { t: duration, ended: true };
  }
  return { t: next, ended: false };
}
