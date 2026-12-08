/** Original practice questions written for this app (not official AAMC questions). */
export interface McqOption { text: string; why: string }
interface Base { id: string; unit: string; prompt: string; explain: string; skill: string }
export interface Mcq extends Base { type: 'mcq'; options: McqOption[]; answer: number }
export interface OrderQ extends Base { type: 'order'; items: string[]; orderLabel: string }
export interface NumericQ extends Base { type: 'numeric'; answer: number; tol: number; unitLabel: string }
export type Question = Mcq | OrderQ | NumericQ;

export const QUIZ: readonly Question[] = [
  {
    id: 'q01', unit: 'p1-rows-columns', type: 'mcq', skill: 'Structure of the table',
    prompt: 'Selenium (Se) is in period 4, group 16. Which statement is correct?',
    options: [
      { text: 'Its valence electrons are in n = 4 and it has 6 valence electrons.', why: 'Correct: period 4 → valence shell n = 4; group 16 → 4s² 4p⁴ = 6.' },
      { text: 'Its valence electrons are in n = 3 because the 3d subshell is filled.', why: 'The filled 3d subshell is part of the core; the outermost shell is n = 4.' },
      { text: 'It has 16 valence electrons.', why: 'Group 16 has 6 valence electrons (16 − 10) in the main-group picture.' },
      { text: 'It has 4 valence electrons because it is in period 4.', why: 'The period gives the shell, not the number of valence electrons.' },
    ], answer: 0,
    explain: 'Period → which shell; group → how many valence electrons (groups 13–18: subtract 10).',
  },
  {
    id: 'q02', unit: 'p1-sketch', type: 'mcq', skill: 'Table landmarks',
    prompt: 'In which period do the d-block (transition) metals first appear?',
    options: [
      { text: 'Period 3', why: 'Period 3 runs Na → Ar with no d-block elements.' },
      { text: 'Period 4', why: 'Correct: Sc (Z = 21) through Zn (Z = 30) fill 3d in period 4.' },
      { text: 'Period 2', why: 'Period 2 is Li → Ne, all s- and p-block.' },
      { text: 'Period 6', why: 'Period 6 adds the f-block (lanthanides), but the d-block starts earlier.' },
    ], answer: 1,
    explain: 'Periods 1–3 are s/p only. The first transition series (3d) sits in period 4.',
  },
  {
    id: 'q03', unit: 'p1-groups', type: 'mcq', skill: 'Families',
    prompt: 'Which element is NOT an alkali metal even though it appears in group 1?',
    options: [
      { text: 'Hydrogen', why: 'Correct: hydrogen is a nonmetal; the alkali metals start at lithium.' },
      { text: 'Lithium', why: 'Lithium is the first alkali metal.' },
      { text: 'Francium', why: 'Francium is the heaviest alkali metal (the lecture’s lower-left landmark).' },
      { text: 'Cesium', why: 'Cesium is an alkali metal.' },
    ], answer: 0,
    explain: 'Hydrogen has one valence electron, so it is placed in group 1, but it is a nonmetal.',
  },
  {
    id: 'q04', unit: 'p1-family-examples', type: 'mcq', skill: 'Family patterns',
    prompt: 'Strontium (group 2) reacts with oxygen. Based on its family, what is the most likely formula of the oxide?',
    options: [
      { text: 'SrO', why: 'Correct: like MgO and CaO, a group 2 metal forms M²⁺ and oxygen forms O²⁻ → 1:1.' },
      { text: 'Sr₂O', why: 'That ratio fits a +1 metal (group 1), e.g. Na₂O.' },
      { text: 'SrO₂', why: 'Would require Sr⁴⁺ with oxide (or a peroxide); not the family pattern taught.' },
      { text: 'Sr₂O₃', why: 'Fits a +3 metal such as Al.' },
    ], answer: 0,
    explain: 'Same group → same formula pattern: MgO, CaO, SrO.',
  },
  {
    id: 'q05', unit: 'p1-metals', type: 'mcq', skill: 'Oxidation states',
    prompt: 'Which change is a reduction?',
    options: [
      { text: 'Fe²⁺ → Fe³⁺', why: 'Oxidation number rises: loss of an electron (oxidation).' },
      { text: 'Fe³⁺ → Fe²⁺', why: 'Correct: gaining one electron lowers the oxidation number from +3 to +2.' },
      { text: 'Na → Na⁺', why: 'Loss of an electron: oxidation.' },
      { text: 'Cl⁻ → ½ Cl₂', why: 'Oxidation number rises from −1 to 0: oxidation.' },
    ], answer: 1,
    explain: 'Reduction = gain of electrons = oxidation number goes DOWN, even if it stays positive.',
  },
  {
    id: 'q06', unit: 'p1-metals', type: 'mcq', skill: 'Metal properties',
    prompt: 'Gold can be hammered into extremely thin sheets without shattering. This property is called:',
    options: [
      { text: 'Ductility', why: 'Ductility is being drawn into a wire.' },
      { text: 'Malleability', why: 'Correct: hammered or pressed into shape.' },
      { text: 'Luster', why: 'Luster is shininess.' },
      { text: 'Electronegativity', why: 'A bonding tendency, not a mechanical property.' },
    ], answer: 1,
    explain: 'Metal cations in an electron sea can slide past one another without breaking the metallic bonding.',
  },
  {
    id: 'q07', unit: 'p1-conductivity', type: 'mcq', skill: 'Conductivity',
    prompt: 'Which best explains why solid sodium conducts electricity?',
    options: [
      { text: 'Its valence electrons are delocalized across the metal lattice and can move under a voltage.', why: 'Correct: conduction is a property of the solid’s mobile electrons.' },
      { text: 'Sodium has partially filled d orbitals.', why: 'Sodium has no occupied d orbitals; s-block metals conduct well.' },
      { text: 'Sodium atoms have a high effective nuclear charge on their valence electron.', why: 'The opposite: low Zeff makes valence electrons easy to release.' },
      { text: 'Na⁺ ions move through the solid.', why: 'In a solid metal, the cations stay at lattice sites; electrons carry the current.' },
    ], answer: 0,
    explain: 'Metals conduct because of a “sea” of delocalized electrons (A3).',
  },
  {
    id: 'q08', unit: 'p1-pull-across-row', type: 'numeric', skill: 'Zeff shortcut',
    prompt: 'Using the lecture shortcut (Zeff ≈ Z − core electrons), estimate the effective nuclear charge felt by a valence electron of phosphorus (Z = 15).',
    answer: 5, tol: 0, unitLabel: '(elementary charges)',
    explain: '15 protons − 10 core electrons (1s² 2s² 2p⁶) ≈ +5. Slater’s rules give about 4.8; the shortcut is for the trend direction.',
  },
  {
    id: 'q09', unit: 'p1-volunteer', type: 'numeric', skill: 'Zeff for an inner shell',
    prompt: 'Shortcut Zeff felt by an electron in shell 2 of aluminum (Z = 13, shells 2, 8, 3)?',
    answer: 11, tol: 0, unitLabel: '(elementary charges)',
    explain: 'Only the two shell-1 electrons are inside shell 2: 13 − 2 = 11. Inner electrons feel far more nuclear charge than valence electrons.',
  },
  {
    id: 'q10', unit: 'p1-volunteer', type: 'mcq', skill: 'Shielding reasoning',
    prompt: 'Moving from Na to Cl across period 3, what stays approximately constant in the lecture model?',
    options: [
      { text: 'The number of core (shielding) electrons, 10', why: 'Correct: 1s² 2s² 2p⁶ throughout period 3.' },
      { text: 'The number of protons', why: 'Protons rise from 11 to 17.' },
      { text: 'The atomic radius', why: 'Radius decreases from Na to Cl.' },
      { text: 'The effective nuclear charge', why: 'Zeff increases across the period.' },
    ], answer: 0,
    explain: 'Same blockers (core), more attackers (protons): net pull rises, atoms shrink.',
  },
  {
    id: 'q11', unit: 'p1-nonmetals', type: 'mcq', skill: 'Trend bundle',
    prompt: 'Compared with sodium, chlorine has a:',
    options: [
      { text: 'Larger radius and lower ionization energy', why: 'Reversed: Cl is smaller with a higher IE.' },
      { text: 'Smaller radius, higher ionization energy, and higher electronegativity', why: 'Correct: higher Zeff across the period tightens the hold on electrons.' },
      { text: 'Smaller radius and lower electronegativity', why: 'Cl’s electronegativity (3.16) is far higher than Na’s (0.93).' },
      { text: 'Larger radius and higher electronegativity', why: 'Radius decreases across a period.' },
    ], answer: 1,
    explain: 'One cause (Zeff ↑ across a period) produces three trends: radius ↓, IE ↑, EN ↑.',
  },
  {
    id: 'q12', unit: 'p1-metalloids', type: 'mcq', skill: 'Group similarity in biology',
    prompt: 'Arsenate disrupts ATP production in glycolysis primarily because it:',
    options: [
      { text: 'Substitutes for phosphate at glyceraldehyde-3-phosphate dehydrogenase, forming an unstable product that hydrolyzes and bypasses the phosphoglycerate kinase ATP step', why: 'Correct: the arsenate ester hydrolyzes to 3-phosphoglycerate, so no ATP is made at that step.' },
      { text: 'Substitutes for nitrogen in amino acids', why: 'Not the mechanism discussed; arsenate mimics phosphate, its group 15 relative.' },
      { text: 'Blocks hexokinase directly', why: 'The lecture’s mechanism concerns the 1,3-BPG step.' },
      { text: 'Oxidizes NADH back to NAD⁺', why: 'NADH is still produced at the GAPDH step.' },
    ], answer: 0,
    explain: 'P and As are in group 15: arsenate (AsO₄³⁻) and phosphate (PO₄³⁻) are both tetrahedral −3 oxyanions.',
  },
  {
    id: 'q13', unit: 'p1-metalloids', type: 'mcq', skill: 'Metalloids',
    prompt: 'Which set lists only commonly accepted metalloids?',
    options: [
      { text: 'B, Si, Ge, As, Sb, Te', why: 'Correct: the usual six.' },
      { text: 'B, C, Si, P', why: 'C and P are nonmetals.' },
      { text: 'Al, Ga, In, Tl', why: 'These are metals (group 13 below boron).' },
      { text: 'Se, Br, Kr', why: 'Nonmetals.' },
    ], answer: 0,
    explain: 'Po and At are boundary cases that tables classify differently (A5).',
  },
  {
    id: 'q14', unit: 'p2-carbon', type: 'mcq', skill: 'Isotopes',
    prompt: 'Carbon-14 differs from carbon-12 in its number of:',
    options: [
      { text: 'Protons', why: 'Both are carbon: 6 protons.' },
      { text: 'Neutrons', why: 'Correct: 8 vs 6 neutrons.' },
      { text: 'Electrons (neutral atoms)', why: 'Neutral carbon always has 6 electrons.' },
      { text: 'Valence electrons', why: 'Isotopes have the same electron arrangement.' },
    ], answer: 1,
    explain: 'Z identifies the element; A = Z + N identifies the isotope. The 12.011 on the table is a weighted average atomic weight.',
  },
  {
    id: 'q15', unit: 'p2-carbon', type: 'mcq', skill: "Hund's rule / quantum numbers",
    prompt: 'Which set of quantum numbers (n, ℓ, mℓ, mₛ) is NOT allowed?',
    options: [
      { text: '(2, 1, 0, +½)', why: 'Allowed: a 2p electron.' },
      { text: '(2, 1, −1, −½)', why: 'Allowed: mℓ ranges −1…+1 for ℓ = 1.' },
      { text: '(2, 2, 0, +½)', why: 'Correct choice: ℓ must be ≤ n − 1, so n = 2 cannot have ℓ = 2.' },
      { text: '(1, 0, 0, −½)', why: 'Allowed: a 1s electron.' },
    ], answer: 2,
    explain: 'ℓ = 0 … n−1; mℓ = −ℓ … +ℓ; mₛ = ±½.',
  },
  {
    id: 'q16', unit: 'p2-carbon', type: 'numeric', skill: "Coulomb's law",
    prompt: 'Two charges attract with force F. If the distance between them is tripled (charges unchanged), the new force is F divided by what number?',
    answer: 9, tol: 0, unitLabel: '',
    explain: 'F ∝ 1/r²: (3)² = 9, so the force becomes F/9.',
  },
  {
    id: 'q17', unit: 'p2-radius', type: 'order', skill: 'Atomic radius ranking',
    prompt: 'Arrange from SMALLEST to LARGEST atomic radius: K, F, P, Na.',
    items: ['F', 'P', 'Na', 'K'], orderLabel: 'smallest → largest',
    explain: 'F (period 2, high Zeff) < P (period 3, right side) < Na (period 3, left) < K (period 4). Calculated radii: 42, 98, 190, 243 pm.',
  },
  {
    id: 'q18', unit: 'p2-radius', type: 'mcq', skill: 'Causes of trends',
    prompt: 'Why is phosphorus larger than nitrogen?',
    options: [
      { text: 'Phosphorus has more valence electrons.', why: 'Both have 5 valence electrons (group 15).' },
      { text: 'Phosphorus’s valence electrons occupy n = 3, one more shell than nitrogen’s n = 2.', why: 'Correct: down a group, an added shell puts the valence electrons farther out.' },
      { text: 'Phosphorus has a lower nuclear charge.', why: 'P has more protons (15 vs 7).' },
      { text: 'Nitrogen is a gas.', why: 'Phase does not determine atomic radius.' },
    ], answer: 1,
    explain: 'Down a group: more shells → larger radius. Across a period: higher Zeff → smaller radius.',
  },
  {
    id: 'q19', unit: 'p2-isoelectronic', type: 'order', skill: 'Isoelectronic ranking',
    prompt: 'Arrange from SMALLEST to LARGEST: O²⁻, Na⁺, F⁻, Mg²⁺.',
    items: ['Mg²⁺', 'Na⁺', 'F⁻', 'O²⁻'], orderLabel: 'smallest → largest',
    explain: 'All have 10 electrons (1s² 2s² 2p⁶). More protons → tighter pull → smaller: Mg²⁺ (12) < Na⁺ (11) < F⁻ (9) < O²⁻ (8).',
  },
  {
    id: 'q20', unit: 'p2-ionic-radius', type: 'mcq', skill: 'Check configurations first',
    prompt: 'Which ion is NOT isoelectronic with neon?',
    options: [
      { text: 'Al³⁺', why: 'Al (13 e⁻) − 3 = 10 electrons: isoelectronic with Ne.' },
      { text: 'Li⁺', why: 'Correct: Li⁺ has 2 electrons (1s²), isoelectronic with helium.' },
      { text: 'N³⁻', why: '7 + 3 = 10 electrons: isoelectronic with Ne.' },
      { text: 'Na⁺', why: '11 − 1 = 10 electrons: isoelectronic with Ne.' },
    ], answer: 1,
    explain: 'This is exactly the trap the lecture corrected (Li⁺ → Na⁺, A8).',
  },
  {
    id: 'q21', unit: 'p2-ion-vs-atom', type: 'mcq', skill: 'Ion vs parent atom',
    prompt: 'Which comparison is correct?',
    options: [
      { text: 'Cl⁻ is smaller than Cl', why: 'An added electron increases repulsion with the same 17 protons: Cl⁻ is larger.' },
      { text: 'Na⁺ is larger than Na', why: 'Na⁺ has lost its entire n = 3 shell: much smaller.' },
      { text: 'O²⁻ is larger than O', why: 'Correct: two extra electrons, still 8 protons.' },
      { text: 'Mg²⁺ and Mg are the same size', why: 'Mg²⁺ has lost its 3s electrons and is much smaller.' },
    ], answer: 2,
    explain: 'Same element: anion > neutral atom > cation.',
  },
  {
    id: 'q22', unit: 'p2-ionization', type: 'mcq', skill: 'IE definition',
    prompt: 'Which equation represents the first ionization energy of calcium?',
    options: [
      { text: 'Ca(s) → Ca⁺(aq) + e⁻', why: 'IE is defined for isolated gaseous atoms, not solids or solutions.' },
      { text: 'Ca(g) → Ca⁺(g) + e⁻', why: 'Correct: neutral, isolated, gaseous, ground-state atom.' },
      { text: 'Ca(g) + e⁻ → Ca⁻(g)', why: 'That is electron attachment (electron affinity).' },
      { text: 'Ca⁺(g) → Ca²⁺(g) + e⁻', why: 'That is the second ionization energy.' },
    ], answer: 1,
    explain: 'IE₁: X(g) → X⁺(g) + e⁻; always requires energy (positive).',
  },
  {
    id: 'q23', unit: 'p2-successive', type: 'mcq', skill: 'Successive IE jump',
    prompt: 'An element’s first five ionization energies (kJ/mol) are 786, 1577, 3232, 4356, 16091. Which group is it most likely in?',
    options: [
      { text: 'Group 2', why: 'Group 2 would show the big jump after the 2nd ionization.' },
      { text: 'Group 13', why: 'Group 13 would jump after the 3rd.' },
      { text: 'Group 14', why: 'Correct: four relatively “cheap” electrons, then a huge jump to the core (this is silicon).' },
      { text: 'Group 16', why: 'Group 16 would have six valence electrons before the jump.' },
    ], answer: 2,
    explain: 'Count the ionizations before the steep jump = number of valence electrons.',
  },
  {
    id: 'q24', unit: 'p2-successive', type: 'mcq', skill: 'Why IE3 jumps for Mg',
    prompt: 'Why is the third ionization energy of magnesium roughly five times its second?',
    options: [
      { text: 'The third electron comes from the filled n = 2 core, which is closer to the nucleus and experiences a much larger Zeff.', why: 'Correct: Mg²⁺ is neon-like; the next electron is a 2p core electron.' },
      { text: 'The third electron is in a 3p orbital.', why: 'Mg has no 3p electrons (…3s²).' },
      { text: 'Mg²⁺ is a noble gas.', why: 'Mg²⁺ has a noble-gas configuration but is an ion, not neon.' },
      { text: 'Electrons get heavier as they are removed.', why: 'Electron mass does not change.' },
    ], answer: 0,
    explain: '3s² → 3s¹ → (2p⁶): the jump marks the boundary between valence and core.',
  },
  {
    id: 'q25', unit: 'p2-ie-graph', type: 'mcq', skill: 'IE graph exceptions',
    prompt: 'Boron has a lower first ionization energy than beryllium because:',
    options: [
      { text: 'Boron’s electron is removed from a 2p orbital, which is higher in energy and slightly more shielded than Be’s 2s.', why: 'Correct: subshell matters, not only Zeff.' },
      { text: 'Boron has fewer protons.', why: 'Boron has 5 protons, beryllium 4.' },
      { text: 'Boron’s electron is in a new shell.', why: 'Both remove an n = 2 electron.' },
      { text: 'Beryllium is a noble gas.', why: 'Beryllium is an alkaline earth metal.' },
    ], answer: 0,
    explain: 'The two textbook dips: Be > B (2p vs 2s) and N > O (paired 2p electron repelled by its partner).',
  },
  {
    id: 'q26', unit: 'p2-ie-graph', type: 'mcq', skill: 'IE graph peaks',
    prompt: 'On a plot of first ionization energy vs atomic number, the highest point in each period belongs to the:',
    options: [
      { text: 'Alkali metal', why: 'Alkali metals are the minima.' },
      { text: 'Halogen', why: 'High, but below the noble gas of the same period.' },
      { text: 'Noble gas', why: 'Correct: full valence shell, highest Zeff in the period.' },
      { text: 'Transition metal', why: 'Transition metals sit in the middle with moderate values.' },
    ], answer: 2,
    explain: 'Peaks at He, Ne, Ar, Kr, Xe; sharp drops to the next alkali metal.',
  },
  {
    id: 'q27', unit: 'p2-electron-affinity', type: 'mcq', skill: 'Electron affinity exception',
    prompt: 'Which halogen releases the most energy when a gaseous atom gains an electron?',
    options: [
      { text: 'Fluorine', why: 'F’s compact 2p region crowds the incoming electron; its EA (328 kJ/mol) is below chlorine’s.' },
      { text: 'Chlorine', why: 'Correct: about 349 kJ/mol released.' },
      { text: 'Bromine', why: 'About 325 kJ/mol: less than Cl.' },
      { text: 'Iodine', why: 'About 295 kJ/mol.' },
    ], answer: 1,
    explain: 'EA is irregular down groups; Cl > F is the classic exception (A10).',
  },
  {
    id: 'q28', unit: 'p2-electron-affinity', type: 'mcq', skill: 'Sign conventions',
    prompt: 'A table lists the electron affinity of sulfur as −200 kJ/mol. This means:',
    options: [
      { text: 'Adding an electron to S(g) requires 200 kJ/mol.', why: 'A negative ΔE means energy is released, not required.' },
      { text: 'Adding an electron to S(g) releases 200 kJ/mol.', why: 'Correct: signed ΔE convention.' },
      { text: 'Removing an electron from S(g) releases 200 kJ/mol.', why: 'That would be ionization, which always requires energy.' },
      { text: 'Sulfur cannot form anions.', why: 'S readily forms S²⁻ in compounds; S⁻(g) is stable.' },
    ], answer: 1,
    explain: 'Check whether a question uses “energy released” (positive) or ΔE (negative when released).',
  },
  {
    id: 'q29', unit: 'p2-electronegativity', type: 'mcq', skill: 'Bond polarity',
    prompt: 'In the H–F bond, which statement is correct?',
    options: [
      { text: 'H is δ− because it is smaller.', why: 'Size does not decide; F is far more electronegative.' },
      { text: 'F is δ− and H is δ+.', why: 'Correct: F (3.98) pulls the shared pair harder than H (2.20).' },
      { text: 'The bond is nonpolar because both atoms are nonmetals.', why: 'ΔEN ≈ 1.8: strongly polar.' },
      { text: 'The bond is ionic, so HF is a salt.', why: 'HF is a polar covalent molecule despite ΔEN ≈ 1.8 (A11).' },
    ], answer: 1,
    explain: 'The more electronegative atom carries partial negative charge.',
  },
  {
    id: 'q30', unit: 'p2-electronegativity', type: 'mcq', skill: 'Molecular polarity',
    prompt: 'CCl₄ has four polar C–Cl bonds. The molecule is:',
    options: [
      { text: 'Polar, because each bond is polar', why: 'Bond polarity alone does not determine molecular polarity.' },
      { text: 'Nonpolar, because the tetrahedral bond dipoles cancel', why: 'Correct: symmetric geometry → net dipole of zero.' },
      { text: 'Ionic', why: 'ΔEN(C–Cl) ≈ 0.6: polar covalent bonds.' },
      { text: 'Nonpolar, because C and Cl have equal electronegativity', why: 'C 2.55, Cl 3.16: not equal.' },
    ], answer: 1,
    explain: 'Polar bonds + symmetric geometry → nonpolar molecule (like CO₂).',
  },
  {
    id: 'q31', unit: 'p2-en-difference', type: 'mcq', skill: 'ΔEN cutoffs',
    prompt: 'Using the lecture convention (ΔEN < 0.5 nonpolar; 0.5–1.7 polar; ≥ 1.7 ionic) and EN values C 2.55, H 2.20, O 3.44, K 0.82, Cl 3.16, which bond is classified as ionic?',
    options: [
      { text: 'C–H', why: 'ΔEN 0.35: nonpolar.' },
      { text: 'O–H', why: 'ΔEN 1.24: polar covalent.' },
      { text: 'K–Cl', why: 'Correct: ΔEN 2.34 ≥ 1.7.' },
      { text: 'C–O', why: 'ΔEN 0.89: polar covalent.' },
    ], answer: 2,
    explain: 'Subtract smaller from larger; remember the cutoffs are approximate (HF is a covalent exception).',
  },
  {
    id: 'q32', unit: 'p2-en-difference', type: 'order', skill: 'EN ranking',
    prompt: 'Arrange from LOWEST to HIGHEST electronegativity: O, Cs, C, F.',
    items: ['Cs', 'C', 'O', 'F'], orderLabel: 'lowest → highest',
    explain: 'Cs ≈ 0.79, C 2.55, O 3.44, F 3.98: EN increases up and to the right.',
  },
  {
    id: 'q33', unit: 'p2-families', type: 'mcq', skill: 'Family facts',
    prompt: 'Which pair of elements are liquids at room temperature and pressure?',
    options: [
      { text: 'Bromine and mercury', why: 'Correct.' },
      { text: 'Chlorine and bromine', why: 'Chlorine is a gas.' },
      { text: 'Iodine and mercury', why: 'Iodine is a solid.' },
      { text: 'Fluorine and gallium', why: 'Fluorine is a gas; gallium melts at ~30 °C, just above typical room temperature.' },
    ], answer: 0,
    explain: 'Halogen phases: F₂, Cl₂ gases; Br₂ liquid; I₂ solid. Mercury is the liquid metal.',
  },
  {
    id: 'q34', unit: 'p2-families', type: 'mcq', skill: 'ROS / respiratory burst',
    prompt: 'During the neutrophil respiratory burst, hypochlorous acid (HOCl) is produced by:',
    options: [
      { text: 'Myeloperoxidase acting on H₂O₂ and Cl⁻', why: 'Correct.' },
      { text: 'Catalase acting on O₂', why: 'Catalase breaks H₂O₂ down to water and O₂.' },
      { text: 'NADPH oxidase acting on Cl₂', why: 'NADPH oxidase reduces O₂ to superoxide.' },
      { text: 'Superoxide dismutase acting on HCl', why: 'SOD converts superoxide to H₂O₂ and O₂.' },
    ], answer: 0,
    explain: 'NADPH oxidase: O₂ → O₂•⁻; dismutation → H₂O₂; MPO: H₂O₂ + Cl⁻ → HOCl.',
  },
  {
    id: 'q35', unit: 'p2-emission', type: 'mcq', skill: 'Excited states',
    prompt: 'Which configuration represents an EXCITED state of a neutral sodium atom?',
    options: [
      { text: '1s² 2s² 2p⁶ 3s¹', why: 'This is the ground state.' },
      { text: '1s² 2s² 2p⁶ 3p¹', why: 'Correct: 11 electrons, but the outer electron is in 3p while 3s is empty.' },
      { text: '1s² 2s² 2p⁶', why: 'Only 10 electrons: that is Na⁺, not an excited Na atom.' },
      { text: '1s² 2s² 2p⁶ 3s²', why: '12 electrons: that would be Na⁻.' },
    ], answer: 1,
    explain: 'Excited = same electron count, but an electron is higher than in the ground state. Na’s 3p → 3s drop emits its yellow 589 nm light.',
  },
  {
    id: 'q36', unit: 'p2-emission', type: 'mcq', skill: 'E = hν',
    prompt: 'An electron drops between two levels separated by a larger energy gap than before. The emitted photon has:',
    options: [
      { text: 'Higher frequency and shorter wavelength', why: 'Correct: E = hν = hc/λ.' },
      { text: 'Lower frequency and longer wavelength', why: 'That would be a smaller gap.' },
      { text: 'Higher frequency and longer wavelength', why: 'Frequency and wavelength are inversely related (c = λν).' },
      { text: 'The same frequency', why: 'Photon energy equals the gap, so a different gap gives a different frequency.' },
    ], answer: 0,
    explain: 'Bigger ΔE → bigger ν → smaller λ (toward blue/UV).',
  },
  {
    id: 'q37', unit: 'p2-copper-d', type: 'mcq', skill: '4s before 3d',
    prompt: 'What is the electron configuration of Fe²⁺?',
    options: [
      { text: '[Ar] 3d⁴ 4s²', why: 'Transition-metal cations lose 4s electrons first.' },
      { text: '[Ar] 3d⁶', why: 'Correct: Fe [Ar] 3d⁶ 4s² loses both 4s electrons.' },
      { text: '[Ar] 3d⁵ 4s¹', why: 'Removes one 3d and one 4s; not the rule.' },
      { text: '[Ar] 4s² 3d⁶', why: 'That is neutral Fe (26 electrons), not Fe²⁺.' },
    ], answer: 1,
    explain: 'Fill 4s before 3d, but remove 4s before 3d when forming cations (A13).',
  },
  {
    id: 'q38', unit: 'p2-crystal-field', type: 'mcq', skill: 'Color by absorption',
    prompt: 'An aqueous Cu²⁺ solution looks blue in room light because it:',
    options: [
      { text: 'Emits blue light as excited electrons drop back down', why: 'This is the lecture’s corrected error: the solution is not glowing.' },
      { text: 'Absorbs mainly red-orange light (a d–d transition) and transmits the remaining blue', why: 'Correct: selective absorption; you see the complementary color.' },
      { text: 'Reflects blue light from sulfate ions', why: 'Sulfate is colorless; the color comes from hydrated Cu²⁺.' },
      { text: 'Converts heat from the solution into blue photons', why: 'Ambient light, not the solution’s own energy, drives the transition.' },
    ], answer: 1,
    explain: 'Ligands split the d orbitals (octahedral: 3 lower, 2 higher); the gap matches visible light, which is absorbed (A14).',
  },
  {
    id: 'q39', unit: 'p2-crystal-field', type: 'numeric', skill: 'Orbital counts',
    prompt: 'How many orbitals are in a d subshell?',
    answer: 5, tol: 0, unitLabel: 'orbitals',
    explain: 's has 1, p has 3, d has 5, f has 7 (2ℓ + 1).',
  },
];
