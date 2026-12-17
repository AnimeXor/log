import { useState } from 'react';
import type { Correction, LearningCard, Mnemonic, RecallItem, SectionMeta } from '../data/types';
import { SECTIONS, ytAt } from '../data/sections';
import CUES from '../data/lectureCues.json';
import { termById } from '../data/glossary';
import { Badge } from '../ui/Badge';
import { RichText, UnicodeChem } from '../ui/Chem';
import { Icon } from '../ui/Icon';
import { useStore, useWording } from '../shell/store';
import { SCENES } from '../scenes/registry';
import { useHotState } from '../shell/hot';

interface CueRow {
  id: string;
  t0: number;
  start: string;
  end: string;
  text: string;
  kind: 'lecture' | 'correction' | 'gap';
}
interface CueSec {
  id: string;
  cues: CueRow[];
}
const CUE_SECTIONS = CUES as unknown as CueSec[];

export function cuesFor(id: string): CueRow[] {
  return CUE_SECTIONS.find((c) => c.id === id)?.cues ?? [];
}

const KIND_LABEL: Record<Correction['kind'], string> = {
  caption: 'Caption error',
  spoken: 'Spoken slip',
  oversimplification: 'Oversimplification',
  reconstruction: 'Reconstruction (board not captured)',
};

export function CorrectionsBlock({ items }: { items: Correction[] }) {
  if (!items.length) return null;
  return (
    <section className="corr" aria-labelledby="corr-h">
      <h3 id="corr-h">
        Corrections &amp; clarifications <Badge kind="correction">{items.length}</Badge>
      </h3>
      {items.map((c, i) => (
        <div key={i} className="corr-item">
          <div>
            <h4>
              What my instructor said · {c.at} <span className="muted">({KIND_LABEL[c.kind]})</span>
            </h4>
            <p>
              <RichText text={c.said} />
            </p>
          </div>
          <div>
            <h4>Scientific clarification</h4>
            <p>
              <RichText text={c.clarification} />
            </p>
          </div>
          <div>
            <h4>What I should know for the MCAT</h4>
            <p>
              <RichText text={c.mcat} />
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}

export function TermChips({ ids }: { ids: string[] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!ids.length) return null;
  const t = open ? termById(open) : undefined;
  return (
    <div className="terms">
      <div className="chips" role="group" aria-label="Key terms: tap for a definition">
        {ids.map((id) => {
          const term = termById(id);
          if (!term) return null;
          return (
            <button key={id} type="button" className="chip-btn" aria-pressed={open === id} aria-expanded={open === id} onClick={() => setOpen((o) => (o === id ? null : id))}>
              {term.term}
            </button>
          );
        })}
      </div>
      {t ? (
        <p className="term-def" role="status">
          <strong>{t.term}:</strong> <RichText text={t.def} /> {t.app ? <Badge kind="app">Standard name, not used in the lecture</Badge> : null}
        </p>
      ) : null}
    </div>
  );
}

export function LearningCardView({ section, card }: { section: SectionMeta; card: LearningCard }) {
  const w = useWording();
  const { prefs } = useStore();
  const idx = SECTIONS.findIndex((s) => s.id === section.id);
  const prev = SECTIONS.slice(0, idx).reverse().find((s) => s.kind !== 'aside');
  const next = SECTIONS[idx + 1];
  const firstScene = section.scenes[0] ? SCENES[section.scenes[0]] : undefined;
  const changed =
    card.changed ??
    (firstScene
      ? `Start of the diagram: ${firstScene.steps[0]!.simple} End: ${firstScene.steps[firstScene.steps.length - 1]!.simple}`
      : undefined);
  const mcatFirst = prefs.lens === 'mcat';
  const mcatBox = (
    <div className="mcat-box lc-block wide">
      <h4>
        <Badge kind="mcat">MCAT takeaway</Badge>
      </h4>
      <ul>
        {card.mcat.map((m, i) => (
          <li key={i}>
            <RichText text={m} />
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <section className="card learning-card" aria-labelledby={`lc-${section.id}`}>
      <h2 id={`lc-${section.id}`}>Learning card</h2>
      <div className="lc-grid">
        <div className="lc-block wide you-are-here">
          <h4>You are here</h4>
          <p>
            Part {section.seq} of {SECTIONS.length} · {section.start}–{section.end}. {prev ? <>Came from <a href={`#${prev.id.toLowerCase()}`}>Part {prev.seq}: {prev.short}</a>. </> : null}
            {next ? (
              <>
                Next: <a href={`#${next.id.toLowerCase()}`}>Part {next.seq}: {next.short}</a>.
              </>
            ) : null}
          </p>
        </div>
        {mcatFirst ? mcatBox : null}
        <div className="lc-block wide">
          <h4>In plain words</h4>
          <p>
            <RichText text={w(card.plain.tech, card.plain.simple)} />
          </p>
        </div>
        <div className="lc-block">
          <h4>Prerequisites</h4>
          <p>
            {card.prereqs?.length ? (
              <RichText text={card.prereqs.join(' · ')} />
            ) : prev ? (
              <>
                <a href={`#${prev.id.toLowerCase()}`}>Part {prev.seq}: {prev.short}</a>
              </>
            ) : (
              'None: this is where the chapter begins.'
            )}
          </p>
        </div>
        <div className="lc-block">
          <h4>What we’re looking at</h4>
          <p>
            <RichText text={card.looking} />
          </p>
        </div>
        <div className="lc-block">
          <h4>What’s happening</h4>
          <p>
            <RichText text={w(card.happening.tech, card.happening.simple)} />
          </p>
        </div>
        <div className="lc-block">
          <h4>Why it happens</h4>
          <p>
            <RichText text={w(card.why.tech, card.why.simple)} />
          </p>
        </div>
        {changed ? (
          <div className="lc-block">
            <h4>What changed</h4>
            <p>
              <RichText text={changed} />
            </p>
          </div>
        ) : null}
        <div className="lc-block">
          <h4>What comes next</h4>
          <p>{next ? <RichText text={next.transition} /> : 'This is the last part of the lecture. Head to Quick review or the Quiz.'}</p>
        </div>
        {card.picture ? (
          <div className="lc-block">
            <h4>Correct mental picture</h4>
            <p>
              <RichText text={card.picture} />
            </p>
          </div>
        ) : null}
        {card.mistake ? (
          <div className="lc-block">
            <h4>Common mistake</h4>
            <p>
              <RichText text={card.mistake} />
            </p>
          </div>
        ) : null}
        {card.dontOverthink ? (
          <div className="lc-block">
            <h4>Don’t overthink</h4>
            <p>
              <RichText text={card.dontOverthink} />
            </p>
          </div>
        ) : null}
        {!mcatFirst ? (
          <div className="lc-block wide emph">
            <h4>
              <Badge kind="lecture">Professor emphasized</Badge>
            </h4>
            <ul className="emph-list">
              {card.emphasized.map((e, i) => (
                <li key={i}>
                  <RichText text={e} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {!mcatFirst ? mcatBox : null}
        {card.terms.length ? (
          <div className="lc-block wide">
            <h4>Key terms</h4>
            <TermChips ids={card.terms} />
          </div>
        ) : null}
      </div>
      {card.learnMore?.length ? (
        <details className="more">
          <summary>Learn more ({card.learnMore.length})</summary>
          <ul className="learn-more">
            {card.learnMore.map((l, i) => (
              <li key={i}>
                <Badge kind={l.kind === 'app' ? 'app' : l.kind === 'study' ? 'study' : 'beyond'} /> <RichText text={l.text} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {mcatFirst ? (
        <details className="more">
          <summary>What the professor emphasized ({card.emphasized.length})</summary>
          <ul className="emph-list">
            {card.emphasized.map((e, i) => (
              <li key={i}>
                <RichText text={e} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

export function MnemonicBox({ m }: { m: Mnemonic }) {
  return (
    <aside className="mnemonic" aria-label="Memory aid">
      <h3>
        Memory aid <Badge kind={m.source === 'lecture' ? 'lecture' : 'app'}>{m.source === 'lecture' ? 'From the lecture' : 'Added by this app'}</Badge>
      </h3>
      <p>
        <RichText text={m.text} />
      </p>
      {m.caution ? (
        <p className="caution">
          <Icon name="info" size={16} /> <RichText text={m.caution} />
        </p>
      ) : null}
    </aside>
  );
}

export function RecallItemView({ item, sectionLink }: { item: RecallItem; sectionLink?: string }) {
  const { progress, setRecall } = useStore();
  const [guess, setGuess] = useHotState(`recall-${item.id}`, '');
  const [shown, setShown] = useState(false);
  const status = progress.recall[item.id];
  return (
    <div className="recall-q">
      <p className="prompt">
        <RichText text={item.prompt} /> {item.app ? <Badge kind="app">Practice item added by this app</Badge> : null}
      </p>
      <label className="sr-only" htmlFor={`g-${item.id}`}>
        Your prediction
      </label>
      <textarea id={`g-${item.id}`} className="predict" placeholder="Predict first: type your answer (optional), then reveal." value={guess} onChange={(e) => setGuess(e.target.value)} />
      <div className="row">
        <button type="button" className="btn small primary" onClick={() => setShown((s) => !s)} aria-expanded={shown}>
          {shown ? 'Hide answer' : 'Reveal answer'}
        </button>
        {status ? <span className={status === 'got' ? 'ok' : 'bad'}>{status === 'got' ? '✓ You marked this as known' : '↺ Marked for another look'}</span> : null}
        {sectionLink ? (
          <a className="small" href={sectionLink}>
            Go to this part
          </a>
        ) : null}
      </div>
      {shown ? (
        <div className="reveal" role="region" aria-label="Answer">
          <p className="ans">
            <RichText text={item.answer} />
          </p>
          <p className="small">
            <strong>Why:</strong> <RichText text={item.why} />
          </p>
          <div className="row">
            <span className="small muted">How did you do?</span>
            <button type="button" className="btn small" aria-pressed={status === 'got'} onClick={() => setRecall(item.id, 'got')}>
              <Icon name="check" size={16} /> Got it
            </button>
            <button type="button" className="btn small" aria-pressed={status === 'missed'} onClick={() => setRecall(item.id, 'missed')}>
              <Icon name="x" size={16} /> Missed it
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function RecallBlock({ items }: { items: RecallItem[] }) {
  if (!items.length) return null;
  return (
    <section className="recall" aria-labelledby="recall-h">
      <h3 id="recall-h">Active recall checkpoint</h3>
      <p className="small muted">Answer from memory before revealing. Your self-ratings are saved on this device and feed the Recall deck.</p>
      {items.map((r) => (
        <RecallItemView key={r.id} item={r} />
      ))}
    </section>
  );
}

export function LectureRecord({ section, open = false }: { section: SectionMeta; open?: boolean }) {
  const cues = cuesFor(section.id);
  return (
    <details className="record disclose" open={open}>
      <summary>
        Lecture record · {section.start}–{section.end} · {cues.length} cues
      </summary>
      <p className="small muted record-note">
        The study guide’s cleaned, lightly paraphrased caption record, in order. Timestamps open the video at that moment. Orange lines carry a correction; grey lines mark caption gaps where no speech could be verified.
      </p>
      <ol className="cues">
        {cues.map((c) => (
          <li key={c.id} className={`cue ${c.kind}`}>
            <a className="ts" href={ytAt(c.t0)} target="_blank" rel="noopener noreferrer" aria-label={`Open the video at ${c.start}`}>
              {c.start}–{c.end}
            </a>
            <span className="txt">
              {c.kind === 'correction' ? <Badge kind="correction" /> : c.kind === 'gap' ? <Badge kind="gap" /> : null} <UnicodeChem text={c.text} />
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
}
