import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SECTIONS, TOTAL_SECONDS, toSeconds } from '../../src/data/sections';
import CUES from '../../src/data/lectureCues.json';
import MOLS from '../../src/data/molecules3d.json';
import { QUIZ } from '../../src/data/quiz';
import { IONS } from '../../src/data/ions';
import { LEWIS } from '../../src/data/lewis';
import { GLOSSARY } from '../../src/data/glossary';
import { COVERAGE, NOTES, TOTALS } from '../../src/data/coverage';
import { drawnElectrons, expectedElectrons, sumFormalCharges } from '../../src/science/formalCharge';
import { parseFormula } from '../../src/science/formula';
import { buildWindows, frameAt } from '../../src/anim/timeline';

interface CueRow { id: string; t0: number; t1: number; start: string; end: string; text: string; kind: string }
interface CueSec { id: string; seq: number; title: string; start: string; cues: CueRow[] }
interface Mol { name: string; atoms: { el: string; x: number; y: number; z: number }[]; bonds: [number, number, number][]; method: string }
const CUE_SECS = CUES as unknown as CueSec[];
const MOLECULES = MOLS as unknown as Record<string, Mol>;
const IDS = new Set(SECTIONS.map((s) => s.id));

describe('lecture order is preserved', () => {
  it('has all 29 parts, numbered 1–29 in order', () => {
    expect(SECTIONS).toHaveLength(29);
    SECTIONS.forEach((s, i) => {
      expect(s.seq).toBe(i + 1);
      expect(s.id).toBe(`S${String(i + 1).padStart(2, '0')}`);
    });
  });
  it('parts are contiguous in time and cover 0 → 1:07:54', () => {
    expect(SECTIONS[0]!.t0).toBe(0);
    for (let i = 1; i < SECTIONS.length; i++) {
      expect(SECTIONS[i]!.t0).toBeGreaterThan(SECTIONS[i - 1]!.t0);
      expect(SECTIONS[i]!.t0).toBe(SECTIONS[i - 1]!.t1);
    }
    expect(SECTIONS.at(-1)!.t1).toBe(TOTAL_SECONDS);
    expect(TOTAL_SECONDS).toBe(toSeconds('1:07:54'));
  });
  it('the caption record follows the same parts and never goes backwards in time', () => {
    expect(CUE_SECS.map((c) => c.id)).toEqual(SECTIONS.map((s) => s.id));
    let last = -1;
    for (const sec of CUE_SECS) {
      const s = SECTIONS.find((x) => x.id === sec.id)!;
      expect(sec.cues.length).toBeGreaterThan(0);
      for (const c of sec.cues) {
        expect(c.t0).toBeGreaterThanOrEqual(last);
        expect(c.t1).toBeGreaterThanOrEqual(c.t0);
        expect(c.t0).toBeGreaterThanOrEqual(s.t0);
        expect(c.t0).toBeLessThan(s.t1);
        expect(['lecture', 'correction', 'gap']).toContain(c.kind);
        last = c.t0;
      }
    }
  });
  it('every non-aside part has a learning card and at least one diagram', () => {
    for (const s of SECTIONS) {
      if (s.kind === 'aside') {
        expect(s.asideSummary, s.id).toBeTruthy();
        continue;
      }
      expect(s.card, s.id).toBeTruthy();
      expect(s.scenes.length, s.id).toBeGreaterThan(0);
    }
  });
  it('a scene id is used by only one part', () => {
    const all = SECTIONS.flatMap((s) => s.scenes);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('quiz bank', () => {
  it('ids are unique and answers point at a real choice', () => {
    expect(new Set(QUIZ.map((q) => q.id)).size).toBe(QUIZ.length);
    for (const q of QUIZ) {
      expect(IDS.has(q.section), q.id).toBe(true);
      expect(q.choices.length, q.id).toBeGreaterThanOrEqual(3);
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0);
      expect(q.answer, q.id).toBeLessThan(q.choices.length);
      expect(new Set(q.choices).size, q.id).toBe(q.choices.length);
      expect(q.explain.length, q.id).toBeGreaterThan(20);
    }
  });
  it('follows lecture order and covers every chemistry part', () => {
    const seqs = QUIZ.map((q) => SECTIONS.find((s) => s.id === q.section)!.seq);
    for (let i = 1; i < seqs.length; i++) expect(seqs[i]).toBeGreaterThanOrEqual(seqs[i - 1]!);
    for (const s of SECTIONS) if (s.kind !== 'aside') expect(QUIZ.some((q) => q.section === s.id), s.id).toBe(true);
  });
});

describe('Lewis structures (Parts 26–29)', () => {
  it.each(LEWIS)('$id: electrons, formal charges and atoms are consistent', (s) => {
    expect(drawnElectrons(s)).toBe(expectedElectrons(s));
    expect(sumFormalCharges(s)).toBe(s.netCharge);
    const f = parseFormula(s.formula);
    expect(f.charge).toBe(s.netCharge);
    const counts: Record<string, number> = {};
    for (const a of s.atoms) counts[a.el] = (counts[a.el] ?? 0) + 1;
    expect(counts).toEqual(f.counts);
    for (const b of s.bonds) {
      expect(s.atoms.some((a) => a.id === b.a)).toBe(true);
      expect(s.atoms.some((a) => a.id === b.b)).toBe(true);
    }
  });
});

describe('polyatomic ions', () => {
  it('there are 16, each with a consistent charge, a real part and a 3D model', () => {
    expect(IONS).toHaveLength(16);
    expect(new Set(IONS.map((i) => i.name)).size).toBe(16);
    for (const ion of IONS) {
      expect(parseFormula(ion.formula).charge, ion.name).toBe(ion.charge);
      expect(IDS.has(ion.section), ion.name).toBe(true);
      if (ion.model) {
        const m = MOLECULES[ion.model];
        expect(m, ion.model).toBeTruthy();
        const counts: Record<string, number> = {};
        for (const a of m!.atoms) counts[a.el] = (counts[a.el] ?? 0) + 1;
        expect(counts, ion.name).toEqual(parseFormula(ion.formula).counts);
      }
    }
  });
  it('are listed in the order taught', () => {
    const seqs = IONS.map((i) => SECTIONS.find((s) => s.id === i.section)!.seq);
    for (let i = 1; i < seqs.length; i++) expect(seqs[i]).toBeGreaterThanOrEqual(seqs[i - 1]!);
  });
});

describe('3D models', () => {
  it('every bond joins two real atoms, and no two atoms overlap', () => {
    for (const [key, m] of Object.entries(MOLECULES)) {
      expect(m.atoms.length, key).toBeGreaterThan(0);
      for (const [a, b, order] of m.bonds) {
        expect(m.atoms[a], key).toBeTruthy();
        expect(m.atoms[b], key).toBeTruthy();
        expect([1, 2, 3, 1.5]).toContain(order);
        const A = m.atoms[a]!, B = m.atoms[b]!;
        const d = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z);
        expect(d, `${key} bond ${a}-${b}`).toBeGreaterThan(0.6); // H–H in H₂ is ≈ 0.74 Å
        expect(d, `${key} bond ${a}-${b}`).toBeLessThan(2.4);
      }
      for (let i = 0; i < m.atoms.length; i++)
        for (let j = i + 1; j < m.atoms.length; j++) {
          const A = m.atoms[i]!, B = m.atoms[j]!;
          expect(Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z), `${key} atoms ${i},${j}`).toBeGreaterThan(0.6);
        }
      expect(m.method, key).toMatch(/RDKit|VSEPR/);
    }
  });
});

describe('glossary and coverage', () => {
  it('glossary terms are unique and point at real parts', () => {
    expect(new Set(GLOSSARY.map((g) => g.id)).size).toBe(GLOSSARY.length);
    for (const g of GLOSSARY) expect(IDS.has(g.section), g.id).toBe(true);
  });
  it('the coverage map has one row per part, in order, with counted numbers', () => {
    expect(COVERAGE.map((r) => r.id)).toEqual(SECTIONS.map((s) => s.id));
    expect(TOTALS.parts).toBe(29);
    expect(TOTALS.scenes).toBe(SECTIONS.reduce((a, s) => a + s.scenes.length, 0));
    expect(TOTALS.cues).toBe(CUE_SECS.reduce((a, s) => a + s.cues.length, 0));
    for (const n of NOTES) expect(IDS.has(n.section), n.what).toBe(true);
  });
});

describe('timeline maths', () => {
  const steps = [
    { id: 'a', dur: 2, tech: '', simple: '' },
    { id: 'b', dur: 3, tech: '', simple: '' },
  ];
  const w = buildWindows(steps);
  it('windows are back to back', () => {
    expect(w.map((x) => [x.start, x.end])).toEqual([
      [0, 2],
      [2, 5],
    ]);
  });
  it('progress is clamped to [0, 1] and finished steps read 1', () => {
    const f = frameAt(w, 3.5);
    expect(f.step.id).toBe('b');
    expect(f.p(0)).toBe(1);
    expect(f.p(1)).toBeCloseTo(0.5);
    expect(frameAt(w, 0).p(1)).toBe(0);
    expect(frameAt(w, 99).p(1)).toBe(1);
  });
});

describe('source hygiene', () => {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(f)) files.push(p);
    }
  };
  walk(join(__dirname, '../../src'));
  it('no placeholder or TODO text ships', () => {
    for (const f of files) {
      const s = readFileSync(f, 'utf8');
      expect(/\bTODO\b|\bFIXME\b|lorem ipsum|coming soon/i.test(s), f).toBe(false);
    }
  });
});
