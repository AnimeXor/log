import { LECTURE_SECTIONS, ACCURACY_NOTES, VIDEO_URLS, SOURCE_ENTRY_COUNT } from './generated/lectureRecord';
import { UNITS_PART1 } from './unitsPart1';
import { UNITS_PART2 } from './unitsPart2';
import type { LectureSection, TeachingUnit } from './types';

export { ACCURACY_NOTES, VIDEO_URLS, SOURCE_ENTRY_COUNT };

const UNIT_MAP = new Map<string, TeachingUnit>([...UNITS_PART1, ...UNITS_PART2].map((u) => [u.sectionId, u]));

export interface Lesson {
  section: LectureSection;
  unit: TeachingUnit | undefined;
  /** 0-based position in lecture order. */
  index: number;
}

/**
 * PRIMARY PATHWAY — strictly in lecture order. The order comes from the generated source record
 * (sorted by `order`, i.e. Part 1 then Part 2, each by timestamp) and never from the teaching data.
 */
export const LESSONS: Lesson[] = [...LECTURE_SECTIONS]
  .sort((a, b) => a.order - b.order)
  .map((section, index) => ({ section, unit: UNIT_MAP.get(section.id), index }));

export const LESSON_BY_ID = new Map(LESSONS.map((l) => [l.section.id, l]));

export function lessonOrFirst(id: string | null | undefined): Lesson {
  return (id && LESSON_BY_ID.get(id)) || LESSONS[0]!;
}

export function videoLink(part: number, seconds: number): string {
  const base = part === 2 ? VIDEO_URLS[2] : VIDEO_URLS[1];
  return `${base}&t=${Math.floor(seconds)}s`;
}

export function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ACCURACY_BY_ID = new Map(ACCURACY_NOTES.map((a) => [a.id, a]));

/** Where each accuracy note is surfaced in the teaching layer. */
export function accuracyLocations(id: string): string[] {
  const out = new Set<string>();
  for (const l of LESSONS) {
    if (l.unit?.corrections?.some((c) => c.id === id)) out.add(l.section.id);
    if (l.section.entries.some((e) => e.accuracyIds.includes(id))) out.add(l.section.id);
  }
  return [...out];
}
