import { useCallback, useState } from 'react';

/**
 * Keeps what a person has typed (converter inputs, search text, recall drafts) through a reload
 * when a new version of the hosted page is published. Uses the host's optional `claude.hot`
 * hook; anywhere else this is plain component state.
 */
interface HotApi {
  data?: Record<string, unknown>;
  snapshot?: (fn: () => unknown) => void;
  ready?: (fn: (data: Record<string, unknown> | undefined) => void) => void;
}

const hot = (): HotApi | undefined => (globalThis as { claude?: { hot?: HotApi } }).claude?.hot;

const state: Record<string, unknown> = {};
let registered = false;

/** Call once before rendering; resolves when the host has handed back any saved state. */
export function bootHot(start: () => void) {
  const h = hot();
  const take = (d: Record<string, unknown> | undefined) => {
    if (d && typeof d === 'object') {
      Object.assign(state, d);
      // the hash normally survives a reload; put the view back if the host dropped it
      if (!location.hash && typeof d.route === 'string' && /^[a-z0-9-]+$/.test(d.route)) location.hash = d.route;
    }
    if (h?.snapshot && !registered) {
      registered = true;
      try {
        h.snapshot(() => ({ ...state, route: location.hash.replace(/^#/, '') }));
      } catch {
        /* host refused: typed text just won't survive a republish */
      }
    }
    start();
  };
  try {
    if (h?.ready) h.ready(take);
    else take(h?.data);
  } catch {
    take(undefined);
  }
}

/** Plain read/write of a kept value, for state that lives outside a component. */
export const hotGet = (key: string): unknown => state[key];
export const hotSet = (key: string, value: unknown) => {
  state[key] = value;
};

/** useState whose value is also kept in the page's hot snapshot under `key` (plain JSON only). */
export function useHotState(key: string, initial: string): [string, (v: string) => void];
export function useHotState(key: string, initial: number): [number, (v: number) => void];
export function useHotState(key: string, initial: boolean): [boolean, (v: boolean) => void];
export function useHotState<T extends string | number | boolean>(key: string, initial: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    const saved = state[key];
    return typeof saved === typeof initial ? (saved as T) : initial;
  });
  const set = useCallback(
    (nv: T) => {
      state[key] = nv;
      setV(nv);
    },
    [key],
  );
  return [v, set];
}
