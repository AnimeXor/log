import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useSettings } from '../lib/settings';
import { useTimeline, type Timeline } from '../lib/useTimeline';
import { stageAt, type Stage } from '../model/timeline';

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Measures its own width so scenes can draw at real pixel size (1 SVG unit = 1 CSS px). */
export function Figure({ height, label, desc, children, minW = 300, maxW = 980 }: {
  height: number | ((w: number) => number);
  label: string;
  desc?: string;
  children: (w: number, h: number) => ReactNode;
  minW?: number;
  maxW?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cw = el.clientWidth;
      if (cw > 0) setW(Math.round(Math.min(maxW, Math.max(minW, cw))));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [minW, maxW]);
  const h = typeof height === 'function' ? height(w) : height;
  return (
    <div className="fig" ref={ref}>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} style={{ maxWidth: maxW }} preserveAspectRatio="xMidYMid meet">
        {desc ? <desc>{desc}</desc> : null}
        {children(w, h)}
      </svg>
    </div>
  );
}

/** A diagram label that honours the global label mode (essentials / all / hide / quiz me). */
export function Label({ x, y, text, essential = false, anchor = 'middle', size = 14, weight = 600, color, bg = false, always = false }: {
  x: number; y: number; text: string; essential?: boolean; anchor?: 'start' | 'middle' | 'end';
  size?: number; weight?: number; color?: string; bg?: boolean; always?: boolean;
}) {
  const { s } = useSettings();
  const [revealed, setRevealed] = useState(false);
  useEffect(() => setRevealed(false), [s.labels, text]);
  const mode = always ? 'all' : s.labels;
  if (mode === 'hide') return null;
  if (mode === 'essentials' && !essential) return null;
  const wApprox = text.length * size * 0.56 + 10;
  const x0 = anchor === 'start' ? x - 5 : anchor === 'end' ? x - wApprox + 5 : x - wApprox / 2;
  if (mode === 'quiz' && !revealed) {
    const qw = Math.max(34, Math.min(wApprox, 90));
    const qx = anchor === 'start' ? x - 5 : anchor === 'end' ? x - qw + 5 : x - qw / 2;
    return (
      <g className="lbl-quiz" role="button" tabIndex={0} aria-label="Hidden label: activate to reveal"
        onClick={() => setRevealed(true)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRevealed(true); } }}>
        <rect x={qx} y={y - size * 0.95} width={qw} height={size * 1.5} rx={6} />
        <text x={qx + qw / 2} y={y} textAnchor="middle" fontSize={size} fontWeight={700} className="svg-txt">?</text>
      </g>
    );
  }
  return (
    <g>
      {bg ? <rect className="lbl-bg" x={x0} y={y - size * 0.95} width={wApprox} height={size * 1.4} rx={5} /> : null}
      <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={weight} className="svg-txt" style={color ? { fill: color } : undefined}>{text}</text>
    </g>
  );
}

export function Arrow({ x1, y1, x2, y2, color = 'var(--ink)', width = 2, head = 9, dash, opacity = 1 }: {
  x1: number; y1: number; x2: number; y2: number; color?: string; width?: number; head?: number; dash?: string; opacity?: number;
}) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return null;
  const ux = dx / len, uy = dy / len;
  const hb = Math.min(head, len * 0.6);
  const bx = x2 - ux * hb, by = y2 - uy * hb;
  const px = -uy * hb * 0.55, py = ux * hb * 0.55;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
      <path d={`M${x2},${y2} L${bx + px},${by + py} L${bx - px},${by - py} Z`} fill={color} />
    </g>
  );
}

/** Deterministic pseudo-random in [0,1) from integer seeds (no Math.random, so frames are reproducible). */
export function hash01(a: number, b = 0): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) % 100000) / 100000;
}

/** Sunflower packing for nucleons: deterministic positions inside a circle. */
export function packPositions(n: number, spacing: number): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const r = spacing * Math.sqrt(i + 0.5) * 0.62;
    out.push({ x: r * Math.cos(i * golden), y: r * Math.sin(i * golden) });
  }
  return out;
}

