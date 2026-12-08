/**
 * Shannon effective ionic radii (R. D. Shannon, Acta Cryst. A32, 751–767, 1976), six-coordinate, in pm.
 * Used for qualitative size comparisons. Neutral-atom radii in comparisons use Slater's empirical radii,
 * a different definition — the app labels this whenever both appear together.
 */
export interface IonRadius { ion: string; symbol: string; charge: number; r: number; cn: string }
export const IONIC_RADII: readonly IonRadius[] = [
  { ion: 'Li⁺', symbol: 'Li', charge: 1, r: 76, cn: 'VI' },
  { ion: 'Na⁺', symbol: 'Na', charge: 1, r: 102, cn: 'VI' },
  { ion: 'K⁺', symbol: 'K', charge: 1, r: 138, cn: 'VI' },
  { ion: 'Mg²⁺', symbol: 'Mg', charge: 2, r: 72, cn: 'VI' },
  { ion: 'Ca²⁺', symbol: 'Ca', charge: 2, r: 100, cn: 'VI' },
  { ion: 'Al³⁺', symbol: 'Al', charge: 3, r: 53.5, cn: 'VI' },
  { ion: 'O²⁻', symbol: 'O', charge: -2, r: 140, cn: 'VI' },
  { ion: 'F⁻', symbol: 'F', charge: -1, r: 133, cn: 'VI' },
  { ion: 'S²⁻', symbol: 'S', charge: -2, r: 184, cn: 'VI' },
  { ion: 'Cl⁻', symbol: 'Cl', charge: -1, r: 181, cn: 'VI' },
  { ion: 'Br⁻', symbol: 'Br', charge: -1, r: 196, cn: 'VI' },
  { ion: 'I⁻', symbol: 'I', charge: -1, r: 220, cn: 'VI' },
];
export function ionRadius(symbol: string, charge: number): IonRadius | undefined {
  return IONIC_RADII.find((x) => x.symbol === symbol && x.charge === charge);
}
