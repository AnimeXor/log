import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import type { Frame, StepDef } from '../anim/timeline';
import type { LabelMode } from '../shell/store';
import type { SceneId } from '../data/types';
import { T } from './svg';

export interface SceneProps {
  f: Frame;
  narrow: boolean;
}

export interface SceneDef {
  id: SceneId;
  title: string;
  steps: StepDef[];
  /** "How am I viewing this?": orientation, scale, what the viewpoint is */
  how: string;
  /** representation note: what is simplified, what is to scale */
  repr: string;
  /** viewBox size for the wide and narrow layouts */
  view: (narrow: boolean) => { w: number; h: number };
  Draw: ComponentType<SceneProps>;
  /** an interactive what-if widget shown under the animation */
  Extra?: ComponentType;
  /** optional 3D companion: molecule keys from molecules3d.json (or 'nacl-lattice') */
  mol3d?: { keys: string[]; caption: string };
  /** 'lecture' = example from the lecture; 'app' = illustrative example chosen by this app; 'mixed' */
  source: 'lecture' | 'app' | 'mixed';
  sourceNote?: string;
}

/** Scene-level UI state shared with drawing primitives. */
export interface SceneUI {
  labels: LabelMode;
  arrows: boolean;
  focusMode: boolean;
  focus: string[] | undefined;
  revealed: Set<string>;
  reveal: (id: string) => void;
  /** true only on the live stage; thumbnails and before/after frames are static pictures */
  interactive: boolean;
}

export const SceneUICtx = createContext<SceneUI>({
  labels: 'essential',
  arrows: true,
  focusMode: false,
  focus: undefined,
  revealed: new Set(),
  reveal: () => {},
  interactive: false,
});

export function useSceneUI() {
  return useContext(SceneUICtx);
}

/** Opacity for an object in Show-me-again focus mode: objects not in the current step's focus list are dimmed. */
export function useFocus() {
  const ui = useSceneUI();
  return (id: string) => (ui.focusMode && ui.focus && ui.focus.length && !ui.focus.includes(id) ? 0.22 : 1);
}

/** Group that dims when it is not the subject of the current step (focus mode). */
export function Fo({ id, children, opacity = 1 }: { id: string; children: ReactNode; opacity?: number }) {
  const fo = useFocus();
  const o = fo(id) * opacity;
  if (o <= 0.001) return null;
  return <g opacity={o}>{children}</g>;
}

/**
 * Interactive label. level 'e' = essential (shown in Essentials mode), 'x' = extra (only in All mode).
 * In Quiz-me mode essential labels become "?" buttons that reveal on tap/Enter.
 */
export function Lbl({
  id,
  x,
  y,
  text,
  level = 'e',
  size = 15,
  color = 'var(--ink)',
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  bg = false,
}: {
  id: string;
  x: number;
  y: number;
  text: string;
  level?: 'e' | 'x';
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  bg?: boolean;
}) {
  const ui = useSceneUI();
  if (opacity <= 0.001) return null;
  if (ui.labels === 'none') return null;
  if (level === 'x' && ui.labels !== 'all') return null;
  if (ui.labels === 'quiz' && level === 'e' && !ui.revealed.has(id)) {
    const w = 30;
    const cx = anchor === 'start' ? x + w / 2 : anchor === 'end' ? x - w / 2 : x;
    return (
      <g
        role={ui.interactive ? 'button' : undefined}
        tabIndex={ui.interactive ? 0 : undefined}
        aria-label={ui.interactive ? 'Reveal label' : undefined}
        className="quiz-label"
        onClick={(e) => {
          e.stopPropagation();
          ui.reveal(id);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            ui.reveal(id);
          }
        }}
        opacity={opacity}
        style={{ cursor: 'pointer' }}
      >
        <rect x={cx - w / 2} y={y - 13} width={w} height={26} rx={13} fill="var(--mcat)" />
        <text x={cx} y={y + 1} fontSize={15} fontWeight={800} fill="#fff" textAnchor="middle" dominantBaseline="middle">
          ?
        </text>
      </g>
    );
  }
  return (
    <g opacity={opacity}>
      {bg ? <LabelBg x={x} y={y} text={text} size={size} anchor={anchor} /> : null}
      <T x={x} y={y} size={size} color={color} anchor={anchor} weight={weight}>
        {text}
      </T>
    </g>
  );
}

function LabelBg({ x, y, text, size, anchor }: { x: number; y: number; text: string; size: number; anchor: 'start' | 'middle' | 'end' }) {
  const w = text.replace(/[{}^]/g, '').length * size * 0.56 + 12;
  const h = size * 1.5;
  const x0 = anchor === 'start' ? x - 6 : anchor === 'end' ? x - w + 6 : x - w / 2;
  return <rect x={x0} y={y - h / 2} width={w} height={h} rx={6} fill="var(--stage)" opacity={0.88} />;
}

/** True when explanatory arrows should be drawn. */
export function useArrows() {
  return useSceneUI().arrows;
}

/** Fade helper: opacity that rises over [a,b] of a progress value. */
export const fade = (p: number, a = 0, b = 0.35) => (p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a));

/** Panel frame with a small heading, used to split a scene into labelled panels. */
export function PanelTitle({ x, y, text, color = 'var(--ink2)' }: { x: number; y: number; text: string; color?: string }) {
  return (
    <T x={x} y={y} size={14} weight={800} color={color} anchor="start" letterSpacing="0.02em">
      {text}
    </T>
  );
}

/** A check or cross mark. */
export function Mark({ x, y, ok, size = 16, opacity = 1 }: { x: number; y: number; ok: boolean; size?: number; opacity?: number }) {
  if (opacity <= 0) return null;
  const s = size / 2;
  return (
    <g opacity={opacity} stroke={ok ? 'var(--ok)' : 'var(--bad)'} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none">
      {ok ? <polyline points={`${x - s},${y} ${x - s * 0.25},${y + s * 0.7} ${x + s},${y - s * 0.7}`} /> : <path d={`M${x - s * 0.7},${y - s * 0.7} L${x + s * 0.7},${y + s * 0.7} M${x + s * 0.7},${y - s * 0.7} L${x - s * 0.7},${y + s * 0.7}`} />}
    </g>
  );
}

/** Deterministic pseudo-random in [0,1) from an integer seed (for stable particle layouts). */
export function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Interpolate between discrete keyframe values according to step progress values. */
export function stepValue<T extends number>(values: T[], progress: number[]): number {
  let v: number = values[0] ?? 0;
  for (let i = 0; i < progress.length; i++) {
    const a = values[i] ?? v;
    const b = values[i + 1] ?? a;
    const pp = progress[i] ?? 0;
    if (pp > 0) v = a + (b - a) * pp;
  }
  return v;
}
