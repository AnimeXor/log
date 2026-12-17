import { useEffect, useRef, type ReactNode } from 'react';
import { SECTIONS } from '../data/sections';
import { Icon } from '../ui/Icon';
import { useStore } from './store';

export const TOOL_LINKS: { id: string; label: string; desc: string }[] = [
  { id: 'ions', label: 'Ion flashcards', desc: 'Every polyatomic ion from Parts 26–29' },
  { id: 'lab', label: 'Balancing lab', desc: 'Balance equations with a live atom ledger' },
  { id: 'formulas', label: 'Formula sheet', desc: 'Every relationship in one place' },
  { id: 'glossary', label: 'Glossary', desc: 'Terms in plain language' },
  { id: 'coverage', label: 'Coverage report', desc: 'Lecture coverage map and audit' },
  { id: 'sources', label: 'Sources & accuracy', desc: 'Where every fact comes from' },
];

export function isSectionRoute(route: string) {
  return /^s\d\d$/.test(route);
}

export function lastSection(visited: Record<string, number>): string {
  let best = 'S01';
  let t = -1;
  for (const [id, ts] of Object.entries(visited)) {
    if (ts > t && /^S\d\d$/.test(id)) {
      best = id;
      t = ts;
    }
  }
  return best;
}

export function TopBar({ route, onMenu }: { route: string; onMenu: () => void }) {
  const { prefs, setPrefs, progress } = useStore();
  const inSection = isSectionRoute(route);
  const target = inSection ? route : lastSection(progress.visited).toLowerCase();
  const modes = [
    { id: 'lecture', label: 'Lecture', href: `#${target}`, current: inSection && prefs.lens === 'lecture', onClick: () => setPrefs({ lens: 'lecture' }) },
    { id: 'mcat', label: 'MCAT', href: `#${target}`, current: inSection && prefs.lens === 'mcat', onClick: () => setPrefs({ lens: 'mcat' }) },
    { id: 'story', label: 'Story', href: '#story', current: route === 'story' },
    { id: 'review', label: 'Quick review', href: '#review', current: route === 'review' },
    { id: 'recall', label: 'Recall', href: '#recall', current: route === 'recall' },
    { id: 'quiz', label: 'Quiz', href: '#quiz', current: route === 'quiz' },
  ];
  return (
    <header className="top">
      <button type="button" className="iconbtn" onClick={onMenu} aria-label="Open lecture outline and tools">
        <Icon name="menu" />
      </button>
      <a className="brandmark" href="#">
        <span className="sr-only">Chapter </span>
        <span className="chip">4</span>
        <span className="sr-only">: </span>
        <span className="bm-text">Compounds &amp; Stoichiometry</span>
        <span className="sr-only"> (home)</span>
      </a>
      <span className="spacer" />
      <nav className="modes" aria-label="Study modes">
        {modes.map((m) => (
          <a key={m.id} href={m.href} aria-current={m.current ? 'page' : undefined} onClick={m.onClick}>
            {m.label}
          </a>
        ))}
      </nav>
    </header>
  );
}

