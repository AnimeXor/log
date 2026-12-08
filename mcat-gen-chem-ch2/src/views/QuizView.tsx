import { useMemo, useState } from 'react';
import { QUIZ, type Question, type OrderQ } from '../data/quiz';
import { unitById } from '../data/units';
import { usePersistentState } from '../lib/hooks';

interface Answer { correct: boolean; picked?: number; order?: string[]; value?: string }
type Answers = Record<string, Answer>;
const isAnswers = (v: unknown): v is Answers => !!v && typeof v === 'object' && !Array.isArray(v);

/** A starting order that is never already correct. */
function scrambled(q: OrderQ): string[] {
  const s = [...q.items].sort((a, b) => a.localeCompare(b));
  if (s.join('|') === q.items.join('|')) s.reverse();
  if (s.join('|') === q.items.join('|')) [s[0], s[1]] = [s[1], s[0]];
  return s;
}

export function QuizView() {
  const [answers, setAnswers] = usePersistentState<Answers>('quiz-v1', {}, isAnswers);
  const [i, setI] = useState(() => {
    const first = QUIZ.findIndex((q) => !answers[q.id]);
    return first < 0 ? 0 : first;
  });
  const q = QUIZ[i];
  const done = QUIZ.filter((x) => answers[x.id]).length;
  const right = QUIZ.filter((x) => answers[x.id]?.correct).length;
  const record = (a: Answer) => setAnswers((p) => ({ ...p, [q.id]: a }));
  const missed = QUIZ.filter((x) => answers[x.id] && !answers[x.id].correct);

  return (
    <div style={{ display: 'grid', gap: 14, maxWidth: 860 }}>
      <h1>Practice quiz</h1>
      <p className="alt-banner"><span><b>Alternative view.</b> {QUIZ.length} original MCAT-style questions written for this app (not official AAMC questions), ordered by lecture stop. Each answer explains every option.</span></p>
      <div className="score">
        <span className="tabnum">Answered {done} / {QUIZ.length}</span>
        <span className="tabnum">Correct {right}</span>
        <span className="bar" aria-hidden="true"><i style={{ width: `${(100 * done) / QUIZ.length}%` }} /></span>
        <button className="btn ghost" onClick={() => { setAnswers({}); setI(0); }}>Reset quiz</button>
      </div>
      <QuestionCard key={q.id} q={q} n={i + 1} answer={answers[q.id]} onAnswer={record} />
      <div className="ctrl-row">
        <button className="btn" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>← Previous</button>
        <select className="sel" value={i} onChange={(e) => setI(Number(e.target.value))} aria-label="Jump to question">
          {QUIZ.map((x, k) => <option key={x.id} value={k}>Q{k + 1} · {x.skill}{answers[x.id] ? (answers[x.id].correct ? ' ✓' : ' ✗') : ''}</option>)}
        </select>
        <button className="btn primary" onClick={() => setI(Math.min(QUIZ.length - 1, i + 1))} disabled={i === QUIZ.length - 1}>Next →</button>
      </div>
      {done === QUIZ.length ? (
        <section className="blk">
          <h2>Result: {right} / {QUIZ.length} ({Math.round((100 * right) / QUIZ.length)}%)</h2>
          {missed.length ? (
            <>
              <p>Review these stops:</p>
              <ul>{missed.map((x) => { const u = unitById(x.unit); return <li key={x.id}>Q{QUIZ.indexOf(x) + 1} ({x.skill}): <a href={`#${x.unit}`}>{u?.short}</a></li>; })}</ul>
            </>
          ) : <p>Every question correct.</p>}
        </section>
      ) : null}
    </div>
  );
}

