import { describe, expect, it } from 'vitest';
import { ELEMENTS, mustEl, mainGroupValence } from './elements';
import { parseConfig, electronCount, ionConfig, formatConfig, sameConfig, hundBoxes, allowedMl, isValidQuantumSet, shellCounts, isExcited, AUFBAU, label } from './config';
import { zeffShortcut, slater } from './zeff';
import { photonFromWavelength, coulombForceN, wavelengthFromEnergyEv, region } from './physics';
import { classifyBond, deltaEN, CUTOFF_EXCEPTIONS } from './bonds';
import { advance, seg, stageAt } from './timeline';
import { IONIC_RADII, ionRadius } from '../data/ionicRadii';
import { LECTURE_BULLETS, LECTURE_SECTIONS, ACCURACY_NOTES } from '../data/lectureRecord.generated';

const cfg = (s: string) => parseConfig(mustEl(s).config);

describe('element dataset integrity', () => {
  it('has 118 elements with unique symbols and Z = index + 1', () => {
    expect(ELEMENTS.length).toBe(118);
    ELEMENTS.forEach((e, i) => expect(e.z).toBe(i + 1));
    expect(new Set(ELEMENTS.map((e) => e.symbol)).size).toBe(118);
  });
  it('every ground-state configuration contains Z electrons', () => {
    for (const e of ELEMENTS) expect(electronCount(parseConfig(e.config)), e.symbol).toBe(e.z);
  });
  it('shell counts agree with configuration for Z ≤ 36', () => {
    for (const e of ELEMENTS.filter((x) => x.z <= 36)) expect(shellCounts(parseConfig(e.config)), e.symbol).toEqual([...e.shells]);
  });
  it('known ground-state exceptions are present (Cr, Cu)', () => {
    expect(formatConfig(cfg('Cr'), 'shell')).toContain('3d⁵ 4s¹');
    expect(formatConfig(cfg('Cu'), 'shell')).toContain('3d¹⁰ 4s¹');
  });
  it('Mg successive ionization energies match NIST-derived values quoted in A9 (738, 1451, 7733 kJ/mol)', () => {
    const mg = mustEl('Mg');
    expect(mg.ie[0]).toBeCloseTo(738, -0.5);
    expect(Math.abs(mg.ie[1] - 1451)).toBeLessThan(1);
    expect(Math.abs(mg.ie[2] - 7733)).toBeLessThan(1);
  });
  it('Pauling electronegativity landmarks (lecture rounded values)', () => {
    expect(mustEl('F').en).toBeCloseTo(3.98, 2);
    expect(mustEl('Cs').en).toBeCloseTo(0.79, 2);
    expect(Math.abs((mustEl('B').en ?? 0) - 2.0)).toBeLessThan(0.1);
    expect(Math.abs((mustEl('C').en ?? 0) - 2.5)).toBeLessThan(0.1);
    expect(Math.abs((mustEl('N').en ?? 0) - 3.0)).toBeLessThan(0.1);
    expect(Math.abs((mustEl('O').en ?? 0) - 3.5)).toBeLessThan(0.1);
    expect(Math.abs((mustEl('Br').en ?? 0) - 3.0)).toBeLessThan(0.1);
    expect(mustEl('H').en).toBeCloseTo(2.2, 2);
  });
  it('chlorine releases more energy on electron gain than fluorine (A10)', () => {
    expect(mustEl('Cl').ea!).toBeGreaterThan(mustEl('F').ea!);
  });
  it('calculated atomic radius decreases across periods 2 and 3 and increases down groups 1 and 17', () => {
    const row = (syms: string[]) => syms.map((s) => mustEl(s).rCalc!);
    const dec = (a: number[]) => a.every((v, i) => i === 0 || v < a[i - 1]);
    expect(dec(row(['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne']))).toBe(true);
    expect(dec(row(['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar']))).toBe(true);
    expect(dec(row(['Fr', 'Cs', 'Rb', 'K', 'Na', 'Li']).filter(Boolean))).toBe(true);
    expect(dec(row(['I', 'Br', 'Cl', 'F']))).toBe(true);
    expect(mustEl('P').rCalc!).toBeGreaterThan(mustEl('N').rCalc!);
  });
  it('first ionization energy peaks at the noble gas of each period 1–5 and shows the textbook dips', () => {
    for (const [a, b] of [[1, 2], [3, 10], [11, 18], [19, 36], [37, 54]]) {
      const slice = ELEMENTS.filter((e) => e.z >= a && e.z <= b);
      const max = slice.reduce((m, e) => (e.ie[0] > m.ie[0] ? e : m));
      expect(max.family).toBe('noble');
    }
    const ie = (s: string) => mustEl(s).ie[0];
    expect(ie('Be')).toBeGreaterThan(ie('B'));
    expect(ie('N')).toBeGreaterThan(ie('O'));
    expect(ie('Mg')).toBeGreaterThan(ie('Al'));
    expect(ie('P')).toBeGreaterThan(ie('S'));
  });
  it('main-group valence counts follow groups 1, 2, 13–18 with He = 2', () => {
    expect(mainGroupValence(mustEl('Na'))).toBe(1);
    expect(mainGroupValence(mustEl('Mg'))).toBe(2);
    expect(mainGroupValence(mustEl('Al'))).toBe(3);
    expect(mainGroupValence(mustEl('Cl'))).toBe(7);
    expect(mainGroupValence(mustEl('Ar'))).toBe(8);
    expect(mainGroupValence(mustEl('He'))).toBe(2);
    expect(mainGroupValence(mustEl('Fe'))).toBeNull();
  });
  it('metalloid set matches the usual six plus boundary flags for Po and At (A5)', () => {
    const m = ELEMENTS.filter((e) => e.cls === 'metalloid' && !e.boundary).map((e) => e.symbol);
    expect(m).toEqual(['B', 'Si', 'Ge', 'As', 'Sb', 'Te']);
    expect(mustEl('Po').boundary && mustEl('At').boundary).toBe(true);
    expect(mustEl('H').cls).toBe('nonmetal');
  });
  it('room-temperature liquids are Br and Hg (lecture 44:15–44:30)', () => {
    expect(ELEMENTS.filter((e) => e.phase === 'Liquid' && e.z < 100).map((e) => e.symbol).sort()).toEqual(['Br', 'Hg']);
  });
});

