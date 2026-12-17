import { AVOGADRO_4SF } from '../science/elements';
import { ledger, parseEquation, withCoefs } from '../science/equation';
import { formalCharge } from '../science/formalCharge';
import { molarMass } from '../science/formula';

/**
 * Quiz bank. Every question is tied to the lecture part that teaches it. Numeric answers are
 * computed from the same science modules the diagrams use (rounded lecture atomic weights unless
 * stated), so a wrong constant would break the unit tests rather than slip into a question.
 * Question wording is written by this app; the content comes from the lecture unless `appExample`.
 */
export interface QuizQuestion {
  id: string;
  section: string;
  stem: string;
  choices: string[];
  answer: number;
  explain: string;
  /** the example itself (not only the wording) was chosen by this app */
  appExample?: boolean;
}

const r = (f: string) => molarMass(f, 'rounded');
const p = (f: string) => molarMass(f, 'precise');
const fix = (v: number, d: number) => v.toFixed(d);
const glucose = r('C6H12O6');
const water = r('H2O');
const mgcl2 = r('MgCl2');
const h2so4 = p('H2SO4');
const h2so4Eq = h2so4 / 2;
const h2co3Eq = p('H2CO3') / 2;
const pctC = ((6 * 12) / glucose) * 100;
const pctO = ((6 * 16) / glucose) * 100;
const halfMol = 0.5 * AVOGADRO_4SF;
const fcClSingle = formalCharge('Cl', 3, 2);
const fcCinCN = formalCharge('C', 3, 2);
const fcNinNH4 = formalCharge('N', 4, 0);

function balanced(src: string, coefs: number[]): boolean {
  return ledger(withCoefs(parseEquation(src), coefs)).balanced;
}
/** exported for the unit tests: each claimed balanced equation in the bank */
export const QUIZ_EQUATIONS: { src: string; coefs: number[] }[] = [
  { src: 'H2 + O2 -> H2O', coefs: [2, 1, 2] },
  { src: 'Cu + AgNO3 -> Cu(NO3)2 + Ag', coefs: [1, 2, 1, 2] },
  { src: 'C9H20 + O2 -> H2O + CO2', coefs: [1, 14, 10, 9] },
  { src: 'C3H8 + O2 -> CO2 + H2O', coefs: [1, 5, 3, 4] },
  { src: 'NaOH + HCl -> NaCl + H2O', coefs: [1, 1, 1, 1] },
];
export const QUIZ_EQUATIONS_OK = QUIZ_EQUATIONS.every((e) => balanced(e.src, e.coefs));

