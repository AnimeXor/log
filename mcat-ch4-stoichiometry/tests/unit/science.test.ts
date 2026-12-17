import { describe, expect, it } from 'vitest';
import { ELEMENTS, AVOGADRO, AVOGADRO_4SF } from '../../src/science/elements';
import { FormulaError, formulaUnicode, molarMass, parseFormula, totalAtoms } from '../../src/science/formula';
import { gcdAll, isSmallestWholeNumbers, ledger, parseEquation, withCoefs } from '../../src/science/equation';
import { formalCharge } from '../../src/science/formalCharge';
import { longDivision, simplifySteps } from '../../src/science/fraction';
import { conversionPath, convert, sci } from '../../src/science/units';
import { LAB_BANK } from '../../src/data/labBank';
import { QUIZ_EQUATIONS, QUIZ_EQUATIONS_OK } from '../../src/data/quiz';

describe('formula parsing', () => {
  it('counts atoms, including parentheses and charges', () => {
    expect(parseFormula('C6H12O6').counts).toEqual({ C: 6, H: 12, O: 6 });
    expect(parseFormula('Cu(NO3)2').counts).toEqual({ Cu: 1, N: 2, O: 6 });
    const dichromate = parseFormula('Cr2O7^2-');
    expect(dichromate.counts).toEqual({ Cr: 2, O: 7 });
    expect(dichromate.charge).toBe(-2);
    expect(parseFormula('NH4^+').charge).toBe(1);
    expect(parseFormula('PO4^3-').charge).toBe(-3);
    expect(totalAtoms('C6H12O6')).toBe(24);
  });
  it('rejects unknown elements', () => {
    expect(() => parseFormula('Xx2')).toThrow(FormulaError);
  });
  it('renders unicode subscripts and superscripts', () => {
    expect(formulaUnicode('Cr2O7^2-')).toBe('Cr₂O₇²⁻');
    expect(formulaUnicode('H2O')).toBe('H₂O');
  });
});

describe('molar masses', () => {
  it('matches the lecture’s rounded arithmetic', () => {
    expect(molarMass('C6H12O6', 'rounded')).toBe(180);
    expect(molarMass('H2O', 'rounded')).toBe(18);
    expect(molarMass('MgCl2', 'rounded')).toBe(95);
    expect(molarMass('CO2', 'rounded')).toBe(44);
  });
  it('matches IUPAC standard atomic weights to 0.01 g/mol', () => {
    expect(molarMass('C6H12O6')).toBeCloseTo(180.156, 2);
    expect(molarMass('H2CO3')).toBeCloseTo(62.024, 2);
    expect(molarMass('H2SO4')).toBeCloseTo(98.07, 2);
    expect(molarMass('NaCl')).toBeCloseTo(58.44, 2);
  });
  it('mass percent of glucose: C 40 %, O 53.3 %', () => {
    const M = molarMass('C6H12O6', 'rounded');
    expect((6 * 12) / M).toBeCloseTo(0.4, 6);
    expect((6 * 16) / M).toBeCloseTo(0.5333, 4);
  });
  it('carbon’s table value sits between its isotopes', () => {
    expect(ELEMENTS.C!.weight).toBeGreaterThan(12);
    expect(ELEMENTS.C!.weight).toBeLessThan(12.02);
  });
});

describe('balancing', () => {
  it.each(LAB_BANK)('lab answer for $src is balanced and fully reduced', ({ src, answer }) => {
    const eq = withCoefs(parseEquation(src), answer);
    expect(ledger(eq).balanced).toBe(true);
    expect(isSmallestWholeNumbers(eq)).toBe(true);
    expect(gcdAll(answer)).toBe(1);
  });
  it('quiz equations are balanced', () => {
    expect(QUIZ_EQUATIONS.length).toBeGreaterThan(0);
    expect(QUIZ_EQUATIONS_OK).toBe(true);
  });
  it('detects an unbalanced equation and a non-reduced one', () => {
    const raw = parseEquation('H2 + O2 -> H2O');
    expect(ledger(raw).balanced).toBe(false);
    const doubled = withCoefs(raw, [4, 2, 4]);
    expect(ledger(doubled).balanced).toBe(true);
    expect(isSmallestWholeNumbers(doubled)).toBe(false);
  });
  it('the lecture’s nonane combustion: 1 C9H20 + 14 O2 → 10 H2O + 9 CO2', () => {
    const eq = withCoefs(parseEquation('C9H20 + O2 -> H2O + CO2'), [1, 14, 10, 9]);
    const lg = ledger(eq);
    expect(lg.rows.find((r) => r.element === 'O')).toMatchObject({ left: 28, right: 28 });
    expect(lg.balanced).toBe(true);
  });
});

describe('fractions and division (Parts 7–10)', () => {
  it('48/180 reduces to 4/15 by ÷2, ÷2, ÷3', () => {
    const steps = simplifySteps(48, 180, [2, 2, 3]);
    expect(steps.at(-1)).toMatchObject({ num: 4, den: 15 });
    expect(steps.map((s) => s.dividedBy)).toEqual([undefined, 2, 2, 3]);
  });
  it('a missing factor is still divided out', () => {
    expect(simplifySteps(48, 180).at(-1)).toMatchObject({ num: 4, den: 15, dividedBy: 12 });
  });
  it('refuses a factor that does not divide both parts', () => {
    expect(() => simplifySteps(48, 180, [5])).toThrow();
  });
  it('4 ÷ 15 = 0.2666…', () => {
    expect(longDivision(4, 15, 4).digits).toBe('2666');
  });
});

describe('unit conversions', () => {
  it('moles are always the hub', () => {
    expect(conversionPath('grams', 'particles').map((s) => s.to)).toEqual(['moles', 'particles']);
    expect(conversionPath('particles', 'grams').map((s) => s.to)).toEqual(['moles', 'grams']);
    expect(conversionPath('moles', 'moles')).toEqual([]);
  });
  it('48 g glucose → 0.2667 mol → 1.606 × 10²³ molecules', () => {
    expect(convert(48, 'grams', 'moles', 180)).toBeCloseTo(4 / 15, 10);
    expect(convert(48, 'grams', 'particles', 180)).toBeCloseTo((4 / 15) * 6.022e23, -18);
    expect(sci(convert(48, 'grams', 'particles', 180))).toBe('1.606 × 10²³');
  });
  it('round-trips', () => {
    const n = convert(convert(2.5, 'moles', 'grams', 98.07), 'grams', 'moles', 98.07);
    expect(n).toBeCloseTo(2.5, 12);
  });
  it('Avogadro constants', () => {
    expect(AVOGADRO).toBe(6.02214076e23);
    expect(AVOGADRO_4SF).toBe(6.022e23);
  });
});

describe('formal charge = valence − (bond lines + dots)', () => {
  it('matches the lecture’s worked atoms', () => {
    expect(formalCharge('O', 1, 6)).toBe(-1); // single-bonded O with three lone pairs
    expect(formalCharge('O', 2, 4)).toBe(0);
    expect(formalCharge('Cl', 4, 2)).toBe(1); // chlorate drawn with all single bonds
    expect(formalCharge('N', 4, 0)).toBe(1); // ammonium N
    expect(formalCharge('C', 3, 2)).toBe(-1); // cyanide C
  });
  it('uses the highest-oxidation valence counts for Cr and Mn', () => {
    expect(ELEMENTS.Cr!.valence).toBe(6);
    expect(ELEMENTS.Mn!.valence).toBe(7);
  });
});
