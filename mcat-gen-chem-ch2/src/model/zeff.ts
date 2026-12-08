import type { Subshell } from './config';

/**
 * Lecture shortcut (Part 1, 22:00–31:30; Part 2, 09:50–10:20):
 *   Zeff ≈ Z − (number of electrons in shells inside the electron's shell).
 * Crude bookkeeping: it ignores screening by same-shell electrons and orbital penetration (A3).
 */
export function zeffShortcut(z: number, shellCounts: readonly number[], n: number): number {
  if (n < 1 || n > shellCounts.length) throw new Error('shell not occupied');
  const inner = shellCounts.slice(0, n - 1).reduce((a, b) => a + b, 0);
  return z - inner;
}

/** Slater's rules group order. */
const GROUPS: ReadonlyArray<{ key: string; n: number; ls: number[] }> = [
  { key: '1s', n: 1, ls: [0] }, { key: '2sp', n: 2, ls: [0, 1] }, { key: '3sp', n: 3, ls: [0, 1] },
  { key: '3d', n: 3, ls: [2] }, { key: '4sp', n: 4, ls: [0, 1] }, { key: '4d', n: 4, ls: [2] },
  { key: '4f', n: 4, ls: [3] }, { key: '5sp', n: 5, ls: [0, 1] }, { key: '5d', n: 5, ls: [2] },
  { key: '5f', n: 5, ls: [3] }, { key: '6sp', n: 6, ls: [0, 1] }, { key: '6d', n: 6, ls: [2] }, { key: '7sp', n: 7, ls: [0, 1] },
];
const groupIndex = (n: number, l: number) => GROUPS.findIndex((g) => g.n === n && g.ls.includes(l));

/**
 * Slater's rules (J. C. Slater, Phys. Rev. 36, 57, 1930) — an empirical improvement on the shortcut.
 * Returns the shielding constant S and Zeff = Z − S for one electron in subshell (n, l).
 */
export function slater(z: number, config: readonly Subshell[], n: number, l: number): { s: number; zeff: number } {
  const gi = groupIndex(n, l);
  if (gi < 0) throw new Error('unsupported subshell');
  const counts = new Array<number>(GROUPS.length).fill(0);
  for (const sub of config) {
    const g = groupIndex(sub.n, sub.l);
    if (g >= 0) counts[g] += sub.count;
  }
  if (counts[gi] < 1) throw new Error('subshell not occupied');
  let s = 0;
  const same = counts[gi] - 1;
  s += same * (n === 1 ? 0.3 : 0.35);
  const isSP = l <= 1;
  for (let g = 0; g < gi; g++) {
    const c = counts[g];
    if (!c) continue;
    if (!isSP) { s += c * 1.0; continue; }
    const gn = GROUPS[g].n;
    if (gn === n) s += c * 1.0; // e.g. none for s,p; kept for completeness
    else if (gn === n - 1) s += c * 0.85;
    else s += c * 1.0;
  }
  // electrons in groups to the right never shield (Slater)
  return { s: round(s, 4), zeff: round(z - s, 4) };
}

function round(x: number, d: number) {
  const f = 10 ** d;
  return Math.round(x * f) / f;
}
