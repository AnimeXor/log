/**
 * Lecture's classroom convention (Part 2, 38:50–40:30): ΔEN = larger − smaller.
 *   ΔEN < 0.5 → nonpolar covalent; 0.5 ≤ ΔEN < 1.7 → polar covalent; ΔEN ≥ 1.7 → ionic.
 * The lecture leaves exactly 0.5 unspecified; this app places 0.5 in the polar range and says so.
 * These cutoffs are approximate conventions on a continuum (A11). HF (ΔEN ≈ 1.78) is covalent.
 */
export type BondClass = 'nonpolar covalent' | 'polar covalent' | 'ionic (by the 1.7 convention)';
export const NONPOLAR_CUTOFF = 0.5;
export const IONIC_CUTOFF = 1.7;

export function deltaEN(a: number, b: number): number {
  return Math.round(Math.abs(a - b) * 100) / 100;
}
export function classifyBond(dEN: number): BondClass {
  if (!(dEN >= 0)) throw new Error('ΔEN must be ≥ 0');
  if (dEN < NONPOLAR_CUTOFF) return 'nonpolar covalent';
  if (dEN < IONIC_CUTOFF) return 'polar covalent';
  return 'ionic (by the 1.7 convention)';
}
/** Known exceptions where the numeric cutoff misleads; shown as a warning in the bond lab. */
export const CUTOFF_EXCEPTIONS: Record<string, string> = {
  'F-H': 'HF has ΔEN ≈ 1.8–1.9 yet is a polar covalent molecule (A11). The cutoff is a rule of thumb, not a law.',
  'H-F': 'HF has ΔEN ≈ 1.8–1.9 yet is a polar covalent molecule (A11). The cutoff is a rule of thumb, not a law.',
};
