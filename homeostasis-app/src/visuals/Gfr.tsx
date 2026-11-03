import { useState } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { Slider } from '../components/ui';
import { clamp, progress } from '../lib/geometry';
import { C } from '../lib/palette';

const STEPS: TimelineStep[] = [
  { at: 0, label: 'The setup', caption: 'Hypothetical: filtrate equal to a 5 L (5,000 mL) blood volume forms every 40 minutes. What is the rate?' },
  { at: 4, label: 'Divide, keep units', caption: '5,000 mL ÷ 40 min = 125 mL/min. The units (mL per min) tell you it is a rate.' },
  { at: 8, label: 'Convert to per second', caption: '125 mL/min × (1 min / 60 s) ≈ 2.08 mL/s. Same rate, different time unit.' },
  { at: 12, label: 'Watch it accumulate', caption: '125 mL after 1 min, 250 after 2, 375 after 3, 500 mL after 4 minutes.' },
  { at: 22, label: 'Per day', caption: '125 mL/min × 1,440 min/day ≈ 180 L/day of filtrate — yet urine is only ~1–2 L/day. So ~99% must be reabsorbed.' },
];

const ITEMS: DiagramItem[] = [
  { id: 'beaker', name: 'Filtrate formed', essential: true, what: 'Cumulative filtrate volume at a GFR of 125 mL/min.', mcat: 'GFR ≈ 125 mL/min ≈ 180 L/day.' },
  { id: 'urine', name: 'Urine actually excreted', essential: true, what: 'Volume left after tubular reabsorption.', does: 'Depends on % reabsorbed (slider).' },
  { id: 'clock', name: 'Elapsed time', what: 'Simulated minutes (accelerated: 1 simulated min ≈ 2 s of animation).' },
];

