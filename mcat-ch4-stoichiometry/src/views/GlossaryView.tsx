import { useEffect, useMemo, useState } from 'react';
import { useHotState } from '../shell/hot';
import { GLOSSARY } from '../data/glossary';
import { SECTIONS } from '../data/sections';
import { Badge } from '../ui/Badge';
import { RichText } from '../ui/Chem';

export default function GlossaryView() {
  const [q, setQ] = useHotState('gloss-q', '');
  const [order, setOrder] = useState<'lecture' | 'az'>('lecture');
  useEffect(() => {
    document.title = 'Glossary · Ch. 4 Stoichiometry';
  }, []);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const hits = GLOSSARY.filter((t) => !needle || t.term.toLowerCase().includes(needle) || t.def.toLowerCase().includes(needle));
    const seq = (id: string) => SECTIONS.find((s) => s.id === id)?.seq ?? 99;
    return [...hits].sort((a, b) => (order === 'az' ? a.term.localeCompare(b.term) : seq(a.section) - seq(b.section) || GLOSSARY.indexOf(a) - GLOSSARY.indexOf(b)));
  }, [q, order]);
  return (
    <div className="glossary">
      <h1>Glossary</h1>
      <p className="lede">{GLOSSARY.length} terms in plain language, each linked to the part of the lecture that introduces it.</p>
      <div className="panel row" role="search">
        <label className="field grow">
          <span className="label">Search terms</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. mole, anomer, normality" />
        </label>
        <div className="seg" role="group" aria-label="Sort">
          <button type="button" aria-pressed={order === 'lecture'} onClick={() => setOrder('lecture')}>
            Lecture order
          </button>
          <button type="button" aria-pressed={order === 'az'} onClick={() => setOrder('az')}>
            A–Z
          </button>
        </div>
      </div>
      <p className="small muted" aria-live="polite">
        {list.length} {list.length === 1 ? 'term' : 'terms'}
      </p>
      <dl className="gloss-list">
        {list.map((t) => {
          const s = SECTIONS.find((x) => x.id === t.section);
          return (
            <div key={t.id} id={`term-${t.id}`} className="gloss-item">
              <dt>
                <RichText text={t.term} /> {t.app ? <Badge kind="app">Term named by this app</Badge> : null}
              </dt>
              <dd>
                <RichText text={t.def} />
                {s ? (
                  <>
                    {' '}
                    <a className="small" href={`#${s.id.toLowerCase()}`}>
                      Part {s.seq}
                    </a>
                  </>
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
