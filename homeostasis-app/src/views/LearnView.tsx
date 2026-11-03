import { useEffect, useState } from 'react';
import { LESSONS, lessonOrFirst } from '../data';
import { href, go } from '../lib/router';
import { load, save } from '../lib/storage';
import { useSettings } from '../lib/settings';
import { Icon, Segmented } from '../components/ui';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Visual } from '../visuals/registry';
import { Corrections, LearningCard, LectureRecord, McatBanner, Recall, YieldChip, YouAreHere } from './LessonParts';

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === 'string');
}

export function Rail({ currentId, open, onClose }: { currentId: string; open: boolean; onClose: () => void }) {
  const visited = new Set(load<string[]>('visited', [], isStringArray));
  return (
    <nav className={`rail${open ? ' rail--open' : ''}`} aria-label="Lecture outline (lecture order)">
      {open ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>Lecture outline</strong>
          <button type="button" className="btn btn--sm" onClick={onClose}>
            <Icon name="close" size={14} /> Close
          </button>
        </div>
      ) : null}
      {[1, 2].map((part) => (
        <div key={part}>
          <div className="rail__part">Part {part} · {part === 1 ? 'Kidney structure, filtration & nephron' : 'RAAS, ADH, urea & skin'}</div>
          <ol>
            {LESSONS.filter((l) => l.section.part === part).map((l) => (
              <li key={l.section.id}>
                <a
                  href={href({ view: 'learn', id: l.section.id })}
                  className={`${l.section.id === currentId ? 'on' : ''}${visited.has(l.section.id) ? ' visited' : ''}`}
                  aria-current={l.section.id === currentId ? 'page' : undefined}
                  onClick={onClose}
                >
                  <span className="t">{l.section.startLabel}</span>
                  <span className="n">
                    <span className={`y y--${l.unit?.yield ?? 'context'}`} aria-hidden="true" />
                    {l.index + 1}. {l.unit?.shortTitle ?? l.section.title}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </nav>
  );
}

export function LearnView({ id }: { id: string }) {
  const lesson = lessonOrFirst(id);
  const { section, unit, index } = lesson;
  const settings = useSettings();
  const [outline, setOutline] = useState(false);
  const prev = LESSONS[index - 1];
  const next = LESSONS[index + 1];

  useEffect(() => {
    if (!id) go({ view: 'learn', id: section.id });
    save('lastLesson', section.id);
    const v = new Set(load<string[]>('visited', [], isStringArray));
    v.add(section.id);
    save('visited', [...v]);
  }, [id, section.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.altKey && e.key === 'ArrowRight' && next) go({ view: 'learn', id: next.section.id });
      if (e.altKey && e.key === 'ArrowLeft' && prev) go({ view: 'learn', id: prev.section.id });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  const mcat = settings.emphasis === 'mcat';
  const lowYield = unit && (unit.yield === 'context' || unit.yield === 'beyond');

  return (
    <div className="page">
      <div className="learn">
        <Rail currentId={section.id} open={outline} onClose={() => setOutline(false)} />
        <article aria-labelledby="lesson-title" key={section.id}>
          <header className="lesson-head">
            <div className="lesson-meta">
              <button type="button" className="btn btn--sm outline-btn" onClick={() => setOutline(true)}>
                <Icon name="menu" size={14} /> Outline
              </button>
              <span>Part {section.part}</span>·<span className="time">{section.startLabel}–{section.endLabel}</span>·<span>Section {index + 1}/{LESSONS.length}</span>
              {unit ? <YieldChip y={unit.yield} /> : null}
            </div>
            <h1 id="lesson-title">{section.title}</h1>
            {unit ? <p className="lead" style={{ margin: 0, color: 'var(--ink-2)' }}><b>What we are looking at:</b> {unit.lookingAt}</p> : null}
          </header>

          <div className="toolbar" role="group" aria-label="Display options">
            <div className="toolbar__group">
              <span className="toolbar__label">Emphasis</span>
              <Segmented
                small
                label="Emphasis mode"
                value={settings.emphasis}
                onChange={(v) => settings.set({ emphasis: v, showAsides: v === 'lecture' })}
                options={[
                  { value: 'lecture', label: 'Lecture mode', title: 'Instructor order, terminology, emphasis, asides' },
                  { value: 'mcat', label: 'MCAT mode', title: 'Takeaways first; low-yield detail collapsed (never deleted)' },
                ]}
              />
            </div>
            <div className="toolbar__group">
              <span className="toolbar__label">Language</span>
              <Segmented
                small
                label="Explanation level"
                value={settings.language}
                onChange={(v) => settings.set({ language: v })}
                options={[
                  { value: 'technical', label: 'Technical' },
                  { value: 'simple', label: 'Explain like I’m 6' },
                ]}
              />
            </div>
          </div>

          <YouAreHere index={index} total={LESSONS.length} section={section} unit={unit} />

          {unit && mcat ? <McatBanner unit={unit} /> : null}
          {unit && mcat && lowYield ? (
            <p className="added">
              <b>MCAT mode note:</b> this section is {unit.yield === 'beyond' ? 'beyond normal MCAT scope' : 'context / low-yield'}. Everything is still here — skim it or move on.
            </p>
          ) : null}

          {unit?.visuals?.map((v) => (
            <ErrorBoundary key={v} label="This diagram">
              <Visual id={v} />
            </ErrorBoundary>
          ))}

          {unit ? <LearningCard unit={unit} /> : null}
          {unit?.corrections?.length ? <Corrections list={unit.corrections} /> : null}
          {unit?.recall?.length ? <Recall prompts={unit.recall} sectionId={section.id} /> : null}
          <LectureRecord section={section} defaultOpen={!mcat} />

          <nav className="pager" aria-label="Lecture order navigation">
            {prev ? (
              <a href={href({ view: 'learn', id: prev.section.id })}>
                <small>← Previous in lecture</small>
                {prev.index + 1}. {prev.unit?.shortTitle ?? prev.section.title}
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a className="next" href={href({ view: 'learn', id: next.section.id })}>
                <small>Next in lecture →</small>
                {next.index + 1}. {next.unit?.shortTitle ?? next.section.title}
              </a>
            ) : (
              <a className="next" href={href({ view: 'quiz' })}>
                <small>End of Chapter 10 →</small>
                Test yourself in Quiz mode
              </a>
            )}
          </nav>
          {next ? (
            <p className="muted" style={{ marginTop: 10, fontSize: '0.9rem' }}>
              <b>What happens next:</b> {next.unit?.lookingAt ?? next.section.title}
            </p>
          ) : null}
        </article>
      </div>
      <div className="bottom-nav">
        <button type="button" className="btn" disabled={!prev} onClick={() => prev && go({ view: 'learn', id: prev.section.id })}>
          <Icon name="prev" /> Prev
        </button>
        <button type="button" className="btn" onClick={() => setOutline(true)}>
          <Icon name="menu" /> {index + 1}/{LESSONS.length}
        </button>
        <button type="button" className="btn" disabled={!next} onClick={() => next && go({ view: 'learn', id: next.section.id })}>
          Next <Icon name="next" />
        </button>
      </div>
    </div>
  );
}
