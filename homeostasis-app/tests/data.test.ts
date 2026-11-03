import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LESSONS, SOURCE_ENTRY_COUNT, ACCURACY_NOTES, LESSON_BY_ID } from '../src/data';
import { CONCEPTS } from '../src/data/concepts';
import { conceptCoverage, accuracyCoverage, sectionCoverage } from '../src/data/coverage';
import { QUESTIONS } from '../src/data/quiz';
import { GLOSSARY } from '../src/data/glossary';
import { VISUALS } from '../src/visuals/registry';

const md = readFileSync(resolve(__dirname, '../source/Yusuf_Chapter_10_Homeostasis_Notes.md'), 'utf8');

describe('source preservation', () => {
  it('captures every timestamped entry from the supplied notes', () => {
    const expected = md.split('\n').filter((l) => /^\*\*\[\d/.test(l.trim())).length;
    expect(SOURCE_ENTRY_COUNT).toBe(expected);
    expect(LESSONS.reduce((n, l) => n + l.section.entries.length, 0)).toBe(expected);
  });
  it('captures every section heading in order', () => {
    const headings = md.split('\n').filter((l) => /^## \d+:\d+–/.test(l)).map((l) => l.split(' · ')[1]!.trim());
    expect(LESSONS.map((l) => l.section.title)).toEqual(headings);
  });
  it('captures all 29 accuracy notes', () => {
    expect(ACCURACY_NOTES.map((a) => a.id)).toEqual(Array.from({ length: 29 }, (_, i) => `A${i + 1}`));
  });
});

describe('lecture order is the primary pathway', () => {
  it('orders Part 1 before Part 2 and by timestamp within each part', () => {
    for (let i = 1; i < LESSONS.length; i++) {
      const a = LESSONS[i - 1]!.section;
      const b = LESSONS[i]!.section;
      expect(a.part < b.part || (a.part === b.part && a.start < b.start)).toBe(true);
      expect(b.order).toBe(a.order + 1);
    }
  });
  it('every section has a teaching unit', () => {
    expect(LESSONS.every((l) => !!l.unit)).toBe(true);
    expect(sectionCoverage().every((s) => s.status === 'COVERED')).toBe(true);
  });
  it('prerequisites point to EARLIER sections', () => {
    for (const l of LESSONS) for (const p of l.unit?.prerequisites ?? []) expect(LESSON_BY_ID.get(p)!.index).toBeLessThan(l.index);
  });
});

describe('coverage audit', () => {
  it('every unit concept id exists in the inventory', () => {
    const ids = new Set(CONCEPTS.map((c) => c.id));
    for (const l of LESSONS) for (const c of l.unit!.concepts) expect(ids.has(c), `${l.section.id}: ${c}`).toBe(true);
  });
  it('concept ids are unique', () => {
    expect(new Set(CONCEPTS.map((c) => c.id)).size).toBe(CONCEPTS.length);
  });
  it('every inventory concept is COVERED in its own lecture section', () => {
    const bad = conceptCoverage().filter((c) => c.status !== 'COVERED');
    expect(bad.map((b) => `${b.id} (${b.status})`)).toEqual([]);
  });
  it('every accuracy note is surfaced as a correction panel', () => {
    const missing = accuracyCoverage().filter((a) => !a.inTeaching).map((a) => a.id);
    expect(missing).toEqual([]);
  });
  it('corrections only cite accuracy notes that exist', () => {
    const ids = new Set(ACCURACY_NOTES.map((a) => a.id));
    for (const l of LESSONS) for (const c of l.unit?.corrections ?? []) expect(c.id === '—' || ids.has(c.id)).toBe(true);
  });
});

describe('assets referenced by the content exist', () => {
  it('every visual id resolves to a component', () => {
    for (const l of LESSONS) for (const v of l.unit?.visuals ?? []) expect(typeof VISUALS[v], v).toBe('function');
  });
  it('quiz questions are well-formed and linked to real sections', () => {
    const ids = new Set<string>();
    for (const q of QUESTIONS) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(LESSON_BY_ID.has(q.sectionId), q.id).toBe(true);
      if (q.type === 'mcq') {
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      }
      if (q.type === 'order') expect(new Set(q.items).size).toBe(q.items.length);
    }
  });
  it('quiz questions are in lecture order', () => {
    const idx = QUESTIONS.map((q) => LESSON_BY_ID.get(q.sectionId)!.index);
    for (let i = 1; i < idx.length; i++) expect(idx[i]!).toBeGreaterThanOrEqual(idx[i - 1]!);
  });
  it('glossary terms link to real sections', () => {
    for (const t of GLOSSARY) expect(LESSON_BY_ID.has(t.sectionId), t.term).toBe(true);
  });
});
