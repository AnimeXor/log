import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** One teaching step of an animated scene. Durations are in seconds at 1× speed. */
export interface StepDef {
  id: string;
  dur: number;
  /** caption in formal scientific wording */
  tech: string;
  /** the same idea in plain language (Explain-Like-I'm-Six mode) */
  simple: string;
  /** ids of the objects this step is about; used to highlight them (and dim the rest in Show-me-again focus mode) */
  focus?: string[];
}

export interface StepWindow extends StepDef {
  index: number;
  start: number;
  end: number;
}

export function buildWindows(steps: StepDef[]): StepWindow[] {
  let t = 0;
  return steps.map((s, index) => {
    const w = { ...s, index, start: t, end: t + s.dur };
    t += s.dur;
    return w;
  });
}

export function stepAt(windows: StepWindow[], t: number): StepWindow {
  for (const w of windows) if (t < w.end) return w;
  return windows[windows.length - 1]!;
}

export const SPEEDS = [0.5, 1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

/** Everything a scene needs to draw itself at one instant. */
export interface Frame {
  t: number;
  total: number;
  windows: StepWindow[];
  step: StepWindow;
  /** 0..1 progress inside the current step */
  stepP: number;
  /** progress within the step with index i (0 before it, 1 after it) */
  p: (i: number) => number;
  /** progress within the step with the given id */
  pid: (id: string) => number;
}

/** A frozen frame at time t (used for before/after comparisons and review thumbnails). */
export function frameAt(windows: StepWindow[], t: number): Frame {
  const total = windows.length ? windows[windows.length - 1]!.end : 0;
  const tt = Math.max(0, Math.min(total, t));
  const step = stepAt(windows, Math.min(tt, Math.max(0, total - 1e-6)));
  const stepP = step.dur > 0 ? Math.max(0, Math.min(1, (tt - step.start) / step.dur)) : 1;
  const p = (i: number) => {
    const w = windows[i];
    if (!w) return 0;
    return w.dur > 0 ? Math.max(0, Math.min(1, (tt - w.start) / w.dur)) : tt >= w.end ? 1 : 0;
  };
  const pid = (id: string) => {
    const w = windows.find((x) => x.id === id);
    return w ? p(w.index) : 0;
  };
  return { t: tt, total, windows, step, stepP, p, pid };
}

export interface Timeline extends Frame {
  playing: boolean;
  speed: Speed;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (t: number) => void;
  restart: () => void;
  next: () => void;
  prev: () => void;
  replay: () => void;
  goToEnd: () => void;
  setSpeed: (s: Speed) => void;
  /** true while the timeline will stop at the end of the current step */
  stepMode: boolean;
}

interface Options {
  /** start at the final state instead of the beginning (useful for static review) */
  startAtEnd?: boolean;
  reducedMotion?: boolean;
  /** pause automatically when this element is scrolled off-screen */
  visibilityRef?: React.RefObject<Element | null>;
  onEnd?: () => void;
}

/**
 * Deterministic animation clock. Every frame of a scene is a pure function of `t`, so
 * scrubbing, stepping, speed changes and replays always show the scientifically
 * correct state for that moment (no hidden animation state can drift).
 */
export function useTimeline(steps: StepDef[], opts: Options = {}): Timeline {
  const windows = useMemo(() => buildWindows(steps), [steps]);
  const total = windows.length ? windows[windows.length - 1]!.end : 0;
  const [t, setT] = useState(opts.startAtEnd ? total : 0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [stopAt, setStopAt] = useState<number | null>(null);
  const tRef = useRef(t);
  tRef.current = t;
  const onEndRef = useRef(opts.onEnd);
  onEndRef.current = opts.onEnd;
  const reduced = !!opts.reducedMotion;

  // Continuous playback: requestAnimationFrame advances t smoothly.
  useEffect(() => {
    if (!playing || reduced) return;
    const limit = stopAt ?? total;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const nt = Math.min(limit, tRef.current + dt * speed);
      tRef.current = nt;
      setT(nt);
      if (nt >= limit) {
        setPlaying(false);
        setStopAt(null);
        if (nt >= total) onEndRef.current?.();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, stopAt, total, reduced]);

  // Reduced-motion playback: discrete verified steps (jump to each step's end state, dwell, continue).
  useEffect(() => {
    if (!playing || !reduced) return;
    const limit = stopAt ?? total;
    const cur = stepAt(windows, Math.min(t, total - 1e-6));
    const target = Math.min(limit, cur.end);
    const atTarget = t >= target - 1e-6;
    const id = window.setTimeout(
      () => {
        if (target >= limit - 1e-9 && atTarget) {
          setPlaying(false);
          setStopAt(null);
          if (target >= total) onEndRef.current?.();
          return;
        }
        setT(atTarget ? Math.min(limit, target + 1e-6) : target);
      },
      atTarget ? 1800 / speed : 60,
    );
    return () => window.clearTimeout(id);
  }, [playing, reduced, speed, stopAt, total, windows, t]);

  // pause when scrolled out of view. Reports are timestamped; one recorded before the latest
  // Play press (e.g. the initial "off screen" report delivered late) must not stop playback.
  const startedAt = useRef(0);
  useEffect(() => {
    const el = opts.visibilityRef?.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last && !last.isIntersecting && last.time >= startedAt.current) setPlaying(false);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [opts.visibilityRef]);

  const play = useCallback(() => {
    if (tRef.current >= total - 1e-6) setT(0);
    startedAt.current = performance.now();
    setStopAt(null);
    setPlaying(true);
  }, [total]);
  const pause = useCallback(() => {
    setPlaying(false);
    setStopAt(null);
  }, []);
  const toggle = useCallback(() => (playing ? pause() : play()), [playing, pause, play]);
  const seek = useCallback(
    (nt: number) => {
      setPlaying(false);
      setStopAt(null);
      setT(Math.max(0, Math.min(total, nt)));
    },
    [total],
  );
  const restart = useCallback(() => {
    setPlaying(false);
    setStopAt(null);
    setT(0);
  }, []);
  const goToEnd = useCallback(() => {
    setPlaying(false);
    setStopAt(null);
    setT(total);
  }, [total]);
  const playStep = useCallback((w: StepWindow) => {
    setT(w.start);
    tRef.current = w.start;
    startedAt.current = performance.now();
    setStopAt(w.end);
    setPlaying(true);
  }, []);
  const next = useCallback(() => {
    const t0 = tRef.current;
    if (t0 >= total - 1e-6) return;
    const cur = stepAt(windows, t0);
    if (t0 <= cur.start + 1e-3) {
      playStep(cur); // at the start of a step: play it
    } else if (t0 < cur.end - 1e-3) {
      setStopAt(cur.end); // mid-step: finish it
      startedAt.current = performance.now();
      setPlaying(true);
    } else {
      const nw = windows[cur.index + 1];
      if (nw) playStep(nw);
    }
  }, [windows, total, playStep]);
  /** Like a music player: back to the start of this step, or to the previous step if already at its start. */
  const prev = useCallback(() => {
    const cur = stepAt(windows, Math.min(tRef.current, total - 1e-6));
    setPlaying(false);
    setStopAt(null);
    if (tRef.current > cur.start + 0.25) setT(cur.start);
    else setT((windows[cur.index - 1] ?? cur).start);
  }, [windows, total]);
  const replay = useCallback(() => {
    const cur = stepAt(windows, Math.min(tRef.current, total - 1e-6));
    playStep(cur);
  }, [windows, total, playStep]);

  const step = stepAt(windows, Math.min(t, Math.max(0, total - 1e-6)));
  const stepP = step.dur > 0 ? Math.max(0, Math.min(1, (t - step.start) / step.dur)) : 1;
  const p = useCallback(
    (i: number) => {
      const w = windows[i];
      if (!w) return 0;
      return w.dur > 0 ? Math.max(0, Math.min(1, (t - w.start) / w.dur)) : t >= w.end ? 1 : 0;
    },
    [windows, t],
  );
  const pid = useCallback(
    (id: string) => {
      const w = windows.find((x) => x.id === id);
      return w ? p(w.index) : 0;
    },
    [windows, p],
  );

  return {
    t,
    total,
    playing,
    speed,
    windows,
    step,
    stepP,
    p,
    pid,
    play,
    pause,
    toggle,
    seek,
    restart,
    next,
    prev,
    replay,
    goToEnd,
    setSpeed,
    stepMode: stopAt !== null,
  };
}