export function Nucleus({ cx, cy, z, r = 16, showZ = true, n }: { cx: number; cy: number; z: number; r?: number; showZ?: boolean; n?: number }) {
  if (n != null && z + n <= 30) {
    const pos = packPositions(z + n, r * 0.62);
    const types: boolean[] = [];
    let pz = z, pn = n;
    while (pz > 0 || pn > 0) {
      if (pz > 0) { types.push(true); pz--; }
      if (pn > 0) { types.push(false); pn--; }
    }
    return (
      <g>
        {pos.map((p, i) => (
          <circle key={i} cx={cx + p.x} cy={cy + p.y} r={r * 0.3} className={types[i] ? 'nuc' : 'neu'} stroke="var(--bg)" strokeWidth={1} />
        ))}
      </g>
    );
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} className="nuc" />
      {showZ ? <text x={cx} y={cy + r * 0.3} textAnchor="middle" fontSize={Math.max(10, r * 0.78)} fontWeight={800} fill="#fff" fontFamily="var(--font-display)">+{z}</text> : null}
    </g>
  );
}

/**
 * Bohr-style shell picture. It is bookkeeping (how many electrons per shell), not a claim that
 * electrons travel in circular orbits; scenes that use it say so in their note.
 */
export function ShellAtom({ cx, cy, z, shells, radii, rot = 0, nucleusR = 14, valenceShell, dimCore = false, showZ = true, highlightShell, track, electronR = 5, fade }: {
  cx: number; cy: number; z: number; shells: readonly number[]; radii: readonly number[]; rot?: number; nucleusR?: number;
  valenceShell?: number; dimCore?: boolean; showZ?: boolean; highlightShell?: number; track?: { shell: number; i: number };
  electronR?: number; fade?: (shell: number, i: number) => number;
}) {
  const vs = valenceShell ?? shells.length;
  return (
    <g>
      {shells.map((_, k) => (
        <circle key={`r${k}`} cx={cx} cy={cy} r={radii[k]} className={`ring${k + 1 === vs ? ' val' : ''}`}
          style={highlightShell === k + 1 ? { stroke: 'var(--accent)', strokeWidth: 3, strokeOpacity: 1 } : undefined} />
      ))}
      <Nucleus cx={cx} cy={cy} z={z} r={nucleusR} showZ={showZ} />
      {shells.map((count, k) => {
        const speed = 1 / (k + 1);
        return Array.from({ length: count }, (_, i) => {
          const a = rot * speed + (2 * Math.PI * i) / count + k * 0.4;
          const x = cx + radii[k] * Math.cos(a);
          const y = cy + radii[k] * Math.sin(a);
          const isVal = k + 1 === vs;
          const tracked = track && track.shell === k + 1 && track.i === i;
          const op = fade ? fade(k + 1, i) : 1;
          if (op <= 0.01) return null;
          return (
            <circle key={`e${k}-${i}`} cx={x} cy={y} r={tracked ? electronR + 2 : electronR}
              className={tracked ? 'e-track' : isVal ? 'e-val' : 'e-core'} opacity={(dimCore && !isVal ? 0.45 : 1) * op} />
          );
        });
      })}
    </g>
  );
}

/** Even ring radii for a shell picture that fits inside maxR. */
export function ringRadii(nShells: number, maxR: number, minR = 0): number[] {
  const base = Math.max(minR, maxR * 0.32);
  if (nShells <= 1) return [Math.max(base, maxR * 0.55)];
  return Array.from({ length: nShells }, (_, k) => base + ((maxR - base) * k) / (nShells - 1));
}

/** Radial-gradient electron cloud (probability picture). */
export function Cloud({ id, cx, cy, r, color = 'var(--electron)', strength = 0.35 }: { id: string; cx: number; cy: number; r: number; color?: string; strength?: number }) {
  return (
    <g>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={color} stopOpacity={strength} />
          <stop offset="65%" stopColor={color} stopOpacity={strength * 0.55} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </g>
  );
}