function QuestionCard({ q, n, answer, onAnswer }: { q: Question; n: number; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const u = unitById(q.unit);
  return (
    <section className="q" aria-labelledby={`q-${q.id}`}>
      <div className="muted small">Question {n} · {q.skill} · from <a href={`#${q.unit}`}>{u?.short}</a></div>
      <h2 id={`q-${q.id}`} style={{ fontFamily: 'var(--font-body)', fontSize: 18, fontWeight: 600, lineHeight: 1.45 }}>{q.prompt}</h2>
      {q.type === 'mcq' ? <Mcq q={q} answer={answer} onAnswer={onAnswer} /> : q.type === 'order' ? <Order q={q} answer={answer} onAnswer={onAnswer} /> : <Numeric q={q} answer={answer} onAnswer={onAnswer} />}
      {answer ? (
        <div className={`feedback ${answer.correct ? 'ok' : 'no'}`} role="status">
          <b>{answer.correct ? 'Correct.' : 'Not quite.'}</b> {q.explain}
        </div>
      ) : null}
    </section>
  );
}

function Mcq({ q, answer, onAnswer }: { q: Extract<Question, { type: 'mcq' }>; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const locked = !!answer;
  return (
    <div className="q-opts" role="group" aria-label="Answer choices">
      {q.options.map((o, k) => {
        const cls = locked ? (k === q.answer ? 'correct' : answer?.picked === k ? 'wrong' : '') : '';
        return (
          <button key={k} className={`q-opt ${cls}`} disabled={locked} onClick={() => onAnswer({ correct: k === q.answer, picked: k })}
            aria-label={`${'ABCDE'[k]}. ${o.text}${locked ? (k === q.answer ? ' (correct answer)' : answer?.picked === k ? ' (your answer)' : '') : ''}`}>
            <span className="k" aria-hidden="true">{'ABCDE'[k]}</span>
            <span>{o.text}</span>
            {locked ? <span className="why">{o.why}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

function Order({ q, answer, onAnswer }: { q: OrderQ; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const [items, setItems] = useState<string[]>(() => answer?.order ?? scrambled(q));
  const locked = !!answer;
  const moveItem = (k: number, d: number) => {
    const j = k + d;
    if (j < 0 || j >= items.length) return;
    const c = [...items];
    [c[k], c[j]] = [c[j], c[k]];
    setItems(c);
  };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div className="muted small">Order: {q.orderLabel}. Use the arrows to move items.</div>
      <ol className="order-list">
        {items.map((it, k) => (
          <li key={it} style={locked ? { borderColor: q.items[k] === it ? 'var(--good)' : 'var(--bad)' } : undefined}>
            <span className="n">{k + 1}</span>
            <span>{it}</span>
            <button className="btn icon" disabled={locked || k === 0} onClick={() => moveItem(k, -1)} aria-label={`Move ${it} up`}>↑</button>
            <button className="btn icon" disabled={locked || k === items.length - 1} onClick={() => moveItem(k, 1)} aria-label={`Move ${it} down`}>↓</button>
          </li>
        ))}
      </ol>
      {!locked ? <button className="btn primary" style={{ justifySelf: 'start' }} onClick={() => onAnswer({ correct: items.join('|') === q.items.join('|'), order: items })}>Check order</button>
        : <div className="small">Correct order: <b>{q.items.join(' < ')}</b></div>}
    </div>
  );
}

function Numeric({ q, answer, onAnswer }: { q: Extract<Question, { type: 'numeric' }>; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const [v, setV] = useState(answer?.value ?? '');
  const locked = !!answer;
  const parsed = useMemo(() => Number(v.replace(',', '.').replace('+', '')), [v]);
  return (
    <form className="ctrl-row" onSubmit={(e) => { e.preventDefault(); if (v.trim() && Number.isFinite(parsed)) onAnswer({ correct: Math.abs(parsed - q.answer) <= q.tol, value: v }); }}>
      <label htmlFor={`n-${q.id}`} className="sr-only">Your answer</label>
      <input id={`n-${q.id}`} className="num-in" inputMode="decimal" value={v} disabled={locked} onChange={(e) => setV(e.target.value)} placeholder="Your answer" />
      <span className="muted">{q.unitLabel}</span>
      {!locked ? <button className="btn primary" type="submit" disabled={!v.trim() || !Number.isFinite(parsed)}>Check</button> : <span className="small">Answer: <b>{q.answer}</b> {q.unitLabel}</span>}
    </form>
  );
}
