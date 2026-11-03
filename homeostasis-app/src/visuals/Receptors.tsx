import { useMemo, useState, type ReactElement } from 'react';
import { DiagramShell, Hot, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline } from '../lib/useTimeline';
import { lerp, clamp, progress, seeded } from '../lib/geometry';
import { C } from '../lib/palette';
import { Segmented } from '../components/ui';

type Stim = 'light' | 'press' | 'stretch' | 'flutter' | 'vibration';
type Rec = 'merkel' | 'meissner' | 'ruffini' | 'pacinian';
const DUR = 4;
const ON = 0.6;
const OFF = 3.0;

const STIM_LABEL: Record<Stim, string> = { light: 'Light touch', press: 'Sustained pressure', stretch: 'Skin stretch', flutter: 'Flutter (30 Hz)', vibration: 'Vibration (250 Hz)' };
const REC_NAME: Record<Rec, string> = { merkel: 'Merkel (SA-I)', meissner: 'Meissner (RA-I)', ruffini: 'Ruffini (SA-II)', pacinian: 'Pacinian (RA-II)' };

/** Stimulus amplitude 0..1 at time t (ramped on/off). */
function stimulus(s: Stim, t: number): number {
  const env = progress(t, ON, ON + 0.08) * (1 - progress(t, OFF, OFF + 0.08));
  if (s === 'vibration') return env * (0.5 + 0.5 * Math.sin(2 * Math.PI * 250 * t));
  if (s === 'flutter') return env * (0.5 + 0.5 * Math.sin(2 * Math.PI * 30 * t));
  if (s === 'light') return env * 0.35;
  return env;
}

/**
 * Illustrative firing rate (spikes/s). Slowly adapting (SA) receptors follow sustained stimulus;
 * rapidly adapting (RA) receptors respond to change (onset/offset) or oscillation in their preferred band.
 */
function rate(r: Rec, s: Stim, t: number): number {
  const sustained = progress(t, ON, ON + 0.08) * (1 - progress(t, OFF, OFF + 0.02));
  const onset = Math.exp(-Math.max(0, t - ON) / 0.06) * (t >= ON ? 1 : 0);
  const offset = Math.exp(-Math.max(0, t - OFF) / 0.06) * (t >= OFF ? 1 : 0);
  const trans = onset + offset;
  switch (r) {
    case 'merkel':
      if (s === 'press') return sustained * (40 + 90 * onset);
      if (s === 'light') return sustained * (14 + 50 * onset);
      if (s === 'flutter') return sustained * 12;
      if (s === 'stretch') return sustained * 4;
      return sustained * 4;
    case 'meissner':
      if (s === 'flutter') return sustained * 30;
      if (s === 'light' || s === 'press') return 90 * trans;
      if (s === 'vibration') return sustained * 4;
      return 0;
    case 'ruffini':
      if (s === 'stretch') return sustained * (35 + 20 * onset);
      if (s === 'press') return sustained * 8;
      return 0;
    case 'pacinian':
      if (s === 'vibration') return sustained * 220;
      if (s === 'press' || s === 'light') return 140 * trans;
      if (s === 'flutter') return sustained * 6;
      return 0;
  }
}

function spikesFor(r: Rec, s: Stim): number[] {
  const out: number[] = [];
  let acc = seeded(r.length + s.length) * 0.5;
  const dt = 0.0005;
  for (let t = 0; t < DUR; t += dt) {
    acc += rate(r, s, t) * dt;
    if (acc >= 1) {
      out.push(t);
      acc -= 1;
    }
  }
  return out;
}

const ITEMS: DiagramItem[] = [
  { id: 'merkel', name: 'Merkel cell–neurite complex (SA-I)', essential: true, what: 'In the stratum basale; small receptive field.', does: 'Sustained light pressure, edges, shape and texture — keeps firing while pressed (slowly adapting).', mcat: 'NOT deep pressure (A27).' },
  { id: 'meissner', name: 'Meissner corpuscle (RA-I)', essential: true, what: 'In dermal papillae; small receptive field.', does: 'Light touch and low-frequency flutter — fires at onset/offset (rapidly adapting).' },
  { id: 'ruffini', name: 'Ruffini ending (SA-II)', essential: true, what: 'Spindle capsule in reticular dermis.', does: 'Skin stretch — sustained firing.' },
  { id: 'pacinian', name: 'Pacinian corpuscle (RA-II)', essential: true, what: 'Onion-like lamellae around a nerve ending, deep dermis/hypodermis.', does: 'Deep pressure and high-frequency vibration; lamellae filter out steady pressure so it signals only change.' },
];

