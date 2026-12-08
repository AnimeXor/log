import { useCallback, useEffect, useRef, useState } from 'react';
import { UNITS, unitById, sectionRange } from './data/units';
import { useHash, usePersistentState } from './lib/hooks';
import { UnitView } from './views/UnitView';
import { HomeView } from './views/HomeView';
import { QuizView } from './views/QuizView';
import { RecallView } from './views/RecallView';
import { ReviewView } from './views/ReviewView';
import { TrendLabView } from './views/TrendLabView';
import { ReferenceView } from './views/ReferenceView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Icon } from './scenes/kit';

const VIEWS = [
  { id: 'home', label: 'Lecture path' },
  { id: 'review', label: 'Quick review' },
  { id: 'recall', label: 'Recall' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'lab', label: 'Trend lab' },
  { id: 'reference', label: 'Sources & audit' },
] as const;

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

export default function App() {
  const [hash] = useHash();
  const [visited, setVisited] = usePersistentState<string[]>('visited-v1', [], isStringArray);
  const [last, setLast] = usePersistentState<string>('last-unit-v1', '', (v): v is string => typeof v === 'string');
  const [drawer, setDrawer] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const unit = unitById(hash);
  const route = unit ? 'unit' : (VIEWS.some((v) => v.id === hash) ? hash : 'home');
  const unknown = !!hash && !unit && !VIEWS.some((v) => v.id === hash);

  const markVisited = useCallback((id: string) => {
    setVisited((v) => (v.includes(id) ? v : [...v, id]));
    setLast(id);
  }, [setVisited, setLast]);
  const go = useCallback((id: string) => { window.location.hash = id; }, []);

  useEffect(() => {
    setDrawer(false);
    window.scrollTo(0, 0);
    const h = mainRef.current?.querySelector('h1');
    if (h instanceof HTMLElement) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }, [hash]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  const current = unit ? unit.id : route;
  return (
    <div className="app">
      <a className="skip" href="#main-content" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <header className="top">
        <button className="btn icon ghost menu-btn" onClick={() => setDrawer(true)} aria-label="Open the lecture path" aria-expanded={drawer} aria-controls="rail"><Icon name="menu" /></button>
        <a className="brand" href="#home" aria-label="Home: MCAT General Chemistry Chapter 2">
          <span className="brand-tile" aria-hidden="true"><small>2</small>Pt</span>
          <span className="brand-name">The Periodic Table<span>MCAT Gen Chem · Chapter 2</span></span>
        </a>
        <nav className="tabs" aria-label="Views">
          {VIEWS.map((v) => (
            <a key={v.id} href={`#${v.id}`} aria-current={(route === v.id || (v.id === 'home' && route === 'unit')) ? 'page' : undefined}>{v.label}</a>
          ))}
        </nav>
      </header>
      <div className="body">
        <button className={`scrim${drawer ? ' open' : ''}`} aria-label="Close the lecture path" tabIndex={drawer ? 0 : -1} onClick={() => setDrawer(false)} />
        <aside id="rail" className={`rail${drawer ? ' open' : ''}`} aria-label="Lecture path in lecture order">
          <button className="btn icon ghost rail-close" onClick={() => setDrawer(false)} aria-label="Close the lecture path"><Icon name="close" /></button>
          {[1, 2].map((part) => (
            <div key={part}>
              <h2>Part {part} · {part === 1 ? '38:24' : '54:57'}</h2>
              <ol className="path">
                {UNITS.filter((u) => sectionRange(u).part === part).map((u) => (
                  <li key={u.id}>
                    <a href={`#${u.id}`} aria-current={current === u.id ? 'page' : undefined}>
                      <span className="ts">{sectionRange(u).start}</span>
                      <span className={u.yieldLevel === 'high' ? 'yield-high' : undefined}>{u.short}</span>
                      <span className="done" aria-label={visited.includes(u.id) ? 'visited' : undefined}>{visited.includes(u.id) ? '✓' : ''}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <div className="rail-alt">
            <h2>Other ways to study</h2>
            <p>Alternative views, not in lecture order.</p>
            <ol className="path">
              {VIEWS.filter((v) => v.id !== 'home').map((v) => (
                <li key={v.id}><a href={`#${v.id}`} aria-current={route === v.id ? 'page' : undefined}><span className="ts" /><span>{v.label}</span><span /></a></li>
              ))}
            </ol>
          </div>
        </aside>
        <main id="main-content" className={`main${unit ? ' has-bottom' : ''}`} ref={mainRef} tabIndex={-1}>
          <ErrorBoundary label="This view" resetKey={hash}>
            {unknown ? <p className="alt-banner"><span>There is no page called “{hash}”. Showing the start page instead.</span></p> : null}
            {unit ? <UnitView unit={unit} go={go} markVisited={markVisited} />
              : route === 'quiz' ? <QuizView />
              : route === 'recall' ? <RecallView />
              : route === 'review' ? <ReviewView />
              : route === 'lab' ? <TrendLabView />
              : route === 'reference' ? <ReferenceView />
              : <HomeView visited={visited} last={last} />}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
