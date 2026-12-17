import { useEffect, useMemo, useRef, useState } from 'react';
import { buildWindows, frameAt } from '../anim/timeline';
import { SECTIONS } from '../data/sections';
import type { SceneId } from '../data/types';
import { SCENES } from '../scenes/registry';
import { SceneBoundary } from '../scenes/SceneFrame';
import { useStore, useWording } from '../shell/store';
import { Badge } from '../ui/Badge';
import { RichText } from '../ui/Chem';

/** The final, verified state of a scene, drawn small. Rendered only once it scrolls near the viewport. */
function Thumb({ sid }: { sid: SceneId }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const def = SCENES[sid];
  const frame = useMemo(() => {
    const w = buildWindows(def.steps);
    return frameAt(w, w[w.length - 1]!.end);
  }, [def]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        setVisible(true);
        io.disconnect();
      }
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const view = def.view(false);
  const Draw = def.Draw;
  return (
    <div ref={ref} className="thumb" style={{ aspectRatio: `${view.w} / ${view.h}` }}>
      {visible ? (
        <SceneBoundary title="This thumbnail">
          <svg className="viz" viewBox={`0 0 ${view.w} ${view.h}`} role="img" aria-label={`${def.title}: final state`}>
            <Draw f={frame} narrow={false} />
          </svg>
        </SceneBoundary>
      ) : null}
    </div>
  );
}

export default function QuickReview() {
  const { prefs } = useStore();
  const w = useWording();
  const [pics, setPics] = useState(true);
  const [hideAsides, setHideAsides] = useState(prefs.lens === 'mcat');
  useEffect(() => {
    document.title = 'Quick review · Ch. 4 Stoichiometry';
  }, []);
  const list = SECTIONS.filter((s) => !(hideAsides && s.kind === 'aside'));
  return (
    <div className="review">
      <h1>Quick review</h1>
      <p className="lede">The whole lecture on one page, in order: for each part, the key relationship, its consequence and the fact to remember, beside the final frame of its animation.</p>
      <div className="row panel" role="group" aria-label="Review options">
        <label className="switch">
          <input type="checkbox" checked={pics} onChange={(e) => setPics(e.target.checked)} /> Show diagrams
        </label>
        <label className="switch">
          <input type="checkbox" checked={hideAsides} onChange={(e) => setHideAsides(e.target.checked)} /> Hide the three non-chemistry asides
        </label>
      </div>
      {list.map((s) => (
        <section key={s.id} className="qr" aria-labelledby={`qr-${s.id}`}>
          {pics ? (
            s.scenes[0] ? (
              <a href={`#${s.id.toLowerCase()}`} aria-hidden="true" tabIndex={-1}>
                <Thumb sid={s.scenes[0]} />
              </a>
            ) : (
              <div className="thumb thumb-empty small muted">{s.kind === 'aside' ? 'Aside · no chemistry diagram' : 'Study-skills part'}</div>
            )
          ) : null}
          <div>
            <p className="small muted">
              Part {s.seq} · {s.start} – {s.end} {s.kind === 'aside' ? <Badge kind="low">Aside</Badge> : s.kind === 'strategy' ? <Badge kind="study">Study skills</Badge> : null}
            </p>
            <h3 id={`qr-${s.id}`}>
              <a href={`#${s.id.toLowerCase()}`}>{s.title}</a>
            </h3>
            <dl>
              <dt>Relationship</dt>
              <dd>
                <RichText text={s.review.relation} />
              </dd>
              {s.review.consequence !== '—' ? (
                <>
                  <dt>Consequence</dt>
                  <dd>
                    <RichText text={s.review.consequence} />
                  </dd>
                </>
              ) : null}
              {s.review.fact !== '—' ? (
                <>
                  <dt>Remember</dt>
                  <dd>
                    <RichText text={s.review.fact} />
                  </dd>
                </>
              ) : null}
            </dl>
            {s.card?.mcat.length ? (
              <p className="small">
                <strong>MCAT:</strong> <RichText text={w(s.card.mcat[0]!)} />
              </p>
            ) : null}
          </div>
        </section>
      ))}
      <p>
        <a className="btn primary" href="#quiz">
          Test yourself: quiz
        </a>{' '}
        <a className="btn" href="#recall">
          Active recall deck
        </a>
      </p>
    </div>
  );
}
