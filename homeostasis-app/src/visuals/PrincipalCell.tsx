import { useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline } from '../lib/useTimeline';
import { spline, stream, lerp, ease, frac, type Pt } from '../lib/geometry';
import { C } from '../lib/palette';
import { Slider } from '../components/ui';

const ITEMS: DiagramItem[] = [
  { id: 'lumen', name: 'Collecting-duct lumen', essential: true, what: 'Tubular fluid (future urine). Becomes electrically negative as Na⁺ leaves via ENaC.' },
  { id: 'cell', name: 'Principal cell', essential: true, what: 'Main cell type of the late DCT/connecting tubule/collecting duct.', does: 'Target of aldosterone (Na⁺/K⁺) and ADH (water).' },
  { id: 'enac', name: 'ENaC (apical Na⁺ channel)', essential: true, what: 'Epithelial sodium channel on the lumen-facing membrane.', does: 'Na⁺ flows from lumen INTO the cell down its gradient.', mcat: 'Aldosterone ↑ ENaC. (Amiloride blocks it — added context.)' },
  { id: 'romk', name: 'ROMK (apical K⁺ channel)', essential: true, what: 'Potassium channel on the lumen-facing membrane.', does: 'K⁺ flows from cell INTO the lumen → K⁺ secretion.', mcat: 'Needed for K⁺ secretion — the pump alone doesn’t put K⁺ in the urine (A14).' },
  { id: 'pump', name: 'Na⁺/K⁺-ATPase (basolateral)', essential: true, what: 'Pumps 3 Na⁺ OUT OF THE CELL (to interstitium/blood) and 2 K⁺ INTO THE CELL per ATP.', mcat: 'It moves ions across the BASOLATERAL membrane only (A14).' },
  { id: 'mr', name: 'Mineralocorticoid receptor (nucleus)', what: 'Cytosolic/nuclear receptor for aldosterone.', does: 'Aldosterone (a lipid-soluble steroid) diffuses in, binds it, and changes gene transcription → more ENaC, ROMK, pumps.' },
  { id: 'v2', name: 'V2 receptor (basolateral)', what: 'ADH receptor (G-protein coupled, Gs → cAMP).', does: 'Triggers insertion of AQP2 water channels into the apical membrane.' },
  { id: 'aqp2', name: 'Aquaporin-2 (apical)', essential: true, what: 'Water channel stored in vesicles until ADH arrives.', does: 'Lets water enter the cell from the lumen; it exits via AQP3/4 on the basolateral side.', mcat: 'Water-selective: Na⁺ cannot pass.' },
  { id: 'aqp34', name: 'AQP3/AQP4 (basolateral)', what: 'Always-present water channels on the blood side.' },
  { id: 'blood', name: 'Interstitium / blood side', essential: true, what: 'Hypertonic medullary interstitium (deep CD) → vasa recta.' },
];

type Mode = 'aldosterone' | 'adh';

function Ion({ x, y, color, label }: { x: number; y: number; color: string; label?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={7} fill={color} stroke="#fff" strokeWidth={1.2} />
      {label ? <text x={x} y={y + 3.5} fontSize={8} textAnchor="middle" fill="#fff" fontWeight={800}>{label}</text> : null}
    </g>
  );
}