describe('electron configurations and ions', () => {
  it('Aufbau order starts 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d', () => {
    expect(AUFBAU.slice(0, 10).map(label)).toEqual(['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d']);
  });
  it('O²⁻, F⁻, Ne, Na⁺ and Mg²⁺ are isoelectronic: 1s² 2s² 2p⁶', () => {
    const ne = cfg('Ne');
    for (const [s, q] of [['O', -2], ['F', -1], ['Na', 1], ['Mg', 2]] as const) {
      expect(sameConfig(ionConfig(cfg(s), q), ne), s).toBe(true);
      expect(electronCount(ionConfig(cfg(s), q))).toBe(10);
    }
    expect(formatConfig(ne)).toBe('1s² 2s² 2p⁶');
  });
  it('Li⁺ has the helium configuration, not neon (A8)', () => {
    expect(sameConfig(ionConfig(cfg('Li'), 1), cfg('He'))).toBe(true);
    expect(sameConfig(ionConfig(cfg('Li'), 1), cfg('Ne'))).toBe(false);
  });
  it('first-row transition metals lose 4s before 3d (A13)', () => {
    expect(formatConfig(ionConfig(cfg('Fe'), 2), 'shell')).toBe('1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁶');
    expect(formatConfig(ionConfig(cfg('Fe'), 3), 'shell')).toBe('1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁵');
    expect(formatConfig(ionConfig(cfg('Cu'), 2), 'shell')).toBe('1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁹');
  });
  it('Mg loses 3s electrons first, then the third electron comes from 2p (Part 2, 28:00–29:25)', () => {
    expect(formatConfig(ionConfig(cfg('Mg'), 1))).toBe('1s² 2s² 2p⁶ 3s¹');
    expect(formatConfig(ionConfig(cfg('Mg'), 3))).toBe('1s² 2s² 2p⁵');
  });
  it("Hund's rule places carbon's two 2p electrons in separate orbitals with parallel spin", () => {
    expect(hundBoxes(1, 2)).toEqual([{ up: true, down: false }, { up: true, down: false }, { up: false, down: false }]);
    expect(hundBoxes(1, 4)).toEqual([{ up: true, down: true }, { up: true, down: false }, { up: true, down: false }]);
  });
  it('quantum-number rules: 2p allows mℓ = −1, 0, +1; s/p/d have 1/3/5 orbitals', () => {
    expect(allowedMl(1)).toEqual([-1, 0, 1]);
    expect([0, 1, 2].map((l) => allowedMl(l).length)).toEqual([1, 3, 5]);
    expect(isValidQuantumSet(2, 1, 0, 0.5)).toBe(true);
    expect(isValidQuantumSet(2, 2, 0, 0.5)).toBe(false);
    expect(isValidQuantumSet(2, 1, 2, 0.5)).toBe(false);
  });
  it('excited-state detection compares with the ground state (A13)', () => {
    expect(isExcited(cfg('Ne'), parseConfig('1s2 2s2 2p5 3s1'))).toBe(true);
    expect(isExcited(cfg('Ne'), parseConfig('1s2 2s2 2p6'))).toBe(false);
  });
});

