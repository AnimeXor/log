import { useMemo, useState } from 'react';
import { UNITS } from '../data/units';
import { ELEMENTS, FAMILY_LABEL, mainGroupValence } from '../model/elements';
import { usePersistentState } from '../lib/hooks';
import { hash01 } from '../scenes/kit';

interface Card { id: string; q: string; a: string; from?: string; fromLabel?: string }
type Marks = Record<string, 'known' | 'again'>;
const isMarks = (v: unknown): v is Marks => !!v && typeof v === 'object' && !Array.isArray(v);

const LECTURE_DECK: Card[] = UNITS.flatMap((u) => u.recall.map((r, i) => ({ id: `${u.id}-r${i}`, q: r.q, a: r.a, from: u.id, fromLabel: u.short })));

/** Table drill generated from the element dataset (main-group elements, periods 1–5, plus a few landmarks). */
const DRILL_DECK: Card[] = (() => {
  const els = ELEMENTS.filter((e) => e.z <= 54 && (e.group <= 2 || e.group >= 13 || e.symbol === 'He'));
  const cards: Card[] = [];
  for (const e of els) {
    const v = mainGroupValence(e);
    cards.push({ id: `pg-${e.symbol}`, q: `Where is ${e.name} (${e.symbol}) on the table?`, a: `Period ${e.period}, group ${e.group}.` });
    if (v != null) cards.push({ id: `ve-${e.symbol}`, q: `How many valence electrons does ${e.symbol} have (main-group count)?`, a: `${v}${e.symbol === 'He' ? ' (1s², a filled first shell)' : ''}.` });
    cards.push({ id: `cl-${e.symbol}`, q: `Metal, metalloid or nonmetal: ${e.symbol}?`, a: `${e.cls[0].toUpperCase()}${e.cls.slice(1)}${e.symbol === 'H' ? ' (in group 1, but a nonmetal)' : ''}.` });
    cards.push({ id: `fa-${e.symbol}`, q: `Family of ${e.symbol}?`, a: `${FAMILY_LABEL[e.family]}.` });
  }
  return cards;
})();

export function RecallView() {
  const [deckName, setDeckName] = useState<'lecture' | 'drill'>('lecture');
  const [marks, setMarks] = usePersistentState<Marks>('recall-v1', {}, isMarks);
  const [round, setRound] = useState(0);
  const [onlyAgain, setOnlyAgain] = useState(false);
  const deck = deckName === 'lecture' ? LECTURE_DECK : DRILL_DECK;
  const ordered = useMemo(() => {
    const base = deckName === 'lecture' && round === 0 ? deck : [...deck].sort((a, b) => hash01(a.id.length * 7919 + round, idNum(a.id)) - hash01(b.id.length * 7919 + round, idNum(b.id)));
    return onlyAgain ? base.filter((c) => marks[c.id] === 'again') : base;
  }, [deck, deckName, round, onlyAgain, marks]);
  const [pos, setPos] = useState(0);
  const [show, setShow] = useState(false);
  const card = ordered[Math.min(pos, ordered.length - 1)];
  const known = deck.filter((c) => marks[c.id] === 'known').length;
  const again = deck.filter((c) => marks[c.id] === 'again').length;
  const mark = (m: 'known' | 'again') => {
    if (!card) return;
    setMarks((p) => ({ ...p, [card.id]: m }));
    setShow(false);
    setPos((p) => (p + 1 < ordered.length ? p + 1 : 0));
  };
  const switchDeck = (d: 'lecture' | 'drill') => { setDeckName(d); setPos(0); setShow(false); setRound(0); setOnlyAgain(false); };

  return (
    <div style={{ display: 'grid', gap: 14, maxWidth: 760 }}>
      <h1>Active recall</h1>
      <p className="alt-banner"><span><b>Alternative view.</b> Answer in your head, then reveal and mark yourself honestly. Marks stay on this device only.</span></p>
      <div className="ctrl-row">
        <span className="seg" role="group" aria-label="Deck">
          <button aria-pressed={deckName === 'lecture'} onClick={() => switchDeck('lecture')}>Lecture prompts ({LECTURE_DECK.length})</button>
          <button aria-pressed={deckName === 'drill'} onClick={() => switchDeck('drill')}>Table drill ({DRILL_DECK.length})</button>
        </span>
        <button className="btn" onClick={() => { setRound(round + 1); setPos(0); setShow(false); }}>Shuffle</button>
        <label className="toggle"><input type="checkbox" checked={onlyAgain} onChange={(e) => { setOnlyAgain(e.target.checked); setPos(0); setShow(false); }} />Only “review again”</label>
      </div>
      <div className="score"><span className="status-ok tabnum">Knew it: {known}</span><span className="status-warn tabnum">Review again: {again}</span><span className="muted tabnum">Unmarked: {deck.length - known - again}</span></div>
      {card ? (
        <section className="flash" style={{ padding: 20, gap: 14 }} aria-live="polite">
          <div className="muted small tabnum">Card {Math.min(pos, ordered.length - 1) + 1} of {ordered.length}{card.from ? <> · from <a href={`#${card.from}`}>{card.fromLabel}</a></> : null}</div>
          <div style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.4 }}>{card.q}</div>
          {show ? <div className="a" style={{ fontSize: 17 }}>{card.a}</div> : <button className="btn primary" onClick={() => setShow(true)}>Show answer</button>}
          {show ? (
            <div className="ctrl-row">
              <button className="btn" onClick={() => mark('again')}>Review again</button>
              <button className="btn primary" onClick={() => mark('known')}>Knew it</button>
            </div>
          ) : null}
        </section>
      ) : <p className="muted">No cards marked “review again” in this deck.</p>}
      <button className="btn ghost" style={{ justifySelf: 'start' }} onClick={() => setMarks({})}>Clear all marks</button>
    </div>
  );
}

function idNum(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return h;
}
