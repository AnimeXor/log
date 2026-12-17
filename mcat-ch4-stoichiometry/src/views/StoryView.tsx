import { useCallback, useEffect, useRef, useState } from 'react';
import { SECTIONS } from '../data/sections';
import { SCENES } from '../scenes/registry';
import { SceneBoundary, SceneFrame } from '../scenes/SceneFrame';
import { useStore } from '../shell/store';
import { RichText } from '../ui/Chem';
import { Icon } from '../ui/Icon';

/** Every diagram of the chapter, in lecture order, as one continuous playlist. */
const REEL = SECTIONS.flatMap((s) => s.scenes.map((sid, i) => ({ section: s, sid, first: i === 0 })));

export default function StoryView() {
  const { reducedMotion } = useStore();
  const [idx, setIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [auto, setAuto] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const item = REEL[idx]!;
  const def = SCENES[item.sid];

  useEffect(() => {
    document.title = 'Story mode · Ch. 4 Stoichiometry';
  }, []);

  const go = useCallback((i: number) => {
    setCountdown(null);
    setIdx(Math.max(0, Math.min(REEL.length - 1, i)));
  }, []);

  // after a scene ends, wait a moment (counting down), then move to the next one
  const onEnd = useCallback(() => {
    if (!auto || idx >= REEL.length - 1) return;
    setCountdown(3);
  }, [auto, idx]);
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      go(idx + 1);
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown, go, idx]);
  useEffect(() => {
    if (!auto) setCountdown(null);
  }, [auto]);
  useEffect(() => {
    if (started) headRef.current?.focus({ preventScroll: false });
  }, [idx, started]);

  const sec = item.section;
  // lecture parts without a diagram (the asides) that sit between the previous animation and this one
  const prevSeq = idx > 0 ? REEL[idx - 1]!.section.seq : 0;
  const skipped = SECTIONS.filter((s) => s.scenes.length === 0 && s.seq > prevSeq && s.seq < sec.seq);

  return (
    <div className="story">
      <h1>Story mode</h1>
      <p className="lede">
        All {REEL.length} animations from the 29 lecture parts, played back-to-back in the order they were taught. Each one plays through, then the next starts after a short pause.
      </p>

      {!started ? (
        <div className="card story-start">
          <h2>Ready?</h2>
          <p>The story starts with Part {sec.seq}, “{sec.title}”. You can pause, scrub or step inside any animation, exactly as on the lesson pages.</p>
          <button type="button" className="btn primary" onClick={() => setStarted(true)}>
            <Icon name="play" size={18} /> Start the story
          </button>
        </div>
      ) : null}

      <div className="panel stack-gap" role="group" aria-label="Story controls">
        <div className="story-nav">
          <button type="button" className="btn" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous animation">
            <Icon name="arrowLeft" size={18} /> <span className="hide-narrow">Previous</span>
          </button>
          <span className="num small story-pos" aria-live="polite">
            Animation {idx + 1} of {REEL.length}
            <br />
            Part {sec.seq} of {SECTIONS.length}
          </span>
          <button type="button" className="btn primary" onClick={() => go(idx + 1)} disabled={idx === REEL.length - 1} aria-label="Next animation">
            <span className="hide-narrow">Next</span> <Icon name="arrowRight" size={18} />
          </button>
        </div>
        <div className="progressbar" role="img" aria-label={`${idx + 1} of ${REEL.length} animations`}>
          <span style={{ width: `${((idx + 1) / REEL.length) * 100}%` }} />
        </div>
        <div className="story-opts">
          <label className="switch">
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Continue automatically
          </label>
          <label className="field">
            <span className="label">Jump to</span>
            <select value={idx} onChange={(e) => go(Number(e.target.value))}>
              {REEL.map((r, i) => (
                <option key={`${r.sid}`} value={i}>
                  Part {r.section.seq} · {SCENES[r.sid].title}
                </option>
              ))}
            </select>
          </label>
        </div>
        {reducedMotion ? <p className="small muted">Reduced motion is on, so each animation steps through its verified stages instead of moving continuously.</p> : null}
      </div>

      {started ? (
        <section className="story-stage" aria-labelledby="story-h">
          <p className="eyebrow">
            <span className="part">
              Part {sec.seq} · {sec.start} – {sec.end}
            </span>
          </p>
          <h2 id="story-h" ref={headRef} tabIndex={-1}>
            {sec.title}
          </h2>
          {skipped.length ? (
            <p className="small muted">
              Skipped (no chemistry diagram):{' '}
              {skipped.map((s, i) => (
                <span key={s.id}>
                  {i ? ', ' : ''}
                  <a href={`#${s.id.toLowerCase()}`}>Part {s.seq} {s.kind === 'aside' ? '(aside)' : ''}</a>
                </span>
              ))}
            </p>
          ) : null}
          {item.first ? (
            <p className="transition-note">
              <Icon name="arrowRight" size={18} />
              <span>
                <RichText text={sec.transition} />
              </span>
            </p>
          ) : null}
          <SceneBoundary title="This animation">
            <SceneFrame key={item.sid} def={def} n={sec.scenes.indexOf(item.sid) + 1} of={sec.scenes.length} autoplay onEnd={onEnd} noExtra />
          </SceneBoundary>
          {countdown !== null ? (
            <div className="row story-next" role="status">
              <span>
                Next: <strong>{SCENES[REEL[idx + 1]!.sid].title}</strong> in {countdown} s
              </span>
              <button type="button" className="btn small" onClick={() => setCountdown(null)}>
                Stay here
              </button>
              <button type="button" className="btn small primary" onClick={() => go(idx + 1)}>
                Go now
              </button>
            </div>
          ) : null}
          {idx === REEL.length - 1 ? (
            <p className="card">
              That is the whole lecture. <a href="#review">Quick review</a> · <a href="#quiz">Quiz</a>
            </p>
          ) : null}
          <p className="small">
            <a href={`#${sec.id.toLowerCase()}`}>Open Part {sec.seq} for the full lesson</a> (learning card, corrections, lecture record).
          </p>
        </section>
      ) : null}
    </div>
  );
}
