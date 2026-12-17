import { ELEMENTS } from './elements';

/**
 * Formal charge bookkeeping, exactly as the lecture's accuracy note states:
 *   formal charge = neutral valence electrons − (bond lines + nonbonding electron dots)
 * A double bond counts as two lines; each lone pair contributes two dots.
 */
export function formalCharge(element: string, bondLines: number, nonbondingElectrons: number): number {
  const info = ELEMENTS[element];
  if (!info) throw new Error(`Unknown element ${element}`);
  return info.valence - (bondLines + nonbondingElectrons);
}

export interface LewisAtom {
  id: string;
  el: string;
  x: number;
  y: number;
  /** number of lone pairs on this atom */
  lonePairs: number;
  /** where to draw lone pairs, in degrees (0 = right, 90 = down in SVG coordinates) */
  lpAngles?: number[];
}

export interface LewisBond {
  a: string;
  b: string;
  order: 1 | 2 | 3;
}

export interface LewisStructure {
  id: string;
  title: string;
  formula: string;
  netCharge: number;
  atoms: LewisAtom[];
  bonds: LewisBond[];
  note?: string;
}

export function bondLinesFor(s: LewisStructure, atomId: string): number {
  return s.bonds.reduce((n, b) => n + (b.a === atomId || b.b === atomId ? b.order : 0), 0);
}

export function atomFormalCharge(s: LewisStructure, atomId: string): number {
  const atom = s.atoms.find((a) => a.id === atomId);
  if (!atom) throw new Error(`No atom ${atomId}`);
  return formalCharge(atom.el, bondLinesFor(s, atomId), atom.lonePairs * 2);
}

export function sumFormalCharges(s: LewisStructure): number {
  return s.atoms.reduce((t, a) => t + atomFormalCharge(s, a.id), 0);
}

/** Total valence electrons the structure should contain = Σ valence − net charge. */
export function expectedElectrons(s: LewisStructure): number {
  return s.atoms.reduce((t, a) => t + ELEMENTS[a.el]!.valence, 0) - s.netCharge;
}

export function drawnElectrons(s: LewisStructure): number {
  return s.bonds.reduce((t, b) => t + 2 * b.order, 0) + s.atoms.reduce((t, a) => t + 2 * a.lonePairs, 0);
}
