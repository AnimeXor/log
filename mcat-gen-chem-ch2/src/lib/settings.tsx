import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePersistentState } from './hooks';

export type Lens = 'lecture' | 'mcat';
export type LabelMode = 'essentials' | 'all' | 'hide' | 'quiz';
export const SPEEDS = [0.5, 0.75, 1, 1.5, 2] as const;

export interface Settings {
  lens: Lens;
  simple: boolean;
  labels: LabelMode;
  speed: number;
  story: boolean;
  showAsides: boolean;
}
const DEFAULTS: Settings = { lens: 'lecture', simple: false, labels: 'all', speed: 1, story: false, showAsides: true };

function isSettings(v: unknown): v is Settings {
  if (!v || typeof v !== 'object') return false;
  const s = v as Record<string, unknown>;
  return (s.lens === 'lecture' || s.lens === 'mcat') && typeof s.simple === 'boolean'
    && ['essentials', 'all', 'hide', 'quiz'].includes(s.labels as string)
    && typeof s.speed === 'number' && (SPEEDS as readonly number[]).includes(s.speed)
    && typeof s.story === 'boolean' && typeof s.showAsides === 'boolean';
}

interface Ctx { s: Settings; set: <K extends keyof Settings>(k: K, v: Settings[K]) => void }
const SettingsCtx = createContext<Ctx>({ s: DEFAULTS, set: () => undefined });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = usePersistentState<Settings>('settings-v1', DEFAULTS, isSettings);
  const value = useMemo<Ctx>(() => ({ s, set: (k, v) => setS((p) => ({ ...p, [k]: v })) }), [s, setS]);
  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>;
}
export const useSettings = () => useContext(SettingsCtx);
