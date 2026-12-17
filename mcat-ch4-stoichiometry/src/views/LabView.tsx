import { useEffect } from 'react';
import { SECTIONS } from '../data/sections';
import { SCENES } from '../scenes/registry';
import { SceneBoundary } from '../scenes/SceneFrame';
import { Badge } from '../ui/Badge';

/** Every interactive “try it” tool from the lesson pages, in lecture order, on one page. */
const TOOLS = SECTIONS.flatMap((s) =>
  s.scenes
    .map((sid) => SCENES[sid])
    .filter((d) => d.Extra)
    .map((d) => ({ section: s, def: d })),
);

export default function LabView() {
  useEffect(() => {
    document.title = 'Lab · Ch. 4 Stoichiometry';
  }, []);
  return (
    <div className="lab">
      <h1>Lab: every interactive tool</h1>
      <p className="lede">
        The balancing lab plus all {TOOLS.length - 1} other “what if” tools from the lesson pages, in lecture order. Each one checks your inputs with the same chemistry code the animations use.
      </p>
      {TOOLS.map(({ section, def }) => {
        const Extra = def.Extra!;
        const open = def.id === 'balance-lab';
        return (
          <details key={def.id} className="card disclose lab-tool" open={open}>
            <summary>
              <span className="sum-text">
                <span className="small muted">Part {section.seq} · </span>
                <strong>{def.title}</strong> {def.source === 'app' ? <Badge kind="app">Added by this app</Badge> : null}
              </span>
            </summary>
            <p className="small">
              From <a href={`#${section.id.toLowerCase()}`}>Part {section.seq}: {section.title}</a>
            </p>
            <SceneBoundary title="This tool">
              <Extra />
            </SceneBoundary>
          </details>
        );
      })}
    </div>
  );
}
