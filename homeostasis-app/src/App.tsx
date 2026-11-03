import { useEffect, useState } from 'react';
import { useRoute, href, type Route } from './lib/router';
import { Icon } from './components/ui';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LearnView } from './views/LearnView';
import { HomeView } from './views/HomeView';
import { ReviewView } from './views/ReviewView';
import { RecallView } from './views/RecallView';
import { QuizView } from './views/QuizView';
import { StoryView } from './views/StoryView';
import { CoverageView } from './views/CoverageView';
import { GlossaryView } from './views/GlossaryView';
import { AtlasView } from './views/AtlasView';
import { load } from './lib/storage';

const MODES: { view: Route['view']; label: string; to: Route }[] = [
  { view: 'home', label: 'Start', to: { view: 'home' } },
  { view: 'learn', label: 'Lecture', to: { view: 'learn', id: '' } },
  { view: 'story', label: 'Story', to: { view: 'story', id: null, step: 0 } },
  { view: 'review', label: 'Quick Review', to: { view: 'review' } },
  { view: 'recall', label: 'Active Recall', to: { view: 'recall' } },
  { view: 'quiz', label: 'Quiz', to: { view: 'quiz' } },
  { view: 'atlas', label: '3D Atlas', to: { view: 'atlas' } },
  { view: 'glossary', label: 'Glossary', to: { view: 'glossary' } },
  { view: 'coverage', label: 'Sources & Coverage', to: { view: 'coverage' } },
];

export function App() {
  const route = useRoute();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [route]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route.view, route.view === 'learn' ? route.id : '']);

  const modeHref = (m: (typeof MODES)[number]) => {
    if (m.view === 'learn') {
      const last = load<string>('lastLesson', '');
      return href({ view: 'learn', id: last || 'p1s01' });
    }
    return href(m.to);
  };

  return (
    <>
      <button type="button" className="sr-only" onClick={() => document.getElementById('main')?.focus()}>
        Skip to content
      </button>
      <header className="app-header">
        <a className="brand" href="#home">
          <b>Homeostasis</b>
          <span>MCAT Gen Bio · Ch. 10 · Yusuf A. Hasan</span>
        </a>
        <nav className="modes" aria-label="Study modes">
          {MODES.map((m) => (
            <a key={m.view} href={modeHref(m)} className={route.view === m.view ? 'on' : ''} aria-current={route.view === m.view ? 'page' : undefined}>
              {m.label}
            </a>
          ))}
        </nav>
        <button type="button" className="btn btn--ghost menu-btn" aria-expanded={menu} aria-label="Open study modes menu" onClick={() => setMenu((v) => !v)}>
          <Icon name={menu ? 'close' : 'menu'} /> Modes
        </button>
      </header>
      {menu ? (
        <nav className="mobile-menu" aria-label="Study modes">
          {MODES.map((m) => (
            <a key={m.view} href={modeHref(m)} className={route.view === m.view ? 'on' : ''}>
              {m.label}
            </a>
          ))}
        </nav>
      ) : null}
      <main id="main" tabIndex={-1}>
        <ErrorBoundary label="This view" key={route.view}>
          {route.view === 'home' ? <HomeView /> : null}
          {route.view === 'learn' ? <LearnView id={route.id} /> : null}
          {route.view === 'story' ? <StoryView id={route.id} step={route.step} /> : null}
          {route.view === 'review' ? <ReviewView /> : null}
          {route.view === 'recall' ? <RecallView /> : null}
          {route.view === 'quiz' ? <QuizView /> : null}
          {route.view === 'glossary' ? <GlossaryView /> : null}
          {route.view === 'coverage' ? <CoverageView /> : null}
          {route.view === 'atlas' ? <AtlasView /> : null}
        </ErrorBoundary>
      </main>
    </>
  );
}
