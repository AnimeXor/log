import { ELEMENTS } from '../data/elements.generated';
import type { ElementRecord } from './types';

const bySymbol = new Map<string, ElementRecord>(ELEMENTS.map((e) => [e.symbol, e]));
const byZ = new Map<number, ElementRecord>(ELEMENTS.map((e) => [e.z, e]));

/** Lookup that never throws: returns undefined for unknown symbols. */
export function el(symbol: string): ElementRecord | undefined {
  return bySymbol.get(symbol);
}
export function elZ(z: number): ElementRecord | undefined {
  return byZ.get(z);
}
/** Lookup for symbols that are hard-coded in the app; throws in dev if a typo slips in (covered by tests). */
export function mustEl(symbol: string): ElementRecord {
  const e = bySymbol.get(symbol);
  if (!e) throw new Error(`Unknown element symbol ${symbol}`);
  return e;
}
export { ELEMENTS };

export const FAMILY_LABEL: Record<ElementRecord['family'], string> = {
  hydrogen: 'Hydrogen (group 1, but a nonmetal)',
  alkali: 'Alkali metals (group 1)',
  'alkaline-earth': 'Alkaline earth metals (group 2)',
  transition: 'Transition metals (groups 3–12, d-block)',
  lanthanide: 'Lanthanides (f-block)',
  actinide: 'Actinides (f-block)',
  main: 'Main-group element',
  chalcogen: 'Chalcogens (group 16)',
  halogen: 'Halogens (group 17)',
  noble: 'Noble gases (group 18)',
};

/** Main-group valence electron count used in the lecture's simple picture (groups 1,2,13–18). */
export function mainGroupValence(e: ElementRecord): number | null {
  if (e.symbol === 'He') return 2;
  if (e.group === 1 || e.group === 2) return e.group;
  if (e.group >= 13 && e.group <= 18 && e.family !== 'lanthanide' && e.family !== 'actinide') return e.group - 10;
  return null;
}
