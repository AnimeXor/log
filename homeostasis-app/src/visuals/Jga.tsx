import { useState } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { spline, morph, ease, progress, lerp, type Pt } from '../lib/geometry';
import { C } from '../lib/palette';

// Same number of control points in both shapes so the morph preserves object identity.
const STRAIGHT: Pt[] = [
  [120, 160], [170, 160], [220, 160], [270, 160], [320, 170], [350, 230], [352, 330], [356, 420], [380, 450], [404, 420], [408, 330], [410, 230], [440, 170], [500, 160], [560, 160], [620, 160], [680, 160], [720, 200], [722, 320], [724, 440],
];
const FOLDED: Pt[] = [
  [120, 160], [104, 200], [150, 222], [196, 196], [240, 230], [286, 250], [300, 330], [304, 420], [328, 450], [352, 420], [350, 330], [346, 240], [300, 170], [128, 116], [180, 84], [240, 70], [300, 92], [356, 110], [400, 220], [404, 440],
];

const STEPS: TimelineStep[] = [
  { at: 0, label: 'The teaching sketch', caption: 'Most diagrams straighten the nephron: glomerulus at one end, DCT far away at the other. That hides an important spatial fact.' },
  { at: 3, label: 'Fold it back', caption: 'In the real kidney the tubule folds back: the end of the thick ascending limb / start of the DCT passes right between its OWN glomerulus’s afferent and efferent arterioles.' },
  { at: 8, label: 'The JG apparatus', caption: 'That contact point is the juxtaglomerular apparatus: macula densa cells in the tubule wall + renin-secreting granular (JG) cells in the afferent arteriole wall. This is where low pressure/low NaCl is sensed and renin is released.' },
];

const ITEMS: DiagramItem[] = [
  { id: 'glom', name: 'Glomerulus', essential: true, what: 'The nephron’s own capillary tuft.' },
  { id: 'tubule', name: 'Tubule (PCT → loop → DCT)', essential: true, what: 'The same tubule in both views; only its shape changes.' },
  { id: 'md', name: 'Macula densa', essential: true, what: 'Specialized tubule cells where the thick ascending limb meets the DCT.', does: 'Sense NaCl delivery; low NaCl → signal JG cells to release renin.' },
  { id: 'jg', name: 'Juxtaglomerular (granular) cells', essential: true, what: 'Renin-secreting cells in the afferent arteriole wall.', does: 'Act as baroreceptors: less stretch (low pressure) → more renin.' },
  { id: 'aff', name: 'Afferent arteriole', what: 'Brings blood in.' },
  { id: 'eff', name: 'Efferent arteriole', what: 'Takes blood out.' },
];

const AMP = [
  { label: 'Renin', n: 1, color: C.renin },
  { label: 'Angiotensin I', n: 10, color: C.ang1 },
  { label: 'Angiotensin II', n: 10, color: C.ang2 },
  { label: 'Aldosterone signals', n: 40, color: C.aldo },
];

