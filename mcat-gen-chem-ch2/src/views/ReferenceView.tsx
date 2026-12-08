import { useMemo, useState } from 'react';
import { ACCURACY_NOTES, LECTURE_BULLETS, LECTURE_SECTIONS } from '../data/lectureRecord.generated';
import { SOURCES, ASSUMPTIONS } from '../data/sources';
import { UNITS, unitCoverage, sectionRange } from '../data/units';
import { QUIZ } from '../data/quiz';
import { SCENES, isAnimated } from '../scenes';
import { RichText } from '../components/RichText';
import { QA_DATE, QA_LINES, QA_LIMITS } from '../data/qa';

export function ReferenceView() {
  const covs = useMemo(() => UNITS.map(unitCoverage), []);
  const [showAll, setShowAll] = useState(false);
  const totals = covs.reduce((a, c) => ({
    concept: a.concept + c.bullets.filter((b) => b.status === 'concept').length,
    aside: a.aside + c.bullets.filter((b) => b.status === 'aside').length,
    unmapped: a.unmapped + c.unmapped,
    bad: a.bad + c.badRefs.length,
    concepts: a.concepts + c.unit.concepts.length,
  }), { concept: 0, aside: 0, unmapped: 0, bad: 0, concepts: 0 });

  return (
    <div style={{ display: 'grid', gap: 22 }} className="prose-wide">
      <h1>Sources & audit</h1>
      <nav className="ref-nav" aria-label="On this page">
        <a href="#reference" onClick={(e) => { e.preventDefault(); document.getElementById('ref-cov')?.scrollIntoView(); }}>Coverage audit</a>
        <a href="#reference" onClick={(e) => { e.preventDefault(); document.getElementById('ref-vis')?.scrollIntoView(); }}>Visual coverage</a>
        <a href="#reference" onClick={(e) => { e.preventDefault(); document.getElementById('ref-notes')?.scrollIntoView(); }}>Accuracy notes</a>
        <a href="#reference" onClick={(e) => { e.preventDefault(); document.getElementById('ref-src')?.scrollIntoView(); }}>Sources</a>
        <a href="#reference" onClick={(e) => { e.preventDefault(); document.getElementById('ref-model')?.scrollIntoView(); }}>Model assumptions</a>
        <a href="#reference" onClick={(e) => { e.preventDefault(); document.getElementById('ref-qa')?.scrollIntoView(); }}>Testing</a>
      </nav>

      <section id="ref-cov" aria-labelledby="cov-h">
        <h2 id="cov-h">Lecture coverage audit</h2>
        <p className="muted">Computed live from the data that drives the app. Every timestamped line in the notes is either mapped to at least one concept that a scene or card teaches, or kept verbatim as a classroom aside (jokes, logistics, pauses).</p>
        <div className="score" style={{ margin: '8px 0 12px' }}>
          <span className="tabnum">{LECTURE_BULLETS.length} lecture lines</span>
          <span className="tabnum status-ok">{totals.concept} mapped to concepts</span>
          <span className="tabnum">{totals.aside} kept as asides</span>
          <span className={`tabnum ${totals.unmapped ? 'status-warn' : 'status-ok'}`}>{totals.unmapped} unmapped</span>
          <span className={`tabnum ${totals.bad ? 'status-warn' : 'status-ok'}`}>{totals.bad} broken references</span>
          <span className="tabnum">{totals.concepts} concepts · {LECTURE_SECTIONS.length} sections · {UNITS.length} stops</span>
        </div>
        <div className="scroll">
          <table className="data stack">
            <thead><tr><th>Stop</th><th>Lecture section</th><th className="num">Lines</th><th className="num">Mapped</th><th className="num">Asides</th><th className="num">Unmapped</th><th>Status</th></tr></thead>
            <tbody>
              {covs.map((c, i) => {
                const ok = c.unmapped === 0 && c.badRefs.length === 0;
                return (
                  <tr key={c.unit.id}>
                    <td data-l="Stop"><a href={`#${c.unit.id}`}>{i + 1}. {c.unit.short}</a></td>
                    <td data-l="Section">Part {sectionRange(c.unit).part} · {LECTURE_SECTIONS[c.unit.section].start} {LECTURE_SECTIONS[c.unit.section].title}</td>
                    <td className="num" data-l="Lines">{c.bullets.length}</td>
                    <td className="num" data-l="Mapped">{c.bullets.filter((b) => b.status === 'concept').length}</td>
                    <td className="num" data-l="Asides">{c.bullets.filter((b) => b.status === 'aside').length}</td>
                    <td className="num" data-l="Unmapped">{c.unmapped}</td>
                    <td data-l="Status" className={ok ? 'status-ok' : 'status-warn'}>{ok ? 'COVERED' : `PARTIAL (${c.badRefs.join('; ')})`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="small muted">UNRESOLVED: none. EXCLUDED: none; asides are kept word for word in each stop’s lecture record rather than removed.</p>
        <button className="btn" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>{showAll ? 'Hide' : 'Show'} all {LECTURE_BULLETS.length} lines with their status</button>
        {showAll ? (
          <div className="scroll" style={{ maxHeight: 520, overflowY: 'auto', marginTop: 10, border: '1px solid var(--line)', borderRadius: 10 }}>
            <table className="data">
              <thead><tr><th>ID</th><th>Time</th><th>Status</th><th>Concepts</th></tr></thead>
              <tbody>
                {covs.flatMap((c) => c.bullets.map((b) => (
                  <tr key={b.bullet.id}>
                    <td className="tabnum">{b.bullet.id}</td>
                    <td className="tabnum nowrap">P{b.bullet.part} {b.bullet.start}</td>
                    <td className={b.status === 'unmapped' ? 'status-warn' : undefined}>{b.status}</td>
                    <td>{b.concepts.map((id) => c.unit.concepts.find((x) => x.id === id)?.label ?? id).join(' · ')}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section id="ref-vis" aria-labelledby="vis-h">
        <h2 id="vis-h">Visual coverage matrix</h2>
        <p className="muted">Which picture teaches each stop. “Animated” scenes have the full player: play/pause, restart, previous/next step, show me again, scrubber, speed and loop.</p>
        <div className="scroll">
          <table className="data stack">
            <thead><tr><th>Stop</th><th>Scenes</th><th>Clarifications</th><th className="num">Recall</th><th className="num">Quiz</th></tr></thead>
            <tbody>
              {UNITS.map((u, i) => (
                <tr key={u.id}>
                  <td data-l="Stop"><a href={`#${u.id}`}>{i + 1}. {u.short}</a></td>
                  <td data-l="Scenes">{u.scenes.map((x) => `${x.name} (${isAnimated(SCENES[x.id], x.preset) ? 'animated' : 'interactive'})`).join(' · ')}</td>
                  <td data-l="Clarifications">{u.corrections.map((c) => c.note).join(', ') || '—'}</td>
                  <td className="num" data-l="Recall">{u.recall.length}</td>
                  <td className="num" data-l="Quiz">{QUIZ.filter((q) => q.unit === u.id).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="ref-notes" aria-labelledby="notes-h">
        <h2 id="notes-h">Accuracy notes from your notes (A1–A14)</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {ACCURACY_NOTES.map((n) => (
            <article className="blk" key={n.id}><h3>{n.id}. {n.title}</h3><p style={{ margin: 0 }}><RichText text={n.body} notes={false} /></p></article>
          ))}
        </div>
      </section>

      <section id="ref-src" aria-labelledby="src-h">
        <h2 id="src-h">Sources and attribution</h2>
        <div className="scroll">
          <table className="data stack">
            <thead><tr><th>What</th><th>Source</th><th>Notes</th></tr></thead>
            <tbody>{SOURCES.map((r) => <tr key={r[0]}><td data-l="What" style={{ fontWeight: 700 }}>{r[0]}</td><td data-l="Source">{r[1]}</td><td data-l="Notes" className="muted">{r[2]}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="small muted">Questions in the quiz and recall decks are original to this app. They are not official AAMC material.</p>
      </section>

      <section id="ref-model" aria-labelledby="model-h">
        <h2 id="model-h">Model assumptions and simplifications</h2>
        <ul className="prose">{ASSUMPTIONS.map((a) => <li key={a}>{a}</li>)}</ul>
      </section>

      <section id="ref-qa" aria-labelledby="qa-h">
        <h2 id="qa-h">How this app was tested</h2>
        {QA_LINES.length ? (
          <>
            <p className="muted">Last verification pass: {QA_DATE}.</p>
            <div className="scroll">
              <table className="data stack">
                <thead><tr><th>Check</th><th>How</th><th>Result</th></tr></thead>
                <tbody>{QA_LINES.map((q) => <tr key={q.check}><td data-l="Check" style={{ fontWeight: 700 }}>{q.check}</td><td data-l="How">{q.how}</td><td data-l="Result" className={q.ok ? 'status-ok' : 'status-warn'}>{q.result}</td></tr>)}</tbody>
              </table>
            </div>
          </>
        ) : <p className="muted">No verification record yet.</p>}
        {QA_LIMITS.length ? (<><h3 style={{ marginTop: 12 }}>Known limitations</h3><ul className="prose">{QA_LIMITS.map((l) => <li key={l}>{l}</li>)}</ul></>) : null}
      </section>
    </div>
  );
}
