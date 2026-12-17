import { useEffect, useState } from 'react';
import { IONS } from '../data/ions';
import { SECTIONS } from '../data/sections';
import { Badge } from '../ui/Badge';
import { Chem, RichText } from '../ui/Chem';
import { Icon } from '../ui/Icon';

const chargeText = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

type Dir = 'formula' | 'name';

export default function IonsView() {
  const [dir, setDir] = useState<Dir>('formula');
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [marks, setMarks] = useState<Record<string, 'got' | 'missed'>>({});
  const [onlyMissed, setOnlyMissed] = useState(false);
  useEffect(() => {
    document.title = 'Ion flashcards · Ch. 4 Stoichiometry';
  }, []);
  const deck = onlyMissed ? IONS.filter((x) => marks[x.formula] === 'missed') : IONS;
  const ion = deck[Math.min(i, Math.max(0, deck.length - 1))];
  const move = (d: number) => {
    setFlipped(false);
    setI((k) => (deck.length ? (k + d + deck.length) % deck.length : 0));
  };
  const mark = (v: 'got' | 'missed') => {
    if (!ion) return;
    setMarks((m) => ({ ...m, [ion.formula]: v }));
    move(1);
  };
  const got = Object.values(marks).filter((v) => v === 'got').length;
  return (
    <div className="ions">
      <h1>Polyatomic ion flashcards</h1>
      <p className="lede">All {IONS.length} ions named in Parts 26–29, in the order they were taught. See the formula, say the name and charge, then flip.</p>

      <div className="panel stack-gap">
        <div className="row">
          <div className="seg" role="group" aria-label="Card front">
            <button type="button" aria-pressed={dir === 'formula'} onClick={() => (setDir('formula'), setFlipped(false))}>
              Formula → name
            </button>
            <button type="button" aria-pressed={dir === 'name'} onClick={() => (setDir('name'), setFlipped(false))}>
              Name → formula
            </button>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={onlyMissed}
              onChange={(e) => {
                setOnlyMissed(e.target.checked);
                setI(0);
                setFlipped(false);
              }}
            />{' '}
            Only the ones I missed
          </label>
          <span className="small muted num">
            {got} / {IONS.length} marked as known (this visit)
          </span>
        </div>
      </div>

      {ion ? (
        <div className="flashcard-wrap">
          <button
            type="button"
            className={`flashcard${flipped ? ' flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
          >
            <span className="sr-only">{flipped ? 'Card back (tap to show the front): ' : 'Card front (tap to flip): '}</span>
            <span className="fc-count small muted">
              {Math.min(i, deck.length - 1) + 1} / {deck.length}
            </span>
            {!flipped ? (
              <span className="fc-front">{dir === 'formula' ? <Chem f={ion.formula} /> : <span>{ion.name}</span>}</span>
            ) : (
              <span className="fc-back">
                <span className="fc-big">
                  {dir === 'formula' ? ion.name : <Chem f={ion.formula} />}
                </span>
                <span className="fc-charge">charge {chargeText(ion.charge)}</span>
                {ion.alt ? <span className="small">also written {ion.alt}</span> : null}
                {ion.note ? (
                  <span className="small">
                    <RichText text={ion.note} />
                  </span>
                ) : null}
              </span>
            )}
          </button>
          <div className="fc-controls">
            <button type="button" className="btn" onClick={() => move(-1)} aria-label="Previous card">
              <Icon name="arrowLeft" size={18} />
            </button>
            <span className="fc-mid">
              {flipped ? (
                <>
                  <button type="button" className="btn" onClick={() => mark('missed')}>
                    <Icon name="x" size={16} /> Missed
                  </button>
                  <button type="button" className="btn primary" onClick={() => mark('got')}>
                    <Icon name="check" size={16} /> Knew it
                  </button>
                </>
              ) : (
                <button type="button" className="btn primary" onClick={() => setFlipped(true)}>
                  Flip
                </button>
              )}
            </span>
            <button type="button" className="btn" onClick={() => move(1)} aria-label="Next card">
              <Icon name="arrowRight" size={18} />
            </button>
          </div>
        </div>
      ) : (
        <p className="muted">No missed cards. Turn off “Only the ones I missed” to see the whole deck.</p>
      )}

      <h2>All ions, by lecture part</h2>
      <div className="scroll" tabIndex={0} role="region" aria-label="Table of all polyatomic ions (scrolls sideways on small screens)">
        <table className="ion-table">
          <thead>
            <tr>
              <th scope="col">Formula</th>
              <th scope="col">Name</th>
              <th scope="col">Charge</th>
              <th scope="col">Taught in</th>
              <th scope="col">Note</th>
            </tr>
          </thead>
          <tbody>
            {IONS.map((x) => {
              const s = SECTIONS.find((q) => q.id === x.section)!;
              return (
                <tr key={x.formula}>
                  <td>
                    <Chem f={x.formula} />
                  </td>
                  <td>
                    {x.name}
                    {x.alt ? <span className="small muted"> ({x.alt})</span> : null}
                  </td>
                  <td className="num">{chargeText(x.charge)}</td>
                  <td>
                    <a href={`#${s.id.toLowerCase()}`}>Part {s.seq}</a>
                  </td>
                  <td className="small">{x.note ? <RichText text={x.note} /> : null}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        Naming pattern for oxyanions (from Part 26): hypo-…-ite &lt; -ite &lt; -ate &lt; per-…-ate, each step one oxygen, same charge. <Badge kind="lecture">Lecture</Badge>
      </p>
    </div>
  );
}