describe('effective nuclear charge', () => {
  const sc = (s: string) => [...mustEl(s).shells];
  it('lecture shortcut values', () => {
    expect(zeffShortcut(10, sc('Ne'), 2)).toBe(8);
    expect(zeffShortcut(11, sc('Na'), 3)).toBe(1);
    expect(zeffShortcut(12, sc('Mg'), 3)).toBe(2);
    expect(zeffShortcut(13, sc('Al'), 3)).toBe(3);
    expect(zeffShortcut(13, sc('Al'), 2)).toBe(11);
    expect(zeffShortcut(17, sc('Cl'), 3)).toBe(7);
    expect(zeffShortcut(7, sc('N'), 2)).toBe(5);
  });
  it("Slater's rules reproduce published textbook examples", () => {
    expect(slater(11, cfg('Na'), 3, 0).zeff).toBeCloseTo(2.2, 6);
    expect(slater(17, cfg('Cl'), 3, 1).zeff).toBeCloseTo(6.1, 6);
    expect(slater(10, cfg('Ne'), 2, 1).zeff).toBeCloseTo(5.85, 6);
    expect(slater(6, cfg('C'), 2, 1).zeff).toBeCloseTo(3.25, 6);
    expect(slater(30, cfg('Zn'), 4, 0).zeff).toBeCloseTo(4.35, 6);
    expect(slater(26, cfg('Fe'), 3, 2).zeff).toBeCloseTo(6.25, 6);
    expect(slater(26, cfg('Fe'), 4, 0).zeff).toBeCloseTo(3.75, 6);
  });
  it('Slater Zeff on the valence electron increases across period 3', () => {
    const syms = ['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar'];
    const vals = syms.map((s) => { const e = mustEl(s); const l = e.group <= 2 ? 0 : 1; return slater(e.z, cfg(s), 3, l).zeff; });
    vals.forEach((v, i) => i && expect(v).toBeGreaterThan(vals[i - 1]));
  });
});

describe('physics helpers', () => {
  it('E = hc/λ: 640.22 nm neon red line ≈ 1.937 eV; 585.25 nm ≈ 2.119 eV', () => {
    expect(photonFromWavelength(640.22).energyEv).toBeCloseTo(1239.84198 / 640.22, 4);
    expect(photonFromWavelength(585.25).energyEv).toBeCloseTo(2.1185, 3);
    expect(wavelengthFromEnergyEv(photonFromWavelength(500).energyEv)).toBeCloseTo(500, 6);
    expect(region(74)).toBe('ultraviolet');
    expect(() => photonFromWavelength(0)).toThrow();
  });
  it("Coulomb's law: proton–electron at 52.9 pm ≈ 8.24 × 10⁻⁸ N, inverse square", () => {
    expect(coulombForceN(1, 1, 52.9)).toBeCloseTo(8.24e-8, 9);
    expect(coulombForceN(1, 1, 100) / coulombForceN(1, 1, 200)).toBeCloseTo(4, 9);
    expect(() => coulombForceN(1, 1, 0)).toThrow();
  });
});

