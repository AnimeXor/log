import { useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, ArrowDefs, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline } from '../lib/useTimeline';
import { Segmented, Slider, Icon } from '../components/ui';
import { spline, frac, type Pt } from '../lib/geometry';
import { C } from '../lib/palette';

type Proc = 'filtration' | 'reabsorption' | 'secretion' | 'excretion';
const PROC_LABEL: Record<Proc, string> = { filtration: 'Filtration', reabsorption: 'Reabsorption', secretion: 'Secretion', excretion: 'Excretion' };
const PROC_DEF: Record<Proc, string> = {
  filtration: 'Plasma → Bowman’s space (at the glomerulus), driven by pressure; size-selective.',
  reabsorption: 'Tubular LUMEN → epithelial cell/interstitium → peritubular capillary (back to blood).',
  secretion: 'Peritubular capillary/blood or tubular cell → tubular LUMEN.',
  excretion: 'Tubular fluid leaves the body as urine.',
};
const COLOR: Record<Proc, string> = { filtration: C.filtrateDeep, reabsorption: C.glucose, secretion: C.h, excretion: '#8a6a12' };

const PATHS: Record<Proc, Pt[][]> = {
  filtration: [
    [[70, 190], [110, 186], [150, 186], [210, 186]],
    [[74, 176], [116, 172], [160, 180], [230, 182]],
  ],
  reabsorption: [
    [[300, 186], [304, 214], [306, 236], [300, 282], [304, 340]],
    [[460, 190], [464, 214], [466, 240], [460, 286], [470, 344]],
    [[620, 186], [622, 216], [624, 240], [618, 284], [626, 340]],
  ],
  secretion: [
    [[380, 350], [384, 290], [386, 240], [384, 214], [380, 182]],
    [[540, 352], [544, 290], [546, 240], [542, 214], [540, 184]],
  ],
  excretion: [
    [[650, 184], [710, 186], [770, 186], [830, 186]],
  ],
};
const SAMPLERS = Object.fromEntries(Object.entries(PATHS).map(([k, v]) => [k, v.map((pts) => spline(pts))])) as Record<Proc, ReturnType<typeof spline>[]>;

const SCENARIOS: { text: string; proc: Proc; path: Proc }[] = [
  { text: 'Glucose: PCT lumen → peritubular capillary', proc: 'reabsorption', path: 'reabsorption' },
  { text: 'H⁺: tubular cell → PCT lumen', proc: 'secretion', path: 'secretion' },
  { text: 'Na⁺: glomerular plasma → Bowman’s space', proc: 'filtration', path: 'filtration' },
  { text: 'Urea leaves the body in urine', proc: 'excretion', path: 'excretion' },
  { text: 'K⁺: blood → collecting-duct lumen (aldosterone)', proc: 'secretion', path: 'secretion' },
  { text: 'Water: descending-limb lumen → medullary interstitium → vasa recta', proc: 'reabsorption', path: 'reabsorption' },
  { text: 'A drug (e.g., penicillin): peritubular blood → PCT lumen', proc: 'secretion', path: 'secretion' },
  { text: 'Amino acids: PCT lumen → blood', proc: 'reabsorption', path: 'reabsorption' },
];

const ITEMS: DiagramItem[] = [
  { id: 'lumen', name: 'Tubular lumen', essential: true, what: 'The fluid-filled inside of the tubule (contains filtrate).', mcat: 'THE reference compartment: reabsorption leaves it; secretion enters it.' },
  { id: 'epi', name: 'Tubular epithelial cells', essential: true, what: 'Single layer of cells forming the tubule wall; apical side faces the lumen, basolateral side faces the interstitium.' },
  { id: 'interstitium', name: 'Interstitium', essential: true, what: 'Fluid-filled tissue space between the tubule and the capillary.' },
  { id: 'cap', name: 'Peritubular capillary / vasa recta', essential: true, what: 'Capillaries fed by the efferent arteriole. In the cortex they wrap the tubules (peritubular capillaries); in the medulla they run straight beside long loops (vasa recta).', mcat: 'Cortex → peritubular capillaries; medulla → vasa recta (A7).' },
  { id: 'glom', name: 'Glomerulus / Bowman’s capsule', what: 'Where filtration happens.' },
];