export function PrincipalCell({ mode = 'aldosterone' }: { mode?: Mode }) {
  const tl = useTimeline({ duration: 1e6, loop: true, autoplay: true });
  const [aldo, setAldo] = useState(0.3);
  const [adh, setAdh] = useState(mode === 'adh' ? 0 : 0.5);
  const [naTest, setNaTest] = useState<number | null>(null);
  const t = tl.time;
  const nEnac = 1 + Math.round(aldo * 3);
  const nRomk = 1 + Math.round(aldo * 2);
  const nAqp = Math.round(adh * 4);
  const flowNa = 0.3 + aldo * 1.4; // relative rates
  const flowK = 0.2 + aldo * 0.9;
  const flowW = adh * 2;
  const parts: ReactElement[] = [];

  const lane = (id: string, pts: Pt[], rate: number, color: string, label?: string, shape: 'ion' | 'drop' = 'ion') => {
    if (rate <= 0.01) return;
    const s = spline(pts);
    const gap = 1 / rate;
    for (const { k, f } of stream(t, -60, s.length, 60, gap)) {
      const p = s.at(f);
      parts.push(shape === 'drop' ? <circle key={`${id}${k}`} cx={p.x} cy={p.y} r={3.6} fill={C.water} opacity={0.9} /> : <g key={`${id}${k}`}><Ion x={p.x} y={p.y} color={color} label={label} /></g>);
    }
  };
  // Na: lumen → ENaC → cell → pump → blood
  for (let i = 0; i < nEnac; i++) lane(`na${i}`, [[60, 110 + i * 40], [180, 112 + i * 40], [240, 120 + i * 40], [420, 210], [560, 220], [590, 222], [760, 230]], flowNa / nEnac, C.na, 'Na');
  // K: blood → pump → cell → ROMK → lumen
  for (let i = 0; i < nRomk; i++) lane(`k${i}`, [[760, 300], [590, 296], [560, 294], [420, 300], [240, 330 + i * 34], [180, 332 + i * 34], [60, 336 + i * 34]], flowK / nRomk, C.k, 'K');
  // water via AQP2 → AQP3/4
  if (nAqp > 0) for (let i = 0; i < nAqp; i++) lane(`w${i}`, [[60, 420 + (i % 2) * 18], [180, 424 + (i % 2) * 18], [240, 426], [420, 430], [570, 432], [760, 438]], flowW / Math.max(1, nAqp), C.water, undefined, 'drop');

  // ADH vesicle insertion state
  const vesicleIns = ease(adh);
  // Na+ through aquaporin test
  let naTestEl: ReactElement | null = null;
  if (naTest != null) {
    const dt = t - naTest;
    if (dt < 3) {
      const ph = dt / 3;
      const x = ph < 0.5 ? lerp(60, 176, ph / 0.5) : lerp(176, 80, (ph - 0.5) / 0.5);
      naTestEl = (
        <g>
          <circle cx={x} cy={430} r={13} fill="none" stroke={C.water} strokeDasharray="2 2" />
          <Ion x={x} y={430} color={C.na} label="Na" />
          {ph > 0.45 ? <text x={120} y={402} fontSize={12} fontWeight={800} fill="#b23a3a">✕ rejected</text> : null}
        </g>
      );
    }
  }
  const lumenNeg = aldo > 0.4;
  return (
    <DiagramShell
      title={mode === 'aldosterone' ? 'Aldosterone in a principal cell: keep Na⁺, secrete K⁺' : 'ADH in a principal cell: add water doors (and only water doors)'}
      viewing="One collecting-duct principal cell, enlarged. LEFT = lumen (urine side, apical membrane). RIGHT = interstitium/blood (basolateral membrane). Ion counts and speeds are schematic, relative rates only."
      items={ITEMS}
      viewBoxWidth={820}
      caption={
        mode === 'aldosterone'
          ? `Aldosterone ${Math.round(aldo * 100)}%: ${nEnac} ENaC, ${nRomk} ROMK. Na⁺ enters from the lumen through ENaC and is pumped out the blood side (3 Na⁺ out of the cell per 2 K⁺ in). K⁺ pumped into the cell leaks out into the lumen through ROMK → secreted. Water follows Na⁺ only if aquaporins are present (ADH).`
          : `ADH ${Math.round(adh * 100)}%: ${nAqp} AQP2 channels inserted. Water moves from lumen → cell → blood down the osmotic gradient into the salty medulla. Aquaporins are water-selective — try pushing Na⁺ through one.`
      }
      controls={
        <>
          <Slider label="Aldosterone" value={Math.round(aldo * 100)} min={0} max={100} onChange={(v) => setAldo(v / 100)} format={(v) => `${v}%`} />
          <Slider label="ADH (vasopressin)" value={Math.round(adh * 100)} min={0} max={100} onChange={(v) => setAdh(v / 100)} format={(v) => `${v}%`} />
          <button type="button" className="btn btn--sm btn--accent" onClick={() => setNaTest(t)} disabled={nAqp === 0}>
            Try pushing Na⁺ through an aquaporin
          </button>
          {nAqp === 0 ? <span className="muted" style={{ fontSize: '0.85rem' }}>Raise ADH to insert aquaporins first.</span> : null}
          <div className="readout">
            <div>
              Na⁺ reabsorbed (relative)<b>{(flowNa / 0.3).toFixed(1)}×</b>
            </div>
            <div>
              K⁺ secreted (relative)<b>{(flowK / 0.2).toFixed(1)}×</b>
            </div>
            <div>
              Water reabsorbed<b>{nAqp === 0 ? 'none' : `${nAqp} channels`}</b>
            </div>
          </div>
        </>
      }
      legend={[
        { color: C.na, label: 'Na⁺' },
        { color: C.k, label: 'K⁺' },
        { color: C.water, label: 'Water' },
        { color: C.aldo, label: 'Aldosterone (steroid)' },
        { color: C.adh, label: 'ADH (peptide)' },
      ]}
    >
      <svg viewBox="0 0 820 500" className="svg" role="img" aria-label="Collecting duct principal cell with ENaC, ROMK, Na-K-ATPase, V2 receptor and aquaporin-2">
        <Hot id="lumen" label="Lumen">
          <rect x={0} y={0} width={180} height={500} fill="#fff4cf" />
          <text x={14} y={28} fontSize={14} fontWeight={700} fill="#8a6a12">LUMEN</text>
          {lumenNeg ? <text x={14} y={48} fontSize={13} fill="#555">lumen-negative (− − −)</text> : null}
        </Hot>
        <Hot id="blood" label="Interstitium / blood">
          <rect x={590} y={0} width={230} height={500} fill="#f4dccf" />
          <rect x={720} y={0} width={100} height={500} fill="#f8d5da" />
          <text x={770} y={28} fontSize={13} fontWeight={700} textAnchor="middle" fill="#86223f">BLOOD</text>
        </Hot>
        <Hot id="cell" label="Principal cell">
          <rect x={180} y={30} width={410} height={440} rx={18} fill="#efd5c6" stroke="#a9725a" strokeWidth={2.5} />
        </Hot>
        <Hot id="mr" label="Mineralocorticoid receptor">
          <ellipse cx={400} cy={250} rx={60} ry={42} fill="#c6a2c6" opacity={0.75} />
          <text x={400} y={254} fontSize={11} textAnchor="middle">nucleus (MR)</text>
        </Hot>
        {/* aldosterone diffusing in */}
        {aldo > 0.02
          ? Array.from({ length: 1 + Math.round(aldo * 3) }, (_, i) => {
              const ph = frac(t / 4 + i / 3);
              const x = lerp(780, 430, ph);
              const y = lerp(140 + i * 20, 236, ph);
              return <polygon key={i} points={[0, 1, 2, 3, 4, 5].map((k) => `${x + 7 * Math.cos((k * Math.PI) / 3)},${y + 7 * Math.sin((k * Math.PI) / 3)}`).join(' ')} fill={C.aldo} stroke="#fff" opacity={ph > 0.9 ? (1 - ph) * 10 : 1} />;
            })
          : null}
        {/* apical ENaC */}
        <Hot id="enac" label="ENaC">
          {Array.from({ length: nEnac }, (_, i) => (
            <rect key={i} x={172} y={98 + i * 40} width={18} height={28} rx={5} fill="#f08a3a" stroke="#9a4a0a" strokeWidth={1.5} />
          ))}
        </Hot>
        <Hot id="romk" label="ROMK">
          {Array.from({ length: nRomk }, (_, i) => (
            <rect key={i} x={172} y={318 + i * 34} width={18} height={26} rx={5} fill="#9c74db" stroke="#4e2c8a" strokeWidth={1.5} />
          ))}
        </Hot>
        <Hot id="aqp2" label="Aquaporin-2">
          {Array.from({ length: 4 }, (_, i) => {
            const inserted = i < nAqp;
            const vx = inserted ? lerp(260, 172, vesicleIns) : 268 + (i % 2) * 22;
            const vy = 410 + (i % 2) * 22 - (inserted ? 0 : 6);
            return inserted ? (
              <rect key={i} x={vx} y={vy} width={18} height={18} rx={4} fill={C.water} stroke="#16608a" strokeWidth={1.5} />
            ) : (
              <g key={i}>
                <circle cx={vx + 8} cy={vy + 8} r={13} fill="#fff" stroke="#9fb7c8" />
                <rect x={vx + 2} y={vy + 2} width={12} height={12} rx={3} fill={C.water} opacity={0.6} />
              </g>
            );
          })}
        </Hot>
        <Hot id="pump" label="Na⁺/K⁺-ATPase">
          <rect x={574} y={200} width={34} height={110} rx={12} fill="#f1a24c" stroke="#9b5b14" strokeWidth={2.5} />
          <text x={591} y={260} fontSize={11} textAnchor="middle" fontWeight={800} fill="#4a2c06" transform="rotate(-90 591 258)">3Na⁺ out · 2K⁺ in</text>
        </Hot>
        <Hot id="aqp34" label="AQP3/4">
          <rect x={578} y={420} width={22} height={22} rx={5} fill="#7cc4ea" stroke="#16608a" strokeWidth={1.5} />
        </Hot>
        <Hot id="v2" label="V2 receptor">
          <path d="M582 380 q10 -8 0 -16 q-10 -8 0 -16" stroke={C.adh} strokeWidth={5} fill="none" />
          {adh > 0.05 ? <circle cx={612} cy={364} r={6} fill={C.adh} /> : null}
        </Hot>
        {parts}
        {naTestEl}
        <Lbl id="enac" x={200} y={90} text="ENaC (Na⁺ in)" anchor="start" size={12} />
        <Lbl id="romk" x={200} y={312} text="ROMK (K⁺ out)" anchor="start" size={12} />
        <Lbl id="aqp2" x={200} y={470} text={nAqp ? 'AQP2 (inserted by ADH)' : 'AQP2 stored in vesicles'} anchor="start" size={12} />
        <Lbl id="pump" x={630} y={190} text="Na⁺/K⁺-ATPase" anchor="start" size={12} />
        <Lbl id="v2" x={630} y={374} text="V2 receptor (ADH)" anchor="start" size={12} />
        <Lbl id="aqp34" x={630} y={444} text="AQP3/4" anchor="start" size={12} />
        <Lbl id="cell" x={385} y={56} text="Principal cell" size={12} />
        <Lbl id="mr" x={400} y={310} text="Aldosterone → MR → new channels/pumps" size={11} />
      </svg>
    </DiagramShell>
  );
}