describe('bond polarity convention', () => {
  it('classifies lecture examples', () => {
    const en = (s: string) => mustEl(s).en!;
    expect(classifyBond(deltaEN(en('C'), en('H')))).toBe('nonpolar covalent');
    expect(classifyBond(deltaEN(en('O'), en('H')))).toBe('polar covalent');
    expect(classifyBond(deltaEN(en('Na'), en('Cl')))).toBe('ionic (by the 1.7 convention)');
    expect(deltaEN(en('H'), en('F'))).toBeCloseTo(1.78, 2);
    expect(CUTOFF_EXCEPTIONS['H-F']).toBeTruthy();
    expect(classifyBond(0.5)).toBe('polar covalent');
    expect(() => classifyBond(-1)).toThrow();
  });
});

describe('ionic radii', () => {
  it('isoelectronic order Mg²⁺ < Na⁺ < F⁻ < O²⁻ (A8)', () => {
    const r = (s: string, q: number) => ionRadius(s, q)!.r;
    expect(r('Mg', 2)).toBeLessThan(r('Na', 1));
    expect(r('Na', 1)).toBeLessThan(r('F', -1));
    expect(r('F', -1)).toBeLessThan(r('O', -2));
    expect(IONIC_RADII.every((x) => x.r > 0)).toBe(true);
  });
  it('anion larger than its neutral atom, cation smaller (same element)', () => {
    expect(ionRadius('O', -2)!.r).toBeGreaterThan(mustEl('O').rEmp!);
    expect(ionRadius('Na', 1)!.r).toBeLessThan(mustEl('Na').rEmp!);
  });
});

describe('timeline engine', () => {
  it('advance is frame-rate independent and clamps background gaps', () => {
    let a = 0; for (let i = 0; i < 60; i++) a = advance(a, 1000 / 60, 1, 100, false).t;
    let b = 0; for (let i = 0; i < 30; i++) b = advance(b, 1000 / 30, 1, 100, false).t;
    expect(a).toBeCloseTo(1, 6); expect(b).toBeCloseTo(1, 6);
    expect(advance(0, 60_000, 1, 100, false).t).toBeCloseTo(0.1, 6);
    expect(advance(99.99, 50, 1, 100, false)).toEqual({ t: 100, ended: true });
    expect(advance(99.99, 50, 2, 100, true).t).toBeCloseTo(0.09, 6);
  });
  it('seg and stageAt', () => {
    expect(seg(5, 0, 10)).toBe(0.5); expect(seg(-1, 0, 10)).toBe(0); expect(seg(11, 0, 10)).toBe(1);
    const st = [{ id: 'a', label: '', start: 0, end: 2, caption: '' }, { id: 'b', label: '', start: 2, end: 4, caption: '' }];
    expect(stageAt(st, 0)).toBe(0); expect(stageAt(st, 2.5)).toBe(1);
  });
});

describe('lecture record', () => {
  it('27 sections, 484 timestamped bullets, A1–A14', () => {
    expect(LECTURE_SECTIONS.length).toBe(27);
    expect(LECTURE_BULLETS.length).toBe(484);
    expect(ACCURACY_NOTES.map((a) => a.id)).toEqual(Array.from({ length: 14 }, (_, i) => `A${i + 1}`));
  });
  it('bullets are contiguous in time within each part', () => {
    for (const p of [1, 2]) {
      const bs = LECTURE_BULLETS.filter((b) => b.part === p);
      bs.forEach((b, i) => i && expect(b.startSec).toBe(bs[i - 1].endSec));
    }
  });
});

describe('display data hygiene', () => {
  it('uses the American name Aluminum', () => {
    expect(mustEl('Al').name).toBe('Aluminum');
  });
  it('noble gases have no empirical radius (source values are not comparable bonded radii)', () => {
    for (const e of ELEMENTS.filter((x) => x.group === 18)) expect(e.rEmp).toBeNull();
    expect(mustEl('Ne').rCalc).toBe(38);
  });
  it('Cu²⁺ is [Ar] 3d⁹ and Fe³⁺ is [Ar] 3d⁵ (4s removed first)', () => {
    const cu2 = ionConfig(cfg('Cu'), 2).filter((s) => s.n >= 3 && s.l === 2);
    expect(cu2).toEqual([{ n: 3, l: 2, count: 9 }]);
    expect(ionConfig(cfg('Cu'), 2).some((s) => s.n === 4)).toBe(false);
    const fe3 = ionConfig(cfg('Fe'), 3);
    expect(fe3.find((s) => s.n === 3 && s.l === 2)?.count).toBe(5);
    expect(fe3.some((s) => s.n === 4)).toBe(false);
  });
});
