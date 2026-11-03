import { useEffect, useState } from 'react';

export type Route =
  | { view: 'home' }
  | { view: 'learn'; id: string }
  | { view: 'story'; id: string | null; step: number }
  | { view: 'review' }
  | { view: 'recall' }
  | { view: 'quiz' }
  | { view: 'glossary' }
  | { view: 'coverage' }
  | { view: 'atlas' };

/**
 * Accepts both "#/learn/p1s06" and the share-safe plain form "#learn-p1s06" (letters, digits, hyphens),
 * which is what the app generates so links survive hosts that only pass simple fragments.
 */
export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const [view, a, b] = h.includes('/') ? h.split('/') : h.split('-');
  switch (view) {
    case 'learn':
      return a ? { view: 'learn', id: a } : { view: 'learn', id: '' };
    case 'story':
      return { view: 'story', id: a || null, step: Number(b) || 0 };
    case 'review':
    case 'recall':
    case 'quiz':
    case 'glossary':
    case 'coverage':
    case 'atlas':
      return { view } as Route;
    default:
      return { view: 'home' };
  }
}

export function href(r: Route): string {
  switch (r.view) {
    case 'home':
      return '#home';
    case 'learn':
      return r.id ? `#learn-${r.id}` : '#learn';
    case 'story':
      return r.id ? `#story-${r.id}-${r.step}` : '#story';
    default:
      return `#${r.view}`;
  }
}

export function go(r: Route) {
  const h = href(r);
  if (window.location.hash !== h) window.location.hash = h;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
