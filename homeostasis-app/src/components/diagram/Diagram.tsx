import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent as RKeyboardEvent,
  type PointerEvent as RPointerEvent,
} from 'react';
import type { Timeline } from '../../lib/useTimeline';
import { Icon, Segmented, Toggle } from '../ui';
import { PlaybackControls } from './PlaybackControls';

export interface DiagramItem {
  id: string;
  name: string;
  what: string;
  does?: string;
  from?: string;
  affects?: string;
  mcat?: string;
  essential?: boolean;
}

export type LabelMode = 'essentials' | 'all' | 'hide' | 'quiz';

interface Ctx {
  labelMode: LabelMode;
  selected: string | null;
  select: (id: string | null) => void;
  arrows: boolean;
  focus: boolean;
  /** Font scale so labels remain readable when the SVG is shrunk on phones. */
  labelScale: number;
  /** Width of the SVG viewBox, used to keep scaled labels inside the drawing. */
  vbWidth: number;
  isEssential: (id: string) => boolean;
  quizAnswer: (id: string) => void;
}

const DiagramCtx = createContext<Ctx | null>(null);

export function useDiagram(): Ctx {
  const c = useContext(DiagramCtx);
  if (!c) {
    return {
      labelMode: 'all',
      selected: null,
      select: () => {},
      arrows: true,
      focus: false,
      labelScale: 1,
      vbWidth: 10000,
      isEssential: () => true,
      quizAnswer: () => {},
    };
  }
  return c;
}

/** Interactive hotspot: clickable/focusable group that selects a catalogued structure. */
export function Hot(props: { id: string; children: ReactNode; label?: string; dimInFocus?: boolean }) {
  const d = useDiagram();
  const sel = d.selected === props.id;
  const onKey = (e: RKeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate();
    }
  };
  const activate = () => {
    if (d.labelMode === 'quiz') d.quizAnswer(props.id);
    else d.select(sel ? null : props.id);
  };
  const dim = d.focus && props.dimInFocus;
  return (
    <g
      className={`hot${sel && d.labelMode !== 'quiz' ? ' hot--sel' : ''}${dim ? ' hot--dim' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={d.labelMode === 'quiz' ? 'Diagram structure (quiz)' : (props.label ?? props.id)}
      aria-pressed={sel}
      onClick={(e) => {
        e.stopPropagation();
        activate();
      }}
      onKeyDown={onKey}
    >
      {props.children}
    </g>
  );
}

/** Diagram label that obeys the label mode. Selected structures are always labelled (except in quiz mode). */
export function Lbl(props: {
  id: string;
  x: number;
  y: number;
  text: string;
  anchor?: 'start' | 'middle' | 'end';
  leader?: readonly [number, number];
  size?: number;
  color?: string;
  always?: boolean;
}) {
  const d = useDiagram();
  const sel = d.selected === props.id;
  if (d.labelMode === 'quiz') return null;
  if (!props.always) {
    if (d.labelMode === 'hide' && !sel) return null;
    if (d.labelMode === 'essentials' && !d.isEssential(props.id) && !sel) return null;
  }
  const fs = (props.size ?? 13) * d.labelScale;
  const lines = props.text.split(/\n|\\n/);
  // Keep enlarged labels inside the viewBox (approximate text width: 0.56em per character).
  const w = Math.max(...lines.map((l) => l.length)) * fs * 0.56;
  const anchor = props.anchor ?? 'middle';
  let x = props.x;
  const pad = 4;
  if (anchor === 'start') x = Math.max(pad, Math.min(x, d.vbWidth - w - pad));
  else if (anchor === 'end') x = Math.min(d.vbWidth - pad, Math.max(x, w + pad));
  else x = Math.max(w / 2 + pad, Math.min(x, d.vbWidth - w / 2 - pad));
  return (
    <g className={`lbl${sel ? ' lbl--sel' : ''}`} pointerEvents="none" aria-hidden="true">
      {props.leader ? (
        <line x1={x} y1={props.y - fs * 0.35} x2={props.leader[0]} y2={props.leader[1]} className="lbl__leader" />
      ) : null}
      <text x={x} y={props.y} textAnchor={anchor} fontSize={fs} fill={props.color}>
        {lines.map((l, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : fs * 1.15}>
            {l}
          </tspan>
        ))}
      </text>
    </g>
  );
}

/** Small arrowhead marker defs shared by diagrams. Each colour gets its own marker id. */
export function ArrowDefs({ colors }: { colors: Record<string, string> }) {
  return (
    <defs>
      {Object.entries(colors).map(([k, c]) => (
        <marker key={k} id={`ah-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={c} />
        </marker>
      ))}
    </defs>
  );
}

