import { Component, lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import { frameAt, SPEEDS, useTimeline } from '../anim/timeline';
import { useStore, type LabelMode } from '../shell/store';
import { Icon } from '../ui/Icon';
import { Badge } from '../ui/Badge';
import { RichText } from '../ui/Chem';
import { SceneUICtx, type SceneDef, type SceneUI } from './kit';

const Molecule3D = lazy(() => import('./Molecule3D'));

function useNarrow(ref: React.RefObject<HTMLElement | null>, breakpoint = 600) {
  const [narrow, setNarrow] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < breakpoint + 40 : false));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setNarrow(el.clientWidth < breakpoint);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, breakpoint]);
  return narrow;
}

const LABEL_MODES: { id: LabelMode; label: string }[] = [
  { id: 'essential', label: 'Essentials' },
  { id: 'all', label: 'All' },
  { id: 'none', label: 'Hide' },
  { id: 'quiz', label: 'Quiz me' },
];

interface SceneFrameProps {
  def: SceneDef;
  n?: number;
  of?: number;
  /** Story mode: start playing as soon as the scene mounts */
  autoplay?: boolean;
  /** called when playback reaches the end of the last step */
  onEnd?: () => void;
  /** hide the interactive “Try it” widget below the diagram */
  noExtra?: boolean;
}

