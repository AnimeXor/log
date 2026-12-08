import { NOTES_SHA256 } from './lectureRecord.generated';
import { ELEMENT_SOURCE_SHA256 } from './elements.generated';

/** Asset manifest and attribution: [what, source, notes]. Shown on Sources & audit and in docs/REPORT.md. */
export const SOURCES: Array<[string, string, string]> = [
  ['Lecture content', 'Your supplied notes, “MCAT General Chemistry Chapter 2 · The Periodic Table” (Part 1 38:24, Part 2 54:57), including accuracy notes A1–A14. Every timestamped line is reproduced verbatim.', `sha256 ${NOTES_SHA256.slice(0, 16)}…`],
  ['Element data', 'Periodic-Table-JSON (github.com/Bowserinator/Periodic-Table-JSON), compiled from Wikipedia; CC BY-SA. Fields used: name, mass, positions, block, phase, configuration, shells, Pauling electronegativity, electron affinity, ionization energies. “Aluminium” is displayed as “Aluminum” (American spelling).', `sha256 ${ELEMENT_SOURCE_SHA256.slice(0, 16)}…`],
  ['Ionization energies', 'NIST/CRC-derived values as carried by Wikipedia (kJ/mol). Magnesium values checked against accuracy note A9: 738, 1451, 7733 kJ/mol.', 'via element data'],
  ['Atomic radii', 'Calculated: E. Clementi, D. L. Raimondi, W. P. Reinhardt, J. Chem. Phys. 47, 1300 (1967). Empirical: J. C. Slater, J. Chem. Phys. 41, 3199 (1964). Covalent: P. Pyykkö, M. Atsumi, Chem. Eur. J. 15, 186 (2009).', 'via element data'],
  ['Ionic radii', 'R. D. Shannon, Acta Cryst. A32, 751–767 (1976), six-coordinate effective ionic radii.', 'typed in, 12 ions'],
  ['Shielding', 'J. C. Slater, Phys. Rev. 36, 57 (1930): Slater’s rules for Zeff, shown beside the lecture’s Z − core shortcut.', 'implemented in code'],
  ['Constants', 'CODATA 2018 exact SI values: h, c, e, Nₐ; Coulomb constant k = 8.9875517923 × 10⁹ N·m²/C².', 'implemented in code'],
  ['Spectral lines', 'Neon visible lines 585.2, 640.2 and 703.2 nm (NIST Atomic Spectra Database, Ne I). Sodium D line ≈ 589 nm. Aqueous Cu²⁺ absorption maximum ≈ 800 nm (broad d–d band).', 'typed in from standard tables, rounded; the NIST site could not be reached from the build environment'],
  ['Color of light', 'Wavelength-to-screen-color uses Dan Bruton’s piecewise approximation; screens cannot show spectral colors exactly.', 'approximation'],
  ['Teaching references cited by the notes', 'OpenStax Chemistry 2e; IUPAC Gold Book (links inside accuracy notes).', 'links'],
  ['Fonts', 'Archivo and Inter from Google Fonts (SIL Open Font License); system fonts are used if they cannot load.', 'external stylesheet'],
  ['Images', 'None. Every diagram, atom, chart and animation is drawn in code (SVG) for this app.', 'no image assets'],
];

/** Model assumptions and simplifications. */
export const ASSUMPTIONS: string[] = [
  'Shell (Bohr-style) pictures show how many electrons sit in each shell. They are bookkeeping, not orbits; scenes say so. Cloud pictures show probability density qualitatively.',
  'The lecture’s Zeff shortcut (Z − inner-shell electrons) ignores same-shell shielding and penetration. Slater’s rules are shown beside it as a better estimate. Neither is an exact quantum-mechanical result.',
  'Sizes drawn “to scale” use calculated radii (Clementi) for neutral-atom trends. Ion comparisons pair Shannon ionic radii with Slater empirical atomic radii; these are different definitions and the scenes label them.',
  'Electron motion in animations (orbiting dots, drifting electron sea, gas molecules) is illustrative, deterministic and slowed down by many orders of magnitude.',
  'Bond classification uses the lecture’s classroom cutoffs (ΔEN < 0.5 nonpolar, 0.5 to < 1.7 polar, ≥ 1.7 ionic). The lecture left exactly 0.5 unassigned; the app places it with polar and flags it. HF (ΔEN ≈ 1.78) is shown as the standard exception.',
  'Electron affinity is shown as energy released (positive = favorable). Where a dataset value is zero or negative the anion is unbound or only estimated; the app says so instead of coloring it as a trend value.',
  'Metalloids: B, Si, Ge, As, Sb, Te. Polonium and astatine are drawn as boundary cases because textbooks disagree. Elements 104 and up are shown faded because their properties are largely predicted.',
  'Cation configurations remove electrons from the highest n first (4s before 3d). Anions add electrons in Aufbau order. Ground states for exceptions such as Cr and Cu come from the dataset.',
  'Photon colors on screen are approximate. Energies use E = hν = hc/λ with CODATA constants.',
  'The molecule the lecturer drew while discussing polar bonds in a nonpolar molecule is not identified in the notes; CO₂ is used as a labeled stand-in.',
  'The empirical-radius column is left blank for the noble gases: the source values there (for example He 120 pm, Ar 71 pm) mix van der Waals and other estimates and are not comparable with bonded radii.',
  'The electron-affinity heat map leaves the lanthanides and actinides uncolored because their values are sparse and uncertain.',
  'Neon energy levels are rounded standard values (3s ≈ 16.7 eV, 3p ≈ 18.7 eV, ionization 21.56 eV). “3s” and “3p” each stand for a group of closely spaced levels.',
  'Ball-and-stick oxyanions use typical X–O bond lengths (P–O ≈ 154 pm, As–O ≈ 169 pm, N–O ≈ 125 pm) with shrunken balls so the bonds stay visible.',
];