export const QUIZ: QuizQuestion[] = [
  /* Part 1 */
  {
    id: 'q01a',
    section: 'S01',
    stem: 'Which of these is **not** a discrete molecule?',
    choices: ['{H2O}', '{CO2}', '{NaCl}', '{O2}'],
    answer: 2,
    explain: 'NaCl is an ionic solid: a repeating lattice of Na⁺ and Cl⁻ ions. “NaCl” is its formula unit (1 : 1 ratio), not a molecule. The others are atoms joined by covalent (shared-electron) bonds.',
  },
  {
    id: 'q01b',
    section: 'S01',
    stem: 'The periodic table lists carbon as 12.011 rather than exactly 12 because…',
    choices: ['carbon-12 has a mass of 12.011 u', 'it is an abundance-weighted average of carbon’s natural isotopes', 'electrons add 0.011 u to every carbon atom', 'it is rounded from carbon-14'],
    answer: 1,
    explain: 'Table values are **atomic weights**: averages over natural isotopes (mostly carbon-12, about 1% carbon-13). Carbon-12 itself is exactly 12 u by definition — that is an **atomic mass** of one isotope.',
  },
  /* Part 2 */
  {
    id: 'q02a',
    section: 'S02',
    stem: 'Using H = 1, C = 12, O = 16, what is the molecular weight of glucose, {C6H12O6}?',
    choices: ['144 u', `${glucose} u`, '168 u', '96 u'],
    answer: 1,
    explain: `6 × 12 + 12 × 1 + 6 × 16 = 72 + 12 + 96 = **${glucose} u**. The class guesses of 144 and 140 left out part of the formula.`,
  },
  {
    id: 'q02b',
    section: 'S02',
    stem: 'A student reports the molecular weight of water as 17 u. What went wrong?',
    choices: ['Oxygen should be 18', 'Only one of the two hydrogens was counted', 'Hydrogen should be 2', 'Nothing — water is 17 u'],
    answer: 1,
    explain: `The subscript 2 in {H2O} means two H atoms: 2 × 1 + 16 = **${water} u**. Count every atom the formula contains.`,
  },
  {
    id: 'q02c',
    section: 'S02',
    stem: 'Using Mg = 24 and Cl = 35.5, the formula weight of {MgCl2} is…',
    choices: ['59.5', `${mgcl2}`, '83', '119'],
    answer: 1,
    explain: `24 + 2 × 35.5 = **${mgcl2}** per formula unit. For an ionic compound the sum is called the formula weight.`,
  },
  /* Part 4 */
  {
    id: 'q04a',
    section: 'S04',
    stem: 'One mole of O atoms has a mass of 16 g. What is the mass of one mole of {O2} molecules?',
    choices: ['8 g', '16 g', '32 g', '6.022 × 10²³ g'],
    answer: 2,
    explain: 'A mole is a count (6.022 × 10²³ entities). Each O₂ entity contains two O atoms, so a mole of O₂ weighs 2 × 16 = **32 g**.',
  },
  {
    id: 'q04b',
    section: 'S04',
    stem: 'Compare 1 mol of hydrogen atoms with 1 mol of carbon atoms.',
    choices: ['Same mass, different number of atoms', 'Same number of atoms, different mass', 'Same number and same mass', 'Carbon has 12 times more atoms'],
    answer: 1,
    explain: 'Both contain 6.022 × 10²³ atoms. A carbon atom is about 12 times heavier, so the mole of carbon weighs about 12 g versus about 1 g for hydrogen.',
  },
  /* Part 5 */
  {
    id: 'q05a',
    section: 'S05',
    stem: 'One glucose molecule has a mass of 180 u. Why does one mole of glucose have a mass of 180 g?',
    choices: ['Because 1 u = 1 g', 'Because 6.022 × 10²³ u ≈ 1 g', 'Because glucose is lighter in bulk', 'It is a coincidence of glucose only'],
    answer: 1,
    explain: 'Avogadro’s number is the bridge between the two scales: 6.022 × 10²³ u ≈ 1 g. Multiplying 180 u per molecule by N_A molecules gives 180 g per mole — for every substance, not just glucose.',
  },
  /* Part 6 */
  {
    id: 'q06a',
    section: 'S06',
    stem: 'To convert a number of particles into moles, you…',
    choices: ['multiply by 6.022 × 10²³', 'divide by 6.022 × 10²³', 'multiply by the molar mass', 'divide by the molar mass'],
    answer: 1,
    explain: 'Toward moles: divide. Particles ÷ N_A = moles. (The lecture’s automatic captions said the opposite; multiplying 1.61 × 10²³ by 6.022 × 10²³ would give an absurd ~10⁴⁷ “moles”.)',
  },
  {
    id: 'q06b',
    section: 'S06',
    stem: 'How many molecules are in 0.500 mol of a substance?',
    choices: ['3.011 × 10²³', '1.204 × 10²⁴', '6.022 × 10²³', '8.30 × 10⁻²⁵'],
    answer: 0,
    explain: `Away from moles: multiply. 0.500 mol × 6.022 × 10²³ mol⁻¹ = **${(halfMol / 1e23).toFixed(3)} × 10²³** molecules.`,
  },
  /* Part 7 */
  {
    id: 'q07a',
    section: 'S07',
    stem: 'You have 48 g of glucose (180 g/mol). What fraction of a mole is that?',
    choices: ['180/48', '48/180', '48 × 180', '1/48'],
    answer: 1,
    explain: '48 g × (1 mol / 180 g) = 48/180 mol: the grams cancel and moles remain.',
  },
  /* Part 8 */
  {
    id: 'q08a',
    section: 'S08',
    stem: 'Why is it allowed to multiply 48 g by (1 mol / 180 g)?',
    choices: ['Because 1 mol and 180 g of glucose are the same amount, so the factor equals one', 'Because 180 is larger than 48', 'Because grams and moles are the same unit', 'Because it is the definition of molarity'],
    answer: 0,
    explain: 'A conversion factor is a fraction whose top and bottom name the same quantity, so its value is one. Multiplying by one changes the units, not the amount.',
  },
  /* Part 9 */
  {
    id: 'q09a',
    section: 'S09',
    stem: 'Simplify 48/180 without a calculator.',
    choices: ['2/9', '4/15', '1/4', '3/10'],
    answer: 1,
    explain: '÷12 top and bottom: 48/180 = 4/15 ≈ 0.267 mol. (÷6 → 8/30, then ÷2 → 4/15 works too.)',
  },
  /* Part 10 */
  {
    id: 'q10a',
    section: 'S10',
    stem: 'Estimating 48/180 as 50/180 gives a value that is…',
    choices: ['too high, because the numerator was made larger', 'too low, because the numerator was made larger', 'exact', 'too low, because 180 is large'],
    answer: 0,
    explain: 'A larger numerator makes a fraction larger, so 50/180 ≈ 0.278 overestimates 0.267. Rounding the other part the opposite way brackets the true value.',
  },
  /* Part 11 */
  {
    id: 'q11a',
    section: 'S11',
    stem: `{H2SO4} (${fix(h2so4, 2)} g/mol) can donate 2 H⁺. What is its equivalent weight as an acid?`,
    choices: [`${fix(h2so4 * 2, 1)} g/eq`, `${fix(h2so4, 2)} g/eq`, `${fix(h2so4Eq, 2)} g/eq`, `${fix(h2so4 / 3, 2)} g/eq`],
    answer: 2,
    explain: `Equivalent weight = molar mass ÷ equivalents per mole = ${fix(h2so4, 2)} ÷ 2 = **${fix(h2so4Eq, 2)} g/eq**.`,
  },
  {
    id: 'q11b',
    section: 'S11',
    stem: 'Magnesium gives up two electrons when it reacts (Mg → Mg²⁺). How many equivalents are in 1 mol of Mg for that reaction?',
    choices: ['0.5', '1', '2', '24'],
    answer: 2,
    explain: 'An equivalent counts the part of the reaction you care about — here electrons. 1 mol Mg delivers 2 mol e⁻, so 2 eq.',
  },
  {
    id: 'q11c',
    section: 'S11',
    stem: `Carbonic acid, {H2CO3}, has a molar mass of about ${fix(h2co3Eq * 2, 2)} g/mol and 2 acidic H. Its equivalent weight is about…`,
    choices: [`${fix(h2co3Eq, 2)} g/eq`, `${fix(h2co3Eq * 2, 2)} g/eq`, `${fix(h2co3Eq * 4, 1)} g/eq`, `${fix((h2co3Eq * 2) / 3, 2)} g/eq`],
    answer: 0,
    explain: `${fix(h2co3Eq * 2, 2)} ÷ 2 ≈ **${fix(h2co3Eq, 2)} g/eq**.`,
  },
  /* Part 13 */
  {
    id: 'q13a',
    section: 'S13',
    stem: 'A 1 N solution of {H2CO3} (2 eq/mol) has what molarity?',
    choices: ['2 M', '1 M', '0.5 M', '0.25 M'],
    answer: 2,
    explain: 'N = n × M, so M = N ÷ n = 1 ÷ 2 = **0.5 M**.',
  },
  {
    id: 'q13b',
    section: 'S13',
    stem: 'What is the normality of 1 M {H2SO4}, counting both acidic hydrogens?',
    choices: ['0.5 N', '1 N', '2 N', '98 N'],
    answer: 2,
    explain: 'N = n × M = 2 × 1 M = **2 N**.',
  },
  {
    id: 'q13c',
    section: 'S13',
    stem: 'Molarity is moles of solute per liter of…',
    choices: ['solvent added', 'final solution', 'water only', 'solute'],
    answer: 1,
    explain: 'Molarity uses the volume of the finished solution, not the volume of solvent you poured in.',
  },
  /* Part 14 */
  {
    id: 'q14a',
    section: 'S14',
    stem: 'How many moles of H atoms are in 1 mol of glucose, {C6H12O6}?',
    choices: ['1', '6', '12', '24'],
    answer: 2,
    explain: 'Subscripts read at two scales: 12 H atoms per molecule = 12 mol H atoms per mole of glucose.',
  },
  {
    id: 'q14b',
    section: 'S14',
    stem: 'When glucose closes into its six-membered ring, which bond forms?',
    choices: ['C6–O to C1', 'The O on C5 bonds to C1', 'C1 to C4', 'The O on C1 bonds to C6'],
    answer: 1,
    explain: 'The C5 hydroxyl oxygen attacks the C1 carbonyl carbon, forming a hemiacetal and the pyranose ring (five carbons and one oxygen).',
  },
  /* Part 15 */
  {
    id: 'q15a',
    section: 'S15',
    stem: 'In α-D-glucopyranose (Haworth projection), the C1–OH is…',
    choices: ['on the same face as the CH₂OH (cis)', 'on the opposite face from the CH₂OH (trans)', 'in the plane of the ring', 'replaced by H'],
    answer: 1,
    explain: 'α: the anomeric OH is trans to the CH₂OH (down when CH₂OH is up). β: cis (both up).',
  },
  {
    id: 'q15b',
    section: 'S15',
    stem: 'How do the α and β anomers of glucose interconvert in water?',
    choices: ['Through the open-chain form', 'By swapping C5 and C1', 'They cannot interconvert', 'By losing a water molecule'],
    answer: 0,
    explain: 'The ring opens back to the chain (C1 flat, C=O) and recloses from either face — mutarotation.',
  },
  /* Part 16 */
  {
    id: 'q16a',
    section: 'S16',
    stem: 'What is the empirical formula of glucose?',
    choices: ['{C6H12O6}', '{CH2O}', '{C2H4O2}', '{CHO}'],
    answer: 1,
    explain: 'Divide every subscript by the greatest common factor, 6: C₆H₁₂O₆ → **CH₂O**.',
  },
  {
    id: 'q16b',
    section: 'S16',
    stem: 'Which compound has the same empirical formula as glucose?',
    choices: ['Ethanol, {C2H6O}', 'Acetic acid, {C2H4O2}', 'Benzene, {C6H6}', 'Carbon dioxide, {CO2}'],
    answer: 1,
    explain: 'C₂H₄O₂ ÷ 2 = CH₂O. Identical empirical formulas, completely different compounds — an empirical formula alone cannot identify a substance.',
    appExample: true,
  },
  /* Part 17 */
  {
    id: 'q17a',
    section: 'S17',
    stem: 'What percentage of glucose’s mass is carbon?',
    choices: ['25%', `${Math.round(pctC)}%`, '50%', '6.7%'],
    answer: 1,
    explain: `72/180 = 12/30 = 4/10 = **${Math.round(pctC)}%**. Six carbons are a quarter of the atoms but 40% of the mass.`,
  },
  {
    id: 'q17b',
    section: 'S17',
    stem: 'What percentage of glucose’s mass is oxygen?',
    choices: [`${fix(pctO, 1)}%`, '25.0%', '40.0%', '33.3%'],
    answer: 0,
    explain: `96/180 = 8/15 ≈ **${fix(pctO, 1)}%**.`,
  },
  /* Part 18 */
  {
    id: 'q18a',
    section: 'S18',
    stem: 'Which is the best test of whether you can actually use a concept?',
    choices: ['Re-reading your notes', 'Recognizing the term in an answer choice', 'Explaining it out loud without notes', 'Highlighting the textbook'],
    answer: 2,
    explain: 'Recognition is not recall. Covering the material and explaining it out loud exposes the gaps to study next.',
  },
  /* Part 19 */
  {
    id: 'q19a',
    section: 'S19',
    stem: 'To balance H₂ + O₂ → H₂O, you should…',
    choices: ['change water to {H2O2}', 'write 2H₂ + O₂ → 2H₂O', 'write H₂ + O → H₂O', 'add a subscript to H₂'],
    answer: 1,
    explain: 'Change coefficients, never subscripts. H₂O₂ would balance the numbers but is a different substance (hydrogen peroxide).',
  },
  {
    id: 'q19b',
    section: 'S19',
    stem: '2H₂O → 2H₂ + O₂ is what type of reaction?',
    choices: ['Combination', 'Decomposition', 'Single replacement', 'Combustion'],
    answer: 1,
    explain: 'One compound breaks into simpler substances: AB → A + B.',
  },
  /* Part 20 */
  {
    id: 'q20a',
    section: 'S20',
    stem: 'Complete combustion of a hydrocarbon in oxygen produces…',
    choices: ['CO and H₂', 'CO₂ and H₂O', 'C and H₂O', 'CH₄ and O₂'],
    answer: 1,
    explain: 'CₓHᵧ + O₂ → CO₂ + H₂O, releasing heat.',
  },
  {
    id: 'q20b',
    section: 'S20',
    stem: 'Breaking a chemical bond…',
    choices: ['releases energy', 'requires energy', 'neither releases nor requires energy', 'only happens in combustion'],
    answer: 1,
    explain: 'Bond breaking always costs energy. Energy is released when new, stronger bonds form — the net is what makes combustion or ATP hydrolysis release energy.',
  },
  /* Part 21 */
  {
    id: 'q21a',
    section: 'S21',
    stem: 'Balance: Cu + __AgNO₃ → Cu(NO₃)₂ + __Ag. What coefficient goes in front of AgNO₃?',
    choices: ['1', '2', '3', '4'],
    answer: 1,
    explain: 'Cu becomes Cu²⁺, which pairs with two NO₃⁻, so two Ag⁺ are reduced: **Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag**.',
  },
  {
    id: 'q21b',
    section: 'S21',
    stem: 'AD + BC → AC + BD is the general pattern for…',
    choices: ['single replacement', 'double replacement', 'decomposition', 'combination'],
    answer: 1,
    explain: 'The two compounds swap partners. Single replacement is A + BC → AC + B.',
  },
  /* Part 22 */
  {
    id: 'q22a',
    section: 'S22',
    stem: 'In NaOH(aq) + HCl(aq) → NaCl(aq) + H₂O(l), which ions are spectators?',
    choices: ['H⁺ and OH⁻', 'Na⁺ and Cl⁻', 'Na⁺ and OH⁻', 'none'],
    answer: 1,
    explain: 'Na⁺ and Cl⁻ stay dissolved and unchanged. The net ionic reaction is H⁺ + OH⁻ → H₂O.',
  },
  /* Part 23 */
  {
    id: 'q23a',
    section: 'S23',
    stem: 'C₉H₂₀ + __O₂ → 10H₂O + 9CO₂. What coefficient balances O₂?',
    choices: ['9', '10', '14', '28'],
    answer: 2,
    explain: 'Right side oxygen: 10 (in water) + 18 (in CO₂) = 28 O atoms = **14 O₂**.',
  },
  {
    id: 'q23b',
    section: 'S23',
    stem: 'Propane: C₃H₈ + __O₂ → 3CO₂ + 4H₂O. What coefficient balances O₂?',
    choices: ['3', '4', '5', '10'],
    answer: 2,
    explain: '6 O in CO₂ + 4 O in water = 10 O atoms = **5 O₂**. Order: C, then H, then O.',
    appExample: true,
  },
  /* Part 25 */
  {
    id: 'q25a',
    section: 'S25',
    stem: 'At the beginner benchmark of about an hour per 10 questions (review included), 70 questions take about…',
    choices: ['1 hour', '3 hours', '7 hours', '70 hours'],
    answer: 2,
    explain: '70 ÷ 10 × 1 h ≈ **7 hours**. Finishing 70 in three hours leaves about 2.6 minutes per question — too little for a real review.',
  },
  /* Part 26 */
  {
    id: 'q26a',
    section: 'S26',
    stem: 'What is the name of {ClO2^-}?',
    choices: ['Chlorate', 'Chlorite', 'Hypochlorite', 'Perchlorate'],
    answer: 1,
    explain: 'Chlorate (ClO₃⁻) is the reference; one fewer O changes -ate to **-ite**.',
  },
  {
    id: 'q26b',
    section: 'S26',
    stem: 'What is the name of {ClO4^-}?',
    choices: ['Hyperchlorate', 'Perchlorate', 'Chlorate', 'Superchlorate'],
    answer: 1,
    explain: 'One O more than chlorate: **per**chlorate. The prefix is per-, not hyper- (hypo- is used at the other end: ClO⁻ hypochlorite).',
  },
  {
    id: 'q26c',
    section: 'S26',
    stem: 'In a ClO₃⁻ Lewis structure with three Cl–O single bonds and one lone pair on Cl, the formal charge on Cl is…',
    choices: ['0', '+1', `+${fcClSingle}`, '−1'],
    answer: 2,
    explain: `FC = V − (lines + dots) = 7 − (3 + 2) = **+${fcClSingle}**. Each O (1 line, 6 dots) is −1, and +2 − 3 = −1 matches the ion’s charge.`,
  },
  {
    id: 'q26d',
    section: 'S26',
    stem: 'Bicarbonate, part of the blood’s buffer system, is…',
    choices: ['{CO3^2-}', '{HCO3^-}', '{H2CO3}', '{HCO2^-}'],
    answer: 1,
    explain: 'HCO₃⁻, hydrogen carbonate. CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻.',
  },
  /* Part 27 */
  {
    id: 'q27a',
    section: 'S27',
    stem: 'Ammonia (NH₃) bonds an H⁺. The product and its charge are…',
    choices: ['NH₄⁺, +1', 'NH₄⁻, −1', 'NH₂⁻, −1', 'NH₃⁺, +1'],
    answer: 0,
    explain: `NH₃ + H⁺ → **NH₄⁺** (ammonium). N with four bonds and no lone pairs: FC = 5 − (4 + 0) = +${fcNinNH4}.`,
  },
  {
    id: 'q27b',
    section: 'S27',
    stem: 'In cyanide, :C≡N:⁻, which atom carries the formal negative charge?',
    choices: ['Nitrogen', 'Carbon', 'Both equally', 'Neither'],
    answer: 1,
    explain: `C: 4 − (3 + 2) = **${fcCinCN}**; N: 5 − (3 + 2) = 0.`,
  },
  {
    id: 'q27c',
    section: 'S27',
    stem: '{MnO4^-} is named…',
    choices: ['Permagnesate', 'Permanganate', 'Manganite', 'Magnesium oxide'],
    answer: 1,
    explain: 'Mn (lowercase n) is manganese, not magnesium (Mg). MnO₄⁻ is permanganate.',
  },
  {
    id: 'q27d',
    section: 'S27',
    stem: 'Acetate, C₂H₃O₂⁻, is the conjugate base of…',
    choices: ['Ethanol', 'Acetic acid', 'Carbonic acid', 'Acetone'],
    answer: 1,
    explain: 'CH₃COOH (acetic acid, the acid in vinegar) loses H⁺ → CH₃COO⁻.',
  },
  /* Part 28 */
  {
    id: 'q28a',
    section: 'S28',
    stem: 'Replacing the O of an alcohol (R–OH) with S gives…',
    choices: ['an ether', 'a thiol (R–SH)', 'a thioester', 'a sulfate'],
    answer: 1,
    explain: 'S is in group 16 with O (six valence electrons), so it bonds similarly: R–OH → R–SH, a thiol.',
  },
  {
    id: 'q28b',
    section: 'S28',
    stem: '{SCN^-} is named…',
    choices: ['Cyanosulfide', 'Thiocyanate', 'Cyanosulfate', 'Thiocyanite'],
    answer: 1,
    explain: 'thio- signals sulfur: cyanide + S → **thiocyanate**.',
  },
  {
    id: 'q28c',
    section: 'S28',
    stem: 'Dichromate is…',
    choices: ['{CrO4^2-}', '{Cr2O7^2-}', '{Cr2O7^-}', '{CrO7^2-}'],
    answer: 1,
    explain: 'Two chromium, seven oxygen, still −2. Chromate is CrO₄²⁻.',
  },
  /* Part 29 */
  {
    id: 'q29a',
    section: 'S29',
    stem: 'What is the charge of the phosphate ion?',
    choices: ['−1', '−2', '−3', '+3'],
    answer: 2,
    explain: 'PO₄³⁻. Compare nitrate NO₃⁻ (−1) and sulfate SO₄²⁻ (−2).',
  },
  {
    id: 'q29b',
    section: 'S29',
    stem: 'In the peroxide ion, {O2^2-}, the oxidation number of each oxygen is…',
    choices: ['−2', '−1', '0', '+1'],
    answer: 1,
    explain: 'The −2 is shared by the O–O pair, so each O is **−1** (not the usual −2). The same holds in hydrogen peroxide, H₂O₂.',
  },
];
