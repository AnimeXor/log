import { describe, expect, it } from 'vitest';
import { UNITS, unitCoverage } from './units';
import { LECTURE_SECTIONS } from './lectureRecord.generated';

describe('lecture coverage map', () => {
  it('has one unit per notes section, in lecture order, with unique ids', () => {
    expect(UNITS.map((u) => u.section)).toEqual(LECTURE_SECTIONS.map((s) => s.index));
    expect(new Set(UNITS.map((u) => u.id)).size).toBe(UNITS.length);
    for (const u of UNITS) expect(u.id).toMatch(/^[a-z0-9-]+$/);
  });
  it('every verbatim bullet is mapped to a concept or tagged as an aside; all references resolve', () => {
    const problems: string[] = [];
    for (const u of UNITS) {
      const c = unitCoverage(u);
      problems.push(...c.badRefs.map((r) => `${u.id}: ${r}`));
      for (const b of c.bullets) if (b.status === 'unmapped') problems.push(`${u.id}: unmapped ${b.bullet.start} ${b.bullet.text.slice(0, 60)}`);
    }
    expect(problems).toEqual([]);
  });
  it('every unit has at least one scene, a takeaway, and recall prompts', () => {
    for (const u of UNITS) {
      expect(u.scenes.length, u.id).toBeGreaterThan(0);
      expect(u.card.takeaway.length, u.id).toBeGreaterThan(10);
      expect(u.recall.length, u.id).toBeGreaterThan(0);
    }
  });
});
