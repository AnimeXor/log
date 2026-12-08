import { useState } from 'react';
import { mustEl, ELEMENTS } from '../model/elements';
import { ease, lerp, seg } from '../model/timeline';
import { CLASS_FILL } from '../components/PeriodicTable';
import { AnimatedScene, Figure, Label, LegendDot, stageProgress, atOrAfter, hash01, ShellAtom, ringRadii } from './kit';
import { STAIR } from './tableScenes';
import { CELL, PAD_L, PAD_T, PeriodicTable, type Styler } from '../components/PeriodicTable';

/* ------------------------------------------------------------------ compact sketch */
const COLX: Record<number, number> = { 1: 0, 2: 1, 13: 3.6, 14: 4.6, 15: 5.6, 16: 6.6, 17: 7.6, 18: 8.6 };
type Step = { id: string; label: string; dur: number; cap: string; simple: string; syms: string[]; tm?: boolean; u?: boolean; xe?: boolean };
const PART1: Step[] = [
  { id: 'hhe', label: 'H and He', dur: 2.5, cap: 'Start with hydrogen and helium: the whole first period.', simple: 'Row one: just H and He.', syms: ['H', 'He'] },
  { id: 'p2', label: 'Period 2', dur: 4, cap: 'Period 2 across: Li, Be, B, C, N, O, F, Ne.', simple: 'Row two has eight: Li Be B C N O F Ne.', syms: ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'] },
  { id: 'p3', label: 'Period 3', dur: 4, cap: 'Period 3: Na, Mg, then Al, Si, P, S, Cl. At the end of the row he first says “xenon”…', simple: 'Row three: Na Mg Al Si P S Cl…', syms: ['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl'], xe: true },
  { id: 'ar', label: 'Argon (corrected)', dur: 3, cap: '…and immediately corrects it to argon. Period 3 ends with Ar; xenon belongs two rows lower.', simple: 'Oops: the last one in row three is argon.', syms: ['Ar'] },
  { id: 'kca', label: 'K and Ca', dur: 2.5, cap: 'Potassium and calcium sit below sodium and magnesium.', simple: 'K and Ca go under Na and Mg.', syms: ['K', 'Ca'] },
  { id: 'right', label: 'Br, I, Kr, Xe', dur: 3.5, cap: 'Bromine and iodine go below chlorine; krypton and xenon below argon.', simple: 'Br and I under Cl; Kr and Xe under Ar.', syms: ['Br', 'I', 'Kr', 'Xe'] },
  { id: 'tm', label: 'Transition metals', dur: 3.5, cap: 'The transition metals fill the middle block, which begins in period 4. Crossing period 4 from K and Ca you pass through it to reach Br.', simple: 'The big middle block is the transition metals. It starts in row four.', syms: [], tm: true },
  { id: 'fr', label: 'Francium', dur: 3, cap: 'Francium is the lower-left landmark of group 1. Get this compact section down from memory.', simple: 'Francium is in the bottom-left corner.', syms: ['Fr'] },
];
const PART2: Step[] = [
  { id: 'top', label: 'H to Ne', dur: 4, cap: 'H and He, then Li, Be, B, C, N, O, F, Ne.', simple: 'The first two rows.', syms: ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'] },
  { id: 'hal', label: 'Halogens F → I', dur: 3, cap: 'Down the halogen column from F: Cl, Br, I.', simple: 'Down from fluorine: Cl, Br, I.', syms: ['Cl', 'Br', 'I'] },
  { id: 'p3', label: 'Al to S', dur: 3, cap: 'Fill in Al, Si, P and S to the left of Cl in period 3.', simple: 'Add Al Si P S next to Cl.', syms: ['Al', 'Si', 'P', 'S'] },
  { id: 'namg', label: 'Na and Mg', dur: 2.5, cap: 'Add Na and Mg on the left of that row.', simple: 'Add Na and Mg on the left.', syms: ['Na', 'Mg'] },
  { id: 'fr', label: 'Francium', dur: 2.5, cap: 'Francium marks the lower left.', simple: 'Francium at the bottom left.', syms: ['Fr'] },
  { id: 'u', label: 'Uranium', dur: 3, cap: 'Uranium sits down in the actinide row (f-block), shown below the main table.', simple: 'Uranium lives in the bottom strip.', syms: ['U'], u: true },
];

export function SketchScene({ preset = 'part1' }: { preset?: string }) {
  const steps = preset === 'part2' ? PART2 : PART1;
  const [drill, setDrill] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const all = steps.flatMap((s) => s.syms);
  return (
    <AnimatedScene rows={steps.map((s) => [s.id, s.label, s.dur, s.cap, s.simple] as const)}
      legend={<><LegendDot color={CLASS_FILL.metal} square>Metal</LegendDot><LegendDot color={CLASS_FILL.metalloid} square>Metalloid</LegendDot><LegendDot color={CLASS_FILL.nonmetal} square>Nonmetal</LegendDot></>}
      controls={
        <div className="ctrl-row">
          <label className="toggle"><input type="checkbox" checked={drill} onChange={(e) => { setDrill(e.target.checked); setShown({}); }} />Memory drill: hide the symbols</label>
          {drill ? <><button className="btn" onClick={() => setShown(Object.fromEntries(all.map((s) => [s, true])))}>Reveal all</button><button className="btn ghost" onClick={() => setShown({})}>Hide all</button><span className="muted small">Say each symbol, then tap to check.</span></> : null}
        </div>
      }
      note="A compact sketch, not the full table: the transition-metal block is drawn as one band. Colors follow metal / metalloid / nonmetal.">
      {(tl) => (
        <Figure height={(w) => { const cs = Math.min(54, (w - 24) / 9.6); return cs * (preset === 'part2' ? 8.9 : 7.3) + 40; }} label={`Compact periodic table sketch, ${preset === 'part2' ? 'Part 2' : 'Part 1'} version`}>
          {(W) => {
            const cs = Math.min(54, (W - 24) / 9.6);
            const ox = (W - cs * 9.6) / 2, oy = 14;
            const cellX = (g: number) => ox + COLX[g] * cs;
            const cellY = (p: number) => oy + (p - 1) * cs;
            const visibleAt = (sym: string) => {
              const i = steps.findIndex((s) => s.syms.includes(sym));
              if (i < 0) return 0;
              const st = tl.stages[i];
              const k = steps[i].syms.indexOf(sym);
              const n = steps[i].syms.length;
              return ease(seg(tl.t, st.start + (k / n) * (st.end - st.start) * 0.8, st.start + ((k + 1) / n) * (st.end - st.start) * 0.8));
            };
            const tmP = (() => { const i = steps.findIndex((s) => s.tm); return i < 0 ? 0 : ease(stageProgress(tl, steps[i].id)); })();
            const xeStage = steps.findIndex((s) => s.xe);
            const showXeMistake = xeStage >= 0 && tl.stage === xeStage && stageProgress(tl, steps[xeStage].id) > 0.75;
            const fs = Math.max(11, cs * 0.36);
            return (
              <g>
                {[1, 2, 3, 4, 5, 6, 7].map((p) => <text key={p} x={ox - 6} y={cellY(p) + cs / 2 + 4} textAnchor="end" fontSize={10} className="svg-txt2">{p}</text>)}
                {tmP > 0 ? (
                  <g opacity={tmP}>
                    <rect x={ox + 2 * cs + 2} y={cellY(4) + 2} width={1.6 * cs - 4} height={4 * cs - 4} rx={6} fill="var(--metal-bg)" stroke="var(--metal)" strokeDasharray="5 4" />
                    <text x={ox + 2.8 * cs} y={cellY(5.5) + 4} textAnchor="middle" fontSize={Math.max(10, cs * 0.24)} fontWeight={700} className="svg-txt" transform={`rotate(-90 ${ox + 2.8 * cs} ${cellY(5.5)})`}>transition metals</text>
                  </g>
                ) : null}
                {all.map((sym) => {
                  const e = mustEl(sym);
                  const v = visibleAt(sym);
                  if (v <= 0) return null;
                  const isU = sym === 'U';
                  const x = isU ? ox + 4.6 * cs : cellX(e.group);
                  const y = isU ? oy + 7.6 * cs + 4 : cellY(e.period);
                  const hidden = drill && !shown[sym];
                  return (
                    <g key={sym} opacity={v} transform={`translate(0 ${(1 - v) * -8})`} role={drill ? 'button' : undefined} tabIndex={drill ? 0 : undefined}
                      aria-label={drill ? (hidden ? `Hidden element at period ${e.period}, group ${e.group}: reveal` : `${e.name}`) : undefined}
                      onClick={drill ? () => setShown((s) => ({ ...s, [sym]: !s[sym] })) : undefined}
                      onKeyDown={drill ? (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setShown((s) => ({ ...s, [sym]: !s[sym] })); } } : undefined}
                      style={drill ? { cursor: 'pointer' } : undefined}>
                      <rect x={x + 1.5} y={y + 1.5} width={cs - 3} height={cs - 3} rx={5} fill={hidden ? 'var(--panel2)' : CLASS_FILL[e.cls]} stroke={hidden ? 'var(--line2)' : 'none'} strokeDasharray={hidden ? '4 3' : undefined} />
                      <text x={x + cs / 2} y={y + cs / 2 + fs * 0.36} textAnchor="middle" fontSize={fs} className="tile-sym" style={{ fill: hidden ? 'var(--ink2)' : '#fff' }}>{hidden ? '?' : sym}</text>
                    </g>
                  );
                })}
                {showXeMistake ? (
                  <g>
                    <rect x={cellX(18) + 1.5} y={cellY(3) + 1.5} width={cs - 3} height={cs - 3} rx={5} fill="var(--bad-bg)" stroke="var(--bad)" />
                    <text x={cellX(18) + cs / 2} y={cellY(3) + cs / 2 + fs * 0.36} textAnchor="middle" fontSize={fs} className="tile-sym" style={{ fill: 'var(--bad)' }}>Xe?</text>
                  </g>
                ) : null}
                {steps.some((s) => s.u) && atOrAfter(tl, 'u') ? (
                  <g>
                    <rect x={ox + 2 * cs} y={oy + 7.6 * cs + 2} width={6.6 * cs} height={cs} rx={6} fill="none" stroke="var(--line2)" strokeDasharray="4 4" />
                    <text x={ox + 2 * cs + 6} y={oy + 7.6 * cs + cs / 2 + 4} fontSize={11} className="svg-txt2">actinides</text>
                  </g>
                ) : null}
                {atOrAfter(tl, steps[steps.length - 1].id) && !drill ? <Label x={W / 2} y={oy + (preset === 'part2' ? 8.6 : 7) * cs + 22} text="Can you redraw this from memory? Turn on the drill." size={12} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ families */
export function FamiliesScene({ preset = 'names' }: { preset?: string }) {
  if (preset === 'examples') return <FamilyExamples />;
  if (preset === 'phases') return <HalogenPhases />;
  return <FamilyNames />;
}

const FAMILIES: Array<{ name: string; group: string; syms: string[]; val: string; ion: string; note: string; lecture: boolean }> = [
  { name: 'Alkali metals', group: 'Group 1', syms: ['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr'], val: '1 (ns¹)', ion: '+1', note: 'Starts at lithium. Hydrogen sits in group 1 but is a nonmetal.', lecture: true },
  { name: 'Alkaline earth metals', group: 'Group 2', syms: ['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra'], val: '2 (ns²)', ion: '+2', note: 'Starts at beryllium.', lecture: true },
  { name: 'Transition metals', group: 'Groups 3–12', syms: ['Sc', 'Fe', 'Cu', 'Zn'], val: 'varies (d-block)', ion: 'often several', note: 'Fill (n−1)d; many have more than one oxidation state.', lecture: true },
  { name: 'Boron, carbon and nitrogen groups', group: 'Groups 13–15', syms: ['B', 'C', 'N', 'Al', 'Si', 'P'], val: '3, 4, 5', ion: 'varies', note: 'Valence counts given in the lecture; family names not needed.', lecture: false },
  { name: 'Chalcogens', group: 'Group 16', syms: ['O', 'S', 'Se', 'Te'], val: '6 (ns² np⁴)', ion: '−2', note: 'Starts at oxygen.', lecture: true },
  { name: 'Halogens', group: 'Group 17', syms: ['F', 'Cl', 'Br', 'I'], val: '7 (ns² np⁵)', ion: '−1', note: 'Starts at fluorine; diatomic as elements (F₂, Cl₂, Br₂, I₂).', lecture: true },
  { name: 'Noble gases', group: 'Group 18', syms: ['He', 'Ne', 'Ar', 'Kr', 'Xe'], val: '8 (He: 2)', ion: 'rarely any', note: 'Filled valence shells; react very little (some do form compounds).', lecture: true },
];

function FamilyNames() {
  return (
    <div className="scene">
      <div className="review-grid">
        {FAMILIES.map((f) => (
          <div className="review-card" key={f.name} style={f.lecture ? undefined : { borderStyle: 'dashed' }}>
            <div className="muted small">{f.group}{f.lecture ? '' : ' · not named in the lecture'}</div>
            <h3>{f.name}</h3>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {f.syms.map((s) => { const e = mustEl(s); return <span key={s} title={e.name} style={{ width: 36, height: 36, borderRadius: 6, display: 'grid', placeItems: 'center', background: CLASS_FILL[e.cls], color: '#fff', font: '700 14px/1 var(--font-display)' }}>{s}</span>; })}
            </div>
            <div className="small"><b>Valence electrons:</b> {f.val} · <b>Typical ion:</b> {f.ion}</div>
            <div className="small muted">{f.note}</div>
          </div>
        ))}
      </div>
      <p className="scene-note">Same column → same outer arrangement → similar behavior. Reactivity still changes in degree down a group (accuracy note A1).</p>
    </div>
  );
}

const HAL_COLORS: Record<string, string> = { F: '#c9d46a', Cl: '#9bc53d', Br: '#a33b20', I: '#5b2a86' };
const EX_ROWS = [
  ['diatomic', 'Diatomic halogens', 5, 'Each halogen atom has seven valence electrons. Two atoms share one pair, so the elements exist as F₂, Cl₂, Br₂ and I₂.', 'Halogen atoms pair up in twos.'],
  ['mgo', 'Mg + O', 5, 'Magnesium (2, 8, 2) transfers its two valence electrons to oxygen (2, 6): Mg²⁺ and O²⁻, both with neon’s arrangement.', 'Magnesium hands two electrons to oxygen.'],
  ['cao', 'Ca + O', 4, 'Calcium (group 2) does the same thing: Ca²⁺ and O²⁻. Same group, same 1:1 formula: CaO.', 'Calcium does exactly the same thing.'],
  ['lattice', 'Ionic solid', 4, 'MgO and CaO are ionic solids: lattices of alternating cations and oxide ions, not separate molecules.', 'Lots of these ions stack into a solid.'],
] as const;

function FamilyExamples() {
  return (
    <AnimatedScene rows={EX_ROWS} legend={<><LegendDot color="var(--metal)">Metal</LegendDot><LegendDot color="#e5484d">Oxygen</LegendDot><LegendDot color="#f5b301">Transferred electron</LegendDot></>}
      note="Halogen atom sizes follow covalent radii (Pyykkö); colors are the elements’ approximate real colors. Shell rings are bookkeeping, not orbits.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 340 : 280)} label="Diatomic halogens, then group 2 metals forming oxides">
          {(W, H) => {
            const narrow = W < 560;
            if (tl.stage === 0) {
              const p = ease(stageProgress(tl, 'diatomic') * 1.6);
              const hs = ['F', 'Cl', 'Br', 'I'];
              const cols = narrow ? 2 : 4;
              return (
                <g>
                  {hs.map((s, i) => {
                    const e = mustEl(s);
                    const r = (e.rCov ?? 70) * (narrow ? 0.32 : 0.36);
                    const cx = (W / cols) * ((i % cols) + 0.5), cy = narrow ? 90 + Math.floor(i / cols) * 150 : H / 2;
                    const d = lerp(r * 3, r * 1.25, p);
                    return (
                      <g key={s}>
                        <circle cx={cx - d / 2} cy={cy} r={r} fill={HAL_COLORS[s]} opacity={0.9} />
                        <circle cx={cx + d / 2} cy={cy} r={r} fill={HAL_COLORS[s]} opacity={0.9} />
                        {p > 0.8 ? <><circle cx={cx - 4} cy={cy - 3} r={3.5} className="e-val" /><circle cx={cx + 4} cy={cy - 3} r={3.5} className="e-val" /></> : null}
                        <Label x={cx} y={cy + r + 26} text={p > 0.8 ? `${s}₂` : `${s} + ${s}`} essential size={15} weight={800} />
                      </g>
                    );
                  })}
                </g>
              );
            }
            if (tl.stage === 3) {
              const n = narrow ? 6 : 10, rows = 4, sp = Math.min((W - 40) / n, 50);
              const ox = (W - sp * (n - 1)) / 2, oy = (H - sp * (rows - 1)) / 2;
              return (
                <g>
                  {Array.from({ length: n * rows }, (_, i) => {
                    const c = i % n, r = Math.floor(i / n), m = (c + r) % 2 === 0;
                    return <g key={i}><circle cx={ox + c * sp} cy={oy + r * sp} r={m ? 10 : 17} fill={m ? 'var(--metal)' : '#e5484d'} /><text x={ox + c * sp} y={oy + r * sp + 4} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fff">{m ? '2+' : '2−'}</text></g>;
                  })}
                  <Label x={W / 2} y={16} text="MgO(s) / CaO(s): ionic lattices" essential bg size={14} />
                </g>
              );
            }
            const ca = tl.stage === 2;
            const id = ca ? 'cao' : 'mgo';
            const p = ease(stageProgress(tl, id));
            const mSh = p > 0.95 ? (ca ? [2, 8, 8] : [2, 8]) : (ca ? [2, 8, 8, 2] : [2, 8, 2]);
            const oSh = p > 0.95 ? [2, 8] : [2, 6];
            const xm = W * 0.3, xo = W * 0.72, cy = H / 2;
            const rm = ringRadii(mSh.length, narrow ? 70 : 95, 12), ro = ringRadii(2, narrow ? 50 : 62, 12);
            const from = { x: xm + rm[rm.length - 1], y: cy }, to = { x: xo - ro[1], y: cy };
            return (
              <g>
                <ShellAtom cx={xm} cy={cy} z={ca ? 20 : 12} shells={mSh} radii={rm} rot={tl.t * 0.3} nucleusR={12} electronR={3.4} fade={(s) => (p > 0 && p < 0.95 && s === mSh.length ? 0 : 1)} />
                <ShellAtom cx={xo} cy={cy} z={8} shells={oSh} radii={ro} rot={tl.t * 0.3} nucleusR={11} electronR={3.4} />
                {p > 0 && p < 0.95 ? [0, 1].map((k) => <circle key={k} cx={lerp(from.x, to.x, p)} cy={from.y - 40 * Math.sin(Math.PI * p) + k * 14 - 7} r={6} className="e-track" />) : null}
                <Label x={xm} y={cy - rm[rm.length - 1] - 12} text={p > 0.95 ? (ca ? 'Ca²⁺' : 'Mg²⁺') : (ca ? 'Ca' : 'Mg')} essential size={16} weight={800} />
                <Label x={xo} y={cy - ro[1] - 12} text={p > 0.95 ? 'O²⁻' : 'O'} essential size={16} weight={800} />
                {p > 0.95 ? <Label x={W / 2} y={H - 14} text={ca ? 'CaO: same 1:1 pattern as MgO' : 'MgO: Mg²⁺ + O²⁻'} essential bg size={14} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

const PHASE_ROWS = [
  ['all', 'At room temperature', 7, 'F₂ and Cl₂ are gases, Br₂ is a liquid, I₂ is a solid. Down the group the molecules get bigger and more polarizable, so the attractions between molecules (London dispersion forces) get stronger.', 'Going down the halogens: gas, gas, liquid, solid.'],
  ['hg', 'Also a liquid: mercury', 4, 'Bromine is one of only two elements that are liquid at room temperature; the other is the metal mercury.', 'Mercury is the liquid metal.'],
] as const;

function HalogenPhases() {
  return (
    <AnimatedScene rows={PHASE_ROWS} loop legend={<>{Object.entries(HAL_COLORS).map(([s, c]) => <LegendDot key={s} color={c}>{s}₂</LegendDot>)}</>}
      note="Motion illustrative and slowed: gas molecules fly freely, liquid molecules slide past each other while touching, solid molecules vibrate in place. Colors approximate the real substances.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 466 : 268)} label="Halogens at room temperature: fluorine and chlorine gases, bromine liquid, iodine solid">
          {(W, H) => {
            const narrow = W < 560;
            const hs = ['F', 'Cl', 'Br', 'I'];
            const cols = narrow ? 2 : 4;
            const bw = W / cols - 16, bh = narrow ? 170 : 190;
            const hg = atOrAfter(tl, 'hg');
            return (
              <g>
                {hs.map((s, i) => {
                  const e = mustEl(s);
                  const bx = (W / cols) * (i % cols) + 8, by = narrow ? 10 + Math.floor(i / cols) * (bh + 40) : 10;
                  const phase = e.phase;
                  const n = phase === 'Gas' ? 7 : phase === 'Liquid' ? 14 : 16;
                  const t = tl.t;
                  return (
                    <g key={s}>
                      <rect x={bx} y={by} width={bw} height={bh} rx={10} fill="var(--panel)" stroke="var(--line2)" />
                      {phase === 'Liquid' ? <rect x={bx + 2} y={by + bh * 0.5} width={bw - 4} height={bh * 0.5 - 2} rx={8} fill={HAL_COLORS[s]} opacity={0.25} /> : null}
                      {Array.from({ length: n }, (_, k) => {
                        let x: number, y: number, a: number;
                        if (phase === 'Gas') {
                          const vx = (hash01(k, i) - 0.5) * 60, vy = (hash01(k, i + 9) - 0.5) * 50;
                          const fx = (hash01(k, i + 3) * (bw - 30) + vx * t) % (2 * (bw - 30)), fy = (hash01(k, i + 5) * (bh - 30) + vy * t) % (2 * (bh - 30));
                          const rx = Math.abs(fx < 0 ? fx + 2 * (bw - 30) : fx), ry = Math.abs(fy < 0 ? fy + 2 * (bh - 30) : fy);
                          x = bx + 15 + (rx > bw - 30 ? 2 * (bw - 30) - rx : rx); y = by + 15 + (ry > bh - 30 ? 2 * (bh - 30) - ry : ry); a = t * (1 + hash01(k)) * 2;
                        } else if (phase === 'Liquid') {
                          const c = k % 5, r = Math.floor(k / 5);
                          x = bx + 18 + c * ((bw - 36) / 4) + 6 * Math.sin(t * 1.3 + k); y = by + bh - 22 - r * 22 + 4 * Math.cos(t * 1.1 + k * 2); a = Math.sin(t + k) * 1.2;
                        } else {
                          const c = k % 4, r = Math.floor(k / 4);
                          x = bx + 22 + c * ((bw - 44) / 3) + 1.5 * Math.sin(t * 7 + k); y = by + bh - 24 - r * 26 + 1.5 * Math.cos(t * 6 + k); a = 0.6;
                        }
                        const dx = 6 * Math.cos(a), dy = 6 * Math.sin(a);
                        return <g key={k}><circle cx={x - dx} cy={y - dy} r={7} fill={HAL_COLORS[s]} /><circle cx={x + dx} cy={y + dy} r={7} fill={HAL_COLORS[s]} /></g>;
                      })}
                      <Label x={bx + bw / 2} y={by + bh + 22} text={`${s}₂: ${phase.toLowerCase()}`} essential size={14} weight={800} />
                    </g>
                  );
                })}
                {hg ? <Label x={W / 2} y={H - 10} text="Liquid elements at room temperature: Br₂ and Hg" essential bg size={13} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ staircase */
const STAIR_ROWS = [
  ['line', 'The staircase', 4, 'A stepped line runs from boron down to astatine. Metals are to its left, nonmetals to its right.', 'A zig-zag line splits metals from nonmetals.'],
  ['metalloids', 'Metalloids', 4, 'The metalloids sit along it: B, Si, Ge, As, Sb, Te. They have mixed metallic and nonmetallic properties (silicon is a semiconductor).', 'Elements on the line are “in between”: a bit metal, a bit nonmetal.'],
  ['boundary', 'Boundary cases', 4, 'Polonium and astatine are listed by some sources (and by the lecturer) but classified differently in others. Aluminum touches the line but is a metal.', 'A few elements near the bottom are argued about.'],
  ['group15', 'Group 15 link', 5, 'Nitrogen, phosphorus, arsenic: same column. Arsenic sits directly below phosphorus, which is why arsenate can imitate phosphate (next view).', 'Arsenic is right under phosphorus, so they act alike.'],
] as const;

export function StaircaseScene() {
  return (
    <AnimatedScene rows={STAIR_ROWS} legend={<><LegendDot color={CLASS_FILL.metal} square>Metal</LegendDot><LegendDot color={CLASS_FILL.metalloid} square>Metalloid</LegendDot><LegendDot color={CLASS_FILL.nonmetal} square>Nonmetal</LegendDot><span>Striped: boundary case</span></>}
      note="Metalloid lists vary between sources; B, Si, Ge, As, Sb and Te are the usual six (accuracy note A5).">
      {(tl) => {
        const pLine = ease(stageProgress(tl, 'line'));
        const met = atOrAfter(tl, 'metalloids'), bnd = atOrAfter(tl, 'boundary'), g15 = atOrAfter(tl, 'group15');
        const METALLOIDS = ['B', 'Si', 'Ge', 'As', 'Sb', 'Te'];
        const styler: Styler = (e) => {
          if (e.y > 7) return { fill: 'var(--panel2)', ink: 'var(--ink3)', opacity: 0.4 };
          if (METALLOIDS.includes(e.symbol)) return met ? { fill: CLASS_FILL.metalloid, ink: '#fff' } : { fill: 'var(--panel2)', ink: 'var(--ink2)' };
          if (e.boundary) return bnd ? { fill: CLASS_FILL[e.cls], ink: '#fff', hatch: true } : { fill: 'var(--panel2)', ink: 'var(--ink2)' };
          return met ? { fill: CLASS_FILL[e.cls], ink: '#fff', opacity: 0.55 } : { fill: 'var(--panel2)', ink: 'var(--ink2)' };
        };
        const hl = (e: { symbol: string; group: number; y: number }) => (g15 ? e.group === 15 && e.y <= 7 : true);
        const len = 13 * CELL;
        return (
          <PeriodicTable styler={styler} highlight={hl} dimOthers={g15} scrollToGroup={15} label="Periodic table with the metal–nonmetal staircase and the metalloids along it"
            overlay={
              <g aria-hidden="true">
                <path d={STAIR} fill="none" stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeDasharray={`${len}`} strokeDashoffset={len * (1 - pLine)} />
                {g15 ? <text x={PAD_L + 14 * CELL + CELL / 2} y={PAD_T + 0.75 * CELL} textAnchor="middle" fontSize={12} fontWeight={800} className="svg-txt">N → P → As</text> : null}
              </g>
            } />
        );
      }}
    </AnimatedScene>
  );
}

export { ELEMENTS };