export function Jga() {
  const tl = useTimeline({ duration: 12, steps: STEPS });
  const [manual, setManual] = useState<number | null>(null);
  const k = manual ?? ease(progress(tl.time, 3, 7.5));
  const pts = morph(STRAIGHT, FOLDED, k);
  const path = spline(pts);
  const g = pts[0]!;
  const contact = pts[13]!;
  const jga = progress(tl.time, 8, 9) * (manual == null ? 1 : k);
  const [amp, setAmp] = useState(0);
  return (
    <>
      <DiagramShell
        title="Where is low pressure sensed? The nephron folds back on itself"
        viewing="Schematic nephron, morphing between a straightened teaching sketch and its real folded layout. Same tubule, same glomerulus — only the shape changes (watch the highlighted points keep their identity)."
        items={ITEMS}
        timeline={tl}
        viewBoxWidth={820}
        controls={
          <div className="slider" style={{ maxWidth: 520 }}>
            <div className="slider__top">
              <label htmlFor="jga-morph">Straight teaching sketch ↔ real folded anatomy</label>
              <output>{Math.round(k * 100)}%</output>
            </div>
            <input id="jga-morph" type="range" min={0} max={100} value={Math.round(k * 100)} onChange={(e) => { tl.pause(); setManual(+e.target.value / 100); }} />
            {manual != null ? <button type="button" className="btn btn--sm btn--ghost" onClick={() => setManual(null)}>Follow the animation again</button> : null}
          </div>
        }
      >
        <svg viewBox="0 0 820 480" className="svg" role="img" aria-label="Nephron morphing from straight sketch to folded anatomy, showing the juxtaglomerular apparatus">
          <Hot id="aff" label="Afferent arteriole">
            <path d={`M${g[0] - 70} ${g[1] - 110} C${g[0] - 40} ${g[1] - 70} ${g[0] - 10} ${g[1] - 50} ${g[0] - 4} ${g[1] - 24}`} stroke={C.artery} strokeWidth={14} fill="none" strokeLinecap="round" />
          </Hot>
          <Hot id="eff" label="Efferent arteriole">
            <path d={`M${g[0] + 6} ${g[1] - 24} C${g[0] + 20} ${g[1] - 60} ${g[0] + 60} ${g[1] - 80} ${g[0] + 110} ${g[1] - 110}`} stroke={C.arteryDeep} strokeWidth={10} fill="none" strokeLinecap="round" />
          </Hot>
          <Hot id="jg" label="JG cells">
            <circle cx={g[0] - 18} cy={g[1] - 52} r={9} fill="#f6d36a" stroke="#a37a12" strokeWidth={2} />
            <circle cx={g[0] - 30} cy={g[1] - 66} r={8} fill="#f6d36a" stroke="#a37a12" strokeWidth={2} />
          </Hot>
          <Hot id="tubule" label="Tubule">
            <path d={path.d} stroke="#a88b4a" strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={path.d} stroke={C.filtrate} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Hot>
          <Hot id="glom" label="Glomerulus">
            <circle cx={g[0]} cy={g[1]} r={34} fill="#fdf3d6" stroke="#a88b4a" strokeWidth={5} />
            <path d={`M${g[0] - 20} ${g[1] - 4} q8 -20 22 -4 q14 16 22 -6 q2 22 -18 26 q-22 6 -26 -16z`} fill="#f3b7bf" stroke="#86223f" strokeWidth={3} />
          </Hot>
          <Hot id="md" label="Macula densa">
            <circle cx={contact[0]} cy={contact[1]} r={12} fill="#2f6fe0" opacity={0.25 + 0.6 * k} />
            <circle cx={contact[0]} cy={contact[1]} r={12} fill="none" stroke="#2f6fe0" strokeWidth={2.5} />
          </Hot>
          {jga > 0 ? (
            <g opacity={jga}>
              <ellipse cx={(contact[0] + g[0] - 24) / 2} cy={(contact[1] + g[1] - 58) / 2} rx={70} ry={46} fill="none" stroke="#2f6fe0" strokeWidth={3} strokeDasharray="6 4" />
              <text x={(contact[0] + g[0]) / 2 + 60} y={(contact[1] + g[1]) / 2 - 70} fontSize={14} fontWeight={700} fill="#2f6fe0">juxtaglomerular apparatus</text>
            </g>
          ) : null}
          {/* identity markers along the tubule */}
          {[5, 9, 13, 18].map((i) => (
            <circle key={i} cx={pts[i]![0]} cy={pts[i]![1]} r={4} fill="#5a3d10" />
          ))}
          <Lbl id="glom" x={g[0] - 40} y={g[1] + 56} text="Glomerulus" anchor="end" />
          <Lbl id="md" x={contact[0] + 18} y={contact[1] + 30} text="Macula densa (DCT)" anchor="start" />
          <Lbl id="jg" x={g[0] - 50} y={g[1] - 100} text="JG cells (renin)" anchor="end" />
          <Lbl id="tubule" x={lerp(700, 420, k)} y={lerp(470, 470, k)} text="…to collecting duct" anchor="middle" size={12} />
        </svg>
      </DiagramShell>

      <section className="block" aria-label="Amplification">
        <div className="block__kicker">Why so many steps? Amplification</div>
        <p style={{ marginBottom: 8 }}>Each enzyme molecule processes many substrate molecules, so the signal grows at every catalytic step. Counts below are <b>illustrative only</b> (Yusuf’s example style), not real physiological ratios.</p>
        <input type="range" min={0} max={3} value={amp} onChange={(e) => setAmp(+e.target.value)} aria-label="Cascade step" style={{ maxWidth: 420 }} />
        <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
          {AMP.slice(0, amp + 1).map((a, i) => (
            <div key={a.label} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ width: 150, fontWeight: 600 }}>{a.label}</span>
              <span aria-label={`${AMP.slice(0, i + 1).reduce((m, x) => m * x.n, 1)} molecules`}>
                {Array.from({ length: Math.min(AMP.slice(0, i + 1).reduce((m, x) => m * x.n, 1), 60) }, (_, j) => (
                  <span key={j} style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: a.color, margin: 1 }} />
                ))}
                {AMP.slice(0, i + 1).reduce((m, x) => m * x.n, 1) > 60 ? <span className="muted"> … ×{AMP.slice(0, i + 1).reduce((m, x) => m * x.n, 1)}</span> : null}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="block" aria-label="HUNK mnemonic">
        <div className="block__kicker">Memory aid from the lecture (a mnemonic, not a mechanism)</div>
        <h2>HUNK</h2>
        <div className="card-grid">
          {[
            ['H⁺', 'Secreted (PCT via Na⁺/H⁺ exchange; intercalated cells in the collecting duct).'],
            ['U — Urea', 'Filtered; partly reabsorbed and recycled in the medulla; the main form of nitrogen excreted.'],
            ['N — NH₃ / NH₄⁺', 'Produced by tubular cells and secreted/trapped as NH₄⁺ (acid excretion).'],
            ['K⁺', 'Mostly reabsorbed in the PCT/loop; secreted by principal cells under aldosterone.'],
          ].map(([a, b]) => (
            <div key={a} className="card-cell">
              <h3>{a}</h3>
              <p style={{ margin: 0 }}>{b}</p>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: '0.86rem', marginTop: 8 }}>Added detail per letter is standard physiology for orientation; the lecture gave the list only. The four are not handled identically or exclusively by secretion.</p>
      </section>
    </>
  );
}
