import { useCallback, useEffect, useRef, useState } from 'react';

const PREFIX = 'mcat-gc2:';

/** localStorage-backed state that never throws (storage may be missing or blocked in the viewer). */
export function usePersistentState<T>(key: string, initial: T, validate?: (v: unknown) => v is T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      if (raw == null) return initial;
      const parsed: unknown = JSON.parse(raw);
      if (validate && !validate(parsed)) return initial;
      return parsed as T;
    } catch {
      return initial;
    }
  });
  const set = useCallback((v: T | ((p: T) => T)) => {
    setValue((prev) => {
      const next = typeof v === 'function' ? (v as (p: T) => T)(prev) : v;
      try { window.localStorage.setItem(PREFIX + key, JSON.stringify(next)); } catch { /* storage unavailable: keep in memory */ }
      return next;
    });
  }, [key]);
  return [value, set];
}

/** Current location.hash without '#'. Only plain #name values are used. */
export function useHash(): [string, (h: string) => void] {
  const read = () => {
    try { return decodeURIComponent(window.location.hash.replace(/^#/, '')); } catch { return ''; }
  };
  const [hash, setHash] = useState(read);
  useEffect(() => {
    const on = () => setHash(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((h: string) => {
    if (read() === h) return;
    window.location.hash = h;
  }, []);
  return [hash, go];
}

export function useMediaQuery(q: string): boolean {
  const get = () => {
    try { return window.matchMedia(q).matches; } catch { return false; }
  };
  const [m, setM] = useState(get);
  useEffect(() => {
    let mq: MediaQueryList;
    try { mq = window.matchMedia(q); } catch { return; }
    const on = () => setM(mq.matches);
    on();
    if (mq.addEventListener) mq.addEventListener('change', on);
    else mq.addListener(on);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', on);
      else mq.removeListener(on);
    };
  }, [q]);
  return m;
}

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

/** Re-render on an interval while `active` (used by Story mode countdowns). */
export function useInterval(cb: () => void, ms: number, active: boolean) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => ref.current(), ms);
    return () => window.clearInterval(id);
  }, [ms, active]);
}
