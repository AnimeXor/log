import { Suspense } from 'react';
import { Atlas3DLazy, Loading3D } from '../visuals/registry';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { href } from '../lib/router';

export function AtlasView() {
  return (
    <div className="page">
      <div className="block__kicker">3-D anatomy · BodyParts3D 4.0 via Human Atlas</div>
      <h1>3D Atlas</h1>
      <p className="muted" style={{ maxWidth: '72ch' }}>
        Every real 3-D structure used in this chapter: kidneys, ureters, bladder and urethra, the renal arteries with their segmental divisions, renal veins, aorta and IVC, adrenal glands, liver, heart,
        bronchial tree, brain with hypothalamus and pituitary, and skeletal landmarks. Orbit, zoom, switch systems on and off, and tap any part to see its exact anatomical name. The animated, guided 3-D
        scenes live inside the lessons:{' '}
        <a href={href({ view: 'learn', id: 'p1s01' })}>kidney blood supply & urine flow</a>, <a href={href({ view: 'learn', id: 'p1s04' })}>kidney cut-away</a>,{' '}
        <a href={href({ view: 'learn', id: 'p2s02' })}>RAAS</a>, <a href={href({ view: 'learn', id: 'p2s09' })}>ADH</a>, and <a href={href({ view: 'learn', id: 'p2s12' })}>skin block</a>.
      </p>
      <ErrorBoundary label="The 3-D atlas">
        <Suspense fallback={<Loading3D />}>
          <Atlas3DLazy />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
