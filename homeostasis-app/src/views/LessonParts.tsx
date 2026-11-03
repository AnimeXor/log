import { useState } from 'react';
import type { Correction, LectureSection, RecallPrompt, TeachingUnit } from '../data/types';
import { ACCURACY_BY_ID, LESSON_BY_ID, fmtTime, videoLink } from '../data';
import { Chip, Icon, Md } from '../components/ui';
import { useSettings } from '../lib/settings';
import { href } from '../lib/router';

export const YIELD_LABEL: Record<TeachingUnit['yield'], string> = {
  core: 'Core learning',
  high: 'MCAT high-yield',
  detail: 'Lecture detail',
  context: 'Context / low-yield',
  beyond: 'Beyond the MCAT',
};

export function YieldChip({ y }: { y: TeachingUnit['yield'] }) {
  return <Chip tone={y}>{YIELD_LABEL[y]}</Chip>;
}

export function LearningCard({ unit }: { unit: TeachingUnit }) {
  const { language, emphasis } = useSettings();
  const c = unit.card;
  const simple = language === 'simple';
  return (
    <section className="block" aria-labelledby={`card-${unit.sectionId}`}>
      <div className="block__kicker">Learning card</div>
      <h2 id={`card-${unit.sectionId}`}>{simple ? 'Simple explanation' : 'Plain English'}</h2>
      <p className="lead">{simple ? c.simple : c.plain}</p>
      {simple ? (
        <p className="muted" style={{ fontSize: '0.88rem' }}>
          Simple mode keeps the mechanism true but drops jargon. Analogies are memory aids, not literal mechanisms. Switch to Technical any time — your place is kept.
        </p>
      ) : null}
      <div className="card-grid">
        {!simple ? (
          <div className="card-cell">
            <h3>Technical terminology</h3>
            <p style={{ margin: 0 }}>{c.technical}</p>
          </div>
        ) : null}
        {c.why ? (
          <div className="card-cell">
            <h3>Why</h3>
            <p style={{ margin: 0 }}>{c.why}</p>
          </div>
        ) : null}
        {c.whatChanged ? (
          <div className="card-cell">
            <h3>What changed</h3>
            <p style={{ margin: 0 }}>{c.whatChanged}</p>
          </div>
        ) : null}
        {emphasis === 'lecture' && c.professorEmphasized?.length ? (
          <div className="card-cell">
            <h3>Professor emphasized</h3>
            <ul>
              {c.professorEmphasized.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {emphasis === 'lecture' ? (
          <div className="card-cell mcat">
            <h3>MCAT takeaway</h3>
            <ul>
              {c.mcat.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {c.commonMistake ? (
          <div className="card-cell mistake">
            <h3>Common mistake</h3>
            <p style={{ margin: 0 }}>{c.commonMistake}</p>
          </div>
        ) : null}
        {c.correctPicture ? (
          <div className="card-cell picture">
            <h3>Correct mental picture</h3>
            <p style={{ margin: 0 }}>{c.correctPicture}</p>
          </div>
        ) : null}
        {c.dontOverthink ? (
          <div className="card-cell">
            <h3>Don’t overthink</h3>
            <p style={{ margin: 0 }}>{c.dontOverthink}</p>
          </div>
        ) : null}
      </div>
      {simple ? (
        <details className="more">
          <summary>Technical terminology</summary>
          <p>{c.technical}</p>
        </details>
      ) : null}
      {emphasis === 'mcat' && c.professorEmphasized?.length ? (
        <details className="more">
          <summary>What the professor emphasized ({c.professorEmphasized.length})</summary>
          <ul>
            {c.professorEmphasized.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {c.learnMore?.length ? (
        <details className="more">
          <summary>Learn more</summary>
          <ul>
            {c.learnMore.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {unit.added?.length ? (
        <div className="added">
          <b>Added for accuracy/context — not said in this part of the lecture:</b>
          <ul>
            {unit.added.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

export function McatBanner({ unit }: { unit: TeachingUnit }) {
  return (
    <section className="block mcat" aria-label="MCAT takeaway">
      <div className="block__kicker" style={{ color: 'var(--warn)' }}>MCAT takeaway</div>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {unit.card.mcat.map((m) => (
          <li key={m}>
            <strong>{m}</strong>
          </li>
        ))}
      </ul>
      <p className="muted" style={{ margin: '8px 0 0', fontSize: '0.82rem' }}>
        Test relevance is inferred from the AAMC content outline and standard prep coverage — no one can promise what a specific exam will ask.
      </p>
    </section>
  );
}

export function Corrections({ list }: { list: Correction[] }) {
  if (!list.length) return null;
  return (
    <section className="block" aria-label="Corrections and clarifications">
      <div className="block__kicker">Accuracy check</div>
      <h2>What Yusuf said · Scientific clarification · What to know</h2>
      {list.map((c, i) => {
        const note = ACCURACY_BY_ID.get(c.id);
        return (
          <div key={i}>
            <div className="corr__id">{c.id !== '—' ? `Accuracy note ${c.id}` : 'Clarification from the supplied notes'}</div>
            <div className="corr">
              <div className="corr__said">
                <h4>What Yusuf said</h4>
                {c.said}
              </div>
              <div className="corr__fix">
                <h4>Scientific clarification</h4>
                {c.clarified}
              </div>
              <div className="corr__mcat">
                <h4>What to know for the MCAT</h4>
                {c.mcat}
              </div>
            </div>
            {note ? (
              <details className="more">
                <summary>Source for {c.id}</summary>
                <p style={{ fontSize: '0.9rem' }}>
                  <Md text={note.statement} />
                </p>
              </details>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}

export function Recall({ prompts, sectionId }: { prompts: RecallPrompt[]; sectionId: string }) {
  return (
    <section className="block" aria-label="Active recall">
      <div className="block__kicker">Active recall</div>
      <h2>Predict before you peek</h2>
      {prompts.map((p, i) => (
        <RecallItem key={`${sectionId}-${i}`} p={p} />
      ))}
    </section>
  );
}

export function RecallItem({ p, onGrade }: { p: RecallPrompt; onGrade?: (ok: boolean) => void }) {
  const [shown, setShown] = useState(false);
  const [guess, setGuess] = useState('');
  const [graded, setGraded] = useState<boolean | null>(null);
  return (
    <div className="recall-item">
      <strong>{p.q}</strong>
      <label className="sr-only" htmlFor={`g-${p.q}`}>Your prediction</label>
      <textarea id={`g-${p.q}`} placeholder="Type your prediction first (optional, never stored)…" value={guess} onChange={(e) => setGuess(e.target.value)} />
      {!shown ? (
        <button type="button" className="btn btn--sm" onClick={() => setShown(true)}>
          Reveal answer
        </button>
      ) : (
        <div className="reveal">
          <div>
            <strong>Answer:</strong> {p.a}
          </div>
          <div style={{ marginTop: 4 }}>
            <strong>Why:</strong> {p.why}
          </div>
          {onGrade ? (
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <span className="muted">Did you recall it?</span>
              <button type="button" className={`btn btn--sm${graded === true ? ' btn--primary' : ''}`} onClick={() => { setGraded(true); onGrade(true); }}>
                Yes
              </button>
              <button type="button" className={`btn btn--sm${graded === false ? ' btn--primary' : ''}`} onClick={() => { setGraded(false); onGrade(false); }}>
                Not yet
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function LectureRecord({ section, defaultOpen }: { section: LectureSection; defaultOpen: boolean }) {
  const { showAsides, set } = useSettings();
  const entries = section.entries.filter((e) => showAsides || e.kind === 'teaching');
  const hidden = section.entries.length - entries.length;
  return (
    <section className="block" aria-label="Lecture record">
      <details open={defaultOpen}>
        <summary style={{ cursor: 'pointer', listStyle: 'revert' }}>
          <span className="block__kicker" style={{ display: 'inline' }}>Original-source record</span>{' '}
          <strong>Timestamped lecture notes</strong>{' '}
          <span className="muted">
            ({section.entries.length} entries · {section.startLabel}–{section.endLabel})
          </span>
        </summary>
        <p className="muted" style={{ fontSize: '0.86rem', marginTop: 8 }}>
          Verbatim from your supplied notes (paraphrase of the captions; <b>Clarification</b>/<b>Correction</b> tags are the note-writer’s, not Yusuf’s). Click a time to open the video there.
        </p>
        <div style={{ marginBottom: 6 }}>
          <label className="toggle">
            <input type="checkbox" checked={showAsides} onChange={(e) => set({ showAsides: e.target.checked })} />
            <span className="toggle__track" aria-hidden="true">
              <span className="toggle__dot" />
            </span>
            <span className="toggle__label">Show classroom asides & caption gaps{hidden ? ` (${hidden} hidden)` : ''}</span>
          </label>
        </div>
        <ol className="record">
          {entries.map((e) => (
            <li key={e.id} className={e.kind}>
              <a className="ts" href={e.url} target="_blank" rel="noreferrer noopener" aria-label={`Open video at ${e.startLabel}`}>
                <Icon name="video" size={12} /> {e.startLabel}–{e.endLabel}
              </a>
              <div>
                {e.kind !== 'teaching' ? <span className="kind">{e.kind === 'gap' ? 'caption gap' : 'aside'}</span> : null}
                <Md text={e.text} />
                {e.accuracyIds.map((a) => (
                  <span key={a} className="acc" title={ACCURACY_BY_ID.get(a)?.statement.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')}>
                    {a}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

export function YouAreHere({ index, total, section, unit }: { index: number; total: number; section: LectureSection; unit?: TeachingUnit }) {
  const prereq = unit?.prerequisites?.map((id) => LESSON_BY_ID.get(id)).filter(Boolean) ?? [];
  return (
    <div className="youarehere">
      <b>You are here:</b> section {index + 1} of {total} · Part {section.part}, {section.startLabel}–{section.endLabel} ·{' '}
      <a href={videoLink(section.part, section.start)} target="_blank" rel="noreferrer noopener">
        open video at {fmtTime(section.start)}
      </a>
      {prereq.length ? (
        <>
          <br />
          <b>Know first:</b>{' '}
          {prereq.map((l, i) => (
            <span key={l!.section.id}>
              {i ? ', ' : ''}
              <a href={href({ view: 'learn', id: l!.section.id })}>
                {l!.index + 1}. {l!.unit?.shortTitle ?? l!.section.title}
              </a>
            </span>
          ))}
        </>
      ) : null}
    </div>
  );
}
