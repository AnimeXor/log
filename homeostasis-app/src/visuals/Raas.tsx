import { useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, ArrowDefs, useDiagram, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { spline, progress, lerp, ease, clamp } from '../lib/geometry';
import { C } from '../lib/palette';
import { Segmented } from '../components/ui';

type Drug = 'none' | 'acei' | 'arb';

const STEPS: TimelineStep[] = [
  { at: 0, label: 'Low perfusion pressure', caption: 'Blood pressure reaching the kidney falls (e.g., blood loss, dehydration). The afferent arteriole stretches less.' },
  { at: 4, label: 'JG cells release renin', caption: 'Juxtaglomerular (granular) cells in the afferent-arteriole wall — “next to the glomerulus” — secrete RENIN, an ENZYME, into the blood.' },
  { at: 8, label: 'Renin cuts angiotensinogen', caption: 'Angiotensinogen, a large protein made by the LIVER, circulates in plasma. Renin snips off its first 10 amino acids → ANGIOTENSIN I (largely inactive).' },
  { at: 13, label: 'ACE in the lungs', caption: 'Angiotensin-converting enzyme (ACE) on vessel lining — abundant in the LUNGS — removes 2 more amino acids → ANGIOTENSIN II (8 aa), the ACTIVE hormone.' },
  { at: 18, label: 'Vasoconstriction', caption: 'Angiotensin II binds AT₁ receptors on arteriolar smooth muscle → vessels narrow (smaller radius) → resistance ↑ → pressure ↑.' },
  { at: 22, label: 'Aldosterone release', caption: 'Angiotensin II also stimulates the ADRENAL CORTEX (zona glomerulosa) — the “salt” layer of salt/sugar/sex — to release ALDOSTERONE.' },
  { at: 26, label: 'Aldosterone acts distally', caption: 'Aldosterone reaches the distal nephron (late DCT/collecting duct): ↑ Na⁺ reabsorption (water follows) and ↑ K⁺ secretion → volume ↑ → pressure ↑. Restored pressure then reduces renin (negative feedback).' },
];
const SIMPLE = [
  'Pressure at the kidney drops.',
  'Kidney cells near the filter release scissors (renin).',
  'The scissors snip a liver protein into Ang I.',
  'The lungs snip it again into Ang II — the active one.',
  'Ang II squeezes blood vessels.',
  'Ang II tells the adrenal gland to send aldosterone.',
  'Aldosterone makes the kidney keep salt (and water), so blood pressure rises.',
];

const ITEMS: DiagramItem[] = [
  { id: 'jg', name: 'Juxtaglomerular (granular) cells', essential: true, what: 'Modified smooth-muscle cells in the afferent arteriole wall, next to the glomerulus.', does: 'Secrete renin when renal perfusion pressure falls (also with low NaCl at the macula densa and β₁ sympathetic input).', mcat: 'JG = “next to the glomerulus.” Renin source.' },
  { id: 'liver', name: 'Liver', essential: true, what: 'Makes and secretes angiotensinogen into plasma continuously.' },
  { id: 'agt', name: 'Angiotensinogen', essential: true, what: 'Large circulating protein (≈450 aa) — the substrate.', affects: 'Renin cleaves off its N-terminal decapeptide = angiotensin I.', mcat: 'NOT a zymogen (zymogen = inactive ENZYME precursor) — correction A12.' },
  { id: 'renin', name: 'Renin', essential: true, what: 'Protease ENZYME secreted by JG cells.', does: 'Cleaves angiotensinogen → angiotensin I. Rate-limiting step of RAAS.' },
  { id: 'ang1', name: 'Angiotensin I (10 aa)', what: 'Decapeptide; largely inactive precursor.', affects: 'Converted by ACE to angiotensin II.' },
  { id: 'ace', name: 'Angiotensin-converting enzyme (ACE)', essential: true, what: 'Enzyme on vascular endothelium, abundant in the lungs.', does: 'Removes 2 amino acids from Ang I → Ang II. Also breaks down bradykinin.', mcat: 'ACE inhibitors (-pril) block it → ↓ Ang II, ↑ bradykinin (dry cough).' },
  { id: 'ang2', name: 'Angiotensin II (8 aa)', essential: true, what: 'Active octapeptide hormone.', does: 'AT₁ receptors: vasoconstriction (↑ SVR), aldosterone release, ADH release & thirst, ↑ PCT Na⁺ reabsorption.', mcat: 'Core effects: vasoconstriction + aldosterone (A13).' },
  { id: 'arteriole', name: 'Systemic arteriole (AT₁ receptors)', essential: true, what: 'Resistance vessel with smooth muscle.', does: 'Constricts with Ang II → ↑ resistance → ↑ MAP.' },
  { id: 'adrenal', name: 'Adrenal cortex (zona glomerulosa)', essential: true, what: 'Outer layer of the adrenal cortex.', does: 'Releases aldosterone (a steroid mineralocorticoid) in response to Ang II (and high K⁺).' },
  { id: 'aldo', name: 'Aldosterone', essential: true, what: 'Steroid hormone (mineralocorticoid).', does: 'Late DCT/collecting duct: ↑ Na⁺ reabsorption, ↑ K⁺ (and H⁺) secretion → volume ↑.' },
  { id: 'distal', name: 'Distal nephron (principal cells)', what: 'Late DCT, connecting tubule and collecting duct of the same kidneys.' },
  { id: 'lung', name: 'Lungs (pulmonary capillary bed)', what: 'All cardiac output passes through the lungs, so lung endothelial ACE converts most Ang I in a single pass.' },
];

// Blood "conveyor": liver/kidney → lungs → systemic targets (schematic circulation)
const BAND = spline([[60, 300], [240, 300], [420, 300], [600, 300], [760, 300], [880, 300]]);

function Beads({ x, y, n, color, tail, blocked }: { x: number; y: number; n: number; color: string; tail?: boolean; blocked?: boolean }) {
  const out: ReactElement[] = [];
  for (let i = 0; i < n; i++) out.push(<circle key={i} cx={x - i * 9} cy={y + Math.sin(i * 1.3) * 2} r={4.6} fill={color} stroke="#fff" strokeWidth={1} />);
  return (
    <g>
      {out}
      {tail ? <path d={`M${x - n * 9} ${y} q-12 -14 -26 0 q-12 14 -26 0`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" opacity={0.7} /> : null}
      {blocked ? <text x={x + 10} y={y - 8} fontSize={16} fontWeight={800} fill="#b23a3a">✕</text> : null}
    </g>
  );
}

function Scene({ t, drug, pressureLow }: { t: number; drug: Drug; pressureLow: boolean }) {
  const d = useDiagram();
  const stepT = (a: number, b: number) => ease(progress(t, a, b));
  // positions
  const agtPos = BAND.at(lerp(0.1, 0.28, stepT(8, 10)));
  const ang1Pos = BAND.at(lerp(0.28, 0.55, stepT(10.5, 13.5)));
  const aceBlocked = drug === 'acei';
  const ang2Pos = BAND.at(lerp(0.55, 0.78, stepT(14.5, 17.5)));
  const arbBlocked = drug === 'arb';
  const constrict = arbBlocked || aceBlocked ? 0 : stepT(18, 20);
  const aldoOut = arbBlocked || aceBlocked ? 0 : stepT(22, 24);
  const aldoTravel = arbBlocked || aceBlocked ? 0 : stepT(26, 29);
  const reninOut = pressureLow ? stepT(4, 6.5) : 0;
  const cut = progress(t, 9.6, 10.4);
  const ace = progress(t, 14, 14.6);
  const pressure = pressureLow ? lerp(60, aceBlocked || arbBlocked ? 62 : 90, stepT(18, 30)) : 93;
  const bradykinin = aceBlocked ? stepT(13, 18) : 0;

  return (
    <svg viewBox="0 0 900 560" className="svg" role="img" aria-label="Renin-angiotensin-aldosterone system across liver, kidney, lungs, arterioles and adrenal cortex">
      <ArrowDefs colors={{ r: C.renin, a: C.aldo, g: '#666' }} />
      {/* circulation band */}
      <path d={BAND.d} stroke="#f2c3c9" strokeWidth={44} fill="none" strokeLinecap="round" />
      <path d={BAND.d} stroke="#f8dade" strokeWidth={30} fill="none" strokeLinecap="round" />
      <text x={70} y={336} fontSize={12} className="svg-muted">plasma (circulating blood) →</text>

      {/* Liver */}
      <Hot id="liver" label="Liver">
        <path d="M60 120 Q90 60 210 70 Q280 80 270 120 Q250 170 160 180 Q70 180 60 120Z" fill="#a8523f" stroke="#6e2c1f" strokeWidth={2} />
        <path d="M160 180 L180 278" stroke="#6e2c1f" strokeWidth={2} strokeDasharray="4 4" />
      </Hot>
      {/* Kidney with JG cells */}
      <Hot id="jg" label="JG cells">
        <path d="M70 440 Q60 380 120 372 Q170 370 168 410 Q150 430 168 460 Q172 510 120 512 Q66 508 70 440Z" fill="#c86a5a" stroke="#7a332d" strokeWidth={2} />
        <circle cx={142} cy={420} r={14} fill="#f6d36a" stroke="#a37a12" strokeWidth={2} />
        {Array.from({ length: Math.round(reninOut * 5) }, (_, i) => (
          <g key={i} transform={`translate(${150 + i * 26} ${lerp(410, 296 + (i % 2) * 14, reninOut)})`}>
            <path d="M-6 -4 L6 4 M-6 4 L6 -4" stroke={C.renin} strokeWidth={3} strokeLinecap="round" />
          </g>
        ))}
      </Hot>
      <text x={120} y={540} fontSize={12} textAnchor="middle" className="svg-muted">kidney (afferent arteriole)</text>
      {/* pressure gauge at kidney */}
      <g transform="translate(250 440)">
        <circle r={34} fill="#fff" stroke="#999" strokeWidth={2} />
        <line x1={0} y1={0} x2={28 * Math.cos(Math.PI * (1 - pressure / 120))} y2={-28 * Math.sin(Math.PI * (1 - pressure / 120))} stroke={pressure < 75 ? '#b23a3a' : '#2c7a4b'} strokeWidth={4} strokeLinecap="round" />
        <text y={52} fontSize={12} textAnchor="middle">MAP ≈ {Math.round(pressure)}</text>
      </g>

      {/* Lungs with ACE */}
      <Hot id="lung" label="Lungs">
        <path d="M470 110 Q440 160 452 230 Q470 268 510 250 Q530 200 520 120 Q506 92 470 110Z" fill="#f0a9b0" stroke="#a75762" strokeWidth={2} />
        <path d="M600 110 Q630 160 618 230 Q600 268 560 250 Q540 200 550 120 Q564 92 600 110Z" fill="#f0a9b0" stroke="#a75762" strokeWidth={2} />
        <path d="M535 60 L535 120 M535 120 L505 150 M535 120 L565 150" stroke="#a75762" strokeWidth={6} fill="none" strokeLinecap="round" />
      </Hot>
      <Hot id="ace" label="ACE">
        {[470, 500, 530, 560, 590].map((x) => (
          <g key={x}>
            <path d={`M${x} 278 l0 -10 l-5 -6 M${x} 268 l5 -6`} stroke={C.ace} strokeWidth={3} fill="none" opacity={aceBlocked ? 0.35 : 1} />
            {aceBlocked ? <circle cx={x} cy={262} r={5} fill="#555" /> : null}
          </g>
        ))}
        <text x={530} y={292} fontSize={11} textAnchor="middle" fill={C.ace} fontWeight={700}>ACE on endothelium</text>
      </Hot>
      {/* Arteriole */}
      <Hot id="arteriole" label="Systemic arteriole">
        <rect x={660} y={410 + constrict * 14} width={160} height={70 - constrict * 28} rx={30} fill="#f8dade" stroke={C.smooth} strokeWidth={10 + constrict * 8} />
        {[680, 720, 760, 800].map((x) => (
          <g key={x}>
            <rect x={x - 4} y={404 + constrict * 14} width={8} height={6} fill={C.ang2} opacity={arbBlocked ? 0.3 : 1} />
            {arbBlocked ? <rect x={x - 5} y={398 + constrict * 14} width={10} height={6} fill="#333" /> : null}
          </g>
        ))}
        <path d="M740 300 L740 400" stroke={C.ang2} strokeWidth={2} strokeDasharray="4 4" />
      </Hot>
      <text x={740} y={510} fontSize={12} textAnchor="middle">{constrict > 0.5 ? 'radius ↓ → resistance ↑' : 'arteriole'}</text>
      {/* Adrenal */}
      <Hot id="adrenal" label="Adrenal cortex">
        <path d="M720 150 Q760 70 820 110 Q850 150 800 170 Q750 182 720 150Z" fill="#e3b35c" stroke="#a97a2a" strokeWidth={2} />
        <path d="M748 146 Q770 108 806 126 Q816 146 792 154 Q764 160 748 146Z" fill="#c98a3a" opacity={0.7} />
        <path d="M640 200 Q700 160 720 160" stroke="#a97a2a" strokeWidth={2} strokeDasharray="4 4" fill="none" />
      </Hot>
      <text x={790} y={196} fontSize={11} textAnchor="middle" className="svg-muted">adrenal gland (on the kidney)</text>
      {/* aldosterone */}
      <Hot id="aldo" label="Aldosterone">
        {Array.from({ length: 5 }, (_, i) => {
          const x0 = 790 + (i - 2) * 10;
          const y0 = lerp(160, 210, aldoOut) + i * 3;
          const x = lerp(x0, 850 - i * 8, aldoTravel);
          const y = lerp(y0, 420 + i * 6, aldoTravel);
          return aldoOut > 0 ? <polygon key={i} points={[0, 1, 2, 3, 4, 5].map((k) => `${x + 6 * Math.cos((k * Math.PI) / 3)},${y + 6 * Math.sin((k * Math.PI) / 3)}`).join(' ')} fill={C.aldo} stroke="#fff" /> : null;
        })}
      </Hot>
      <Hot id="distal" label="Distal nephron">
        <rect x={830} y={430} width={50} height={90} rx={14} fill="#f1d58c" stroke="#a88b4a" strokeWidth={3} />
        {aldoTravel > 0.9 ? (
          <>
            <path d="M846 470 h-24" stroke={C.na} strokeWidth={3} markerEnd="url(#ah-g)" />
            <text x={790} y={474} fontSize={11} fill={C.na} fontWeight={700}>Na⁺ (water)</text>
          </>
        ) : null}
      </Hot>
      <text x={855} y={540} fontSize={11} textAnchor="middle" className="svg-muted">distal nephron</text>

      {/* angiotensinogen / Ang I / Ang II */}
      <Hot id="agt" label="Angiotensinogen">
        {t >= 7.5 && cut < 1 ? <Beads x={agtPos.x + 40} y={agtPos.y} n={12} color={C.angiogen} tail /> : null}
        {t < 7.5 ? <Beads x={190} y={300} n={12} color={C.angiogen} tail /> : null}
      </Hot>
      {cut > 0 ? (
        <g opacity={1 - progress(t, 11, 13)}>
          <path d={`M${agtPos.x - 52} ${agtPos.y + 4} q-12 -14 -26 0 q-12 14 -26 0`} fill="none" stroke={C.angiogen} strokeWidth={6} opacity={0.5} />
          <text x={agtPos.x - 80} y={agtPos.y + 30} fontSize={10} className="svg-muted">rest of angiotensinogen</text>
        </g>
      ) : null}
      {t >= 9.6 ? (
        <Hot id="ang1" label="Angiotensin I">
          {t < 14.6 || aceBlocked ? <Beads x={ang1Pos.x + 40} y={ang1Pos.y} n={10} color={C.ang1} /> : null}
        </Hot>
      ) : null}
      {t >= 14.6 && !aceBlocked ? (
        <Hot id="ang2" label="Angiotensin II">
          <Beads x={ang2Pos.x + 30} y={ang2Pos.y} n={8} color={C.ang2} blocked={arbBlocked && t > 17.5} />
          {ace > 0 && t < 16 ? <Beads x={ang2Pos.x - 50} y={ang2Pos.y + 16} n={2} color="#bbb" /> : null}
        </Hot>
      ) : null}
      {/* renin scissors at the cut */}
      {t >= 8.6 && t < 11 ? (
        <g transform={`translate(${agtPos.x - 30} ${agtPos.y - 22})`}>
          <path d="M-8 -6 L8 6 M-8 6 L8 -6" stroke={C.renin} strokeWidth={4} strokeLinecap="round" />
          <text x={0} y={-12} fontSize={11} textAnchor="middle" fill={C.renin} fontWeight={700}>renin</text>
        </g>
      ) : null}
      {/* bradykinin accumulation (ACE inhibitor) */}
      {bradykinin > 0 ? (
        <g>
          {Array.from({ length: Math.round(bradykinin * 9) }, (_, i) => (
            <circle key={i} cx={470 + (i % 5) * 26} cy={210 + Math.floor(i / 5) * 18} r={5} fill={C.bradykinin} />
          ))}
          <text x={530} y={52} fontSize={12} textAnchor="middle" fill={C.bradykinin} fontWeight={700}>
            bradykinin builds up → dry cough
          </text>
        </g>
      ) : null}
      {aceBlocked && t > 15 ? (
        <text x={530} y={360} fontSize={13} textAnchor="middle" fill="#b23a3a" fontWeight={700}>
          ACE inhibitor: Ang I not converted
        </text>
      ) : null}
      {arbBlocked && t > 18 ? (
        <text x={740} y={392} fontSize={13} textAnchor="middle" fill="#b23a3a" fontWeight={700}>
          ARB: AT₁ receptors blocked
        </text>
      ) : null}
      {d.arrows ? <path d="M180 200 L180 268" stroke="#6e2c1f" strokeWidth={2} markerEnd="url(#ah-g)" /> : null}

      <Lbl id="liver" x={165} y={52} text="Liver → angiotensinogen" />
      <Lbl id="jg" x={60} y={356} text="JG cells → renin" anchor="start" />
      <Lbl id="lung" x={640} y={86} text="Lungs" anchor="start" />
      <Lbl id="ace" x={420} y={250} text="ACE" anchor="end" />
      <Lbl id="arteriole" x={650} y={444} text="Arteriole\n(AT₁ receptors)" anchor="end" size={12} />
      <Lbl id="adrenal" x={790} y={60} text="Adrenal cortex" />
      {t >= 14.6 && !aceBlocked ? <Lbl id="ang2" x={ang2Pos.x} y={ang2Pos.y - 18} text="Ang II" size={12} always /> : null}
      {t >= 9.6 && (t < 14.6 || aceBlocked) ? <Lbl id="ang1" x={ang1Pos.x} y={ang1Pos.y - 18} text="Ang I" size={12} always /> : null}
      {t < 9.6 ? <Lbl id="agt" x={150} y={282} text="Angiotensinogen" size={12} /> : null}
    </svg>
  );
}

export function Raas({ preset = 'pathway' }: { preset?: 'pathway' | 'drugs' }) {
  const tl = useTimeline({ duration: 31, steps: STEPS });
  const [drug, setDrug] = useState<Drug>('none');
  const pressureLow = true;
  return (
    <DiagramShell
      title={preset === 'drugs' ? 'Blocking RAAS: ACE inhibitors vs ARBs' : 'RAAS: a relay across five organs'}
      viewing="A schematic “circuit board,” not an anatomical body map: organs are placed around a simplified band of circulating plasma (left → right) so you can follow each molecule. Peptides are drawn as bead chains (one bead ≈ one amino acid; angiotensinogen’s ~450-residue tail is abbreviated)."
      items={ITEMS}
      timeline={tl}
      simpleCaptions={SIMPLE}
      viewBoxWidth={900}
      arrowsToggle
      legend={[
        { color: C.angiogen, label: 'Angiotensinogen' },
        { color: C.ang1, label: 'Angiotensin I (10 aa)' },
        { color: C.ang2, label: 'Angiotensin II (8 aa)' },
        { color: C.renin, label: 'Renin' },
        { color: C.ace, label: 'ACE' },
        { color: C.aldo, label: 'Aldosterone' },
      ]}
      note="Pressure readout is illustrative. Not shown: Ang II also triggers ADH release and thirst and increases PCT Na⁺ reabsorption (added MCAT context)."
      controls={
        <div style={{ display: 'grid', gap: 6 }}>
          <span className="toolbar__label">What-if: add a drug</span>
          <Segmented<Drug>
            label="Drug"
            value={drug}
            onChange={(v) => setDrug(v)}
            options={[
              { value: 'none', label: 'No drug' },
              { value: 'acei', label: 'ACE inhibitor (-pril)' },
              { value: 'arb', label: 'ARB (-sartan)' },
            ]}
          />
          <span className="muted" style={{ fontSize: '0.85rem' }}>
            {drug === 'none'
              ? 'Normal pathway. Play through to see pressure restored.'
              : drug === 'acei'
                ? 'Changed: ACE blocked. Fixed: everything upstream. Result: little Ang II → no vasoconstriction, little aldosterone; bradykinin (also degraded by ACE) accumulates → cough. Principle: block an enzyme → substrate piles up, product falls.'
                : 'Changed: AT₁ receptors blocked. Fixed: ACE works, Ang II forms. Result: Ang II cannot act → no vasoconstriction/aldosterone; bradykinin normal → no ACE-inhibitor cough. Principle: receptor antagonist acts downstream of the hormone.'}
          </span>
        </div>
      }
    >
      <Scene t={tl.time} drug={drug} pressureLow={pressureLow} />
    </DiagramShell>
  );
}

/** MAP ≈ CO × SVR; CO = HR × SV. Sliders + RAAS what-ifs. */
export function MapEquation() {
  const [hr, setHr] = useState(70);
  const [sv, setSv] = useState(70);
  const [svr, setSvr] = useState(19);
  const co = (hr * sv) / 1000;
  const map = co * svr;
  const apply = (name: 'ang2' | 'aldo' | 'acei' | 'reset') => {
    if (name === 'reset') {
      setHr(70);
      setSv(70);
      setSvr(19);
    } else if (name === 'ang2') setSvr((v) => clamp(v * 1.25, 8, 40));
    else if (name === 'aldo') setSv((v) => clamp(v + 10, 40, 120));
    else {
      setSvr((v) => clamp(v * 0.85, 8, 40));
      setSv((v) => clamp(v - 6, 40, 120));
    }
  };
  const items: DiagramItem[] = [
    { id: 'heart', name: 'Heart (cardiac output)', essential: true, what: 'CO = HR × SV.', affects: 'MAP ∝ CO.' },
    { id: 'vessels', name: 'Arterioles (resistance)', essential: true, what: 'Systemic vascular resistance (SVR) set mainly by arteriolar radius.', mcat: 'Resistance ∝ 1/r⁴ (Poiseuille) — small radius changes matter a lot.' },
  ];
  return (
    <DiagramShell
      title="Blood-pressure equation: where Ang II and aldosterone plug in"
      items={items}
      viewBoxWidth={800}
      caption={<span>MAP ≈ CO × SVR = ({hr} × {sv} mL) × {svr.toFixed(1)} = <b>{map.toFixed(0)} mmHg</b> (CO = {co.toFixed(2)} L/min)</span>}
      note="Units: HR beats/min; SV mL/beat; CO L/min; SVR in mmHg·min/L; MAP mmHg. Idealized: in a real body HR, SV and SVR interact through reflexes (baroreceptors), so changing one rarely leaves the others fixed."
      controls={
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, width: '100%' }}>
            <div className="slider"><div className="slider__top"><label htmlFor="hr">Heart rate</label><output>{hr} bpm</output></div><input id="hr" type="range" min={40} max={160} value={hr} onChange={(e) => setHr(+e.target.value)} /></div>
            <div className="slider"><div className="slider__top"><label htmlFor="sv">Stroke volume</label><output>{sv} mL</output></div><input id="sv" type="range" min={40} max={120} value={sv} onChange={(e) => setSv(+e.target.value)} /></div>
            <div className="slider"><div className="slider__top"><label htmlFor="svr">Resistance (SVR)</label><output>{svr.toFixed(1)}</output></div><input id="svr" type="range" min={8} max={40} step={0.5} value={svr} onChange={(e) => setSvr(+e.target.value)} /></div>
          </div>
          <button type="button" className="btn btn--sm" onClick={() => apply('ang2')}>+ Angiotensin II (↑ SVR)</button>
          <button type="button" className="btn btn--sm" onClick={() => apply('aldo')}>+ Aldosterone (↑ volume → preload → SV)</button>
          <button type="button" className="btn btn--sm" onClick={() => apply('acei')}>+ ACE inhibitor (↓ both)</button>
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => apply('reset')}>Reset</button>
        </>
      }
    >
      <svg viewBox="0 0 800 260" className="svg" role="img" aria-label="Heart pumping into resistance vessels with a pressure gauge">
        <Hot id="heart" label="Heart">
          <path d="M120 90 C120 50 170 40 190 80 C210 40 260 50 260 90 C260 150 190 190 190 200 C190 190 120 150 120 90Z" fill="#d04a55" stroke="#8a2430" strokeWidth={3} />
          <text x={190} y={232} textAnchor="middle" fontSize={14} fontWeight={700}>CO = {co.toFixed(2)} L/min</text>
        </Hot>
        <path d="M262 110 H420" stroke={C.artery} strokeWidth={26} strokeLinecap="round" />
        <Hot id="vessels" label="Arterioles">
          <path d={`M420 110 C470 110 480 ${110 - (19 / svr) * 10} 540 110`} stroke={C.artery} strokeWidth={Math.max(6, 26 * (19 / svr) ** 0.6)} fill="none" strokeLinecap="round" />
          <text x={480} y={170} textAnchor="middle" fontSize={14} fontWeight={700}>SVR {svr.toFixed(1)}</text>
        </Hot>
        <g transform="translate(660 110)">
          <circle r={70} fill="#fff" stroke="#999" strokeWidth={3} />
          <line x1={0} y1={0} x2={58 * Math.cos(Math.PI * (1 - clamp(map, 0, 200) / 200))} y2={-58 * Math.sin(Math.PI * (1 - clamp(map, 0, 200) / 200))} stroke={map > 110 ? '#b23a3a' : map < 70 ? '#285ea8' : '#2c7a4b'} strokeWidth={5} strokeLinecap="round" />
          <text y={36} textAnchor="middle" fontSize={20} fontWeight={800}>{map.toFixed(0)}</text>
          <text y={56} textAnchor="middle" fontSize={12}>MAP mmHg</text>
        </g>
      </svg>
    </DiagramShell>
  );
}
