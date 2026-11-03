import { useEffect } from 'react';
import { LESSONS, lessonOrFirst } from '../data';
import { go, href } from '../lib/router';
import { useSettings } from '../lib/settings';
import { Icon } from '../components/ui';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Visual } from '../visuals/registry';
import type { TeachingUnit } from '../data/types';

interface Phase {
  label: string;
  text: string;
}

export function storyPhases(u: TeachingUnit, simple: boolean): Phase[] {
  const p: Phase[] = [{ label: 'What we’re looking at', text: u.lookingAt }];
  p.push({ label: simple ? 'In simple words' : 'Plain English', text: simple ? u.card.simple : u.card.plain });
  if (u.card.why) p.push({ label: 'Why it happens', text: u.card.why });
  if (u.card.whatChanged) p.push({ label: 'What changed', text: u.card.whatChanged });
  if (u.corrections?.length) {
    const c = u.corrections[0]!;
    p.push({ label: `Accuracy check${c.id !== '—' ? ` (${c.id})` : ''}`, text: `Yusuf said: ${c.said} → Clarified: ${c.clarified}` });
  }
  p.push({ label: 'MCAT takeaway', text: u.card.mcat.join(' ') });
  return p;
}

export function StoryView({ id, step }: { id: string | null; step: number }) {
  const lesson = lessonOrFirst(id);
  const { language } = useSettings();
  const phases = lesson.unit ? storyPhases(lesson.unit, language === 'simple') : [{ label: lesson.section.title, text: '' }];
  const s = Math.min(Math.max(step, 0), phases.length - 1);
  const ph = phases[s]!;
  const next = LESSONS[lesson.index + 1];
  const prev = LESSONS[lesson.index - 1];

  useEffect(() => {
    if (!id) go({ view: 'story', id: lesson.section.id, step: 0 });
  }, [id, lesson.section.id]);

  const goNext = () => {
    if (s < phases.length - 1) go({ view: 'story', id: lesson.section.id, step: s + 1 });
    else if (next) go({ view: 'story', id: next.section.id, step: 0 });
  };
  const goPrev = () => {
    if (s > 0) go({ view: 'story', id: lesson.section.id, step: s - 1 });
    else if (prev) {
      const pp = prev.unit ? storyPhases(prev.unit, language === 'simple').length - 1 : 0;
      go({ view: 'story', id: prev.section.id, step: pp });
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' && e.altKey) goNext();
      if (e.key === 'ArrowLeft' && e.altKey) goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="page">
      <div className="story">
        <div className="lesson-meta" style={{ marginBottom: 6 }}>
          <span>Story mode</span>·<span>Section {lesson.index + 1}/{LESSONS.length}</span>·<span className="time">Part {lesson.section.part} {lesson.section.startLabel}</span>
          <a href={href({ view: 'learn', id: lesson.section.id })}>Open full lesson</a>
        </div>
        <h1 style={{ fontSize: '1.6rem' }}>{lesson.section.title}</h1>
        {lesson.index > 0 && s === 0 && prev ? (
          <p className="muted" style={{ marginTop: -4 }}>
            <b>Previously:</b> {prev.unit?.review.sentence}
          </p>
        ) : null}
        <div className="story__cap" aria-live="polite">
          <div className="story__phase">{ph.label}</div>
          {ph.text}
        </div>
        <div className="story__nav">
          <button type="button" className="btn" onClick={goPrev} disabled={!prev && s === 0}>
            <Icon name="prev" /> Back
          </button>
          <div className="progress-dots" aria-label={`Step ${s + 1} of ${phases.length}`}>
            {phases.map((_, i) => (
              <span key={i} className={i <= s ? 'on' : ''} />
            ))}
          </div>
          <button type="button" className="btn btn--accent" onClick={goNext} disabled={!next && s === phases.length - 1}>
            {s < phases.length - 1 ? 'Next' : next ? `Next section: ${next.unit?.shortTitle ?? ''}` : 'End'} <Icon name="next" />
          </button>
        </div>
        <div style={{ marginTop: 16 }} key={lesson.section.id}>
          {lesson.unit?.visuals?.[0] ? (
            <ErrorBoundary label="This diagram">
              <Visual id={lesson.unit.visuals[0]} />
            </ErrorBoundary>
          ) : (
            <p className="muted">This section is a spoken aside with no diagram.</p>
          )}
        </div>
      </div>
    </div>
  );
}
