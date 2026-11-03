import { useMemo, useState } from 'react';
import { LESSONS } from '../data';
import { href } from '../lib/router';
import { load, save } from '../lib/storage';
import { RecallItem } from './LessonParts';

type Grades = Record<string, boolean>;
const isGrades = (v: unknown): v is Grades => !!v && typeof v === 'object' && Object.values(v as object).every((x) => typeof x === 'boolean');

export function RecallView() {
  const all = useMemo(
    () => LESSONS.flatMap((l) => (l.unit?.recall ?? []).map((p, i) => ({ key: `${l.section.id}-${i}`, p, lesson: l }))),
    [],
  );
  const [grades, setGrades] = useState<Grades>(() => load('recallGrades', {}, isGrades));
  const [onlyMissed, setOnlyMissed] = useState(false);
  const shown = onlyMissed ? all.filter((x) => grades[x.key] === false) : all;
  const right = Object.values(grades).filter(Boolean).length;
  const grade = (k: string, ok: boolean) => {
    const g = { ...grades, [k]: ok };
    setGrades(g);
    save('recallGrades', g);
  };
  return (
    <div className="page page--narrow">
      <h1>Active Recall</h1>
      <p className="muted">
        Lecture order. Answer in your head (or type), then reveal. Self-grade honestly — recognition is not recall. Recalled: {right}/{all.length}.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <button type="button" className={`btn btn--sm${!onlyMissed ? ' btn--primary' : ''}`} onClick={() => setOnlyMissed(false)}>
          All prompts
        </button>
        <button type="button" className={`btn btn--sm${onlyMissed ? ' btn--primary' : ''}`} onClick={() => setOnlyMissed(true)}>
          Only “not yet”
        </button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => { setGrades({}); save('recallGrades', {}); }}>
          Reset grades
        </button>
      </div>
      {shown.length === 0 ? <p>Nothing here yet — mark prompts “Not yet” to collect them.</p> : null}
      {shown.map(({ key, p, lesson }) => (
        <div key={key}>
          <div className="muted" style={{ fontSize: '0.8rem', marginTop: 14 }}>
            {lesson.index + 1}. <a href={href({ view: 'learn', id: lesson.section.id })}>{lesson.unit?.shortTitle}</a> · {lesson.section.startLabel}
            {grades[key] != null ? (grades[key] ? ' · ✓ recalled' : ' · ✗ not yet') : ''}
          </div>
          <RecallItem p={p} onGrade={(ok) => grade(key, ok)} />
        </div>
      ))}
    </div>
  );
}
