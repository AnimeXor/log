import { useMemo, useState } from 'react';
import { QUESTIONS, type Question } from '../data/quiz';
import { LESSON_BY_ID } from '../data';
import { href } from '../lib/router';
import { gradeMcq, gradeNumeric, gradeOrder, initialOrder } from '../lib/quizLogic';
import { Icon, Segmented } from '../components/ui';

type Filter = 'all' | '1' | '2';

function QuestionCard({ q, onDone }: { q: Question; onDone: (ok: boolean) => void }) {
  const [choice, setChoice] = useState<number | null>(null);
  const [order, setOrder] = useState<string[]>(() => (q.type === 'order' ? initialOrder(q.items, q.id) : []));
  const [num, setNum] = useState('');
  const [submitted, setSubmitted] = useState<boolean | null>(null);
  const lesson = LESSON_BY_ID.get(q.sectionId);

  const submit = () => {
    let ok = false;
    if (q.type === 'mcq') ok = choice != null && gradeMcq(q, choice);
    else if (q.type === 'order') ok = gradeOrder(q, order);
    else ok = gradeNumeric(q, num);
    setSubmitted(ok);
  };
  const canSubmit = q.type === 'mcq' ? choice != null : q.type === 'numeric' ? num.trim() !== '' : true;
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const a = order.slice();
    [a[i], a[j]] = [a[j]!, a[i]!];
    setOrder(a);
  };

  return (
    <div className="q">
      <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 6 }}>
        {q.type === 'mcq' ? 'Multiple choice' : q.type === 'order' ? 'Put in order' : 'Calculation'} · from section {lesson ? lesson.index + 1 : '?'} ({lesson?.unit?.shortTitle})
      </div>
      <div className="q__prompt">{q.prompt}</div>

      {q.type === 'mcq' ? (
        <div className="q__opts" role="radiogroup" aria-label="Answer choices">
          {q.options.map((o, i) => {
            const cls = submitted == null ? (choice === i ? ' sel' : '') : i === q.answer ? ' right' : choice === i ? ' wrong' : '';
            return (
              <button key={i} type="button" role="radio" aria-checked={choice === i} className={`q__opt${cls}`} disabled={submitted != null} onClick={() => setChoice(i)}>
                <b>{String.fromCharCode(65 + i)}.</b> {o.text}
                {submitted != null && (i === q.answer || choice === i) ? <small>{o.why}</small> : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {q.type === 'order' ? (
        <ol className="q__order">
          {order.map((it, i) => (
            <li key={it} className="q__orderitem" style={submitted != null ? { borderColor: it === q.items[i] ? 'var(--ok)' : 'var(--bad)' } : undefined}>
              <span>
                {i + 1}. {it}
              </span>
              <button type="button" className="btn btn--icon btn--sm" aria-label={`Move ${it} up`} disabled={submitted != null || i === 0} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" className="btn btn--icon btn--sm" aria-label={`Move ${it} down`} disabled={submitted != null || i === order.length - 1} onClick={() => move(i, 1)}>
                ↓
              </button>
            </li>
          ))}
        </ol>
      ) : null}

      {q.type === 'numeric' ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label className="sr-only" htmlFor={`n-${q.id}`}>Your answer</label>
          <input id={`n-${q.id}`} className="num-input" inputMode="decimal" value={num} disabled={submitted != null} onChange={(e) => setNum(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && canSubmit && submitted == null && submit()} />
          <span>{q.unit}</span>
        </div>
      ) : null}

      <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        {submitted == null ? (
          <button type="button" className="btn btn--primary" disabled={!canSubmit} onClick={submit}>
            Check answer
          </button>
        ) : (
          <button type="button" className="btn btn--accent" onClick={() => onDone(submitted)}>
            Next question <Icon name="next" size={16} />
          </button>
        )}
      </div>
      {submitted != null ? (
        <div className={`fb ${submitted ? 'fb--ok' : 'fb--bad'}`} style={{ marginTop: 12, display: 'block' }} aria-live="polite">
          <strong>{submitted ? 'Correct.' : 'Not quite.'}</strong>{' '}
          {q.type === 'order' && !submitted ? <>Correct order: {q.items.join(' → ')}. </> : null}
          {q.type === 'numeric' && !submitted ? <>Answer: {q.answer} {q.unit}. </> : null}
          {q.explanation}{' '}
          {lesson ? <a href={href({ view: 'learn', id: q.sectionId })}>Review section {lesson.index + 1} →</a> : null}
        </div>
      ) : null}
    </div>
  );
}

export function QuizView() {
  const [filter, setFilter] = useState<Filter>('all');
  const [round, setRound] = useState(0);
  const list = useMemo(() => QUESTIONS.filter((q) => filter === 'all' || q.sectionId.startsWith(`p${filter}`)), [filter]);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const q = list[idx];
  const done = idx >= list.length;
  const correct = Object.values(results).filter(Boolean).length;
  const restart = () => {
    setIdx(0);
    setResults({});
    setRound((r) => r + 1);
  };
  return (
    <div className="page page--narrow">
      <h1>Quiz</h1>
      <p className="muted">
        Original practice questions written from this lecture (not official AAMC items), in lecture order. Each answer explains why the distractors are wrong and links back to the section.
      </p>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <Segmented<Filter>
          label="Which part"
          value={filter}
          onChange={(f) => {
            setFilter(f);
            setIdx(0);
            setResults({});
            setRound((r) => r + 1);
          }}
          options={[
            { value: 'all', label: `All (${QUESTIONS.length})` },
            { value: '1', label: 'Part 1' },
            { value: '2', label: 'Part 2' },
          ]}
        />
        <span className="muted">
          Score: {correct}/{Object.keys(results).length}
        </span>
      </div>
      <div className="q__bar" aria-hidden="true">
        <div style={{ width: `${(Math.min(idx, list.length) / Math.max(1, list.length)) * 100}%` }} />
      </div>
      {!done && q ? (
        <>
          <div className="muted" style={{ marginBottom: 8 }}>
            Question {idx + 1} of {list.length}
          </div>
          <QuestionCard
            key={`${q.id}-${round}`}
            q={q}
            onDone={(ok) => {
              setResults((r) => ({ ...r, [q.id]: ok }));
              setIdx((i) => i + 1);
            }}
          />
        </>
      ) : (
        <section className="block">
          <h2>
            Finished: {correct}/{list.length}
          </h2>
          {list.filter((x) => results[x.id] === false).length ? (
            <>
              <p>Review these sections:</p>
              <ul>
                {list
                  .filter((x) => results[x.id] === false)
                  .map((x) => (
                    <li key={x.id}>
                      <a href={href({ view: 'learn', id: x.sectionId })}>
                        {LESSON_BY_ID.get(x.sectionId)?.unit?.shortTitle}
                      </a>{' '}
                      — {x.prompt}
                    </li>
                  ))}
              </ul>
            </>
          ) : (
            <p>Everything correct.</p>
          )}
          <button type="button" className="btn btn--accent" onClick={restart}>
            Retake
          </button>
        </section>
      )}
    </div>
  );
}
