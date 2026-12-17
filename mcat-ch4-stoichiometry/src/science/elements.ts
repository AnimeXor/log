/**
 * Element data used throughout the app.
 *
 * `weight`  — IUPAC standard (conventional/abridged) atomic weights, in u (= g/mol).
 * `rounded` — the rounded values the lecture uses for mental math (H ≈ 1, C ≈ 12, O ≈ 16 ...).
 * `color`   — the app-wide colour identity for each element (CPK-inspired, tuned for contrast).
 * `valence` — valence electrons of the neutral atom (for formal-charge bookkeeping).
 */
export interface ElementInfo {
  symbol: string;
  name: string;
  z: number;
  weight: number;
  rounded: number;
  color: string;
  /** text colour that reads on top of `color` */
  ink: string;
  valence: number;
  group: number;
  period: number;
}

const E = (
  symbol: string,
  name: string,
  z: number,
  weight: number,
  rounded: number,
  color: string,
  ink: string,
  valence: number,
  group: number,
  period: number,
): ElementInfo => ({ symbol, name, z, weight, rounded, color, ink, valence, group, period });

export const ELEMENTS: Record<string, ElementInfo> = {
  H: E('H', 'Hydrogen', 1, 1.008, 1, '#f3f4f6', '#1f2933', 1, 1, 1),
  B: E('B', 'Boron', 5, 10.81, 11, '#e7a6a1', '#2b1a19', 3, 13, 2),
  C: E('C', 'Carbon', 6, 12.011, 12, '#3a3f47', '#ffffff', 4, 14, 2),
  N: E('N', 'Nitrogen', 7, 14.007, 14, '#2f5bea', '#ffffff', 5, 15, 2),
  O: E('O', 'Oxygen', 8, 15.999, 16, '#e0362b', '#ffffff', 6, 16, 2),
  F: E('F', 'Fluorine', 9, 18.998, 19, '#78c850', '#13230b', 7, 17, 2),
  Na: E('Na', 'Sodium', 11, 22.99, 23, '#8e5bd6', '#ffffff', 1, 1, 3),
  Mg: E('Mg', 'Magnesium', 12, 24.305, 24, '#159aa0', '#ffffff', 2, 2, 3),
  Al: E('Al', 'Aluminum', 13, 26.982, 27, '#a3a9b3', '#16191d', 3, 13, 3),
  Si: E('Si', 'Silicon', 14, 28.085, 28, '#c9a66b', '#1e160a', 4, 14, 3),
  P: E('P', 'Phosphorus', 15, 30.974, 31, '#f07f13', '#1d0f02', 5, 15, 3),
  S: E('S', 'Sulfur', 16, 32.06, 32, '#e8b400', '#1d1600', 6, 16, 3),
  Cl: E('Cl', 'Chlorine', 17, 35.45, 35.5, '#1f9e4a', '#ffffff', 7, 17, 3),
  K: E('K', 'Potassium', 19, 39.098, 39, '#7d3fc2', '#ffffff', 1, 1, 4),
  Ca: E('Ca', 'Calcium', 20, 40.078, 40, '#b5651d', '#ffffff', 2, 2, 4),
  Cr: E('Cr', 'Chromium', 24, 51.996, 52, '#5f7bb5', '#ffffff', 6, 6, 4),
  Mn: E('Mn', 'Manganese', 25, 54.938, 55, '#8a4fc4', '#ffffff', 7, 7, 4),
  Fe: E('Fe', 'Iron', 26, 55.845, 56, '#c4532a', '#ffffff', 8, 8, 4),
  Cu: E('Cu', 'Copper', 29, 63.546, 63.5, '#c26a2b', '#ffffff', 11, 11, 4),
  Zn: E('Zn', 'Zinc', 30, 65.38, 65, '#7d8fa6', '#ffffff', 12, 12, 4),
  Ag: E('Ag', 'Silver', 47, 107.87, 108, '#98a2ad', '#15191d', 11, 11, 5),
};

export function element(symbol: string): ElementInfo {
  const e = ELEMENTS[symbol];
  if (!e) throw new Error(`Unknown element: ${symbol}`);
  return e;
}

export function elementColor(symbol: string): string {
  return ELEMENTS[symbol]?.color ?? '#888888';
}

export function elementInk(symbol: string): string {
  return ELEMENTS[symbol]?.ink ?? '#ffffff';
}

/** Avogadro constant, exact by the 2019 SI definition (entities per mole). */
export const AVOGADRO = 6.02214076e23;
/** Value the lecture and MCAT use for arithmetic (4 significant figures). */
export const AVOGADRO_4SF = 6.022e23;
/** 1 u expressed in grams (= 1 g/mol ÷ N_A). */
export const U_IN_GRAMS = 1 / AVOGADRO;

/** Natural isotopic abundances of carbon (IUPAC representative values). */
export const CARBON_ISOTOPES = [
  { label: 'carbon-12', mass: 12.0, abundance: 0.9893 },
  { label: 'carbon-13', mass: 13.003355, abundance: 0.0107 },
] as const;
