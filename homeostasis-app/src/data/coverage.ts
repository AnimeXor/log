import { CONCEPTS } from './concepts';
import { LESSONS, ACCURACY_NOTES, accuracyLocations } from './index';

export type Status = 'COVERED' | 'PARTIALLY COVERED' | 'UNRESOLVED' | 'INTENTIONALLY EXCLUDED';

export interface ConceptCoverage {
  id: string;
  label: string;
  sectionId: string;
  status: Status;
  taughtIn: string[];
  reason?: string;
}

/** A concept is COVERED only when a teaching unit lists it AND that unit renders a learning card. */
export function conceptCoverage(): ConceptCoverage[] {
  return CONCEPTS.map((c) => {
    const taughtIn = LESSONS.filter((l) => l.unit?.concepts.includes(c.id) && l.unit.card.plain.length > 0).map((l) => l.section.id);
    const status: Status = taughtIn.length === 0 ? 'UNRESOLVED' : taughtIn.includes(c.sectionId) ? 'COVERED' : 'PARTIALLY COVERED';
    return { id: c.id, label: c.label, sectionId: c.sectionId, status, taughtIn, reason: status === 'PARTIALLY COVERED' ? 'Taught, but not in the section where the lecture introduces it.' : undefined };
  });
}

export interface SectionCoverage {
  sectionId: string;
  entries: number;
  teaching: number;
  hasCard: boolean;
  visuals: number;
  corrections: number;
  status: Status;
}

export function sectionCoverage(): SectionCoverage[] {
  return LESSONS.map((l) => {
    const teaching = l.section.entries.filter((e) => e.kind === 'teaching').length;
    const hasCard = !!l.unit;
    return {
      sectionId: l.section.id,
      entries: l.section.entries.length,
      teaching,
      hasCard,
      visuals: l.unit?.visuals?.length ?? 0,
      corrections: l.unit?.corrections?.length ?? 0,
      status: hasCard ? 'COVERED' : 'UNRESOLVED',
    };
  });
}

export function accuracyCoverage() {
  return ACCURACY_NOTES.map((a) => {
    const where = accuracyLocations(a.id);
    const inTeaching = LESSONS.some((l) => l.unit?.corrections?.some((c) => c.id === a.id));
    return { ...a, where, inTeaching, status: (inTeaching ? 'COVERED' : where.length ? 'PARTIALLY COVERED' : 'UNRESOLVED') as Status };
  });
}
