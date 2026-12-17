import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useRoute } from './shell/store';
import { BottomBar, Drawer, isSectionRoute, Page, TopBar } from './shell/Layout';
import { SectionPage } from './views/SectionPage';
import { Home } from './views/Home';
import { SceneBoundary } from './scenes/SceneFrame';

const StoryView = lazy(() => import('./views/StoryView'));
const QuickReview = lazy(() => import('./views/QuickReview'));
const RecallDeck = lazy(() => import('./views/RecallDeck'));
const QuizView = lazy(() => import('./views/QuizView'));
const IonsView = lazy(() => import('./views/IonsView'));
const FormulaSheet = lazy(() => import('./views/FormulaSheet'));
const GlossaryView = lazy(() => import('./views/GlossaryView'));
const LabView = lazy(() => import('./views/LabView'));
const CoverageView = lazy(() => import('./views/CoverageView'));
const SourcesView = lazy(() => import('./views/SourcesView'));

const VIEWS: Record<string, React.ComponentType> = {
  story: StoryView,
  review: QuickReview,
  recall: RecallDeck,
  quiz: QuizView,
  ions: IonsView,
  formulas: FormulaSheet,
  glossary: GlossaryView,
  lab: LabView,
  coverage: CoverageView,
  sources: SourcesView,
};

export function App() {
  const [route] = useRoute();
  const [drawer, setDrawer] = useState(false);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const section = isSectionRoute(route);

  // move focus to the page and scroll to top on navigation
  useEffect(() => {
    window.scrollTo(0, 0);
    const main = document.getElementById('main');
    main?.focus({ preventScroll: true });
  }, [route]);

  const View = VIEWS[route];
  let content: React.ReactNode;
  if (section) content = <SectionPage key={route} id={route.toUpperCase()} />;
  else if (View) content = <View />;
  else if (route === '') content = <Home />;
  else
    content = (
      <div>
        <h1>Page not found</h1>
        <p>
          <a href="#">Back to the chapter home</a>
        </p>
      </div>
    );

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <TopBar route={route} onMenu={() => setDrawer(true)} />
      <Drawer open={drawer} onClose={closeDrawer} route={route} />
      <Page rail={section} route={route}>
        <SceneBoundary title="This page">
          <Suspense fallback={<p className="muted">Loading…</p>}>{content}</Suspense>
        </SceneBoundary>
      </Page>
      {section ? <BottomBar route={route} /> : null}
    </>
  );
}
