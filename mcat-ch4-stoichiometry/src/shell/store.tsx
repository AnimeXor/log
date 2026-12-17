import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lens = 'lecture' | 'mcat';
export type LabelMode = 'essential' | 'all' | 'none' | 'quiz';
export type MotionPref = 'auto' | 'reduced' | 'full';

export interface Prefs {
  lens: Lens;
  simple: boolean;
  labels: LabelMode;
  arrows: boolean;
  motion: MotionPref;
}

export interface Progress {
  visited: Record<string, number>;
  recall: Record<string, 'got' | 'missed'>;
  quiz: Record<string, { choice: string; correct: boolean }>;
}

const DEFAULT_PREFS: Prefs = { lens: 'lecture', simple: false, labels: 'essential', arrows: true, motion: 'auto' };
const DEFAULT_PROGRESS: Progress = { visited: {}, recall: {}, quiz: {} };
const KEY_PREFS = 'ch4-stoich.prefs.v1';
const KEY_PROGRESS = 'ch4-stoich.progress.v1';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') return { ...fallback, ...(parsed as Partial<T>) };
    return fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode / sandbox): the app still works without it */
  }
}

/* ───────── route (plain #name only) ───────── */
export function readRoute(): string {
  const h = (typeof window !== 'undefined' ? window.location.hash : '').replace(/^#/, '');
  return /^[a-z0-9-]*$/i.test(h) ? h.toLowerCase() : '';
}

export function useRoute(): [string, (r: string) => void] {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((r: string) => {
    if (r === readRoute()) {
      setRoute(r);
      return;
    }
    window.location.hash = r ? `#${r}` : '';
  }, []);
  return [route, go];
}

/* ───────── context ───────── */
interface Store {
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  progress: Progress;
  markVisited: (sectionId: string) => void;
  setRecall: (id: string, v: 'got' | 'missed') => void;
  setQuiz: (id: string, v: { choice: string; correct: boolean } | null) => void;
  resetQuiz: () => void;
  reducedMotion: boolean;
}

const Ctx = createContext<Store | null>(null);

function systemReduced(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: Partial<Prefs> }) {
  const [prefs, setPrefsState] = useState<Prefs>(() => ({ ...load(KEY_PREFS, DEFAULT_PREFS), ...initial }));
  const [progress, setProgress] = useState<Progress>(() => load(KEY_PROGRESS, DEFAULT_PROGRESS));
  const [sysReduced, setSysReduced] = useState(systemReduced);

  useEffect(() => {
    let mq: MediaQueryList | null = null;
    try {
      mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    } catch {
      return;
    }
    const on = () => setSysReduced(mq!.matches);
    mq.addEventListener?.('change', on);
    return () => mq?.removeEventListener?.('change', on);
  }, []);

  useEffect(() => save(KEY_PREFS, prefs), [prefs]);
  useEffect(() => save(KEY_PROGRESS, progress), [progress]);

  // keep state across artifact republishes (claude.hot), when the host provides it
  useEffect(() => {
    const hot = (window as unknown as { claude?: { hot?: { snapshot?: (f: () => unknown) => void } } }).claude?.hot;
    hot?.snapshot?.(() => ({ prefs, route: readRoute() }));
  }, [prefs]);

  const setPrefs = useCallback((p: Partial<Prefs>) => setPrefsState((s) => ({ ...s, ...p })), []);
  const markVisited = useCallback(
    (id: string) => setProgress((s) => (s.visited[id] ? s : { ...s, visited: { ...s.visited, [id]: Date.now() } })),
    [],
  );
  const setRecall = useCallback((id: string, v: 'got' | 'missed') => setProgress((s) => ({ ...s, recall: { ...s.recall, [id]: v } })), []);
  const setQuiz = useCallback(
    (id: string, v: { choice: string; correct: boolean } | null) =>
      setProgress((s) => {
        const quiz = { ...s.quiz };
        if (v) quiz[id] = v;
        else delete quiz[id];
        return { ...s, quiz };
      }),
    [],
  );
  const resetQuiz = useCallback(() => setProgress((s) => ({ ...s, quiz: {} })), []);

  const reducedMotion = prefs.motion === 'reduced' || (prefs.motion === 'auto' && sysReduced);

  const value = useMemo(
    () => ({ prefs, setPrefs, progress, markVisited, setRecall, setQuiz, resetQuiz, reducedMotion }),
    [prefs, setPrefs, progress, markVisited, setRecall, setQuiz, resetQuiz, reducedMotion],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}

/** Pick the technical or simple wording according to the Explain-Like-I'm-Six switch. */
export function useWording() {
  const { prefs } = useStore();
  return useCallback((tech: string, simple?: string) => (prefs.simple && simple ? simple : tech), [prefs.simple]);
}
