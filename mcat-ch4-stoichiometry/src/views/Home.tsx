import { useEffect } from 'react';
import { SECTIONS, VIDEO_LENGTH, VIDEO_URL } from '../data/sections';
import { useStore } from '../shell/store';
import { lastSection, TOOL_LINKS } from '../shell/Layout';
import { Icon } from '../ui/Icon';
import { Badge } from '../ui/Badge';
import { HeroArt } from './HeroArt';

const MODES = [
  { href: '#s01', label: 'Lecture mode', desc: 'All 29 parts in the exact lecture order, with animations, learning cards, corrections and the timestamped lecture record.', lens: 'lecture' as const },
  { href: '#s01', label: 'MCAT mode', desc: 'Same order, trimmed to what is tested: takeaways first, asides collapsed, common traps highlighted.', lens: 'mcat' as const },
  { href: '#story', label: 'Story mode', desc: 'Watch every animation back-to-back as one continuous story of the chapter.' },
  { href: '#review', label: 'Quick review', desc: 'One page: the key relationship, consequence and fact from every part, in order.' },
  { href: '#recall', label: 'Active recall', desc: 'Predict, reveal, and rate yourself on every recall prompt in the chapter.' },
  { href: '#quiz', label: 'Quiz', desc: 'MCAT-style questions with worked explanations and links back to the lesson.' },
];

export function Home() {
  const { progress, setPrefs } = useStore();
  const visitedCount = SECTIONS.filter((s) => progress.visited[s.id]).length;
  const resume = lastSection(progress.visited);
  useEffect(() => {
    document.title = 'MCAT Gen Chem Ch. 4 · Compounds & Stoichiometry';
  }, []);
  return (
    <div className="home">
      <section className="hero">
        <div>
          <p className="eyebrow">
            <Badge kind="mcat">MCAT General Chemistry</Badge> <span>Chapter 4 · lecture by Yusuf A. Hasan · {VIDEO_LENGTH}</span>
          </p>
          <h1>Compounds &amp; Stoichiometry</h1>
          <p className="lede">
            Count atoms, convert between particles, moles and grams without a calculator, read formulas at two scales, classify and balance reactions, and name the polyatomic ions. Every animation follows the lecture, in the order it was taught.
          </p>
          <div className="row">
            <a className="btn primary" href="#s01" onClick={() => setPrefs({ lens: 'lecture' })}>
              <Icon name="play" size={18} /> Start at Part 1
            </a>
            {visitedCount > 0 ? (
              <a className="btn" href={`#${resume.toLowerCase()}`}>
                Continue: Part {parseInt(resume.slice(1), 10)}
              </a>
            ) : null}
            <a className="btn ghost" href={VIDEO_URL} target="_blank" rel="noopener noreferrer">
              <Icon name="video" size={18} /> Lecture video
            </a>
          </div>
          {visitedCount > 0 ? (
            <div className="progressbar" role="img" aria-label={`${visitedCount} of 29 parts opened`}>
              <span style={{ width: `${(visitedCount / SECTIONS.length) * 100}%` }} />
            </div>
          ) : null}
        </div>
        <HeroArt />
      </section>

      <section aria-labelledby="modes-h">
        <h2 id="modes-h">Choose how to study</h2>
        <ul className="mode-grid">
          {MODES.map((m) => (
            <li key={m.label}>
              <a href={m.href} onClick={m.lens ? () => setPrefs({ lens: m.lens }) : undefined}>
                <strong>{m.label}</strong>
                <span>{m.desc}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="small muted">Explain like I’m six, Show me again, labels, arrows and playback speed are on every lesson page.</p>
      </section>

      <section aria-labelledby="path-h">
        <h2 id="path-h">The lecture, part by part</h2>
        <ol className="pathway">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id.toLowerCase()}`}>
                <span className="n">{s.seq}</span>
                <span>
                  <span className="t">{s.short}</span>
                  <br />
                  <span className="s">
                    {s.start} – {s.end}
                    {s.kind === 'aside' ? ' · aside' : s.kind === 'strategy' ? ' · study skills' : ''}
                    {progress.visited[s.id] ? ' · opened ✓' : ''}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="tools-h">
        <h2 id="tools-h">Tools &amp; reference</h2>
        <ul className="mode-grid">
          {TOOL_LINKS.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`}>
                <strong>{t.label}</strong>
                <span>{t.desc}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
