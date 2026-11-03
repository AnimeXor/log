import { LESSONS } from '../data';
import { href } from '../lib/router';
import { YieldChip } from './LessonParts';

export function ReviewView() {
  return (
    <div className="page page--narrow">
      <h1>Quick Review</h1>
      <p className="muted">Lecture order. One sentence, the key relationship, and one high-yield fact per section — enough to rebuild the chapter in ten minutes.</p>
      {LESSONS.map((l) =>
        l.unit ? (
          <article key={l.section.id} className="review-item">
            <div className="n">
              {l.index + 1}
              <br />
              <small>{l.section.startLabel}</small>
            </div>
            <div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <a href={href({ view: 'learn', id: l.section.id })}>
                  <strong>{l.unit.shortTitle}</strong>
                </a>
                <YieldChip y={l.unit.yield} />
              </div>
              <p style={{ margin: '6px 0 0' }}>{l.unit.review.sentence}</p>
              <div className="rel">{l.unit.review.relationship}</div>
              <div className="fact">
                <b>MCAT:</b> {l.unit.review.fact}
              </div>
            </div>
          </article>
        ) : null,
      )}
    </div>
  );
}
