import { useEffect, useMemo, useState } from 'react';
import { QUIZ, type QuizQuestion } from '../data/quiz';
import { SECTIONS } from '../data/sections';
import { useStore } from '../shell/store';
import { Badge } from '../ui/Badge';
import { RichText } from '../ui/Chem';
import { Icon } from '../ui/Icon';

/** Deterministic shuffle per question, so the correct letter isn't always in the same place. */
function orderFor(id: string, n: number): number[] {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j]!, idx[i]!];
  }
  return idx;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function Question({ q, n }: { q: QuizQuestion; n: number }) {
  const { progress, setQuiz } = useStore();
  const rec = progress.quiz[q.id];
  const order = useMemo(() => orderFor(q.id, q.choices.length), [q.id, q.choices.length]);
  const sec = SECTIONS.find((s) => s.id === q.section)!;
  const chosen = rec ? q.choices.indexOf(rec.choice) : -1;
  return (
    <article className="q" aria-labelledby={`${q.id}-stem`}>
      <p className="small muted">
        Question {n} · from <a href={`#${sec.id.toLowerCase()}`}>Part {sec.seq}: {sec.short}</a> {q.appExample ? <Badge kind="app">Example chosen by this app</Badge> : null}
      </p>
      <h3 id={`${q.id}-stem`}>
        <RichText text={q.stem} />
      </h3>
      <div className="opts" role="group" aria-label="Answer choices">
        {order.map((ci, k) => {
          const isAns = ci === q.answer;
          const cls = rec ? (isAns ? 'opt correct' : ci === chosen ? 'opt wrong' : 'opt') : 'opt';
          return (
            <button
              key={ci}
              type="button"
              className={cls}
              disabled={!!rec}
              aria-pressed={ci === chosen}
              onClick={() => setQuiz(q.id, { choice: q.choices[ci]!, correct: isAns })}
            >
              <span className="key" aria-hidden="true">
                {LETTERS[k]}
              </span>
              <span>
                <RichText text={q.choices[ci]!} />
              </span>
              {rec && isAns ? <span className="sr-only"> (correct answer)</span> : null}
              {rec && ci === chosen && !isAns ? <span className="sr-only"> (your answer, incorrect)</span> : null}
            </button>
          );
        })}
      </div>
      {rec ? (
        <div className="why" role="status">
          <p>
            <strong className={rec.correct ? 'ok' : 'bad'}>{rec.correct ? '✓ Correct.' : '✗ Not quite.'}</strong> <RichText text={q.explain} />
          </p>
          <div className="row">
            <a className="btn small" href={`#${sec.id.toLowerCase()}`}>
              <Icon name="arrowRight" size={16} /> Review Part {sec.seq}
            </a>
            <button type="button" className="btn small ghost" onClick={() => setQuiz(q.id, null)}>
              <Icon name="restart" size={16} /> Try again
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

type Filter = 'all' | 'open' | 'missed';

export default function QuizView() {
  const { progress, resetQuiz } = useStore();
  const [part, setPart] = useState('all');
  const [filter, setFilter] = useState<Filter>('all');
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    document.title = 'Quiz · Ch. 4 Stoichiometry';
  }, []);
  const answered = QUIZ.filter((q) => progress.quiz[q.id]);
  const correct = answered.filter((q) => progress.quiz[q.id]!.correct).length;
  const parts = SECTIONS.filter((s) => QUIZ.some((q) => q.section === s.id));
  const shown = QUIZ.filter((q) => (part === 'all' || q.section === part) && (filter === 'all' || (filter === 'open' ? !progress.quiz[q.id] : progress.quiz[q.id] && !progress.quiz[q.id]!.correct)));

  return (
    <div className="quiz">
      <h1>Quiz</h1>
      <p className="lede">
        {QUIZ.length} MCAT-style questions in lecture order, each with a worked explanation and a link back to the part that teaches it. Answers are saved on this device.
      </p>
      <div className="panel stack-gap" role="group" aria-label="Quiz options">
        <p className="result num" aria-live="polite">
          Score: {correct} / {answered.length} answered correctly · {QUIZ.length - answered.length} left
        </p>
        <div className="progressbar" role="img" aria-label={`${answered.length} of ${QUIZ.length} answered`}>
          <span style={{ width: `${(answered.length / QUIZ.length) * 100}%` }} />
        </div>
        <div className="row">
          <label className="field inline">
            <span className="label">Part</span>
            <select value={part} onChange={(e) => setPart(e.target.value)}>
              <option value="all">All parts</option>
              {parts.map((s) => (
                <option key={s.id} value={s.id}>
                  Part {s.seq}: {s.short}
                </option>
              ))}
            </select>
          </label>
          <div className="seg" role="group" aria-label="Show">
            {(
              [
                ['all', 'All'],
                ['open', 'Unanswered'],
                ['missed', 'Missed'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {l}
              </button>
            ))}
          </div>
          {confirming ? (
            <span className="row">
              <span className="small">Clear all {answered.length} answers?</span>
              <button
                type="button"
                className="btn small primary"
                onClick={() => {
                  resetQuiz();
                  setConfirming(false);
                }}
              >
                Yes, clear
              </button>
              <button type="button" className="btn small" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </span>
          ) : (
            <button type="button" className="btn small ghost" disabled={!answered.length} onClick={() => setConfirming(true)}>
              <Icon name="restart" size={16} /> Reset quiz
            </button>
          )}
        </div>
      </div>
      {shown.length ? (
        shown.map((q) => <Question key={q.id} q={q} n={QUIZ.indexOf(q) + 1} />)
      ) : (
        <p className="muted">{filter === 'missed' ? 'No missed questions here — nice.' : 'Every question here is answered.'}</p>
      )}
    </div>
  );
}
