/**
 * Electron configurations.
 * - Neutral ground states come from the element dataset (includes exceptions such as Cr and Cu).
 * - Cations: remove electrons from the subshell with the highest n first; ties broken by highest l
 *   (so first-row transition metals lose 4s before 3d — A13).
 * - Anions: add electrons in Aufbau (n + l, then n) order.
 */
export const L_LETTERS = ['s', 'p', 'd', 'f'] as const;
export type LLetter = (typeof L_LETTERS)[number];
export interface Subshell { n: number; l: number; count: number }

export const CAPACITY = (l: number): number => 2 * (2 * l + 1);
export const ORBITALS_IN_SUBSHELL = (l: number): number => 2 * l + 1;

/** Aufbau / Madelung (n + l) order, the order used by the lecture's filling mnemonic. */
export const AUFBAU: ReadonlyArray<{ n: number; l: number }> = (() => {
  const list: { n: number; l: number }[] = [];
  for (let n = 1; n <= 7; n++) for (let l = 0; l < Math.min(n, 4); l++) list.push({ n, l });
  list.sort((a, b) => a.n + a.l - (b.n + b.l) || a.n - b.n);
  return list;
})();

export function label(s: { n: number; l: number }): string {
  return `${s.n}${L_LETTERS[s.l] ?? '?'}`;
}

export function parseConfig(config: string): Subshell[] {
  const out: Subshell[] = [];
  for (const tok of config.trim().split(/\s+/)) {
    const m = tok.match(/^(\d)([spdf])(\d+)$/);
    if (!m) continue;
    out.push({ n: Number(m[1]), l: L_LETTERS.indexOf(m[2] as LLetter), count: Number(m[3]) });
  }
  return out;
}

export function electronCount(c: readonly Subshell[]): number {
  return c.reduce((s, x) => s + x.count, 0);
}

/** Sort for display in energy-ordered (Aufbau) sequence. */
export function sortAufbau(c: readonly Subshell[]): Subshell[] {
  const key = (s: Subshell) => AUFBAU.findIndex((a) => a.n === s.n && a.l === s.l);
  return [...c].sort((a, b) => key(a) - key(b));
}
/** Sort by shell (n, then l) — the order chemists use when writing ions such as Fe2+ = [Ar] 3d6. */
export function sortByShell(c: readonly Subshell[]): Subshell[] {
  return [...c].sort((a, b) => a.n - b.n || a.l - b.l);
}

export function ionConfig(neutral: readonly Subshell[], charge: number): Subshell[] {
  const c = neutral.map((s) => ({ ...s }));
  if (!Number.isInteger(charge)) throw new Error('charge must be an integer');
  if (charge > 0) {
    let remove = charge;
    while (remove > 0) {
      const occupied = c.filter((s) => s.count > 0);
      if (!occupied.length) throw new Error('cannot remove more electrons than exist');
      occupied.sort((a, b) => b.n - a.n || b.l - a.l);
      occupied[0].count -= 1;
      remove -= 1;
    }
  } else if (charge < 0) {
    let add = -charge;
    for (const slot of AUFBAU) {
      if (add <= 0) break;
      let s = c.find((x) => x.n === slot.n && x.l === slot.l);
      if (!s) { s = { n: slot.n, l: slot.l, count: 0 }; c.push(s); }
      const room = CAPACITY(slot.l) - s.count;
      const put = Math.min(room, add);
      s.count += put; add -= put;
    }
  }
  return c.filter((s) => s.count > 0);
}

export function formatConfig(c: readonly Subshell[], order: 'aufbau' | 'shell' = 'aufbau'): string {
  const sorted = order === 'aufbau' ? sortAufbau(c) : sortByShell(c);
  return sorted.map((s) => `${label(s)}${toSup(s.count)}`).join(' ');
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
export function toSup(n: number | string): string {
  return String(n).split('').map((ch) => SUP[ch] ?? ch).join('');
}
export function chargeLabel(charge: number): string {
  if (charge === 0) return '';
  const mag = Math.abs(charge) === 1 ? '' : String(Math.abs(charge));
  return toSup(mag + (charge > 0 ? '+' : '-'));
}

/** Electrons per principal shell n (Bohr-style bookkeeping). */
export function shellCounts(c: readonly Subshell[]): number[] {
  const max = c.reduce((m, s) => Math.max(m, s.n), 0);
  const arr = new Array<number>(max).fill(0);
  for (const s of c) arr[s.n - 1] += s.count;
  return arr;
}

export function sameConfig(a: readonly Subshell[], b: readonly Subshell[]): boolean {
  const norm = (c: readonly Subshell[]) => formatConfig(c.filter((s) => s.count > 0), 'shell');
  return norm(a) === norm(b);
}

/** Orbital box filling for one subshell following Hund's rule: singly fill with parallel spin (+½) first. */
export function hundBoxes(l: number, count: number): Array<{ up: boolean; down: boolean }> {
  const k = ORBITALS_IN_SUBSHELL(l);
  if (count < 0 || count > 2 * k) throw new Error('invalid count');
  return Array.from({ length: k }, (_, i) => ({ up: count > i, down: count > k + i }));
}

/** Allowed quantum-number sets for a subshell. */
export function allowedMl(l: number): number[] {
  return Array.from({ length: 2 * l + 1 }, (_, i) => i - l);
}
export function isValidQuantumSet(n: number, l: number, ml: number, ms: number): boolean {
  return Number.isInteger(n) && n >= 1 && Number.isInteger(l) && l >= 0 && l <= n - 1
    && Number.isInteger(ml) && Math.abs(ml) <= l && (ms === 0.5 || ms === -0.5);
}

/** Ground state vs excited: an arrangement is excited if it has the same electron count but differs from the ground state. */
export function isExcited(ground: readonly Subshell[], shown: readonly Subshell[]): boolean {
  return electronCount(ground) === electronCount(shown) && !sameConfig(ground, shown);
}