export function LectureRail({ route, onNavigate }: { route: string; onNavigate?: () => void }) {
  const { progress } = useStore();
  const cur = route.toUpperCase();
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = listRef.current?.querySelector('[aria-current="page"]') as HTMLElement | null;
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [route]);
  return (
    <nav className="rail" aria-label="Lecture outline, in lecture order">
      <h2>Lecture order · 29 parts · 1:07:54</h2>
      <ol ref={listRef}>
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id.toLowerCase()}`} aria-current={cur === s.id ? 'page' : undefined} onClick={onNavigate}>
              <span className="seq">{s.seq}</span>
              <span>
                {s.short}
                {s.kind === 'aside' ? <span className="kind">aside</span> : s.kind === 'strategy' ? <span className="kind">study skills</span> : null}
                {progress.visited[s.id] ? <span className="dot" aria-label="visited" /> : null}
                <span className="ts">
                  {s.start} – {s.end}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Drawer({ open, onClose, route }: { open: boolean; onClose: () => void; route: string }) {
  const { prefs, setPrefs, progress } = useStore();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>('a[href], button, input, select');
        const first = f[0];
        const last = f[f.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  const target = isSectionRoute(route) ? route : lastSection(progress.visited).toLowerCase();
  const modes = [
    { label: 'Lecture mode', href: `#${target}`, onClick: () => setPrefs({ lens: 'lecture' }), cur: isSectionRoute(route) && prefs.lens === 'lecture' },
    { label: 'MCAT mode', href: `#${target}`, onClick: () => setPrefs({ lens: 'mcat' }), cur: isSectionRoute(route) && prefs.lens === 'mcat' },
    { label: 'Story mode', href: '#story', cur: route === 'story' },
    { label: 'Quick review', href: '#review', cur: route === 'review' },
    { label: 'Active recall', href: '#recall', cur: route === 'recall' },
    { label: 'Quiz', href: '#quiz', cur: route === 'quiz' },
  ];
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="drawer" role="dialog" aria-modal="true" aria-label="Lecture outline and tools" ref={panelRef}>
        <div className="drawer-head">
          <a href="#" onClick={onClose} className="drawer-home">
            Chapter 4 home
          </a>
          <button ref={closeRef} type="button" className="iconbtn" onClick={onClose} aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>
        <div className="drawer-group">
          <h2 className="drawer-h">Modes</h2>
          <ul className="drawer-links">
            {modes.map((m) => (
              <li key={m.label}>
                <a
                  href={m.href}
                  aria-current={m.cur ? 'page' : undefined}
                  onClick={() => {
                    m.onClick?.();
                    onClose();
                  }}
                >
                  {m.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <LectureRail route={route} onNavigate={onClose} />
        <div className="drawer-group">
          <h2 className="drawer-h">Tools &amp; reference</h2>
          <ul className="drawer-links">
            {TOOL_LINKS.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} aria-current={route === t.id ? 'page' : undefined} onClick={onClose}>
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

export function BottomBar({ route }: { route: string }) {
  const idx = SECTIONS.findIndex((s) => s.id.toLowerCase() === route);
  if (idx < 0) return null;
  const prev = SECTIONS[idx - 1];
  const next = SECTIONS[idx + 1];
  const cur = SECTIONS[idx]!;
  return (
    <nav className="bottombar" aria-label="Previous and next lecture part">
      {prev ? (
        <a className="btn" href={`#${prev.id.toLowerCase()}`} aria-label={`Previous: Part ${prev.seq}, ${prev.short}`}>
          <Icon name="arrowLeft" size={18} /> <span className="bb-lbl">Part {prev.seq}</span>
        </a>
      ) : (
        <a className="btn" href="#" aria-label="Back to the chapter home">
          <Icon name="arrowLeft" size={18} /> <span className="bb-lbl">Home</span>
        </a>
      )}
      <div className="where" aria-live="polite">
        <strong>
          Part {cur.seq} of {SECTIONS.length}
        </strong>
        <br />
        <span>{cur.short}</span>
      </div>
      {next ? (
        <a className="btn primary" href={`#${next.id.toLowerCase()}`} aria-label={`Next: Part ${next.seq}, ${next.short}`}>
          <span className="bb-lbl">Part {next.seq}</span> <Icon name="arrowRight" size={18} />
        </a>
      ) : (
        <a className="btn primary" href="#review" aria-label="Finish: go to Quick review">
          <span className="bb-lbl">Review</span> <Icon name="arrowRight" size={18} />
        </a>
      )}
    </nav>
  );
}

export function Page({ children, rail, route }: { children: ReactNode; rail: boolean; route: string }) {
  return (
    <div className={`layout${rail ? ' with-rail' : ''}`}>
      {rail ? <LectureRail route={route} /> : null}
      <main id="main" className="main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
