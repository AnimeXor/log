import { useCallback, useEffect, useRef, useState } from 'react';

export interface TimelineStep {
  /** Start time (s) of this step. */
  at: number;
  label: string;
  /** Caption synchronized with the visual during this step. */
  caption: string;
}

export interface TimelineOptions {
  duration: number;
  loop?: boolean;
  autoplay?: boolean;
  steps?: TimelineStep[];
}

export interface Timeline {
  time: number;
  duration: number;
  playing: boolean;
  speed: number;
  steps: TimelineStep[];
  stepIndex: number;
  play(): void;
  pause(): void;
  toggle(): void;
  seek(t: number): void;
  restart(): void;
  setSpeed(s: number): void;
  next(): void;
  prev(): void;
  replayStep(): void;
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function stepIndexAt(steps: TimelineStep[], time: number): number {
  let idx = 0;
  for (let i = 0; i < steps.length; i++) if (time >= steps[i]!.at - 1e-6) idx = i;
  return idx;
}

/**
 * Deterministic animation clock. Every diagram derives its full visual state from `time`,
 * so pausing, scrubbing, stepping backwards and changing speed are all exact and reversible.
 */
export function useTimeline(opts: TimelineOptions): Timeline {
  const { duration, loop = false, steps = [] } = opts;
  const reduced = prefersReducedMotion();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(Boolean(opts.autoplay) && !reduced);
  const [speed, setSpeed] = useState(1);
  const timeRef = useRef(0);
  const last = useRef<number | null>(null);
  const raf = useRef<number | null>(null);
  const stopAt = useRef<number | null>(null);

  const seek = useCallback(
    (t: number) => {
      const v = Math.min(Math.max(t, 0), duration);
      timeRef.current = v;
      setTime(v);
    },
    [duration],
  );

  useEffect(() => {
    if (!playing) {
      last.current = null;
      return;
    }
    const tick = (now: number) => {
      if (last.current == null) last.current = now;
      const dt = Math.min((now - last.current) / 1000, 0.1) * speed;
      last.current = now;
      let next = timeRef.current + dt;
      if (stopAt.current != null && next >= stopAt.current) {
        next = stopAt.current;
        stopAt.current = null;
        timeRef.current = next;
        setTime(next);
        setPlaying(false);
        return;
      }
      if (next >= duration) {
        if (loop) next = next % duration;
        else {
          next = duration;
          timeRef.current = next;
          setTime(next);
          setPlaying(false);
          return;
        }
      }
      timeRef.current = next;
      setTime(next);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current != null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [playing, speed, duration, loop]);

  // Pause when the tab is hidden (saves battery on phones/tablets).
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') setPlaying(false);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const stepIndex = stepIndexAt(steps, time);

  const play = useCallback(() => {
    stopAt.current = null;
    if (timeRef.current >= duration && !loop) seek(0);
    setPlaying(true);
  }, [duration, loop, seek]);
  const pause = useCallback(() => setPlaying(false), []);

  return {
    time,
    duration,
    playing,
    speed,
    steps,
    stepIndex,
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    seek: (t: number) => {
      stopAt.current = null;
      seek(t);
    },
    restart: () => {
      stopAt.current = null;
      seek(0);
      setPlaying(!reduced);
    },
    setSpeed,
    next: () => {
      const n = steps[stepIndex + 1];
      setPlaying(false);
      seek(n ? n.at : duration);
    },
    prev: () => {
      const cur = steps[stepIndex];
      // If we are well into the current step, go to its start; otherwise to the previous step.
      const target = cur && time - cur.at > 0.4 ? cur.at : (steps[stepIndex - 1]?.at ?? 0);
      setPlaying(false);
      seek(target);
    },
    replayStep: () => {
      const cur = steps[stepIndex];
      const nxt = steps[stepIndex + 1];
      seek(cur ? cur.at : 0);
      stopAt.current = nxt ? nxt.at - 0.001 : null;
      setPlaying(true);
    },
  };
}