export function Wave({ x1, y1, x2, y2, color, phase = 0, amp = 6, wavelength = 18, width = 2.5 }: {
  x1: number; y1: number; x2: number; y2: number; color: string; phase?: number; amp?: number; wavelength?: number; width?: number;
}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return null;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const pts: string[] = [];
  for (let d = 0; d <= len; d += 2) {
    const o = amp * Math.sin((2 * Math.PI * d) / wavelength - phase);
    pts.push(`${(x1 + ux * d - uy * o).toFixed(1)},${(y1 + uy * d + ux * o).toFixed(1)}`);
  }
  return <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

const ICON: Record<string, string> = {
  play: 'M7 5v14l12-7z',
  pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
  restart: 'M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z',
  prev: 'M6 6h2v12H6zM9.5 12L18 18V6z',
  next: 'M16 6h2v12h-2zM6 18l8.5-6L6 6z',
  again: 'M12 6V3L8 7l4 4V8a4 4 0 1 1-4 4H6a6 6 0 1 0 6-6z',
  menu: 'M3 6h18v2H3zM3 11h18v2H3zM3 16h18v2H3z',
  close: 'M6.4 5L5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12 19 6.4 17.6 5 12 10.6z',
  left: 'M15.4 7.4L14 6l-6 6 6 6 1.4-1.4L10.8 12z',
  right: 'M8.6 16.6L10 18l6-6-6-6-1.4 1.4 4.6 4.6z',
};
export function Icon({ name }: { name: keyof typeof ICON | string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICON[name] ?? ''} fill="currentColor" /></svg>;
}

const fmtTime = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;

/** Full playback controls: play/pause, restart, previous/next stage, show me again, scrubber, speed, loop, stages. */
export function Player({ tl, beforeAfter = false }: { tl: Timeline; beforeAfter?: boolean }) {
  const { s, set } = useSettings();
  const st = tl.stages[tl.stage];
  const onKey = (e: React.KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT') return;
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); tl.toggle(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); tl.goStage(tl.stage + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); tl.goStage(tl.stage - 1); }
    else if (e.key === 'Home') { e.preventDefault(); tl.restart(); }
  };
  return (
    <div className="player" onKeyDown={onKey} role="group" aria-label="Animation controls">
      <div className="player-row">
        <button className="btn icon" onClick={tl.restart} aria-label="Restart" title="Restart (Home)"><Icon name="restart" /></button>
        <button className="btn icon" onClick={() => tl.goStage(tl.stage - 1)} disabled={tl.stage <= 0} aria-label="Previous step" title="Previous step (←)"><Icon name="prev" /></button>
        <button className="btn primary" onClick={tl.toggle} aria-label={tl.playing ? 'Pause' : 'Play'} title="Play or pause (Space)" style={{ minWidth: 92 }}>
          <Icon name={tl.playing ? 'pause' : 'play'} />{tl.playing ? 'Pause' : 'Play'}
        </button>
        <button className="btn icon" onClick={() => tl.goStage(tl.stage + 1)} disabled={tl.stage >= tl.stages.length - 1} aria-label="Next step" title="Next step (→)"><Icon name="next" /></button>
        <button className="btn" onClick={tl.replayStage} title="Replay just this step"><Icon name="again" />Show me again</button>
        {beforeAfter ? (
          <span className="seg" role="group" aria-label="Before and after">
            <button aria-pressed={tl.t <= 0.001} onClick={() => { tl.pause(); tl.seek(0); }}>Before</button>
            <button aria-pressed={tl.t >= tl.duration - 0.001} onClick={() => { tl.pause(); tl.seek(tl.duration); }}>After</button>
          </span>
        ) : null}
        <label className="toggle" style={{ marginLeft: 'auto' }}>
          <span className="sr-only">Playback speed</span>
          <select className="sel" value={s.speed} onChange={(e) => set('speed', Number(e.target.value))} aria-label="Playback speed">
            {[0.5, 0.75, 1, 1.5, 2].map((v) => <option key={v} value={v}>{v}×</option>)}
          </select>
        </label>
        <label className="toggle"><input type="checkbox" checked={tl.loop} onChange={(e) => tl.setLoop(e.target.checked)} />Loop</label>
      </div>
      <div className="scrub">
        <input type="range" min={0} max={tl.duration} step={0.01} value={tl.t} aria-label="Scrub through the animation"
          aria-valuetext={`${fmtTime(tl.t)} of ${fmtTime(tl.duration)}${st ? `, step: ${st.label}` : ''}`}
          onChange={(e) => { tl.pause(); tl.seek(Number(e.target.value)); }} />
        <span className="time">{fmtTime(tl.t)} / {fmtTime(tl.duration)}</span>
      </div>
      <div className="stage-dots" role="list" aria-label="Steps">
        {tl.stages.map((x, i) => (
          <button key={x.id} role="listitem" aria-current={i === tl.stage ? 'step' : undefined} className={i < tl.stage ? 'past' : undefined}
            onClick={() => tl.goStage(i)}>{i + 1}. {x.label}</button>
        ))}
      </div>
    </div>
  );
}

