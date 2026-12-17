import { useEffect, useState } from 'react';
import { SECTIONS } from '../data/sections';
import { useStore } from '../shell/store';
import { RecallItemView } from './sectionParts';

const ALL = SECTIONS.flatMap((s) => (s.recall ?? []).map((item) => ({ item, section: s })));

type Filter = 'all' | 'unrated' | 'missed' | 'got';

export default function RecallDeck() {
  const { progress } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  useEffect(() => {
    document.title = 'Active recall · Ch. 4 Stoichiometry';
  }, []);
  const status = (id: string) => progress.recall[id];
  const counts = {
    all: ALL.length,
    unrated: ALL.filter((x) => !status(x.item.id)).length,
    missed: ALL.filter((x) => status(x.item.id) === 'missed').length,
    got: ALL.filter((x) => status(x.item.id) === 'got').length,
  };
  const list = ALL.filter((x) => (filter === 'all' ? true : filter === 'unrated' ? !status(x.item.id) : status(x.item.id) === filter));
  const labels: Record<Filter, string> = { all: 'All', unrated: 'Not rated yet', missed: 'Missed', got: 'Got it' };
  return (
    <div className="recall-deck">
      <h1>Active recall</h1>
      <p className="lede">
        Every recall prompt in the chapter, in lecture order. Answer from memory first (type it if you like), reveal, then rate yourself honestly — “Missed” items collect here for another pass.
      </p>
      <div className="panel stack-gap">
        <div className="progressbar" role="img" aria-label={`${counts.got} of ${counts.all} marked as known`}>
          <span style={{ width: `${(counts.got / Math.max(1, counts.all)) * 100}%` }} />
        </div>
        <div className="chips" role="group" aria-label="Show prompts">
          {(Object.keys(labels) as Filter[]).map((k) => (
            <button key={k} type="button" className="chip-btn" aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {labels[k]} <span className="num">({counts[k]})</span>
            </button>
          ))}
        </div>
      </div>
      {list.length ? (
        list.map(({ item, section }) => (
          <section key={item.id} className="recall" aria-label={`Part ${section.seq} recall prompt`}>
            <p className="small muted">
              Part {section.seq} · {section.short}
            </p>
            <RecallItemView item={item} sectionLink={`#${section.id.toLowerCase()}`} />
          </section>
        ))
      ) : (
        <p className="muted">{filter === 'missed' ? 'Nothing marked as missed.' : filter === 'got' ? 'Nothing marked as known yet.' : 'Every prompt has a rating.'}</p>
      )}
    </div>
  );
}