export function Directions() {
  const tl = useTimeline({ duration: 1e6, loop: true, autoplay: true });
  const [mode, setMode] = useState<Proc | 'all'>('all');
  const [region, setRegion] = useState<'cortex' | 'medulla'>('cortex');
  const [quiz, setQuiz] = useState<number | null>(null);
  const [pick, setPick] = useState<Proc | null>(null);
  const [F, setF] = useState(100);
  const [R, setR] = useState(99);
  const [S, setS] = useState(5);
  const excreted = Math.max(0, F - R + S);

  const shown: Proc[] = quiz != null ? [SCENARIOS[quiz]!.path] : mode === 'all' ? ['filtration', 'reabsorption', 'secretion', 'excretion'] : [mode];
  const t = tl.time;
  const particles: ReactElement[] = [];
  for (const p of shown) {
    SAMPLERS[p].forEach((path, j) => {
      for (let i = 0; i < 4; i++) {
        const f = frac(t / 3 + i / 4 + j * 0.13);
        const s = path.at(f);
        particles.push(<circle key={`${p}${j}${i}`} cx={s.x} cy={s.y} r={5} fill={quiz != null ? '#444' : COLOR[p]} stroke="#fff" strokeWidth={1.2} opacity={f > 0.9 ? (1 - f) * 10 : f < 0.1 ? f * 10 : 1} />);
      }
    });
  }

  const startQuiz = () => {
    setPick(null);
    setQuiz((q) => (q == null ? 0 : (q + 1) % SCENARIOS.length));
  };

  return (
    <DiagramShell
      title="Filtration, reabsorption, secretion, excretion — defined by direction"
      viewing="Schematic longitudinal cut through a short piece of tubule: lumen in the middle band, epithelial wall above and below, interstitium and a capillary underneath. Not to scale."
      items={ITEMS}
      viewBoxWidth={840}
      legend={[
        { color: COLOR.filtration, label: 'Filtration' },
        { color: COLOR.reabsorption, label: 'Reabsorption' },
        { color: COLOR.secretion, label: 'Secretion' },
        { color: COLOR.excretion, label: 'Excretion' },
      ]}
      caption={
        quiz != null ? (
          <span>
            <b>Name that arrow:</b> {SCENARIOS[quiz]!.text}
          </span>
        ) : mode === 'all' ? (
          'All four processes. Use the LUMEN as your reference: reabsorption leaves it toward blood; secretion enters it from blood/cells.'
        ) : (
          <span>
            <b>{PROC_LABEL[mode]}:</b> {PROC_DEF[mode]}
          </span>
        )
      }
      controls={
        <>
          <Segmented<Proc | 'all'>
            label="Show process"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setQuiz(null);
            }}
            options={[
              { value: 'all', label: 'All' },
              { value: 'filtration', label: 'Filtration' },
              { value: 'reabsorption', label: 'Reabsorption' },
              { value: 'secretion', label: 'Secretion' },
              { value: 'excretion', label: 'Excretion' },
            ]}
          />
          <Segmented<'cortex' | 'medulla'>
            small
            label="Region"
            value={region}
            onChange={setRegion}
            options={[
              { value: 'cortex', label: 'Cortex: peritubular capillary' },
              { value: 'medulla', label: 'Medulla: vasa recta' },
            ]}
          />
          <button type="button" className="btn btn--sm btn--accent" onClick={startQuiz}>
            {quiz == null ? 'Quiz: name that arrow' : 'Next arrow'}
          </button>
        </>
      }
      footer={
        <>
          {quiz != null ? (
            <div className="diagram__quiz">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(Object.keys(PROC_LABEL) as Proc[]).map((p) => (
                  <button key={p} type="button" className={`btn btn--sm${pick === p ? ' btn--primary' : ''}`} onClick={() => setPick(p)} disabled={pick != null}>
                    {PROC_LABEL[p]}
                  </button>
                ))}
              </div>
              {pick ? (
                <div className={`fb ${pick === SCENARIOS[quiz]!.proc ? 'fb--ok' : 'fb--bad'}`} style={{ marginTop: 8 }}>
                  <Icon name={pick === SCENARIOS[quiz]!.proc ? 'check' : 'x'} size={16} />
                  {pick === SCENARIOS[quiz]!.proc ? 'Correct.' : `It’s ${PROC_LABEL[SCENARIOS[quiz]!.proc]}.`} {PROC_DEF[SCENARIOS[quiz]!.proc]} Energy use doesn’t matter — direction does.
                </div>
              ) : null}
            </div>
          ) : null}
          <div style={{ padding: '10px 14px 14px', borderTop: '1px solid var(--line)' }}>
            <strong>Excreted = Filtered − Reabsorbed + Secreted</strong> <span className="muted">(amounts per unit time, arbitrary units)</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 6 }}>
              <Slider label="Filtered" value={F} min={0} max={200} onChange={(v) => { setF(v); if (R > v) setR(v); }} />
              <Slider label="Reabsorbed" value={R} min={0} max={F} onChange={setR} />
              <Slider label="Secreted" value={S} min={0} max={100} onChange={setS} />
            </div>
            <div className="calc" style={{ marginTop: 6 }}>
              {F} − {R} + {S} = <span className="ok">{excreted} excreted</span>
              {excreted > F ? ' → more excreted than filtered: net SECRETION (e.g., PAH, many drugs).' : R === F && S === 0 ? ' → fully reabsorbed (e.g., glucose normally).' : ''}
            </div>
          </div>
        </>
      }
    >
      <svg viewBox="0 0 840 420" className="svg" role="img" aria-label="Tubule segment with lumen, epithelium, interstitium and capillary showing the four renal processes">
        <ArrowDefs colors={{ f: COLOR.filtration, r: COLOR.reabsorption, s: COLOR.secretion, e: COLOR.excretion, q: '#444' }} />
        <Hot id="glom" label="Glomerulus">
          <circle cx={70} cy={186} r={58} fill="#fdf3d6" stroke="#c9b7a2" strokeWidth={6} />
          <path d="M40 180 q14 -26 30 -4 q16 22 30 -4 q-4 30 -30 24 q-24 -4 -30 -16z" fill="#f3b7bf" stroke="#86223f" strokeWidth={3} />
        </Hot>
        <Hot id="interstitium" label="Interstitium">
          <rect x={128} y={252} width={712} height={66} fill="#f4ecdf" />
        </Hot>
        <Hot id="epi" label="Tubular epithelium">
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i}>
              <rect x={130 + i * 60} y={112} width={58} height={40} rx={6} fill="#efc9b4" stroke="#b07e64" />
              <circle cx={159 + i * 60} cy={130} r={7} fill="#8a5a8a" opacity={0.6} />
              <rect x={130 + i * 60} y={220} width={58} height={40} rx={6} fill="#efc9b4" stroke="#b07e64" />
              <circle cx={159 + i * 60} cy={242} r={7} fill="#8a5a8a" opacity={0.6} />
            </g>
          ))}
        </Hot>
        <Hot id="lumen" label="Tubular lumen">
          <rect x={128} y={152} width={712} height={68} fill="#fff4cf" />
          <text x={486} y={192} textAnchor="middle" fontSize={15} fontWeight={700} fill="#8a6a12" opacity={0.5}>
            LUMEN (filtrate)
          </text>
        </Hot>
        <Hot id="cap" label="Capillary">
          {region === 'cortex' ? (
            <path d="M128 352 C220 330 300 380 400 350 S600 330 700 352 S800 362 840 350" fill="none" stroke={C.capillary} strokeWidth={34} strokeLinecap="round" opacity={0.9} />
          ) : (
            <path d="M128 344 H840 M128 380 H840" fill="none" stroke={C.capillary} strokeWidth={22} opacity={0.9} />
          )}
        </Hot>
        {particles}
        {shown.includes('reabsorption') && quiz == null ? <path d="M470 200 v120" stroke={COLOR.reabsorption} strokeWidth={3} markerEnd="url(#ah-r)" opacity={0.6} /> : null}
        {shown.includes('secretion') && quiz == null ? <path d="M560 330 v-120" stroke={COLOR.secretion} strokeWidth={3} markerEnd="url(#ah-s)" opacity={0.6} /> : null}
        <Lbl id="lumen" x={790} y={204} text="Lumen" />
        <Lbl id="epi" x={190} y={104} text="Epithelial cells" />
        <Lbl id="interstitium" x={760} y={292} text="Interstitium" />
        <Lbl id="cap" x={720} y={410} text={region === 'cortex' ? 'Peritubular capillary' : 'Vasa recta (medulla)'} />
        <Lbl id="glom" x={70} y={268} text="Glomerulus" />
      </svg>
    </DiagramShell>
  );
}
