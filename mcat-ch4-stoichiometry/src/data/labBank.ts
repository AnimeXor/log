/**
 * Equations for the balancing lab. Each answer is the smallest
 * whole-number set of coefficients; the unit tests check every one with the same
 * ledger code the lab uses.
 */
export interface LabEq {
  src: string;
  answer: number[];
  note?: string;
}

export const LAB_BANK: LabEq[] = [
  { src: 'C9H20 + O2 -> H2O + CO2', answer: [1, 14, 10, 9], note: 'The lecture example.' },
  { src: 'H2 + O2 -> H2O', answer: [2, 1, 2], note: 'Combination (Part 19).' },
  { src: 'CH4 + O2 -> CO2 + H2O', answer: [1, 2, 1, 2], note: 'Combustion (Part 20).' },
  { src: 'C3H8 + O2 -> CO2 + H2O', answer: [1, 5, 3, 4] },
  { src: 'C2H6 + O2 -> CO2 + H2O', answer: [2, 7, 4, 6], note: 'Here “divisible by two” really helps: odd O forces you to double.' },
  { src: 'C6H12O6 + O2 -> CO2 + H2O', answer: [1, 6, 6, 6], note: 'Glucose burned (Part 20).' },
  { src: 'H2O -> H2 + O2', answer: [2, 2, 1], note: 'Decomposition.' },
  { src: 'Cu + AgNO3 -> Cu(NO3)2 + Ag', answer: [1, 2, 1, 2], note: 'Single replacement (Part 21).' },
  { src: 'CaCl2 + AgNO3 -> AgCl + Ca(NO3)2', answer: [1, 2, 2, 1], note: 'Double replacement.' },
  { src: 'NaOH + HCl -> NaCl + H2O', answer: [1, 1, 1, 1], note: 'Neutralization (Part 22): already balanced.' },
  { src: 'Fe + O2 -> Fe2O3', answer: [4, 3, 2] },
  { src: 'Al + O2 -> Al2O3', answer: [4, 3, 2] },
];
