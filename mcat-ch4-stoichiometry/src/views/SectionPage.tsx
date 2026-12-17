import { useEffect } from 'react';
import { SECTIONS, TOTAL_SECONDS, ytAt } from '../data/sections';
import { Badge } from '../ui/Badge';
import { RichText } from '../ui/Chem';
import { Icon } from '../ui/Icon';
import { useStore, useWording, type MotionPref } from '../shell/store';
import { SCENES } from '../scenes/registry';
import { SceneBoundary, SceneFrame } from '../scenes/SceneFrame';
import { CorrectionsBlock, LearningCardView, LectureRecord, MnemonicBox, RecallBlock } from './sectionParts';

export function LensBar() {
  const { prefs, setPrefs } = useStore();
  return (
    <div className="lens-bar" role="group" aria-label="View options">
      <span className="label">Mode</span>
      <div className="seg" role="group" aria-label="Lecture or MCAT mode">
        <button type="button" aria-pressed={prefs.lens === 'lecture'} onClick={() => setPrefs({ lens: 'lecture' })}>
          Lecture
        </button>
        <button type="button" aria-pressed={prefs.lens === 'mcat'} onClick={() => setPrefs({ lens: 'mcat' })}>
          MCAT
        </button>
      </div>
      <label className="switch" title="Explain like I’m six: plain-language wording everywhere">
        <input type="checkbox" checked={prefs.simple} onChange={(e) => setPrefs({ simple: e.target.checked })} /> Explain like I’m six
      </label>
      <label className="field inline">
        <span className="label">Motion</span>
        <select value={prefs.motion} onChange={(e) => setPrefs({ motion: e.target.value as MotionPref })} aria-label="Animation motion">
          <option value="auto">Follow my device</option>
          <option value="full">Full motion</option>
          <option value="reduced">Reduced (step through)</option>
        </select>
      </label>
    </div>
  );
}

export function SectionPage({ id }: { id: string }) {
  const { prefs, markVisited } = useStore();
  const w = useWording();
  const idx = SECTIONS.findIndex((s) => s.id === id);
  const s = SECTIONS[idx];
  useEffect(() => {
    if (s) markVisited(s.id);
  }, [s, markVisited]);
  useEffect(() => {
    if (s) document.title = `Part ${s.seq}: ${s.short} · Ch. 4 Stoichiometry`;
  }, [s]);
  if (!s) return <p className="err">That part of the lecture doesn’t exist.</p>;
  const mcat = prefs.lens === 'mcat';
  const next = SECTIONS[idx + 1];
  const left = (s.t0 / TOTAL_SECONDS) * 100;
  const width = ((s.t1 - s.t0) / TOTAL_SECONDS) * 100;

  return (
    <article className="section" aria-labelledby="sec-title">
      <header className="sec-head">
        <div className="eyebrow">
          <span className="part">
            Part {s.seq} of {SECTIONS.length}
          </span>
          <span>
            {s.start} – {s.end}
          </span>
          {s.kind === 'aside' ? <Badge kind="low">Aside · no chemistry</Badge> : s.kind === 'strategy' ? <Badge kind="study">Study skills</Badge> : s.kind === 'mixed' ? <Badge kind="study">Joke + chemistry</Badge> : null}
          <a className="yt" href={ytAt(s.t0)} target="_blank" rel="noopener noreferrer">
            <Icon name="video" size={16} /> Watch this part ({s.start})
          </a>
        </div>
        <h1 id="sec-title">{s.title}</h1>
        <div className="minitl" role="img" aria-label={`This part runs from ${s.start} to ${s.end} of the 1:07:54 lecture`}>
          <span style={{ left: `${left}%`, width: `${Math.max(width, 0.8)}%` }} />
        </div>
        <p className="lede">
          <RichText text={w(s.summary.tech, s.summary.simple)} />
        </p>
      </header>

      <p className="transition-note">
        <Icon name="arrowRight" size={18} />
        <span>
          <strong>How we got here:</strong> <RichText text={s.transition} />
        </span>
      </p>

      <LensBar />

      {s.kind === 'aside' ? (
        <section className="card aside-card">
          <h2>
            What happens in this aside <Badge kind="low" />
          </h2>
          <p>{s.asideSummary}</p>
          <p className="small muted">{mcat ? 'Nothing here is tested on the MCAT; skip ahead whenever you like.' : 'Kept so the lecture order stays complete. No chemistry is taught in this part.'}</p>
          {s.review.relation.startsWith('Recap') ? (
            <p>
              <strong>Chemistry recap inside the aside:</strong> <RichText text={s.review.relation} />
            </p>
          ) : null}
        </section>
      ) : null}

      {s.scenes.map((sid, i) => {
        const def = SCENES[sid];
        return (
          <SceneBoundary key={sid} title="This diagram">
            <SceneFrame def={def} n={i + 1} of={s.scenes.length} />
          </SceneBoundary>
        );
      })}

      {s.card ? <LearningCardView section={s} card={s.card} /> : null}
      {s.corrections?.length ? <CorrectionsBlock items={s.corrections} /> : null}
      {s.mnemonic ? <MnemonicBox m={s.mnemonic} /> : null}
      {s.recall?.length ? <RecallBlock items={s.recall} /> : null}
      <LectureRecord section={s} open={!mcat && s.kind === 'aside'} />

      {next ? (
        <a className="next-up" href={`#${next.id.toLowerCase()}`}>
          <span className="small muted">Next in the lecture · Part {next.seq} · {next.start}</span>
          <strong>{next.title}</strong>
          <span className="small">
            <RichText text={next.transition} />
          </span>
        </a>
      ) : (
        <a className="next-up" href="#review">
          <span className="small muted">End of the lecture</span>
          <strong>Quick review of all 29 parts</strong>
        </a>
      )}
    </article>
  );
}