export function Receptors() {
  const tl = useTimeline({ duration: DUR, loop: true, autoplay: true });
  const [stim, setStim] = useState<Stim>('press');
  const recs: Rec[] = ['merkel', 'meissner', 'ruffini', 'pacinian'];
  const trains = useMemo(() => Object.fromEntries(recs.map((r) => [r, spikesFor(r, stim)])) as Record<Rec, number[]>, [stim]);
  const t = tl.time;
  const X0 = 240;
  const X1 = 840;
  const tx = (tt: number) => X0 + (tt / DUR) * (X1 - X0);
  // stimulus trace
  let trace = '';
  for (let i = 0; i <= 600; i++) {
    const tt = (i / 600) * DUR;
    trace += `${i ? 'L' : 'M'}${tx(tt).toFixed(1)} ${(70 - stimulus(stim, tt) * 40).toFixed(1)}`;
  }
  // Pacinian lamellae deformation ∝ rate of change of stimulus (steady pressure is redistributed by the lamellae)
  const dS = Math.abs(stimulus(stim === 'vibration' ? 'vibration' : stim, t + 0.01) - stimulus(stim, t)) / 0.01;
  const coreSquash = clamp(dS / 12, 0, 1) * (stim === 'stretch' ? 0 : 1);
  const outerSquash = stimulus(stim, t) * (stim === 'stretch' ? 0 : 1);

  const rows: ReactElement[] = recs.map((r, i) => {
    const y = 130 + i * 92;
    const spikes = trains[r].filter((s) => s <= t);
    const firing = spikes.length && t - spikes[spikes.length - 1]! < 0.03;
    return (
      <Hot key={r} id={r} label={REC_NAME[r]}>
        <rect x={10} y={y - 34} width={X1 + 10} height={78} rx={10} fill={firing ? '#fff6dc' : 'transparent'} />
        <text x={24} y={y + 4} fontSize={15} fontWeight={700}>{REC_NAME[r]}</text>
        <line x1={X0} x2={X1} y1={y + 20} y2={y + 20} stroke="#ccc" />
        {spikes.map((s, k) => (
          <line key={k} x1={tx(s)} x2={tx(s)} y1={y + 20} y2={y - 18} stroke="#b07a10" strokeWidth={1.4} />
        ))}
        <text x={X1 + 6} y={y + 24} fontSize={11} className="svg-muted" textAnchor="start">{spikes.length}</text>
      </Hot>
    );
  });

  return (
    <DiagramShell
      title="What each mechanoreceptor detects (and how fast it adapts)"
      viewing="Top trace: the stimulus applied to the skin over 4 seconds (on at 0.6 s, off at 3.0 s). Each row: action potentials (spikes) in that receptor’s nerve fibre. Right inset: a Pacinian corpuscle cut across."
      items={ITEMS}
      viewBoxWidth={960}
      caption={
        stim === 'press'
          ? 'Sustained pressure: Merkel keeps firing (slowly adapting); Meissner and Pacinian fire only at ON and OFF (rapidly adapting); Ruffini barely responds.'
          : stim === 'light'
            ? 'Light touch: Meissner responds at onset/offset; Merkel gives weaker sustained firing.'
            : stim === 'stretch'
              ? 'Skin stretch: Ruffini endings fire steadily throughout.'
              : stim === 'flutter'
                ? 'Low-frequency flutter (~30 Hz): Meissner corpuscles follow each cycle.'
                : 'High-frequency vibration (250 Hz): Pacinian corpuscles fire vigorously — their specialty.'
      }
      controls={
        <>
          <Segmented<Stim>
            label="Stimulus"
            value={stim}
            onChange={setStim}
            options={(Object.keys(STIM_LABEL) as Stim[]).map((s) => ({ value: s, label: STIM_LABEL[s] }))}
          />
        </>
      }
      note="Firing patterns are schematic illustrations of slowly vs rapidly adapting behaviour, not recordings. Frequencies: Meissner best ~10–50 Hz; Pacinian best ~200–300 Hz (approximate)."
    >
      <svg viewBox="0 0 960 520" className="svg" role="img" aria-label="Stimulus trace with spike trains from Merkel, Meissner, Ruffini and Pacinian receptors">
        <text x={24} y={56} fontSize={14} fontWeight={700}>Stimulus</text>
        <text x={24} y={74} fontSize={12} className="svg-muted">{STIM_LABEL[stim]}</text>
        <path d={trace} fill="none" stroke="#2f6fe0" strokeWidth={stim === 'vibration' ? 0.6 : 2} />
        <line x1={tx(t)} x2={tx(t)} y1={24} y2={500} stroke="#b4462f" strokeWidth={1.5} opacity={0.6} />
        {rows}
        <text x={tx(ON)} y={510} fontSize={11} textAnchor="middle">ON</text>
        <text x={tx(OFF)} y={510} fontSize={11} textAnchor="middle">OFF</text>
        {/* Pacinian inset */}
        <g transform="translate(905 60)">
          {[34, 28, 22, 16, 10].map((r, k) => (
            <ellipse key={k} cx={0} cy={0} rx={lerp(r * 0.9, r * 0.9 * (1 + 0.15 * outerSquash), k / 4 > 0.6 ? 0 : 1)} ry={r * (1 - 0.12 * outerSquash * (1 - k / 5))} fill={k === 0 ? '#f5e8c8' : 'none'} stroke="#a88a2a" strokeWidth={1.2} />
          ))}
          <ellipse cx={0} cy={0} rx={5 * (1 + 0.6 * coreSquash)} ry={5 * (1 - 0.5 * coreSquash)} fill={coreSquash > 0.2 ? '#ff8a3d' : C.nerve} />
          <text x={0} y={52} fontSize={10} textAnchor="middle">Pacinian</text>
          <text x={0} y={64} fontSize={9} textAnchor="middle" className="svg-muted">core deforms only</text>
          <text x={0} y={75} fontSize={9} textAnchor="middle" className="svg-muted">when stimulus changes</text>
        </g>
      </svg>
    </DiagramShell>
  );
}

/** Exposed for unit tests. */
export const __test = { rate, stimulus, spikesFor };
