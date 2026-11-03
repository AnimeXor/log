import { useEffect, useState } from 'react';

export type Route =
  | { view: 'home' }
  | { view: 'learn'; id: string }
  | { view: 'story'; id: string | null; step: number }
  | { view: 'review' }
  | { view: 'recall' }
  | { view: 'quiz' }
  | { view: 'glossary' }
  | { view: 'coverage' };

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const [view, a, b] = h.split('/');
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
      return { view } as Route;
    default:
      return { view: 'home' };
  }
}

export function href(r: Route): string {
  switch (r.view) {
    case 'home':
      return '#/';
    case 'learn':
      return `#/learn/${r.id}`;
    case 'story':
      return `#/story/${r.id ?? ''}${r.id ? `/${r.step}` : ''}`;
    default:
      return `#/${r.view}`;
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
