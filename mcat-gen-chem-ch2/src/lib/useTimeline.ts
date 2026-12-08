import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { advance, stageAt, type Stage } from '../model/timeline';
import { useSettings } from './settings';
import { useReducedMotion } from './hooks';

/** Lets a scene tell its host (Story mode) that its animation has finished. */
export const SceneEvents = createContext<{ onEnded: () => void; autoplay: boolean }>({ onEnded: () => undefined, autoplay: true });

export interface Timeline {
  t: number;
  duration: number;
  stages: readonly Stage[];
  stage: number;
  playing: boolean;
  loop: boolean;
  reduced: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  restart: () => void;
  seek: (t: number) => void;
  goStage: (i: number) => void;
  replayStage: () => void;
  setLoop: (v: boolean) => void;
}

/**
 * Deterministic playback clock. The scene draws purely from `t`, so pausing, scrubbing,
 * speed changes and frame-rate differences can never desynchronise the picture.
 */
export function useTimeline(duration: number, stages: readonly Stage[], opts: { loop?: boolean; autoplay?: boolean } = {}): Timeline {
  const { s } = useSettings();
  const reduced = useReducedMotion();
  const events = useContext(SceneEvents);
  const wantAuto = (opts.autoplay ?? true) && events.autoplay && !reduced;
  const [t, setT] = useState(() => (reduced ? duration : 0));
  const [playing, setPlaying] = useState(wantAuto);
  const [loop, setLoop] = useState(!!opts.loop);
  const tRef = useRef(t);
  tRef.current = t;
  const speedRef = useRef(s.speed);
  speedRef.current = s.speed;
  const loopRef = useRef(loop);
  loopRef.current = loop;
  const endedRef = useRef(events.onEnded);
  endedRef.current = events.onEnded;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = -1;
    const step = (now: number) => {
      const dt = last < 0 ? 0 : now - last;
      last = now;
      const r = advance(tRef.current, dt, speedRef.current, duration, loopRef.current);
      tRef.current = r.t;
      setT(r.t);
      if (r.ended) {
        setPlaying(false);
        endedRef.current();
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration]);

  const seek = useCallback((x: number) => {
    const v = Math.min(duration, Math.max(0, x));
    tRef.current = v;
    setT(v);
  }, [duration]);
  const play = useCallback(() => {
    if (tRef.current >= duration - 1e-6) seek(0);
    setPlaying(true);
  }, [duration, seek]);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => (playing ? pause() : play()), [playing, pause, play]);
  const restart = useCallback(() => { seek(0); setPlaying(true); }, [seek]);
  const goStage = useCallback((i: number) => {
    const k = Math.max(0, Math.min(stages.length - 1, i));
    const st = stages[k];
    if (!st) return;
    if (playing) seek(st.start);
    else seek(Math.max(st.start, st.end - 1e-3));
  }, [stages, playing, seek]);
  const replayStage = useCallback(() => {
    const st = stages[stageAt(stages, tRef.current)];
    if (!st) return;
    seek(st.start);
    setPlaying(true);
  }, [stages, seek]);

  return { t, duration, stages, stage: stageAt(stages, t), playing, loop, reduced, play, pause, toggle, restart, seek, goStage, replayStage, setLoop };
}
