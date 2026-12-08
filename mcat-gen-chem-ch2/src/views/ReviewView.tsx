import { UNITS, sectionRange } from '../data/units';
import { useSettings } from '../lib/settings';

const TRENDS: Array<[string, string, string, string, string]> = [
  ['Atomic radius', 'Decreases →', 'Increases ↓', 'Across: more protons, same core, so Zeff rises and pulls the valence shell in. Down: each period adds a shell.', 'Values depend on the radius definition (calculated, empirical, covalent); compare within one definition.'],
  ['First ionization energy', 'Increases →', 'Decreases ↓', 'Higher Zeff and a smaller atom hold the outer electron more tightly.', 'Dips: Be > B (2p above 2s) and N > O (paired-electron repulsion). Huge jump once the valence shell is empty.'],
  ['Electron affinity (energy released)', 'Generally increases →', 'Generally decreases ↓ (irregular)', 'A smaller atom with higher Zeff attracts an added electron more strongly.', 'Cl releases more than F. Group 2, group 15 (N) and noble gases are low or unfavorable. Watch the sign convention.'],
  ['Electronegativity (Pauling)', 'Increases →', 'Decreases ↓', 'Same Zeff and distance logic, applied to a shared bonding pair.', 'F is highest (3.98). Noble gases are usually left unassigned on the Pauling scale.'],
  ['Metallic character', 'Decreases →', 'Increases ↓', 'Low IE makes losing electrons (forming cations) easy.', 'Metalloids sit on the staircase; H is a nonmetal despite group 1.'],
  ['Ion size', 'Cation < neutral atom < anion', 'Isoelectronic series: more protons → smaller', 'Losing a whole shell shrinks cations; added electron repulsion swells anions.', 'Check the electron count first: Li⁺ (2 e⁻) is not in the neon-like series.'],
];

const TREND_HEAD = ['Property', 'Across a period', 'Down a group', 'Why', 'Exceptions and traps'];

export function ReviewView() {
  const { s } = useSettings();
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <h1>Quick review</h1>
      <p className="alt-banner"><span><b>Alternative view.</b> The trend summary is organized by topic. The stop summaries below keep the lecture order.</span></p>
      <section aria-labelledby="trend-h">
        <h2 id="trend-h" style={{ marginBottom: 8 }}>Periodic trends on one page</h2>
        <div className="scroll">
          <table className="data stack">
            <thead><tr>{TREND_HEAD.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{TRENDS.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} data-l={i ? TREND_HEAD[i] : undefined} className={i === 0 ? 'st-head' : undefined} style={i === 0 ? { fontWeight: 700 } : undefined}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <p className="muted small" style={{ marginTop: 6 }}>One cause runs the first four rows: effective nuclear charge (Zeff) across a period and the number of shells down a group.</p>
      </section>
      <section aria-labelledby="stops-h">
        <h2 id="stops-h" style={{ marginBottom: 8 }}>Every stop in one sentence{s.lens === 'mcat' ? ', plus the trap' : ''}</h2>
        <div className="review-grid">
          {UNITS.map((u, i) => (
            <article className="review-card" key={u.id}>
              <div className="muted small tabnum">Stop {i + 1} · Part {sectionRange(u).part} · {sectionRange(u).start}</div>
              <h3><a href={`#${u.id}`}>{u.short}</a></h3>
              <p style={{ margin: 0, fontWeight: 600 }}>{u.card.takeaway}</p>
              <p className="small" style={{ margin: 0 }}><span className="status-warn">Trap:</span> {u.card.mistake}</p>
              <p className="small" style={{ margin: 0 }}><span className="status-ok">Instead:</span> {u.card.correct}</p>
              {u.card.memory ? <p className="small muted" style={{ margin: 0 }}>Memory aid: {u.card.memory}</p> : null}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
