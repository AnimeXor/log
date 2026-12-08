import { useEffect, useMemo, useRef, useState } from 'react';
import type { Concept, Unit } from '../data/unitTypes';
import { UNITS, sectionOf, sectionRange, unitCoverage, bulletsOf } from '../data/units';
import { LECTURE_SECTIONS } from '../data/lectureRecord.generated';
import { useSettings, type LabelMode } from '../lib/settings';
import { useInterval, useReducedMotion } from '../lib/hooks';
import { SceneEvents } from '../lib/useTimeline';
import { SCENES, isAnimated } from '../scenes';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { RichText, NoteRef } from '../components/RichText';
import { LearningCard } from './LearningCard';
import { Icon } from '../scenes/kit';

export const LEVEL_LABEL: Record<Concept['level'], string> = {
  core: 'Core', detail: 'Lecture detail', 'high-yield': 'MCAT high-yield', context: 'Context / low-yield', beyond: 'Beyond MCAT',
};
export const LEVEL_CLASS: Record<Concept['level'], string> = { core: 'core', detail: 'detail', 'high-yield': 'hy', context: 'ctx', beyond: 'beyond' };
const YIELD_LABEL: Record<Unit['yieldLevel'], string> = { high: 'MCAT high-yield', medium: 'Medium yield', context: 'Context' };
const STATIC_READ_SECONDS = 30;
const AFTER_ANIM_SECONDS = 5;

export function Toolbar() {
  const { s, set } = useSettings();
  return (
    <div className="toolbar" role="group" aria-label="Study modes">
      <span className="grp"><span className="lbl" id="lens-l">Mode</span>
        <span className="seg" role="group" aria-labelledby="lens-l">
          <button aria-pressed={s.lens === 'lecture'} onClick={() => set('lens', 'lecture')} title="Everything from the lecture, in order">Lecture</button>
          <button aria-pressed={s.lens === 'mcat'} onClick={() => set('lens', 'mcat')} title="Exam focus: takeaways, traps and high-yield first">MCAT</button>
        </span>
      </span>
      <label className="toggle"><input type="checkbox" checked={s.simple} onChange={(e) => set('simple', e.target.checked)} />Simple words</label>
      <span className="grp"><label className="lbl" htmlFor="labels-sel">Labels</label>
        <select id="labels-sel" className="sel" value={s.labels} onChange={(e) => set('labels', e.target.value as LabelMode)}>
          <option value="all">All</option>
          <option value="essentials">Essentials</option>
          <option value="hide">Hidden</option>
          <option value="quiz">Quiz me</option>
        </select>
      </span>
      <label className="toggle" title="Autoplay each animation, then move on automatically"><input type="checkbox" checked={s.story} onChange={(e) => set('story', e.target.checked)} />Story mode</label>
    </div>
  );
}