export function Gfr() {
  const tl = useTimeline({ duration: 26, steps: STEPS });
  const [vol, setVol] = useState(5000);
  const [mins, setMins] = useState(40);
  const [reabs, setReabs] = useState(99.2);
  const rate = vol / mins;
  const perSec = rate / 60;
  const simMin = clamp((tl.time - 12) / 2, 0, 4.999);
  const filtered = tl.time < 12 ? 0 : Math.min(4, simMin) * 125;
  const perDayL = (125 * 1440) / 1000;
  const urinePerDay = perDayL * (1 - reabs / 100);
  const showDay = progress(tl.time, 22, 23);

  return (
    <DiagramShell
      title="Dimensional analysis: how fast do the kidneys filter?"
      items={ITEMS}
      timeline={tl}
      viewBoxWidth={800}
      note="125 mL/min is the glomerular filtration rate (GFR) — the rate filtrate forms from plasma. It is NOT renal blood flow (~1 L/min of whole blood) (accuracy note A4). Values are typical adult approximations."
      controls={
        <>
          <Slider label="Volume (mL)" value={vol} min={1000} max={8000} step={250} onChange={setVol} format={(v) => `${v.toLocaleString()} mL`} />
          <Slider label="Time (min)" value={mins} min={10} max={240} step={5} onChange={setMins} format={(v) => `${v} min`} />
          <Slider label="Filtrate reabsorbed" value={reabs} min={0} max={100} step={0.1} onChange={setReabs} format={(v) => `${v.toFixed(1)}%`} hint="Try 0% to see why reabsorption is not optional." />
        </>
      }
      footer={
        <div style={{ padding: '10px 14px 14px', display: 'grid', gap: 8 }}>
          <div className="calc" aria-live="polite">
            {vol.toLocaleString()} mL ÷ {mins} min = <span className="ok">{rate.toFixed(1)} mL/min</span>
            <br />
            {rate.toFixed(1)} mL/min × (1 min / 60 s) = <span className="ok">{perSec.toFixed(2)} mL/s</span>
            <br />
            mL ÷ min → <b>mL/min</b>; (mL/min)·(min/s) → <b>mL/s</b>: the minutes cancel.
          </div>
          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Find the unit mistake (illustrative)</summary>
            <div className="calc" style={{ marginTop: 6 }}>
              2.08 mL/s × 1,000 = <span className="bad">2,080 mL ≈ “two liters”</span> ✗<br />
              The ×1,000 has no units that cancel — it silently treats mL as if it were L (or adds a factor with no meaning). Always write the units on every factor.
            </div>
            <p className="muted" style={{ fontSize: '0.84rem', marginTop: 6 }}>
              The captions show that Yusuf briefly reached “roughly 2,000 mL / two liters” via an extra factor and then asked the class to find the error; his exact wrong step is not recorded, so this is a representative example, not a transcript.
            </p>
          </details>
          <div className="readout">
            <div>
              Filtered per day<b>≈ {perDayL.toFixed(0)} L</b>
            </div>
            <div>
              Urine per day at {reabs.toFixed(1)}% reabsorbed<b style={{ color: urinePerDay > 3 ? 'var(--bad)' : 'var(--ok)' }}>{urinePerDay.toFixed(1)} L</b>
            </div>
          </div>
        </div>
      }
    >
      <svg viewBox="0 0 800 400" className="svg" role="img" aria-label="Filtrate accumulating over time compared with urine output">
        {/* equation card */}
        <g opacity={progress(tl.time, 0, 1)}>
          <text x={40} y={60} fontSize={30} fontWeight={700}>
            5,000 mL
          </text>
          <text x={40} y={100} fontSize={30} fontWeight={700}>
            ───────
          </text>
          <text x={52} y={120} fontSize={30} fontWeight={700}>
            40 min
          </text>
        </g>
        <g opacity={progress(tl.time, 4, 5)}>
          <text x={214} y={104} fontSize={30}>=</text>
          <text x={250} y={104} fontSize={34} fontWeight={800} fill={C.filtrateDeep}>
            125 mL/min
          </text>
        </g>
        <g opacity={progress(tl.time, 8, 9)}>
          <text x={250} y={150} fontSize={22}>× (1 min / 60 s) ≈</text>
          <text x={450} y={150} fontSize={26} fontWeight={800} fill={C.filtrateDeep}>
            2.08 mL/s
          </text>
        </g>
        {/* beaker */}
        <Hot id="beaker" label="Filtrate formed">
          <rect x={560} y={30} width={130} height={300} rx={10} fill="#fff" stroke="#999" strokeWidth={3} />
          <rect x={563} y={330 - (filtered / 500) * 290} width={124} height={(filtered / 500) * 290} fill={C.filtrate} opacity={0.85} />
          {[125, 250, 375, 500].map((m) => (
            <g key={m}>
              <line x1={560} x2={580} y1={330 - (m / 500) * 290} y2={330 - (m / 500) * 290} stroke="#777" />
              <text x={700} y={334 - (m / 500) * 290} fontSize={13}>{m} mL</text>
            </g>
          ))}
        </Hot>
        <Hot id="clock" label="Elapsed time">
          <circle cx={130} cy={260} r={60} fill="#fff" stroke="#999" strokeWidth={3} />
          <line x1={130} y1={260} x2={130 + 46 * Math.sin((simMin / 5) * 2 * Math.PI)} y2={260 - 46 * Math.cos((simMin / 5) * 2 * Math.PI)} stroke="#333" strokeWidth={4} strokeLinecap="round" />
          <text x={130} y={350} textAnchor="middle" fontSize={16} fontWeight={700}>
            {tl.time < 12 ? '0' : Math.min(4, Math.floor(simMin + 1e-6))} min · {Math.round(filtered)} mL
          </text>
        </Hot>
        {showDay > 0 ? (
          <Hot id="urine" label="Urine excreted">
            <g opacity={showDay}>
              <text x={250} y={240} fontSize={20} fontWeight={700}>Per day:</text>
              <rect x={250} y={256} width={260} height={26} rx={6} fill={C.filtrate} />
              <text x={256} y={275} fontSize={14} fontWeight={700}>≈ 180 L filtered</text>
              <rect x={250} y={292} width={Math.max(2, (urinePerDay / perDayL) * 260)} height={26} rx={6} fill={C.urine} stroke={C.filtrateDeep} />
              <text x={256 + Math.max(2, (urinePerDay / perDayL) * 260) + 4} y={311} fontSize={14} fontWeight={700}>
                {urinePerDay.toFixed(1)} L urine
              </text>
            </g>
          </Hot>
        ) : null}
        <Lbl id="beaker" x={625} y={20} text="Filtrate formed" />
      </svg>
    </DiagramShell>
  );
}
