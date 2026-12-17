import { useEffect } from 'react';
import { COVERAGE, NOTES, TOTALS, type CoverageStatus } from '../data/coverage';
import { SECTIONS, VIDEO_LENGTH } from '../data/sections';
import { Badge } from '../ui/Badge';

const STATUS_CLASS: Record<CoverageStatus, string> = { COVERED: 'ok', PARTIAL: 'warn', UNRESOLVED: 'bad', EXCLUDED: 'muted' };

export default function CoverageView() {
  useEffect(() => {
    document.title = 'Coverage report · Ch. 4 Stoichiometry';
  }, []);
  return (
    <div className="coverage">
      <h1>Lecture coverage report</h1>
      <p className="lede">
        Every one of the {TOTALS.parts} parts of the {VIDEO_LENGTH} lecture is in the app, in the original order. The numbers below are counted from the content the app actually shows, not typed in by hand.
      </p>

      <div className="grid3 cov-stats">
        <div className="panel">
          <p className="result num">
            {TOTALS.covered} / {TOTALS.parts}
          </p>
          <p className="small">parts fully covered; {TOTALS.partial} have a detail the lecture itself leaves unclear (listed below)</p>
        </div>
        <div className="panel">
          <p className="result num">{TOTALS.scenes}</p>
          <p className="small">animated diagrams · {TOTALS.corrections} corrections · {TOTALS.recall} recall prompts · {TOTALS.quiz} quiz questions · {TOTALS.ions} ions</p>
        </div>
        <div className="panel">
          <p className="result num">{TOTALS.cues}</p>
          <p className="small">timestamped lecture cues in the record, {TOTALS.gaps} of them caption gaps with no verifiable speech</p>
        </div>
      </div>

      <h2>Coverage map, in lecture order</h2>
      <div className="scroll" tabIndex={0} role="region" aria-label="Coverage map table (scrolls sideways on small screens)">
        <table className="ion-table cov-table">
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Time</th>
              <th scope="col">Topic</th>
              <th scope="col">Diagrams</th>
              <th scope="col">Card</th>
              <th scope="col">Corrections</th>
              <th scope="col">Recall</th>
              <th scope="col">Quiz</th>
              <th scope="col">Cues (gaps)</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {COVERAGE.map((r) => (
              <tr key={r.id}>
                <td className="num">
                  <a href={`#${r.id.toLowerCase()}`}>{r.seq}</a>
                </td>
                <td className="num small">
                  {r.start}–{r.end}
                </td>
                <td>
                  {r.title}
                  {r.kind === 'aside' ? <span className="small muted"> · aside</span> : r.kind === 'strategy' ? <span className="small muted"> · study skills</span> : null}
                </td>
                <td className="num">{r.scenes || '—'}</td>
                <td>{r.card ? '✓' : r.kind === 'aside' ? 'summary' : '—'}</td>
                <td className="num">{r.corrections || '—'}</td>
                <td className="num">{r.recall || '—'}</td>
                <td className="num">{r.quiz || '—'}</td>
                <td className="num">
                  {r.cues} ({r.gaps})
                </td>
                <td>
                  <span className={`status ${STATUS_CLASS[r.status]}`}>{r.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Unresolved, partial and excluded items</h2>
      <ul className="cov-notes">
        {NOTES.map((n, i) => {
          const s = SECTIONS.find((x) => x.id === n.section)!;
          return (
            <li key={i} className="panel">
              <p>
                <span className={`status ${STATUS_CLASS[n.status]}`}>{n.status}</span> <a href={`#${s.id.toLowerCase()}`}>Part {s.seq}</a> · {n.what}
              </p>
              <p className="small">
                <strong>How the app handles it:</strong> {n.handling}
              </p>
            </li>
          );
        })}
      </ul>

      <h2>How this audit was done</h2>
      <ul>
        <li>The 29 parts, titles and timestamps follow the supplied study guide; the array order is the lecture order and a unit test checks it (sequence numbers and start times strictly increase).</li>
        <li>Every caption cue in the study guide’s lecture record is attached to exactly one part and shown in that part’s “Lecture record”, with corrections and caption gaps marked.</li>
        <li>
          Each correction uses the format <em>What my instructor said / Scientific clarification / What I should know for the MCAT</em>. <Badge kind="correction" />
        </li>
        <li>Facts and examples added by this app (not in the lecture) carry an “added by this app” label wherever they appear; see Sources &amp; accuracy.</li>
        <li>Board drawings that were only pointed at cannot be recovered from captions; where a diagram had to be reconstructed, it says so.</li>
      </ul>
    </div>
  );
}