export interface LegendEntry {
  color: string;
  label: string;
  shape?: 'dot' | 'line' | 'square' | 'dash' | 'ring';
}

function shuffleDet<T>(arr: T[], seed: number): T[] {
  const a = arr.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function DiagramShell(props: {
  title: string;
  viewing?: string;
  orientation?: ReactNode;
  items: DiagramItem[];
  timeline?: Timeline;
  /** Simplified captions per timeline step for "Show me again". */
  simpleCaptions?: string[];
  controls?: ReactNode;
  legend?: LegendEntry[];
  note?: string;
  viewBoxWidth: number;
  children: ReactNode;
  defaultLabels?: LabelMode;
  arrowsToggle?: boolean;
  caption?: ReactNode;
  footer?: ReactNode;
  /** WebGL stage: no CSS zoom wrapper (the 3-D camera handles zoom). */
  stage3d?: boolean;
}) {
  const [labelMode, setLabelMode] = useState<LabelMode>(props.defaultLabels ?? 'essentials');
  const [selected, setSelected] = useState<string | null>(null);
  const [arrows, setArrows] = useState(true);
  const [focus, setFocus] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showView, setShowView] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const [labelScale, setLabelScale] = useState(1);

  // Quiz state
  const [quizSeed, setQuizSeed] = useState(1);
  const quizOrder = useMemo(() => shuffleDet(props.items.map((i) => i.id), quizSeed), [props.items, quizSeed]);
  const [qIndex, setQIndex] = useState(0);
  const [qFeedback, setQFeedback] = useState<{ ok: boolean; picked: string } | null>(null);
  const [score, setScore] = useState({ right: 0, tried: 0 });

  const byId = useMemo(() => new Map(props.items.map((i) => [i.id, i])), [props.items]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? props.viewBoxWidth;
      if (w <= 0) return;
      // Keep labels ≈ 12px+ on screen: grow them (in SVG units) as the drawing shrinks.
      const k = (props.viewBoxWidth / w) * 0.92;
      setLabelScale(Math.min(Math.max(k, 1), 2.1));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [props.viewBoxWidth, expanded]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [expanded]);

  const quizAnswer = useCallback(
    (id: string) => {
      if (qFeedback) return;
      const target = quizOrder[qIndex];
      const ok = id === target;
      setQFeedback({ ok, picked: id });
      setScore((s) => ({ right: s.right + (ok ? 1 : 0), tried: s.tried + 1 }));
    },
    [qFeedback, quizOrder, qIndex],
  );

  const ctx: Ctx = {
    labelMode,
    selected,
    select: setSelected,
    arrows,
    focus,
    labelScale,
    vbWidth: props.viewBoxWidth,
    isEssential: (id) => byId.get(id)?.essential ?? false,
    quizAnswer,
  };

  const sel = selected ? byId.get(selected) : undefined;
  const target = quizOrder[qIndex] ? byId.get(quizOrder[qIndex]!) : undefined;

  const showAgain = props.timeline
    ? () => {
        setFocus(true);
        setLabelMode('essentials');
        props.timeline!.setSpeed(0.5);
        props.timeline!.restart();
        props.timeline!.play();
      }
    : undefined;

  const step = props.timeline?.steps[props.timeline.stepIndex];
  const caption =
    props.caption ??
    (step ? (focus && props.simpleCaptions?.[props.timeline!.stepIndex] ? props.simpleCaptions[props.timeline!.stepIndex] : step.caption) : null);

  return (
    <DiagramCtx.Provider value={ctx}>
      <figure className={`diagram${expanded ? ' diagram--expanded' : ''}${focus ? ' diagram--focus' : ''}${props.stage3d ? ' diagram--3d' : ''}`}>
        <figcaption className="diagram__head">
          <div className="diagram__title">{props.title}</div>
          <div className="diagram__tools">
            {props.viewing ? (
              <button type="button" className="btn btn--ghost btn--sm" aria-expanded={showView} onClick={() => setShowView((v) => !v)}>
                <Icon name="eye" size={16} /> How am I viewing this?
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Close full-screen view' : 'Open full-screen zoomable view'}
            >
              <Icon name={expanded ? 'close' : 'expand'} size={16} /> {expanded ? 'Close' : 'Expand'}
            </button>
          </div>
        </figcaption>
        {showView && props.viewing ? (
          <div className="diagram__viewing">
            {props.orientation}
            <p>{props.viewing}</p>
          </div>
        ) : null}

        <div className="diagram__stage" ref={stageRef} onClick={() => !props.stage3d && labelMode !== 'quiz' && setSelected(null)}>
          {expanded && !props.stage3d ? <ZoomPan>{props.children}</ZoomPan> : props.children}
        </div>

        {caption ? (
          <div className="diagram__caption" aria-live="polite">
            {props.timeline && props.timeline.steps.length > 1 ? (
              <span className="diagram__stepno">
                Step {props.timeline.stepIndex + 1}/{props.timeline.steps.length}
              </span>
            ) : null}
            {step ? <strong>{step.label}. </strong> : null}
            {caption}
          </div>
        ) : null}

        {props.timeline ? <PlaybackControls tl={props.timeline} onShowAgain={showAgain} /> : null}
        {focus ? (
          <div className="diagram__focusbar">
            Simplified replay: slower speed, essential labels only, plain-language captions.
            <button type="button" className="btn btn--sm" onClick={() => { setFocus(false); props.timeline?.setSpeed(1); }}>
              Exit simplified replay
            </button>
          </div>
        ) : null}

        {props.controls ? <div className="diagram__controls">{props.controls}</div> : null}

        <div className="diagram__labelbar">
          <Segmented<LabelMode>
            small
            label="Label mode"
            value={labelMode}
            onChange={(m) => {
              setLabelMode(m);
              setSelected(null);
              if (m === 'quiz') {
                setQIndex(0);
                setQFeedback(null);
                setScore({ right: 0, tried: 0 });
                setQuizSeed((s) => s + 1);
              }
            }}
            options={[
              { value: 'essentials', label: 'Essentials' },
              { value: 'all', label: 'All labels' },
              { value: 'hide', label: 'Hide' },
              { value: 'quiz', label: 'Quiz me' },
            ]}
          />
          {props.arrowsToggle ? <Toggle label="Movement arrows" checked={arrows} onChange={setArrows} /> : null}
        </div>

        {labelMode === 'quiz' ? (
          <div className="diagram__quiz" aria-live="polite">
            {target ? (
              <>
                <div className="diagram__quizq">
                  Tap/click the structure: <strong>{target.name}</strong>
                  <span className="muted"> · {score.right}/{score.tried} correct</span>
                </div>
                {qFeedback ? (
                  <div className={`fb ${qFeedback.ok ? 'fb--ok' : 'fb--bad'}`}>
                    <Icon name={qFeedback.ok ? 'check' : 'x'} size={16} />{' '}
                    {qFeedback.ok ? 'Correct. ' : `Not quite — you picked ${byId.get(qFeedback.picked)?.name ?? 'another structure'}. `}
                    {target.what}
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => {
                        setQFeedback(null);
                        setQIndex((i) => i + 1);
                      }}
                    >
                      Next
                    </button>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="diagram__quizq">
                Done: {score.right}/{score.tried} correct.{' '}
                <button type="button" className="btn btn--sm" onClick={() => { setQIndex(0); setQFeedback(null); setScore({ right: 0, tried: 0 }); setQuizSeed((s) => s + 1); }}>
                  Try again
                </button>
              </div>
            )}
          </div>
        ) : sel ? (
          <InfoPanel item={sel} onClose={() => setSelected(null)} />
        ) : (
          <div className="diagram__hint">Select any structure in the diagram for details.</div>
        )}

        {props.legend?.length ? (
          <ul className="legend" aria-label="Legend">
            {props.legend.map((l) => (
              <li key={l.label}>
                <span className={`legend__sw legend__sw--${l.shape ?? 'dot'}`} style={{ background: l.shape === 'line' || l.shape === 'dash' || l.shape === 'ring' ? undefined : l.color, borderColor: l.color, color: l.color }} />
                {l.label}
              </li>
            ))}
          </ul>
        ) : null}
        {props.note ? <p className="diagram__note">{props.note}</p> : null}
        {props.footer}
      </figure>
    </DiagramCtx.Provider>
  );
}

function InfoPanel({ item, onClose }: { item: DiagramItem; onClose: () => void }) {
  return (
    <div className="info" role="region" aria-label={`${item.name} details`}>
      <div className="info__head">
        <strong>{item.name}</strong>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} aria-label="Close details">
          <Icon name="close" size={14} />
        </button>
      </div>
      <dl>
        <dt>What it is</dt>
        <dd>{item.what}</dd>
        {item.does ? (
          <>
            <dt>What it does</dt>
            <dd>{item.does}</dd>
          </>
        ) : null}
        {item.from ? (
          <>
            <dt>Where it comes from / what determines it</dt>
            <dd>{item.from}</dd>
          </>
        ) : null}
        {item.affects ? (
          <>
            <dt>What it affects / becomes</dt>
            <dd>{item.affects}</dd>
          </>
        ) : null}
        {item.mcat ? (
          <>
            <dt>Why it matters for the MCAT</dt>
            <dd>{item.mcat}</dd>
          </>
        ) : null}
      </dl>
    </div>
  );
}

/** Pinch / wheel / button zoom with drag-pan, used in the expanded view. */
function ZoomPan({ children }: { children: ReactNode }) {
  const [z, setZ] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const lastDist = useRef<number | null>(null);
  const moved = useRef(false);

  const onDown = (e: RPointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
  };
  const onMove = (e: RPointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (lastDist.current != null) setZ((v) => Math.min(5, Math.max(1, v * (dist / lastDist.current!))));
      lastDist.current = dist;
      moved.current = true;
    } else if (z > 1) {
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved.current = true;
      setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
    }
  };
  const onUp = (e: RPointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) lastDist.current = null;
  };
  return (
    <div className="zoompan">
      <div className="zoompan__btns">
        <button type="button" className="btn btn--sm" aria-label="Zoom in" onClick={() => setZ((v) => Math.min(5, v * 1.3))}>
          <Icon name="zoomIn" size={16} />
        </button>
        <button type="button" className="btn btn--sm" aria-label="Zoom out" onClick={() => setZ((v) => Math.max(1, v / 1.3))}>
          <Icon name="zoomOut" size={16} />
        </button>
        <button type="button" className="btn btn--sm" onClick={() => { setZ(1); setPan({ x: 0, y: 0 }); }}>
          Reset
        </button>
        <span className="muted">{Math.round(z * 100)}%</span>
      </div>
      <div
        className="zoompan__view"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={(e) => setZ((v) => Math.min(5, Math.max(1, v * (e.deltaY < 0 ? 1.1 : 1 / 1.1))))}
        onClickCapture={(e) => {
          if (moved.current) {
            e.stopPropagation();
            moved.current = false;
          }
        }}
      >
        <div className="zoompan__inner" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${z})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
