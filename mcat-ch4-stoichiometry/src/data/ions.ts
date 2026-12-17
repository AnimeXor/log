/** Every polyatomic ion named in the lecture (Parts 26–29), in the order taught. */
export interface IonInfo {
  formula: string;
  name: string;
  alt?: string;
  charge: number;
  section: string;
  /** key in molecules3d.json for the 3D viewer */
  model?: string;
  note?: string;
  family?: string;
}

export const IONS: IonInfo[] = [
  { formula: 'ClO3^-', name: 'Chlorate', charge: -1, section: 'S26', model: 'chlorate', family: 'chlorine ladder', note: 'Reference point of the chlorine–oxygen ladder.' },
  { formula: 'ClO2^-', name: 'Chlorite', charge: -1, section: 'S26', model: 'chlorite', family: 'chlorine ladder', note: 'One fewer O than chlorate: -ate → -ite.' },
  { formula: 'ClO^-', name: 'Hypochlorite', charge: -1, section: 'S26', model: 'hypochlorite', family: 'chlorine ladder', note: 'hypo- = one step below chlorite.' },
  { formula: 'ClO4^-', name: 'Perchlorate', charge: -1, section: 'S26', model: 'perchlorate', family: 'chlorine ladder', note: 'per- (not “hyper-”) = one O above chlorate.' },
  { formula: 'HCO3^-', name: 'Bicarbonate', alt: 'hydrogen carbonate', charge: -1, section: 'S26', model: 'bicarbonate', note: 'Part of the bicarbonate buffer system.' },
  { formula: 'NH4^+', name: 'Ammonium', charge: 1, section: 'S27', model: 'ammonium', note: 'NH₃ (neutral ammonia) + H⁺.' },
  { formula: 'C2H3O2^-', name: 'Acetate', alt: 'CH₃COO⁻', charge: -1, section: 'S27', model: 'acetate', note: 'Conjugate base of acetic acid (vinegar).' },
  { formula: 'CN^-', name: 'Cyanide', charge: -1, section: 'S27', model: 'cyanide', note: 'C≡N, lone pair on each atom; formal −1 on carbon.' },
  { formula: 'MnO4^-', name: 'Permanganate', charge: -1, section: 'S27', model: 'permanganate', note: 'Mn = manganese (keep the lowercase n).' },
  { formula: 'SCN^-', name: 'Thiocyanate', charge: -1, section: 'S28', model: 'thiocyanate', note: 'thio- = sulfur added/substituted.' },
  { formula: 'CrO4^2-', name: 'Chromate', charge: -2, section: 'S28', model: 'chromate', note: 'Cr = chromium.' },
  { formula: 'Cr2O7^2-', name: 'Dichromate', charge: -2, section: 'S28', model: 'dichromate', note: 'Two Cr, seven O, still −2.' },
  { formula: 'NO3^-', name: 'Nitrate', charge: -1, section: 'S29', model: 'nitrate' },
  { formula: 'SO4^2-', name: 'Sulfate', charge: -2, section: 'S29', model: 'sulfate' },
  { formula: 'PO4^3-', name: 'Phosphate', charge: -3, section: 'S29', model: 'phosphate', note: 'Four O, charge −3.' },
  { formula: 'O2^2-', name: 'Peroxide', charge: -2, section: 'S29', model: 'peroxide', note: 'Each O has oxidation number −1 (as in H₂O₂).' },
];