export function UnitView({ unit, go, markVisited }: { unit: Unit; go: (id: string) => void; markVisited: (id: string) => void }) {
  const { s, set } = useSettings();
  const reduced = useReducedMotion();
  const idx = UNITS.indexOf(unit);
  const prev = UNITS[idx - 1];
  const next = UNITS[idx + 1];
  const sec = sectionOf(unit);
  const range = sectionRange(unit);
  const firstUrl = bulletsOf(unit)[0]?.url;
  const [sceneIdx, setSceneIdx] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [storyPaused, setStoryPaused] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setSceneIdx(0); markVisited(unit.id); }, [unit.id, markVisited]);
  const scene = unit.scenes[Math.min(sceneIdx, unit.scenes.length - 1)];
  const reg = SCENES[scene.id];
  const animated = isAnimated(reg, scene.preset);

  // Story mode: animated scenes count down after they finish; static scenes give reading time.
  useEffect(() => {
    setStoryPaused(false);
    if (!s.story) { setCountdown(null); return; }
    setCountdown(animated && !reduced ? null : STATIC_READ_SECONDS);
  }, [s.story, unit.id, sceneIdx, animated, reduced]);
  const advanceStory = () => {
    setCountdown(null);
    if (sceneIdx < unit.scenes.length - 1) setSceneIdx(sceneIdx + 1);
    else if (next) go(next.id);
    else set('story', false);
  };
  useInterval(() => {
    setCountdown((c) => {
      if (c == null) return c;
      if (c <= 1) { window.setTimeout(advanceStory, 0); return null; }
      return c - 1;
    });
  }, 1000, s.story && countdown != null && !storyPaused);
  const events = useMemo(() => ({ autoplay: true, onEnded: () => { if (s.story) setCountdown(AFTER_ANIM_SECONDS); } }), [s.story]);

  const cov = useMemo(() => unitCoverage(unit), [unit]);
  const sceneName = (ref: string) => {
    if (ref.startsWith('scene:')) return unit.scenes.find((x) => `scene:${x.id}` === ref)?.name ?? ref;
    if (ref.startsWith('card.')) return `Card: ${ref.slice(5).replace(/([A-Z])/g, ' $1').toLowerCase()}`;
    if (ref === 'corrections') return 'Clarification';
    if (ref === 'record') return 'Lecture record';
    return ref;
  };
  const openScene = (ref: string) => {
    const i = unit.scenes.findIndex((x) => `scene:${x.id}` === ref);
    if (i >= 0) { setSceneIdx(i); stageRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); }
  };
  const allLevels: Concept['level'][] = ['core', 'high-yield', 'detail', 'context', 'beyond'];
  const [levels, setLevels] = useState<Concept['level'][] | null>(null);
  const activeLevels = levels ?? (s.lens === 'mcat' ? ['core', 'high-yield'] : allLevels);
  const asideCount = cov.bullets.filter((b) => b.status === 'aside').length;
  const conceptLabel = (id: string) => unit.concepts.find((c) => c.id === id)?.label ?? id;

  return (
    <article className="unit" aria-labelledby="unit-title">
      <header className="unit-head">
        <div className="crumbs">
          <span>Part {range.part} · <span className="tabnum">{range.start}–{range.end}</span></span>
          <span>Stop {idx + 1} of {UNITS.length}</span>
          <span className={`chip ${unit.yieldLevel === 'high' ? 'hy' : unit.yieldLevel === 'context' ? 'ctx' : 'detail'}`}>{YIELD_LABEL[unit.yieldLevel]}</span>
          {firstUrl ? <a href={firstUrl} target="_blank" rel="noopener noreferrer">Watch this part of the lecture</a> : null}
        </div>
        <h1 id="unit-title">{unit.short}</h1>
        <p className="notes-title">Lecture section: “{sec?.title}” <span className="muted">({LECTURE_SECTIONS.length} sections in the notes; this is section {unit.section + 1})</span></p>
      </header>
      <Toolbar />
      <div className="unit-grid">
        <div className="stage" ref={stageRef} id="stage">
          {unit.scenes.length > 1 ? (
            <div className="scene-tabs" role="tablist" aria-label="Views for this stop">
              {unit.scenes.map((x, i) => (
                <button key={`${x.id}-${i}`} role="tab" aria-selected={i === sceneIdx} aria-controls="scene-panel" id={`tab-${i}`} onClick={() => setSceneIdx(i)}>
                  {i + 1}. {x.name}
                </button>
              ))}
            </div>
          ) : null}
          <div className="scene-body" role={unit.scenes.length > 1 ? 'tabpanel' : undefined} id="scene-panel" aria-labelledby={unit.scenes.length > 1 ? `tab-${sceneIdx}` : undefined}>
            {s.story ? (
              <div className="story-bar" role="status">
                <span>Story mode</span>
                {countdown != null ? (
                  <>
                    <span className="meter" aria-hidden="true"><i style={{ width: `${(100 * countdown) / (animated && !reduced ? AFTER_ANIM_SECONDS : STATIC_READ_SECONDS)}%` }} /></span>
                    <span className="tabnum">Next in {countdown} s</span>
                    <button className="btn" onClick={() => setStoryPaused(!storyPaused)}>{storyPaused ? 'Resume' : 'Hold'}</button>
                  </>
                ) : <span className="muted">Playing; continues when the animation ends</span>}
                <button className="btn" onClick={advanceStory}>Next now</button>
                <button className="btn ghost" onClick={() => set('story', false)}>Stop</button>
              </div>
            ) : null}
            <ErrorBoundary label={`Scene “${scene.name}”`} resetKey={`${unit.id}-${sceneIdx}`}>
              <SceneEvents.Provider value={events}>
                <reg.C key={`${unit.id}-${sceneIdx}`} preset={scene.preset} />
              </SceneEvents.Provider>
            </ErrorBoundary>
          </div>
        </div>
        <LearningCard unit={unit} />
      </div>

      {unit.corrections.length ? (
        <section className="section corr" aria-labelledby="corr-h">
          <h2 id="corr-h">Clarifications <span className="muted small">what the instructor said, set against the science</span></h2>
          {unit.corrections.map((c, i) => (
            <div className="corr-item" key={i}>
              <div className="corr-grid">
                <div><h4>What my instructor said</h4><p style={{ margin: 0 }}>{c.said}</p></div>
                <div><h4>Scientific clarification</h4><p style={{ margin: 0 }}>{c.clarified}</p></div>
                <div className="mcat"><h4>What I should know for the MCAT</h4><p style={{ margin: 0 }}>{c.mcat}</p></div>
              </div>
              <div className="corr-foot">Source: accuracy note <NoteRef id={c.note} /></div>
            </div>
          ))}
        </section>
      ) : null}

      <section className="section" aria-labelledby="concepts-h">
        <h2 id="concepts-h">Every idea in this stop <span className="muted small">{unit.concepts.length} concepts · where each is taught</span></h2>
        <div className="filters" role="group" aria-label="Filter by level">
          {allLevels.map((l) => (
            <button key={l} aria-pressed={activeLevels.includes(l)} onClick={() => setLevels(activeLevels.includes(l) ? activeLevels.filter((x) => x !== l) : [...activeLevels, l])}>{LEVEL_LABEL[l]}</button>
          ))}
        </div>
        <ul className="concepts">
          {unit.concepts.filter((c) => activeLevels.includes(c.level)).map((c) => (
            <li key={c.id}>
              <span className={`chip ${LEVEL_CLASS[c.level]}`}>{LEVEL_LABEL[c.level]}</span>
              <span>{c.label}</span>
              <span className="where">
                <span className="tabnum">at {c.at.join(', ')}</span> · taught in{' '}
                {c.coveredBy.map((r, i) => (
                  <span key={r}>{i ? ', ' : ''}{r.startsWith('scene:') ? <button type="button" className="note-link" style={{ background: 'var(--accent-soft)', color: 'var(--ink)' }} onClick={() => openScene(r)}>{sceneName(r)}</button> : sceneName(r)}</span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {unit.recall.length ? <RecallMini unit={unit} /> : null}

      <details className="section more" open={s.lens === 'lecture'} key={`${unit.id}-${s.lens}`}>
        <summary>Lecture record, word for word from your notes ({cov.bullets.length} timestamped lines{asideCount ? `, ${asideCount} classroom asides` : ''})</summary>
        <div className="inner">
          <div className="ctrl-row" style={{ marginBottom: 10 }}>
            <label className="toggle"><input type="checkbox" checked={s.showAsides} onChange={(e) => set('showAsides', e.target.checked)} />Show classroom asides</label>
            <span className="muted small">Timestamps open the lecture video at that moment.</span>
          </div>
          <ol className="record">
            {cov.bullets.filter((b) => s.showAsides || b.status !== 'aside').map((b) => (
              <li key={b.bullet.id} className={b.status === 'aside' ? 'aside' : undefined}>
                <a className="stamp" href={b.bullet.url} target="_blank" rel="noopener noreferrer" aria-label={`Open lecture at ${b.bullet.start}`}>{b.bullet.start}–{b.bullet.end}</a>
                <div><RichText text={b.bullet.text} /></div>
                <div className="tags">
                  {b.status === 'aside' ? <span className="chip ctx">Classroom aside, kept verbatim</span> : b.concepts.map((id) => <span className="chip" key={id}>{conceptLabel(id)}</span>)}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </details>

      <nav className="pager" aria-label="Previous and next stop">
        {prev ? <a href={`#${prev.id}`} className="prev"><small>← Previous stop</small><span>{prev.short}</span></a> : <span />}
        {next ? <a href={`#${next.id}`} className="next"><small>Next stop →</small><span>{next.short}</span></a> : <a href="#quiz" className="next"><small>Finished the lecture →</small><span>Test yourself</span></a>}
      </nav>
      <nav className="bottom-bar" aria-label="Stop navigation">
        <a className="btn" href={prev ? `#${prev.id}` : '#home'} aria-label={prev ? `Previous: ${prev.short}` : 'Home'}><Icon name="left" />{prev ? 'Prev' : 'Home'}</a>
        <span className="pos tabnum">{idx + 1} / {UNITS.length}</span>
        <a className="btn primary" href={next ? `#${next.id}` : '#quiz'} aria-label={next ? `Next: ${next.short}` : 'Quiz'}>{next ? 'Next' : 'Quiz'}<Icon name="right" /></a>
      </nav>
    </article>
  );
}

function RecallMini({ unit }: { unit: Unit }) {
  const [shown, setShown] = useState<Record<number, boolean>>({});
  useEffect(() => setShown({}), [unit.id]);
  return (
    <section className="section" aria-labelledby="recall-h">
      <h2 id="recall-h">Active recall <span className="muted small">answer in your head first</span></h2>
      <div className="recall-grid">
        {unit.recall.map((r, i) => (
          <div className="flash" key={i}>
            <div style={{ fontWeight: 600 }}>{r.q}</div>
            {shown[i] ? <div className="a">{r.a}</div> : <button className="btn" onClick={() => setShown({ ...shown, [i]: true })}>Show answer</button>}
          </div>
        ))}
      </div>
    </section>
  );
}
