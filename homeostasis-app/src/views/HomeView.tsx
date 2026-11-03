import { LESSONS, SOURCE_ENTRY_COUNT } from '../data';
import { href } from '../lib/router';
import { load } from '../lib/storage';
import { useSettings } from '../lib/settings';
import { Segmented } from '../components/ui';

export function HomeView() {
  const last = load<string>('lastLesson', '');
  const lastLesson = LESSONS.find((l) => l.section.id === last);
  const s = useSettings();
  return (
    <div className="page page--narrow">
      <section className="hero">
        <div className="block__kicker">MCAT General Biology · Chapter 10 · Yusuf A. Hasan (2 lectures, 89 min)</div>
        <h1>Homeostasis — kidneys, RAAS & ADH, urea chemistry, and skin</h1>
        <p>
          An interactive, lecture-ordered companion built from your timestamped notes. Every one of the {SOURCE_ENTRY_COUNT} timestamped lecture entries is kept and linked to the video; each section adds an accurate
          diagram or simulation, a plain-English card, the instructor’s corrections side-by-side with the science, and recall prompts.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a className="btn btn--accent" href={href({ view: 'learn', id: lastLesson?.section.id ?? 'p1s01' })}>
            {lastLesson ? `Continue: ${lastLesson.index + 1}. ${lastLesson.unit?.shortTitle ?? lastLesson.section.title}` : 'Start the lecture'}
          </a>
          <a className="btn" href={href({ view: 'story', id: 'p1s01', step: 0 })}>Story mode</a>
          <a className="btn" href={href({ view: 'review' })}>Quick review</a>
        </div>
      </section>

      <div className="mode-grid">
        <a className="mode-card" href={href({ view: 'learn', id: lastLesson?.section.id ?? 'p1s01' })}>
          <b>Lecture</b>
          <span>The main pathway, in Yusuf’s exact order. Lecture/MCAT emphasis and Technical/“Explain like I’m 6” switches.</span>
        </a>
        <a className="mode-card" href={href({ view: 'story', id: 'p1s01', step: 0 })}>
          <b>Story</b>
          <span>Guided walk-through: initial state → change → result → why → MCAT takeaway, section by section.</span>
        </a>
        <a className="mode-card" href={href({ view: 'review' })}>
          <b>Quick Review</b>
          <span>All 31 sections on one page: one sentence, the key relationship, one high-yield fact.</span>
        </a>
        <a className="mode-card" href={href({ view: 'recall' })}>
          <b>Active Recall</b>
          <span>Predict-before-reveal prompts across the lecture, with self-grading.</span>
        </a>
        <a className="mode-card" href={href({ view: 'quiz' })}>
          <b>Quiz</b>
          <span>56 original questions: multiple choice, ordering, and calculations, each explained and linked back to the lecture.</span>
        </a>
        <a className="mode-card" href={href({ view: 'atlas' })}>
          <b>3D Atlas</b>
          <span>Real 3-D anatomy (BodyParts3D): kidneys, vessels, adrenals, liver, heart, airways, brain, hypothalamus & pituitary. Orbit, zoom, tap to identify.</span>
        </a>
        <a className="mode-card" href={href({ view: 'coverage' })}>
          <b>Sources & Coverage</b>
          <span>The 29 accuracy notes, concept inventory, coverage audit, references, and the app’s limitations.</span>
        </a>
      </div>

      <section className="block">
        <h2>Display</h2>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented small label="Theme" value={s.theme} onChange={(v) => s.set({ theme: v })} options={[{ value: 'system', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
          <span className="muted" style={{ fontSize: '0.88rem' }}>Diagrams stay on a light “plate” in dark mode so scientific colours keep their meaning.</span>
        </div>
      </section>

      <section className="block">
        <h2>Lecture map (in teaching order)</h2>
        {[1, 2].map((p) => (
          <div key={p} style={{ marginBottom: 14 }}>
            <h3 style={{ margin: '8px 0' }}>Part {p} · {p === 1 ? 'Kidney structure, filtration & the nephron' : 'RAAS, ADH, urea & skin'}</h3>
            <div className="map">
              {LESSONS.filter((l) => l.section.part === p).map((l) => (
                <a key={l.section.id} href={href({ view: 'learn', id: l.section.id })}>
                  <span className="n">{l.index + 1}</span>
                  <span>
                    {l.unit?.shortTitle ?? l.section.title}
                    <br />
                    <small className="muted">{l.section.startLabel}–{l.section.endLabel}</small>
                  </span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </section>
      <p className="muted" style={{ fontSize: '0.85rem' }}>
        Keyboard: Alt+→ / Alt+← moves between lecture sections. Every diagram: Tab to a structure, Enter to select; Expand for pinch/scroll zoom.
      </p>
    </div>
  );
}