export function SceneFrame({ def, n, of, autoplay = false, onEnd, noExtra = false }: SceneFrameProps) {
  const { prefs, setPrefs, reducedMotion } = useStore();
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(wrapRef);
  const tl = useTimeline(def.steps, { reducedMotion, visibilityRef: autoplay ? undefined : stageRef, onEnd });
  const { play } = tl;
  useEffect(() => {
    if (!autoplay) return;
    const id = window.setTimeout(play, 350);
    return () => window.clearTimeout(id);
  }, [autoplay, play]);
  const [again, setAgain] = useState(false);
  const [compare, setCompare] = useState(false);
  const [full, setFull] = useState(false);
  const [show3d, setShow3d] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const capId = useId();
  const view = def.view(narrow);

  const reveal = useCallback((id: string) => setRevealed((s) => new Set(s).add(id)), []);
  useEffect(() => {
    if (prefs.labels === 'quiz') setRevealed(new Set());
  }, [prefs.labels]);

  const ui: SceneUI = useMemo(
    () => ({ labels: prefs.labels, arrows: prefs.arrows, focusMode: again, focus: tl.step.focus, revealed, reveal, interactive: true }),
    [prefs.labels, prefs.arrows, again, tl.step.focus, revealed, reveal],
  );

  // fullscreen: Escape closes, body scroll locked
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [full]);

  const startAgain = () => {
    setAgain(true);
    setCompare(false);
    tl.setSpeed(0.5);
    tl.restart();
    window.setTimeout(() => tl.play(), 30);
  };
  const stopAgain = () => {
    setAgain(false);
    tl.setSpeed(1);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === ' ' || e.key === 'k') {
      e.preventDefault();
      tl.toggle();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      tl.next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      tl.prev();
    } else if (e.key === 'Home') {
      e.preventDefault();
      tl.restart();
    } else if (e.key === 'End') {
      e.preventDefault();
      tl.goToEnd();
    }
  };

  // Poster: before playback starts (t = 0, paused) the stage shows the setup at the end of step 1
  // instead of an empty canvas, with a large Play button. Pressing Play cross-fades into the live
  // build from t = 0, so nothing jumps.
  const posterT = Math.max(0, (tl.windows[0]?.end ?? 0) - 1e-3);
  const poster = tl.t === 0 && !tl.playing && !compare;
  const [ghost, setGhost] = useState(false);
  const wasPoster = useRef(poster);
  useEffect(() => {
    if (wasPoster.current && !poster && tl.playing && !reducedMotion) setGhost(true);
    else if (poster) setGhost(false);
    wasPoster.current = poster;
  }, [poster, tl.playing, reducedMotion]);

  const simple = prefs.simple || again;
  const caption = simple ? tl.step.simple : tl.step.tech;
  const Draw = def.Draw;
  const stepNo = tl.step.index + 1;
  const nSteps = tl.windows.length;
  const atEnd = tl.t >= tl.total - 1e-6;

  const svg = (f: typeof tl | ReturnType<typeof frameAt>, label: string, small = false) => (
    <svg
      className="viz"
      viewBox={`0 0 ${view.w} ${view.h}`}
      role={small ? 'img' : 'group'}
      aria-label={label}
      style={small ? undefined : { maxWidth: narrow ? undefined : Math.max(view.w * 1.35, 640) }}
    >
      <Draw f={f} narrow={narrow} />
    </svg>
  );

  return (
    <div ref={wrapRef} className={full ? 'overlay' : undefined}>
      <section className={`scene${again ? ' again' : ''}`} aria-labelledby={`${capId}-t`} data-scene={def.id}>
        <header className="scene-head">
          <div>
            <div className="eyebrow">
              {n && of && of > 1 ? <span>Diagram {n} of {of}</span> : <span>Diagram</span>}{' '}
              {def.source === 'lecture' ? <Badge kind="lecture">Lecture example</Badge> : def.source === 'app' ? <Badge kind="app">Illustration added by this app</Badge> : <Badge kind="lecture">Lecture + app details</Badge>}
            </div>
            <h3 id={`${capId}-t`}>{def.title}</h3>
          </div>
          <div className="tools">
            <button type="button" className="btn small ghost" aria-pressed={compare} onClick={() => setCompare((c) => !c)}>
              <Icon name="eye" size={16} /> Before / after
            </button>
            {def.mol3d ? (
              <button type="button" className="btn small ghost" aria-pressed={show3d} onClick={() => setShow3d((s) => !s)}>
                <Icon name="cube" size={16} /> 3D
              </button>
            ) : null}
            <button type="button" className="iconbtn" onClick={() => setFull((v) => !v)} aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Exit full screen (Esc)' : 'Full screen'}>
              <Icon name={full ? 'close' : 'expand'} />
            </button>
          </div>
        </header>

        <SceneUICtx.Provider value={ui}>
          {compare ? (
            <SceneUICtx.Provider value={{ ...ui, interactive: false }}>
            <div className={`compare ${narrow ? 'stack' : ''}`}>
              <figure>
                <figcaption>Before · the setup (end of step 1)</figcaption>
                {svg(frameAt(tl.windows, posterT), `${def.title}: starting setup`, true)}
              </figure>
              <figure>
                <figcaption>After · end of the animation</figcaption>
                {svg(frameAt(tl.windows, tl.total), `${def.title}: final state`, true)}
              </figure>
            </div>
            </SceneUICtx.Provider>
          ) : (
            <div
              ref={stageRef}
              className="stage"
              tabIndex={0}
              onKeyDown={onKey}
              aria-describedby={`${capId}-cap`}
              aria-label={`${def.title}. Space plays or pauses; left and right arrows step.`}
            >
              {poster
                ? svg(frameAt(tl.windows, posterT), `${def.title}. Preview of the setup; press Play to watch it build. Step 1 of ${nSteps}: ${caption}`)
                : svg(tl, `${def.title}. Step ${stepNo} of ${nSteps}: ${caption}`)}
              {ghost ? (
                <div className="ghost" aria-hidden="true" onAnimationEnd={() => setGhost(false)}>
                  <SceneUICtx.Provider value={{ ...ui, interactive: false }}>{svg(frameAt(tl.windows, posterT), '', true)}</SceneUICtx.Provider>
                </div>
              ) : null}
              {poster ? (
                <button type="button" className="poster-play" onClick={tl.play}>
                  <span className="pp-icon" aria-hidden="true">
                    <Icon name="play" size={30} />
                  </span>
                  <span className="pp-text">
                    Play · {nSteps} steps · {Math.round(tl.total)} s
                  </span>
                </button>
              ) : null}
            </div>
          )}
        </SceneUICtx.Provider>

        <div className="caption" id={`${capId}-cap`} aria-live="polite">
          <span className="stepno">
            {stepNo}/{nSteps}
          </span>
          <p>
            <RichText text={caption} />
          </p>
        </div>

        <div className="controls" role="group" aria-label="Animation controls">
          <button type="button" className="ctl" onClick={tl.restart} aria-label="Restart" title="Restart (Home)">
            <Icon name="restart" />
          </button>
          <button type="button" className="ctl" onClick={tl.prev} aria-label="Previous step" title="Previous step (←)">
            <Icon name="prev" />
          </button>
          <button type="button" className="ctl play" onClick={tl.toggle} aria-label={tl.playing ? 'Pause' : atEnd ? 'Play again from the start' : 'Play'} title="Play / pause (Space)">
            <Icon name={tl.playing ? 'pause' : 'play'} />
          </button>
          <button type="button" className="ctl" onClick={tl.next} aria-label="Next step" title="Next step (→)" disabled={atEnd}>
            <Icon name="next" />
          </button>
          <button type="button" className="ctl" onClick={tl.replay} aria-label="Replay this step" title="Replay this step">
            <Icon name="replay" />
          </button>
          <div className="scrub">
            <input
              type="range"
              min={0}
              max={tl.total}
              step={0.01}
              value={tl.t}
              onChange={(e) => tl.seek(Number(e.target.value))}
              aria-label="Animation position"
              aria-valuetext={`Step ${stepNo} of ${nSteps}`}
            />
            <div className="ticks" aria-hidden="true">
              {tl.windows.slice(1).map((w) => (
                <i key={w.id} className={tl.t >= w.start ? 'done' : ''} style={{ left: `${(w.start / tl.total) * 100}%` }} />
              ))}
            </div>
          </div>
          <div className="speed" role="group" aria-label="Playback speed">
            {SPEEDS.map((s) => (
              <button key={s} type="button" aria-pressed={tl.speed === s} onClick={() => tl.setSpeed(s)}>
                {s}×
              </button>
            ))}
          </div>
          <div className="more">
            <div className="seg" role="group" aria-label="Labels">
              {LABEL_MODES.map((m) => (
                <button key={m.id} type="button" aria-pressed={prefs.labels === m.id} onClick={() => setPrefs({ labels: m.id })}>
                  {m.label}
                </button>
              ))}
            </div>
            <label className="switch">
              <input type="checkbox" checked={prefs.arrows} onChange={(e) => setPrefs({ arrows: e.target.checked })} /> Arrows
            </label>
            {again ? (
              <button type="button" className="btn small primary" onClick={stopAgain}>
                <Icon name="check" size={16} /> Done (show me again)
              </button>
            ) : (
              <button type="button" className="btn small" onClick={startAgain} title="Replays from the start at half speed, in simple words, dimming everything except what each step is about">
                <Icon name="sparkle" size={16} /> Show me again
              </button>
            )}
          </div>
        </div>
        {reducedMotion ? <p className="repr">Reduced motion is on: Play steps through verified end states instead of moving continuously.</p> : null}
        <details className="howview disclose">
          <summary>How am I viewing this?</summary>
          <p>
            <RichText text={def.how} />
          </p>
          <p className="small">
            <strong>What’s simplified:</strong> <RichText text={def.repr} />
          </p>
          {def.sourceNote ? (
            <p className="small">
              <strong>Source:</strong> <RichText text={def.sourceNote} />
            </p>
          ) : null}
          <p className="small muted">Tip: tap an atom in the reaction diagrams to track it. Keyboard: focus the diagram, then Space = play/pause, ←/→ = step.</p>
        </details>
        {show3d && def.mol3d ? (
          <div className="panel3d">
            <SceneBoundary title="3D viewer">
              <Suspense fallback={<p className="muted small">Loading 3D viewer…</p>}>
                <Molecule3D keys={def.mol3d.keys} caption={def.mol3d.caption} />
              </Suspense>
            </SceneBoundary>
          </div>
        ) : null}
      </section>
      {def.Extra && !full && !noExtra ? (
        <SceneBoundary title="Try it">
          <def.Extra />
        </SceneBoundary>
      ) : null}
    </div>
  );
}

/** Keeps a broken diagram from taking the page down. */
export class SceneBoundary extends Component<{ title: string; children: ReactNode }, { err: Error | null }> {
  override state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  override componentDidCatch(err: Error, info: ErrorInfo) {
    console.error('Diagram error', err, info.componentStack);
  }
  override render() {
    if (this.state.err) {
      return (
        <div className="err" role="alert">
          <strong>{this.props.title} couldn’t be displayed.</strong> The text explanation on this page still covers it.{' '}
          <button type="button" className="btn small" onClick={() => this.setState({ err: null })}>
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

