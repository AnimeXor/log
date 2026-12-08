import { useState } from 'react';
import type { Unit } from '../data/unitTypes';
import { useSettings } from '../lib/settings';

type Depth = 'plain' | 'simple' | 'technical';

export function LearningCard({ unit }: { unit: Unit }) {
  const { s } = useSettings();
  const c = unit.card;
  const [depth, setDepth] = useState<Depth | null>(null);
  const d: Depth = depth ?? (s.simple ? 'simple' : s.lens === 'mcat' ? 'technical' : 'plain');
  const depthText = d === 'simple' ? c.simple : d === 'technical' ? c.technical : c.plain;

  const happening = (
    <section className="blk" key="happening" aria-labelledby={`h-happen-${unit.id}`}>
      <h3 id={`h-happen-${unit.id}`}>What’s happening</h3>
      <div className="seg mini-tabs" role="tablist" aria-label="Explanation depth">
        {(['plain', 'simple', 'technical'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={d === k} onClick={() => setDepth(k)}>
            {k === 'plain' ? 'Plain' : k === 'simple' ? 'Like I’m six' : 'Technical'}
          </button>
        ))}
      </div>
      <p>{depthText}</p>
    </section>
  );
  const looking = (
    <section className="blk" key="looking"><h3>What we’re looking at</h3><p>{c.lookingAt}</p></section>
  );
  const why = <section className="blk" key="why"><h3>Why it happens</h3><p>{c.why}</p></section>;
  const changed = c.changed ? <section className="blk" key="changed"><h3>What changed</h3><p>{c.changed}</p></section> : null;
  const emphasized = c.emphasized.length ? (
    <section className="blk" key="emph"><h3>What the professor emphasized</h3><ul>{c.emphasized.map((x) => <li key={x}>{x}</li>)}</ul></section>
  ) : null;
  const takeaway = (
    <section className="blk takeaway" key="take"><h3>MCAT takeaway</h3><p>{c.takeaway}</p></section>
  );
  const dont = c.dontOverthink ? <section className="blk" key="dont"><h3>Don’t overthink this</h3><p>{c.dontOverthink}</p></section> : null;
  const mistake = (
    <div className="pair" key="mist">
      <div className="wrong"><h4>Common mistake</h4><p style={{ margin: 0 }}>{c.mistake}</p></div>
      <div className="right"><h4>Correct mental picture</h4><p style={{ margin: 0 }}>{c.correct}</p></div>
    </div>
  );
  const aids = (c.analogy || c.memory) ? (
    <section className="blk" key="aids">
      {c.analogy ? <><h3>Analogy</h3><p>{c.analogy}</p></> : null}
      {c.memory ? <><h3 style={{ marginTop: c.analogy ? 10 : 0 }}>Memory aid</h3><p>{c.memory}</p></> : null}
    </section>
  ) : null;
  const ctx = (
    <section className="blk" key="ctx">
      <h3>Before and after this stop</h3>
      <p className="small" style={{ marginBottom: 4 }}><b>You should already know:</b> {c.prereq.join('; ')}</p>
      <p className="small" style={{ margin: 0 }}><b>What’s next:</b> {c.next}</p>
    </section>
  );
  const learn = c.learnMore?.length ? (
    <details className="more" key="learn"><summary>Learn more</summary><div className="inner"><ul>{c.learnMore.map((x) => <li key={x}>{x}</li>)}</ul></div></details>
  ) : null;
  const beyond = c.beyond?.length ? (
    <details className="more" key="beyond"><summary>Beyond the MCAT <span className="chip beyond">optional</span></summary><div className="inner"><ul>{c.beyond.map((x) => <li key={x}>{x}</li>)}</ul></div></details>
  ) : null;

  const order = s.lens === 'mcat'
    ? [takeaway, mistake, dont, aids, happening, why, changed, looking, emphasized && <details className="more" key="emphd"><summary>What the professor emphasized</summary><div className="inner"><ul>{c.emphasized.map((x) => <li key={x}>{x}</li>)}</ul></div></details>, ctx, learn, beyond]
    : [looking, happening, why, changed, emphasized, takeaway, dont, mistake, aids, ctx, learn, beyond];
  return <div className="card">{order.filter(Boolean)}</div>;
}
