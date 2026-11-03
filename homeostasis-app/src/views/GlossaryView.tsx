import { useMemo, useState } from 'react';
import { GLOSSARY } from '../data/glossary';
import { LESSON_BY_ID } from '../data';
import { href } from '../lib/router';

export function GlossaryView() {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term)).filter((t) => !s || t.term.toLowerCase().includes(s) || t.def.toLowerCase().includes(s));
  }, [q]);
  return (
    <div className="page page--narrow">
      <div className="block__kicker">Alternative view · alphabetical</div>
      <h1>Glossary</h1>
      <p className="muted">
        This is an ALTERNATIVE VIEW sorted A–Z. The primary pathway always stays in lecture order — each term links back to where it is taught.
      </p>
      <label className="sr-only" htmlFor="gl-q">Search terms</label>
      <input id="gl-q" className="num-input" style={{ width: '100%', maxWidth: 420, marginBottom: 12 }} placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Term</th>
              <th>Meaning</th>
              <th>Taught in</th>
            </tr>
          </thead>
          <tbody>
            {list.map((t) => {
              const l = LESSON_BY_ID.get(t.sectionId);
              return (
                <tr key={t.term}>
                  <td>
                    <strong>{t.term}</strong>
                  </td>
                  <td>{t.def}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{l ? <a href={href({ view: 'learn', id: t.sectionId })}>§{l.index + 1} · {l.section.startLabel}</a> : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
