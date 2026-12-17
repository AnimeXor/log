import type { ReactNode } from 'react';

export type BadgeKind = 'lecture' | 'study' | 'correction' | 'app' | 'mcat' | 'gap' | 'low' | 'beyond';

const LABELS: Record<BadgeKind, string> = {
  lecture: 'From the lecture',
  study: 'Study-guide note',
  correction: 'Correction',
  app: 'Added by this app',
  mcat: 'MCAT high-yield',
  gap: 'Caption gap',
  low: 'Context / low-yield',
  beyond: 'Beyond the MCAT',
};

export function Badge({ kind, children, title }: { kind: BadgeKind; children?: ReactNode; title?: string }) {
  return (
    <span className={`badge ${kind}`} title={title}>
      {children ?? LABELS[kind]}
    </span>
  );
}
