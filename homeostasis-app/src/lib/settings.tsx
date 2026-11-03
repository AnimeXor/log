import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { load, save } from './storage';

export type Emphasis = 'lecture' | 'mcat';
export type Language = 'technical' | 'simple';
export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  emphasis: Emphasis;
  language: Language;
  showAsides: boolean;
  theme: Theme;
}

const DEFAULTS: Settings = { emphasis: 'lecture', language: 'technical', showAsides: true, theme: 'system' };

function isSettings(v: unknown): v is Settings {
  if (!v || typeof v !== 'object') return false;
  const s = v as Record<string, unknown>;
  return (
    (s.emphasis === 'lecture' || s.emphasis === 'mcat') &&
    (s.language === 'technical' || s.language === 'simple') &&
    typeof s.showAsides === 'boolean' &&
    (s.theme === 'system' || s.theme === 'light' || s.theme === 'dark')
  );
}

interface Ctx extends Settings {
  set: (patch: Partial<Settings>) => void;
}

const SettingsCtx = createContext<Ctx>({ ...DEFAULTS, set: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(() => load('settings', DEFAULTS, isSettings));
  useEffect(() => {
    save('settings', s);
    const root = document.documentElement;
    if (s.theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', s.theme);
  }, [s]);
  return <SettingsCtx.Provider value={{ ...s, set: (p) => setS((prev) => ({ ...prev, ...p })) }}>{children}</SettingsCtx.Provider>;
}

export const useSettings = () => useContext(SettingsCtx);
