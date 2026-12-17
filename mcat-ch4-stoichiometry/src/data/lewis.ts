import type { LewisStructure } from '../science/formalCharge';

/**
 * Lewis structures used by the ion scenes and the formal-charge lab (Parts 26–29).
 * Coordinates are in bond-length units (y points down). Lone-pair directions are
 * worked out automatically by the renderer unless `lpAngles` is given.
 * Every structure is checked by the unit tests: the electrons drawn equal
 * (Σ valence − net charge), and the formal charges add up to the net charge.
 */
const r3 = Math.sqrt(3) / 2;

export const LEWIS: LewisStructure[] = [
  {
    id: 'clo',
    title: 'Hypochlorite',
    formula: 'ClO^-',
    netCharge: -1,
    atoms: [
      { id: 'cl', el: 'Cl', x: 0, y: 0, lonePairs: 3 },
      { id: 'o', el: 'O', x: 1, y: 0, lonePairs: 3 },
    ],
    bonds: [{ a: 'cl', b: 'o', order: 1 }],
  },
  {
    id: 'clo3-octet',
    title: 'Chlorate (all single bonds)',
    formula: 'ClO3^-',
    netCharge: -1,
    atoms: [
      { id: 'cl', el: 'Cl', x: 0, y: 0, lonePairs: 1 },
      { id: 'o1', el: 'O', x: -1, y: 0, lonePairs: 3 },
      { id: 'o2', el: 'O', x: 1, y: 0, lonePairs: 3 },
      { id: 'o3', el: 'O', x: 0, y: 1, lonePairs: 3 },
    ],
    bonds: [
      { a: 'cl', b: 'o1', order: 1 },
      { a: 'cl', b: 'o2', order: 1 },
      { a: 'cl', b: 'o3', order: 1 },
    ],
    note: 'Every atom has an octet; the charges are large (Cl +2).',
  },
  {
    id: 'clo3-expanded',
    title: 'Chlorate (two Cl=O)',
    formula: 'ClO3^-',
    netCharge: -1,
    atoms: [
      { id: 'cl', el: 'Cl', x: 0, y: 0, lonePairs: 1 },
      { id: 'o1', el: 'O', x: -1, y: 0, lonePairs: 2 },
      { id: 'o2', el: 'O', x: 1, y: 0, lonePairs: 2 },
      { id: 'o3', el: 'O', x: 0, y: 1, lonePairs: 3 },
    ],
    bonds: [
      { a: 'cl', b: 'o1', order: 2 },
      { a: 'cl', b: 'o2', order: 2 },
      { a: 'cl', b: 'o3', order: 1 },
    ],
    note: 'Chlorine holds more than eight electrons; the formal charges are smaller. Many MCAT resources prefer this drawing.',
  },
  {
    id: 'cn',
    title: 'Cyanide',
    formula: 'CN^-',
    netCharge: -1,
    atoms: [
      { id: 'c', el: 'C', x: 0, y: 0, lonePairs: 1 },
      { id: 'n', el: 'N', x: 1, y: 0, lonePairs: 1 },
    ],
    bonds: [{ a: 'c', b: 'n', order: 3 }],
  },
  {
    id: 'nh4',
    title: 'Ammonium',
    formula: 'NH4^+',
    netCharge: 1,
    atoms: [
      { id: 'n', el: 'N', x: 0, y: 0, lonePairs: 0 },
      { id: 'h1', el: 'H', x: 0, y: -1, lonePairs: 0 },
      { id: 'h2', el: 'H', x: 1, y: 0, lonePairs: 0 },
      { id: 'h3', el: 'H', x: 0, y: 1, lonePairs: 0 },
      { id: 'h4', el: 'H', x: -1, y: 0, lonePairs: 0 },
    ],
    bonds: [
      { a: 'n', b: 'h1', order: 1 },
      { a: 'n', b: 'h2', order: 1 },
      { a: 'n', b: 'h3', order: 1 },
      { a: 'n', b: 'h4', order: 1 },
    ],
  },
  {
    id: 'hco3',
    title: 'Bicarbonate',
    formula: 'HCO3^-',
    netCharge: -1,
    atoms: [
      { id: 'c', el: 'C', x: 0, y: 0, lonePairs: 0 },
      { id: 'o1', el: 'O', x: 0, y: -1, lonePairs: 2 },
      { id: 'o2', el: 'O', x: -r3, y: 0.5, lonePairs: 2 },
      { id: 'h', el: 'H', x: -2 * r3, y: 0, lonePairs: 0 },
      { id: 'o3', el: 'O', x: r3, y: 0.5, lonePairs: 3 },
    ],
    bonds: [
      { a: 'c', b: 'o1', order: 2 },
      { a: 'c', b: 'o2', order: 1 },
      { a: 'o2', b: 'h', order: 1 },
      { a: 'c', b: 'o3', order: 1 },
    ],
  },
  {
    id: 'acetate',
    title: 'Acetate',
    formula: 'C2H3O2^-',
    netCharge: -1,
    atoms: [
      { id: 'c1', el: 'C', x: -1, y: 0, lonePairs: 0 },
      { id: 'h1', el: 'H', x: -1, y: -1, lonePairs: 0 },
      { id: 'h2', el: 'H', x: -2, y: 0, lonePairs: 0 },
      { id: 'h3', el: 'H', x: -1, y: 1, lonePairs: 0 },
      { id: 'c2', el: 'C', x: 0, y: 0, lonePairs: 0 },
      { id: 'o1', el: 'O', x: 0.5, y: -r3, lonePairs: 2 },
      { id: 'o2', el: 'O', x: 0.5, y: r3, lonePairs: 3 },
    ],
    bonds: [
      { a: 'c1', b: 'h1', order: 1 },
      { a: 'c1', b: 'h2', order: 1 },
      { a: 'c1', b: 'h3', order: 1 },
      { a: 'c1', b: 'c2', order: 1 },
      { a: 'c2', b: 'o1', order: 2 },
      { a: 'c2', b: 'o2', order: 1 },
    ],
    note: 'One resonance form; the −1 is really shared by both oxygens.',
  },
  {
    id: 'scn',
    title: 'Thiocyanate',
    formula: 'SCN^-',
    netCharge: -1,
    atoms: [
      { id: 's', el: 'S', x: -1, y: 0, lonePairs: 2 },
      { id: 'c', el: 'C', x: 0, y: 0, lonePairs: 0 },
      { id: 'n', el: 'N', x: 1, y: 0, lonePairs: 2 },
    ],
    bonds: [
      { a: 's', b: 'c', order: 2 },
      { a: 'c', b: 'n', order: 2 },
    ],
    note: 'One resonance form (S–C≡N with −1 on S is another).',
  },
  {
    id: 'no3',
    title: 'Nitrate',
    formula: 'NO3^-',
    netCharge: -1,
    atoms: [
      { id: 'n', el: 'N', x: 0, y: 0, lonePairs: 0 },
      { id: 'o1', el: 'O', x: 0, y: -1, lonePairs: 2 },
      { id: 'o2', el: 'O', x: -r3, y: 0.5, lonePairs: 3 },
      { id: 'o3', el: 'O', x: r3, y: 0.5, lonePairs: 3 },
    ],
    bonds: [
      { a: 'n', b: 'o1', order: 2 },
      { a: 'n', b: 'o2', order: 1 },
      { a: 'n', b: 'o3', order: 1 },
    ],
    note: 'One of three equivalent resonance forms.',
  },
  {
    id: 'so4',
    title: 'Sulfate',
    formula: 'SO4^2-',
    netCharge: -2,
    atoms: [
      { id: 's', el: 'S', x: 0, y: 0, lonePairs: 0 },
      { id: 'o1', el: 'O', x: 0, y: -1, lonePairs: 3 },
      { id: 'o2', el: 'O', x: 1, y: 0, lonePairs: 3 },
      { id: 'o3', el: 'O', x: 0, y: 1, lonePairs: 3 },
      { id: 'o4', el: 'O', x: -1, y: 0, lonePairs: 3 },
    ],
    bonds: [
      { a: 's', b: 'o1', order: 1 },
      { a: 's', b: 'o2', order: 1 },
      { a: 's', b: 'o3', order: 1 },
      { a: 's', b: 'o4', order: 1 },
    ],
    note: 'All-octet drawing. A drawing with two S=O bonds (S 0, two O −1) is also common; both sum to −2.',
  },
  {
    id: 'po4',
    title: 'Phosphate',
    formula: 'PO4^3-',
    netCharge: -3,
    atoms: [
      { id: 'p', el: 'P', x: 0, y: 0, lonePairs: 0 },
      { id: 'o1', el: 'O', x: 0, y: -1, lonePairs: 3 },
      { id: 'o2', el: 'O', x: 1, y: 0, lonePairs: 3 },
      { id: 'o3', el: 'O', x: 0, y: 1, lonePairs: 3 },
      { id: 'o4', el: 'O', x: -1, y: 0, lonePairs: 3 },
    ],
    bonds: [
      { a: 'p', b: 'o1', order: 1 },
      { a: 'p', b: 'o2', order: 1 },
      { a: 'p', b: 'o3', order: 1 },
      { a: 'p', b: 'o4', order: 1 },
    ],
    note: 'All-octet drawing. A drawing with one P=O (P 0) is also common; both sum to −3.',
  },
  {
    id: 'o2',
    title: 'Peroxide',
    formula: 'O2^2-',
    netCharge: -2,
    atoms: [
      { id: 'o1', el: 'O', x: 0, y: 0, lonePairs: 3 },
      { id: 'o2', el: 'O', x: 1, y: 0, lonePairs: 3 },
    ],
    bonds: [{ a: 'o1', b: 'o2', order: 1 }],
    note: 'Each O carries −1 (formal charge and oxidation number).',
  },
];

export function lewisById(id: string): LewisStructure {
  const s = LEWIS.find((x) => x.id === id);
  if (!s) throw new Error(`No Lewis structure ${id}`);
  return s;
}
