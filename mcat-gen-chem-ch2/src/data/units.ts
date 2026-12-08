import { UNITS_PART1 } from './unitsPart1';
import { UNITS_PART2 } from './unitsPart2';
import { LECTURE_BULLETS, LECTURE_SECTIONS } from './lectureRecord.generated';
import type { Unit } from './unitTypes';
import type { LectureBullet } from '../model/types';

/** Primary pathway. Sorted by the notes' own section index so lecture order can never drift. */
export const UNITS: readonly Unit[] = [...UNITS_PART1, ...UNITS_PART2].sort((a, b) => a.section - b.section);

export const unitById = (id: string): Unit | undefined => UNITS.find((u) => u.id === id);
export const unitIndex = (id: string): number => UNITS.findIndex((u) => u.id === id);
export const sectionOf = (u: Unit) => LECTURE_SECTIONS[u.section];
export const bulletsOf = (u: Unit): LectureBullet[] => LECTURE_BULLETS.filter((b) => b.section === u.section);

export function sectionRange(u: Unit): { start: string; end: string; part: number } {
  const bs = bulletsOf(u);
  return { start: bs[0]?.start ?? '', end: bs[bs.length - 1]?.end ?? '', part: sectionOf(u)?.part ?? 0 };
}

export type BulletStatus = 'concept' | 'aside' | 'unmapped';
export interface BulletCoverage { bullet: LectureBullet; status: BulletStatus; concepts: string[] }
export interface UnitCoverage {
  unit: Unit;
  bullets: BulletCoverage[];
  badRefs: string[];
  unmapped: number;
}

export function unitCoverage(u: Unit): UnitCoverage {
  const bs = bulletsOf(u);
  const starts = new Set(bs.map((b) => b.start));
  const badRefs: string[] = [];
  const sceneIds = new Set(u.scenes.map((s) => `scene:${s.id}`));
  for (const c of u.concepts) {
    for (const t of c.at) if (!starts.has(t)) badRefs.push(`${c.id}: no bullet at ${t}`);
    for (const ref of c.coveredBy) {
      if (ref.startsWith('scene:') && !sceneIds.has(ref)) badRefs.push(`${c.id}: scene ${ref} not in unit`);
      if (ref.startsWith('card.')) {
        const key = ref.slice(5) as keyof Unit['card'];
        if (!(key in u.card)) badRefs.push(`${c.id}: card field ${ref} missing`);
      }
      if (ref === 'corrections' && !u.corrections.length) badRefs.push(`${c.id}: no corrections`);
    }
  }
  for (const t of u.asides) if (!starts.has(t)) badRefs.push(`aside ${t} not a bullet`);
  const bullets = bs.map<BulletCoverage>((b) => {
    const concepts = u.concepts.filter((c) => c.at.includes(b.start)).map((c) => c.id);
    const isAside = u.asides.includes(b.start);
    if (isAside && concepts.length) badRefs.push(`${b.start} is both aside and concept`);
    return { bullet: b, status: concepts.length ? 'concept' : isAside ? 'aside' : 'unmapped', concepts };
  });
  return { unit: u, bullets, badRefs, unmapped: bullets.filter((b) => b.status === 'unmapped').length };
}