export function Caption({ tl, extra }: { tl: Timeline; extra?: ReactNode }) {
  const { s } = useSettings();
  const st = tl.stages[tl.stage];
  if (!st) return null;
  const text = s.simple && st.simple ? st.simple : st.caption;
  return (
    <div className="caption" aria-live="polite">
      <b>Step {tl.stage + 1} of {tl.stages.length} · {st.label}.</b> {text}
      {extra}
    </div>
  );
}

/** Convenience: build stages from [id, label, seconds, caption, simple?] rows laid end to end. */
export function makeStages(rows: ReadonlyArray<readonly [string, string, number, string, string?]>): { stages: Stage[]; duration: number } {
  let t = 0;
  const stages = rows.map(([id, label, dur, caption, simple]) => {
    const st: Stage = { id, label, start: t, end: t + dur, caption, simple };
    t += dur;
    return st;
  });
  return { stages, duration: t };
}

/** Standard animated scene wrapper: figure + caption + player + optional extra controls. */
export function AnimatedScene({ rows, loop, beforeAfter, note, controls, legend, children }: {
  rows: ReadonlyArray<readonly [string, string, number, string, string?]>;
  loop?: boolean; beforeAfter?: boolean; note?: ReactNode; controls?: ReactNode; legend?: ReactNode;
  children: (tl: Timeline) => ReactNode;
}) {
  const [{ stages, duration }] = useState(() => makeStages(rows));
  const tl = useTimeline(duration, stages, { loop });
  return (
    <>
      <div className="scene">
        {legend ? <div className="legend">{legend}</div> : null}
        {children(tl)}
        <Caption tl={tl} />
        {controls}
        {note ? <p className="scene-note">{note}</p> : null}
      </div>
      <Player tl={tl} beforeAfter={beforeAfter} />
    </>
  );
}

/** Stage-local progress helper: progress (0..1) through stage `id` at time t. */
export function stageProgress(tl: Timeline, id: string): number {
  const st = tl.stages.find((x) => x.id === id);
  if (!st) return 0;
  if (tl.t <= st.start) return 0;
  if (tl.t >= st.end) return 1;
  return (tl.t - st.start) / (st.end - st.start);
}
export function stageIdx(tl: Timeline, id: string): number {
  return tl.stages.findIndex((x) => x.id === id);
}
export function atOrAfter(tl: Timeline, id: string): boolean {
  return stageAt(tl.stages, tl.t) >= stageIdx(tl, id);
}

export function LegendDot({ color, children, square }: { color: string; children: ReactNode; square?: boolean }) {
  return <span><i className={square ? 'sq' : undefined} style={{ background: color }} />{children}</span>;
}
