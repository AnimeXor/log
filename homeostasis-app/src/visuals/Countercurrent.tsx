import { useEffect, useRef, useState } from 'react';
import { DiagramShell, Hot, type DiagramItem } from '../components/diagram/Diagram';
import { Icon } from '../components/ui';
import { osmColor } from '../lib/palette';
import { C } from '../lib/palette';
import { prefersReducedMotion } from '../lib/useTimeline';

/** Classic textbook (Guyton-style) discrete model of countercurrent multiplication. */
export const LEVELS = 6;
export const SINGLE_EFFECT = 200;

export interface CCState {
  d: number[]; // descending limb fluid (= interstitium at that level: water equilibrates)
  a: number[]; // ascending limb fluid
  phase: 'pump' | 'flow';
  cycle: number;
  last: 'pump' | 'flow' | null;
}

export const initialCC = (): CCState => ({ d: Array(LEVELS).fill(300), a: Array(LEVELS).fill(300), phase: 'pump', cycle: 0, last: null });

/** Single effect: NaCl pumped out of the ascending limb until a 200 mOsm difference exists at each level (solute conserved). */
export function pump(s: CCState): CCState {
  const d = s.d.slice();
  const a = s.a.slice();
  for (let i = 0; i < LEVELS; i++) {
    const tot = d[i]! + a[i]!;
    d[i] = (tot + SINGLE_EFFECT) / 2;
    a[i] = (tot - SINGLE_EFFECT) / 2;
  }
  return { ...s, d, a, phase: 'flow', last: 'pump' };
}

/** Flow: fluid advances one level; new 300 mOsm fluid enters from the PCT; hairpin fluid turns into the ascending limb. */
export function flow(s: CCState): CCState {
  const d = s.d.slice();
  const a = s.a.slice();
  const nd = d.slice();
  const na = a.slice();
  for (let i = LEVELS - 1; i > 0; i--) nd[i] = d[i - 1]!;
  nd[0] = 300;
  for (let i = 0; i < LEVELS - 1; i++) na[i] = a[i + 1]!;
  na[LEVELS - 1] = d[LEVELS - 1]!;
  return { d: nd, a: na, phase: 'pump', cycle: s.cycle + 1, last: 'flow' };
}

const STEADY: CCState = { d: [400, 560, 720, 880, 1040, 1200], a: [200, 360, 520, 680, 840, 1000], phase: 'pump', cycle: -1, last: null };

const ITEMS: DiagramItem[] = [
  { id: 'desc', name: 'Descending limb', essential: true, what: 'Water-permeable, little NaCl permeability.', does: 'Water leaves until the fluid matches the surrounding interstitium.' },
  { id: 'asc', name: 'Ascending limb', essential: true, what: 'Water-impermeable; pumps NaCl out (thick part).', does: 'Creates the “single effect”: ~200 mOsm difference between itself and the interstitium at each level.' },
  { id: 'int', name: 'Medullary interstitium', essential: true, what: 'Tissue fluid shared by both limbs (and the collecting duct).', does: 'Its osmolarity is what the gradient refers to.' },
];

