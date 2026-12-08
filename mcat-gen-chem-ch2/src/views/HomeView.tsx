import { useState } from 'react';
import { UNITS, sectionRange, unitById } from '../data/units';
import { LECTURE_BULLETS } from '../data/lectureRecord.generated';
import { PeriodicTable, classStyler, ElementPanel, CLASS_FILL } from '../components/PeriodicTable';
import { elZ } from '../model/elements';
import { LegendDot } from '../scenes/kit';

export function HomeView({ visited, last }: { visited: string[]; last: string }) {
  const [sel, setSel] = useState<number>(26);
  const e = elZ(sel);
  const resume = unitById(last);
  return (
    <div>
      <section className="hero">
        <div>
          <h1>The periodic table, one lecture stop at a time</h1>
          <p className="lede">
            A companion to the two-part MCAT General Chemistry Chapter 2 lecture. Every stop follows the lecture’s own order, shows the idea as a picture you can play and pause, sets what was said beside the science, and keeps the full timestamped record.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href={`#${UNITS[0].id}`}>Start at 00:00</a>
            {resume && resume.id !== UNITS[0].id ? <a className="btn" href={`#${resume.id}`}>Resume: {resume.short}</a> : null}
            <a className="btn" href="#quiz">Test yourself</a>
          </div>
          <p className="muted small" style={{ marginTop: 12 }}>
            {UNITS.length} stops · {LECTURE_BULLETS.length} timestamped lecture lines · {visited.length} visited on this device
          </p>
        </div>
        <div style={{ display: 'grid', gap: 8 }}>
          <div className="legend">
            <LegendDot color={CLASS_FILL.metal} square>Metal</LegendDot>
            <LegendDot color={CLASS_FILL.metalloid} square>Metalloid</LegendDot>
            <LegendDot color={CLASS_FILL.nonmetal} square>Nonmetal</LegendDot>
            <span>Striped: boundary case (Po, At)</span>
          </div>
          <PeriodicTable styler={classStyler} selected={sel} onSelect={(x) => setSel(x.z)} label="Periodic table colored by metal, metalloid and nonmetal. Select an element for details." />
          {e ? <ElementPanel e={e} /> : null}
        </div>
      </section>
      <section className="parts" aria-label="The lecture path">
        {[1, 2].map((part) => (
          <div className="part-card" key={part}>
            <h2>Part {part} <span className="muted small">{part === 1 ? '38:24 · layout, metals, shielding, metalloids' : '54:57 · trends, ions, energies, bonds, light'}</span></h2>
            <ol>
              {UNITS.filter((u) => sectionRange(u).part === part).map((u) => (
                <li key={u.id}>
                  <a href={`#${u.id}`}>
                    <span className="ts">{sectionRange(u).start}</span>
                    <span>{u.short}{visited.includes(u.id) ? <span className="status-ok"> ✓</span> : null}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </div>
  );
}
