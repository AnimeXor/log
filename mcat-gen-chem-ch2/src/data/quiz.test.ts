import { describe, it, expect } from 'vitest';
import { QUIZ } from './quiz';
import { unitById } from './units';
import { mustEl } from '../model/elements';
import { slater, zeffShortcut } from '../model/zeff';
import { parseConfig, ionConfig, formatConfig, isValidQuantumSet, shellCounts, electronCount } from '../model/config';
import { deltaEN, classifyBond } from '../model/bonds';
import { ionRadius } from './ionicRadii';

describe('quiz bank integrity', () => {
  it('has unique ids, valid unit links and well-formed answers', () => {
    const ids = new Set<string>();
    for (const q of QUIZ) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(unitById(q.unit), q.id).toBeTruthy();
      expect(q.explain.length).toBeGreaterThan(10);
      if (q.type === 'mcq') {
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(q.options[q.answer].why.startsWith('Correct')).toBe(true);
        q.options.forEach((o, i) => { if (i !== q.answer) expect(o.why.startsWith('Correct')).toBe(false); });
        expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      }
      if (q.type === 'order') expect(new Set(q.items).size).toBe(q.items.length);
    }
    expect(QUIZ.length).toBeGreaterThanOrEqual(35);
  });
});

describe('facts asserted by quiz answers match the models and dataset', () => {
  it('q08/q09 Zeff numbers', () => {
    const p = mustEl('P');
    expect(zeffShortcut(15, p.shells, 3)).toBe(5);
    expect(slater(15, parseConfig(p.config), 3, 1).zeff).toBeCloseTo(4.8, 5);
    expect(zeffShortcut(13, mustEl('Al').shells, 2)).toBe(11);
  });
  it('q15 quantum numbers', () => {
    expect(isValidQuantumSet(2, 2, 0, 0.5)).toBe(false);
    expect(isValidQuantumSet(2, 1, 0, 0.5)).toBe(true);
    expect(isValidQuantumSet(2, 1, -1, -0.5)).toBe(true);
    expect(isValidQuantumSet(1, 0, 0, -0.5)).toBe(true);
  });
  it('q17 radius order F < P < Na < K (calculated radii)', () => {
    const r = ['F', 'P', 'Na', 'K'].map((s) => mustEl(s).rCalc as number);
    expect(r).toEqual([...r].sort((a, b) => a - b));
    expect(r).toEqual([42, 98, 190, 243]);
  });
  it('q19 isoelectronic order', () => {
    const r = [ionRadius('Mg', 2), ionRadius('Na', 1), ionRadius('F', -1), ionRadius('O', -2)].map((x) => x!.r);
    expect(r).toEqual([...r].sort((a, b) => a - b));
  });
  it('q20 Li+ is not neon-like, the others are', () => {
    const count = (s: string, q: number) => electronCount(ionConfig(parseConfig(mustEl(s).config), q));
    expect(count('Li', 1)).toBe(2);
    expect(count('Al', 3)).toBe(10);
    expect(count('N', -3)).toBe(10);
    expect(count('Na', 1)).toBe(10);
  });
  it('q23 silicon successive IE jump after the 4th', () => {
    const ie = mustEl('Si').ie;
    expect(Math.round(ie[0])).toBe(787);
    const ratios = ie.slice(1, 5).map((x, i) => x / ie[i]);
    expect(ratios.indexOf(Math.max(...ratios))).toBe(3);
  });
  it('q24 Mg IE3/IE2 ≈ 5', () => {
    const ie = mustEl('Mg').ie;
    expect(ie[2] / ie[1]).toBeGreaterThan(4.5);
    expect(ie[2] / ie[1]).toBeLessThan(5.5);
  });
  it('q25/q26 IE dips and peaks', () => {
    expect(mustEl('Be').ie[0]).toBeGreaterThan(mustEl('B').ie[0]);
    for (const [ng, hal] of [['Ne', 'F'], ['Ar', 'Cl'], ['Kr', 'Br']]) expect(mustEl(ng).ie[0]).toBeGreaterThan(mustEl(hal).ie[0]);
  });
  it('q27 halogen EA order Cl > F > Br > I', () => {
    const [f, cl, br, i] = ['F', 'Cl', 'Br', 'I'].map((s) => mustEl(s).ea as number);
    expect(cl).toBeGreaterThan(f);
    expect(f).toBeGreaterThan(br);
    expect(br).toBeGreaterThan(i);
  });
  it('q29–q32 EN values and bond classes', () => {
    const en = (s: string) => mustEl(s).en as number;
    expect(classifyBond(deltaEN(en('C'), en('H')))).toBe('nonpolar covalent');
    expect(classifyBond(deltaEN(en('O'), en('H')))).toBe('polar covalent');
    expect(classifyBond(deltaEN(en('K'), en('Cl')))).toBe('ionic (by the 1.7 convention)');
    expect(classifyBond(deltaEN(en('C'), en('O')))).toBe('polar covalent');
    expect(classifyBond(deltaEN(en('C'), en('Cl')))).toBe('polar covalent');
    const order = ['Cs', 'C', 'O', 'F'].map(en);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
  it('q33 liquids', () => {
    expect(mustEl('Br').phase).toBe('Liquid');
    expect(mustEl('Hg').phase).toBe('Liquid');
    expect(mustEl('Cl').phase).toBe('Gas');
  });
  it('q37 Fe2+ configuration', () => {
    expect(formatConfig(ionConfig(parseConfig(mustEl('Fe').config), 2), 'shell')).toBe('1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁶');
  });
  it('q01 Se valence shell', () => {
    const se = mustEl('Se');
    expect(se.period).toBe(4);
    expect(shellCounts(parseConfig(se.config))[3]).toBe(6);
  });
});