export function Countercurrent() {
  const [hist, setHist] = useState<CCState[]>([initialCC()]);
  const [auto, setAuto] = useState(false);
  const s = hist[hist.length - 1]!;
  const lastAction = s.last;
  const steady = s.cycle === -1;
  const timer = useRef<number | null>(null);

  const doStep = () => {
    setHist((h) => {
      const cur = h[h.length - 1]!;
      if (cur.cycle === -1) return h;
      const next = cur.phase === 'pump' ? pump(cur) : flow(cur);
      return [...h, next].slice(-200);
    });
  };
  useEffect(() => {
    if (!auto) return;
    timer.current = window.setInterval(doStep, prefersReducedMotion() ? 1200 : 700);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [auto]);
  useEffect(() => {
    if (s.cycle >= 8 && auto) setAuto(false);
  }, [s.cycle, auto]);

  const top = 70;
  const h = 64;
  const caption = steady
    ? 'After many cycles (real kidney): interstitium ≈ 300 at the cortex edge rising to ≈ 1,200 mOsm at the papilla; fluid leaving the loop is dilute (~100 mOsm after the cortical thick limb). The simple model overshoots because it ignores solute removal by the vasa recta.'
    : lastAction == null
      ? 'Start: everything ≈ 300 mOsm. Press “Next step” to run the two alternating steps.'
      : lastAction === 'pump'
        ? 'PUMP (single effect): the ascending limb pumps NaCl out into the interstitium until it is 200 mOsm lower than the interstitium at each level. Water leaves the descending limb so its fluid matches the interstitium.'
        : 'FLOW: new 300 mOsm fluid enters from the PCT; everything shifts one level; concentrated fluid from the bottom turns the hairpin into the ascending limb. Repeat → the bottom gets saltier each cycle.';

  return (
    <DiagramShell
      title="Countercurrent multiplication: how the loop BUILDS the gradient"
      viewing="Schematic, unrolled loop of Henle: descending limb on the left, ascending limb on the right, the shared interstitium in between. Six depth levels from the corticomedullary border (top) to the papilla (bottom). Numbers are mOsm."
      items={ITEMS}
      viewBoxWidth={760}
      caption={caption}
      note="Model assumption: classic discrete teaching model (single effect = 200 mOsm, equal volumes, descending fluid equilibrates with interstitium). The first cycles reproduce the standard textbook figure; the real steady state is limited by vasa recta washout and transporter capacity."
      controls={
        <>
          <button type="button" className="btn btn--primary" onClick={doStep} disabled={steady}>
            <Icon name="next" /> Next step ({s.phase === 'pump' ? 'Pump' : 'Flow'})
          </button>
          <button type="button" className="btn" onClick={() => setHist((h) => (h.length > 1 ? h.slice(0, -1) : h))} disabled={hist.length <= 1}>
            <Icon name="prev" /> Step back
          </button>
          <button type="button" className="btn" onClick={() => setAuto((v) => !v)} disabled={steady}>
            <Icon name={auto ? 'pause' : 'play'} /> {auto ? 'Pause' : 'Auto-run 8 cycles'}
          </button>
          <button type="button" className="btn" onClick={() => { setAuto(false); setHist([initialCC()]); }}>
            <Icon name="restart" /> Reset
          </button>
          <button type="button" className="btn btn--accent" onClick={() => { setAuto(false); setHist((h) => [...h, STEADY]); }} disabled={steady}>
            Real steady state
          </button>
          <div className="readout">
            <div>
              Cycle<b>{steady ? 'many' : s.cycle}</b>
            </div>
            <div>
              Deepest interstitium<b>{Math.round(s.d[LEVELS - 1]!)} mOsm</b>
            </div>
          </div>
        </>
      }
    >
      <svg viewBox="0 0 760 520" className="svg" role="img" aria-label="Discrete countercurrent multiplier model with descending limb, interstitium and ascending limb">
        <text x={235} y={30} textAnchor="middle" fontSize={14} fontWeight={700}>Descending limb</text>
        <text x={380} y={30} textAnchor="middle" fontSize={14} fontWeight={700}>Interstitium</text>
        <text x={525} y={30} textAnchor="middle" fontSize={14} fontWeight={700}>Ascending limb</text>
        <text x={235} y={48} textAnchor="middle" fontSize={11} className="svg-muted">water OUT · NaCl stays</text>
        <text x={525} y={48} textAnchor="middle" fontSize={11} className="svg-muted">NaCl OUT · waterproof</text>
        {/* inflow / outflow */}
        <path d="M235 -2 L235 66" stroke={C.filtrateDeep} strokeWidth={3} markerEnd="url(#cc-ah)" />
        <path d="M525 66 L525 -2" stroke={C.filtrateDeep} strokeWidth={3} markerEnd="url(#cc-ah)" />
        <text x={120} y={58} fontSize={12}>from PCT (300)</text>
        <text x={560} y={58} fontSize={12}>to DCT</text>
        <defs>
          <marker id="cc-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0L10 5L0 10z" fill={C.filtrateDeep} />
          </marker>
          <marker id="cc-ahn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0L10 5L0 10z" fill={C.na} />
          </marker>
          <marker id="cc-ahw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0L10 5L0 10z" fill={C.water} />
          </marker>
        </defs>
        {Array.from({ length: LEVELS }, (_, i) => {
          const y = top + i * h;
          const dv = s.d[i]!;
          const av = s.a[i]!;
          return (
            <g key={i}>
              <Hot id="desc" label="Descending limb">
                <rect x={200} y={y} width={70} height={h - 4} rx={6} fill={osmColor(dv)} stroke="#7a5a2a" />
                <text x={235} y={y + h / 2 + 5} textAnchor="middle" fontSize={16} fontWeight={700}>{Math.round(dv)}</text>
              </Hot>
              <Hot id="int" label="Interstitium">
                <rect x={280} y={y} width={200} height={h - 4} fill={osmColor(dv)} opacity={0.85} />
                <text x={380} y={y + h / 2 + 5} textAnchor="middle" fontSize={16} fontWeight={700}>{Math.round(dv)}</text>
              </Hot>
              <Hot id="asc" label="Ascending limb">
                <rect x={490} y={y} width={70} height={h - 4} rx={6} fill={osmColor(av)} stroke="#7a5a2a" strokeWidth={3} />
                <text x={525} y={y + h / 2 + 5} textAnchor="middle" fontSize={16} fontWeight={700}>{Math.round(av)}</text>
              </Hot>
              {lastAction === 'pump' ? (
                <>
                  <line x1={488} y1={y + h / 2 - 8} x2={452} y2={y + h / 2 - 8} stroke={C.na} strokeWidth={3} markerEnd="url(#cc-ahn)" />
                  <line x1={272} y1={y + h / 2 + 10} x2={306} y2={y + h / 2 + 10} stroke={C.water} strokeWidth={3} markerEnd="url(#cc-ahw)" />
                </>
              ) : null}
            </g>
          );
        })}
        {/* hairpin */}
        <path d={`M235 ${top + LEVELS * h - 4} Q235 ${top + LEVELS * h + 40} 380 ${top + LEVELS * h + 40} Q525 ${top + LEVELS * h + 40} 525 ${top + LEVELS * h - 4}`} fill="none" stroke={C.filtrateDeep} strokeWidth={6} />
        <text x={380} y={top + LEVELS * h + 30} textAnchor="middle" fontSize={12} className="svg-muted">hairpin (papilla side)</text>
        <text x={40} y={top + 20} fontSize={12} className="svg-muted">cortex edge</text>
        <text x={40} y={top + LEVELS * h - 10} fontSize={12} className="svg-muted">deep medulla</text>
      </svg>
    </DiagramShell>
  );
}
