import { useMemo, useState } from 'react';
import { ELEMENTS, mustEl } from '../model/elements';
import type { ElementRecord } from '../model/types';
import { parseConfig, ionConfig, shellCounts, formatConfig, electronCount, chargeLabel } from '../model/config';
import { ionRadius } from '../data/ionicRadii';
import { ease, lerp, seg } from '../model/timeline';
import { AnimatedScene, Figure, Label, Arrow, ShellAtom, ringRadii, Cloud, LegendDot, stageProgress, atOrAfter, Nucleus } from './kit';
import { TrendExplorer, type PropKey } from '../components/TrendExplorer';

const ionName = (sym: string, q: number) => `${sym}${chargeLabel(q)}`;
const ionShells = (sym: string, q: number) => shellCounts(ionConfig(parseConfig(mustEl(sym).config), q));
const ionCfg = (sym: string, q: number) => formatConfig(ionConfig(parseConfig(mustEl(sym).config), q), 'shell');

/* ------------------------------------------------------------------ isoelectronic */
export function IsoelectronicScene({ preset = 'problem' }: { preset?: string }) {
  return preset === 'solution' ? <IsoSolution /> : <IsoProblem />;
}

const PROBLEM_START = [
  { sym: 'O', q: -2 }, { sym: 'F', q: -1 }, { sym: 'Mg', q: 2 }, { sym: 'Li', q: 1 },
];

function MiniAtom({ shells, z, size = 64 }: { shells: number[]; z: number; size?: number }) {
  const r = ringRadii(shells.length, size / 2 - 6, 9);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
      <ShellAtom cx={size / 2} cy={size / 2} z={z} shells={shells} radii={r} nucleusR={7} showZ={false} electronR={2.6} />
    </svg>
  );
}

function IsoProblem() {
  const [counted, setCounted] = useState(false);
  const [swapped, setSwapped] = useState(false);
  const species = swapped ? [PROBLEM_START[0], PROBLEM_START[1], { sym: 'Na', q: 1 }, PROBLEM_START[2]] : PROBLEM_START;
  const [order, setOrder] = useState<string[] | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);
  const current = order ?? species.map((s) => ionName(s.sym, s.q));
  const correct = ['Mg²⁺', 'Na⁺', 'F⁻', 'O²⁻'];
  const move = (k: number, d: number) => {
    const j = k + d;
    if (j < 0 || j >= current.length) return;
    const c = [...current];
    [c[k], c[j]] = [c[j], c[k]];
    setOrder(c);
    setChecked(null);
  };
  return (
    <div className="scene iso-problem">
      <p style={{ margin: 0 }}><b>The class problem:</b> rank these ions from smallest to largest. Before ranking, find what they have in common.</p>
      <div className="recall-grid">
        {species.map((s) => {
          const e = mustEl(s.sym);
          const n = electronCount(ionConfig(parseConfig(e.config), s.q));
          const odd = counted && n !== 10;
          return (
            <div key={s.sym} className="flash" style={odd ? { borderColor: 'var(--bad)', background: 'var(--bad-bg)' } : undefined}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <MiniAtom shells={ionShells(s.sym, s.q)} z={e.z} />
                <div>
                  <div style={{ font: '800 24px/1 var(--font-display)' }}>{ionName(s.sym, s.q)}</div>
                  <div className="small muted">{e.z} protons</div>
                </div>
              </div>
              {counted ? <div className="small"><b>{n} electrons</b>: {ionCfg(s.sym, s.q)}{n === 10 ? ' (like neon)' : n === 2 ? ' (like helium)' : ''}</div> : null}
            </div>
          );
        })}
      </div>
      <div className="ctrl-row">
        {!counted ? <button className="btn primary" onClick={() => setCounted(true)}>Step 1: count the electrons</button> : null}
        {counted && !swapped ? (
          <>
            <span className="feedback no" style={{ padding: '8px 12px' }}>Li⁺ has only 2 electrons (1s²). It is not in the neon-like series.</span>
            <button className="btn primary" onClick={() => { setSwapped(true); setOrder(null); setChecked(null); }}>Reset the problem with Na⁺, as the lecturer did</button>
          </>
        ) : null}
      </div>
      {swapped ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <p style={{ margin: 0 }}><b>Step 2:</b> all four now have 10 electrons (1s² 2s² 2p⁶). Order them smallest → largest.</p>
          <ol className="order-list">
            {current.map((it, k) => (
              <li key={it}>
                <span className="n">{k + 1}</span><span>{it}</span>
                <button className="btn icon" disabled={k === 0} onClick={() => move(k, -1)} aria-label={`Move ${it} up`}>↑</button>
                <button className="btn icon" disabled={k === current.length - 1} onClick={() => move(k, 1)} aria-label={`Move ${it} down`}>↓</button>
              </li>
            ))}
          </ol>
          <div className="ctrl-row">
            <button className="btn primary" onClick={() => setChecked(current.join() === correct.join())}>Check my ranking</button>
            {checked != null ? <span className={`feedback ${checked ? 'ok' : 'no'}`} role="status" style={{ padding: '8px 12px' }}>{checked ? 'Correct: Mg²⁺ < Na⁺ < F⁻ < O²⁻. More protons pulling the same ten electrons → smaller.' : 'Not yet. Hint: same electrons, so the one with the most protons is smallest.'}</span> : null}
          </div>
        </div>
      ) : null}
      <p className="scene-note">The solution is animated in the next stop (“Isoelectronic series”).</p>
    </div>
  );
}

const ISO = [
  { sym: 'O', q: -2 }, { sym: 'F', q: -1 }, { sym: 'Ne', q: 0 }, { sym: 'Na', q: 1 }, { sym: 'Mg', q: 2 },
];
const ISO_ROWS = [
  ['same', 'Same ten electrons', 4, 'O²⁻, F⁻, Ne, Na⁺ and Mg²⁺ all hold 10 electrons as 1s² 2s² 2p⁶: they are isoelectronic.', 'All five have exactly the same ten electrons.'],
  ['protons', 'Different nuclei', 4, 'What differs is the nucleus: +8, +9, +10, +11, +12. Same electrons, increasing pull.', 'But the middles are different: 8, 9, 10, 11, 12 protons.'],
  ['contract', 'Clouds contract', 5, 'More protons pull the same ten electrons in tighter. Shannon ionic radii: O²⁻ 140, F⁻ 133, Na⁺ 102, Mg²⁺ 72 pm.', 'More protons squeeze the same electrons into a smaller ball.'],
  ['rank', 'The ranking', 4, 'Smallest to largest: Mg²⁺ < Na⁺ < F⁻ < O²⁻. In an isoelectronic series, size goes down as nuclear charge goes up.', 'Most protons = smallest. Fewest protons = biggest.'],
] as const;

function IsoSolution() {
  return (
    <AnimatedScene rows={ISO_ROWS} legend={<><LegendDot color="var(--proton)">Nucleus</LegendDot><LegendDot color="var(--electron)">Electron cloud (to scale, Shannon radii)</LegendDot></>}
      note="Ionic radii: Shannon (1976), six-coordinate. Neon has no ionic radius on the same scale (it forms no ion here), so it is shown only for the electron count, not the size comparison.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 610 : 330)} label="Isoelectronic series O2−, F−, Ne, Na+, Mg2+ with ten electrons each">
          {(W, H) => {
            const narrow = W < 560;
            const pP = ease(stageProgress(tl, 'protons'));
            const pC = ease(stageProgress(tl, 'contract'));
            const rank = atOrAfter(tl, 'rank');
            const cols = narrow ? 2 : 5;
            const cellW = W / cols;
            const scale = narrow ? Math.min(0.5, (cellW / 2 - 12) / 140) : Math.min(0.62, (cellW / 2 - 6) / 140);
            const rowH = narrow ? 200 : H;
            return (
              <g>
                {ISO.map((s, i) => {
                  const e = mustEl(s.sym);
                  const col = i % cols, row = Math.floor(i / cols);
                  const cx = cellW * col + cellW / 2;
                  const cy = narrow ? 100 + row * rowH : H / 2 - 20;
                  const ir = s.q === 0 ? null : ionRadius(s.sym, s.q)?.r ?? null;
                  const r0 = 120 * scale;
                  const r = ir == null ? r0 : lerp(r0, ir * scale, pC);
                  const sh = ionShells(s.sym, s.q);
                  const order = ['Mg', 'Na', 'F', 'O'].indexOf(s.sym);
                  return (
                    <g key={s.sym}>
                      <Cloud id={`iso-${s.sym}`} cx={cx} cy={cy} r={r} strength={0.4} />
                      <circle cx={cx} cy={cy} r={r} fill="none" stroke={ir == null ? 'var(--line2)' : 'var(--electron)'} strokeDasharray="4 4" />
                      <ShellAtom cx={cx} cy={cy} z={e.z} shells={sh} radii={[Math.max(14, r * 0.42), Math.max(23, r * 0.82)]} rot={tl.t * 0.4} nucleusR={0} showZ={false} electronR={2.6} />
                      <g opacity={0.35 + 0.65 * pP}><Nucleus cx={cx} cy={cy} z={e.z} r={9} showZ={pP > 0.05} /></g>
                      <Label x={cx} y={cy - Math.max(r, r0) - 10} text={ionName(s.sym, s.q)} essential size={16} weight={800} />
                      <Label x={cx} y={cy + 140 * scale + 20} text={ir == null ? '10 e⁻' : pC > 0.5 ? `10 e⁻ · ${ir} pm` : '10 e⁻'} size={12} bg />
                      {ir == null ? <Label x={cx} y={cy + 140 * scale + 38} text="no ionic radius" size={11} bg /> : null}
                      {rank && order >= 0 ? (
                        <g>
                          <circle cx={cx + Math.max(r, r0) * 0.75} cy={cy - Math.max(r, r0) * 0.75} r={12} fill="var(--accent)" />
                          <text x={cx + Math.max(r, r0) * 0.75} y={cy - Math.max(r, r0) * 0.75 + 4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--accent-ink)">{order + 1}</text>
                        </g>
                      ) : null}
                    </g>
                  );
                })}
                {rank && !narrow ? <Label x={W / 2} y={H - 14} text="1 = smallest: Mg²⁺ < Na⁺ < F⁻ < O²⁻" essential bg size={14} /> : null}
                {rank && narrow ? <><Label x={cellW * 1.5} y={100 + 2 * rowH - 10} text="1 = smallest" essential size={13} /><Label x={cellW * 1.5} y={100 + 2 * rowH + 14} text="Mg²⁺ < Na⁺ < F⁻ < O²⁻" essential bg size={13} /></> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ ion vs atom */
const PAIRS = [
  { sym: 'O', q: -2 }, { sym: 'F', q: -1 }, { sym: 'Cl', q: -1 }, { sym: 'Na', q: 1 }, { sym: 'Mg', q: 2 },
];

export function IonVsAtomScene() {
  const [k, setK] = useState(0);
  return (
    <div>
      <div className="scene" style={{ paddingBottom: 0 }}>
        <div className="ctrl-row">
          <span className="seg" role="group" aria-label="Atom and ion pair">
            {PAIRS.map((p, i) => <button key={p.sym} aria-pressed={i === k} onClick={() => setK(i)}>{p.sym} / {ionName(p.sym, p.q)}</button>)}
          </span>
        </div>
      </div>
      <IonVsAtomInner key={k} sym={PAIRS[k].sym} q={PAIRS[k].q} />
    </div>
  );
}

function IonVsAtomInner({ sym, q }: { sym: string; q: number }) {
  const e = mustEl(sym);
  const ion = ionName(sym, q);
  const rAtom = e.rEmp ?? e.rCalc ?? 100;
  const rIon = ionRadius(sym, q)?.r ?? rAtom;
  const neutral = e.shells;
  const after = ionShells(sym, q);
  const lostShell = after.length < neutral.length;
  const rows = useMemo(() => [
    ['atom', `Neutral ${e.name.toLowerCase()}`, 3, `${e.name}: ${e.z} protons, ${e.z} electrons (${neutral.join(' + ')}). Empirical radius ≈ ${rAtom} pm.`, `This is a normal ${e.name.toLowerCase()} atom.`],
    ['change', q < 0 ? `Gain ${-q} electron${q < -1 ? 's' : ''}` : `Lose ${q} electron${q > 1 ? 's' : ''}`, 4,
      q < 0 ? `${-q} electron${q < -1 ? 's are' : ' is'} added. The nucleus still has only ${e.z} protons, so electron–electron repulsion grows and the cloud spreads.`
        : `${q} electron${q > 1 ? 's leave' : ' leaves'}${lostShell ? `, emptying the whole n = ${neutral.length} shell` : ''}. ${e.z} protons now pull ${e.z - q} electrons.`,
      q < 0 ? 'New electrons crowd in and push each other apart.' : 'The outside electrons leave, so the outside layer is gone.'],
    ['ion', `The ${q < 0 ? 'anion' : 'cation'}`, 4, `${ion}: ${e.z - q} electrons (${ionCfg(sym, q)}). Ionic radius ≈ ${rIon} pm (Shannon). ${q < 0 ? 'Bigger' : 'Smaller'} than the atom.`, q < 0 ? 'The ion is bigger than the atom.' : 'The ion is much smaller than the atom.'],
    ['compare', 'Compare', 4, `Same element, different electron count: anion > neutral atom > cation. ${ion} is ${(rIon / rAtom).toFixed(1)}× the atom’s radius here (two different radius definitions, so treat the ratio as approximate).`, 'Adding electrons makes it bigger; removing them makes it smaller.'],
  ] as const, [e, neutral, rAtom, rIon, q, sym, ion, lostShell]);
  return (
    <AnimatedScene rows={rows} beforeAfter legend={<><LegendDot color="var(--proton)">Nucleus</LegendDot><LegendDot color="var(--core-e)">Core electron</LegendDot><LegendDot color="var(--electron)">Valence electron</LegendDot><LegendDot color="#f5b301">Electron gained or lost</LegendDot></>}
      note="Neutral atoms: Slater empirical radii. Ions: Shannon ionic radii (six-coordinate). They are different definitions, so the comparison is qualitative; the direction (anion bigger, cation smaller) is robust. Shell rings are bookkeeping, not orbits.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 380 : 340)} label={`${e.name} atom versus ${ion} ion`}>
          {(W, H) => {
            const pCh = ease(stageProgress(tl, 'change'));
            const pIon = ease(stageProgress(tl, 'ion'));
            const cmp = atOrAfter(tl, 'compare');
            const maxR = Math.max(rAtom, rIon);
            const sc = Math.min(W * 0.4, H / 2 - 40) / maxR;
            const cx = W / 2, cy = H / 2 + 6;
            const r = lerp(rAtom, rIon, pIon) * sc;
            const shells = pCh < 0.98 ? neutral : after;
            const radii = ringRadii(shells.length, r * 0.9, 12);
            const moving = q < 0 ? -q : q;
            const valR = radii[radii.length - 1];
            return (
              <g>
                <Cloud id={`iva-${sym}`} cx={cx} cy={cy} r={r} strength={0.35} />
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--electron)" strokeDasharray="5 4" />
                {cmp ? <circle cx={cx} cy={cy} r={rAtom * sc} fill="none" stroke="var(--ink)" strokeWidth={2} /> : null}
                <ShellAtom cx={cx} cy={cy} z={e.z} shells={shells} radii={radii} rot={tl.t * 0.4} nucleusR={14} electronR={4} />
                {pCh > 0 && pCh < 0.98 ? Array.from({ length: moving }, (_, j) => {
                  const ang = -Math.PI / 4 + j * 0.5;
                  const far = Math.max(W, H);
                  const d = q < 0 ? lerp(far * 0.55, valR, pCh) : lerp(valR, far * 0.55, pCh);
                  return <circle key={j} cx={cx + d * Math.cos(ang)} cy={cy + d * Math.sin(ang)} r={6} className="e-track" />;
                }) : null}
                <Label x={cx} y={cy - r - 12} text={pIon > 0.5 ? `${ion}: ${rIon} pm (ionic)` : `${e.symbol}: ${rAtom} pm (atomic)`} essential bg size={15} />
                {cmp ? <Label x={cx} y={cy + Math.max(r, rAtom * sc) + 22} text={`black ring = neutral ${e.symbol} (${rAtom} pm)`} bg size={12} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ ionization */
/** Round axis ticks (1, 2, 2.5, 5 × 10ⁿ) up to `max`. */
function niceTicks(max: number, target = 4): number[] {
  const raw = max / target, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let v = step; v <= max; v += step) out.push(Math.round(v));
  return out;
}

export function IonizeScene({ preset = 'first' }: { preset?: string }) {
  const [sym, setSym] = useState(preset === 'successive' ? 'Mg' : 'Na');
  const list = preset === 'successive' ? ['Na', 'Mg', 'Al', 'Si'] : ELEMENTS.filter((x) => x.z <= 36 && x.ie.length).map((x) => x.symbol);
  return (
    <div>
      <div className="scene" style={{ paddingBottom: 0 }}>
        <div className="ctrl-row">
          <label htmlFor="ion-el">Element</label>
          <select id="ion-el" className="sel" value={sym} onChange={(ev) => setSym(ev.target.value)}>
            {list.map((s) => { const x = mustEl(s); return <option key={s} value={s}>{x.z} · {x.name} ({s})</option>; })}
          </select>
          {preset === 'successive' ? <span className="muted small">The lecture uses magnesium.</span> : <span className="muted small">The lecture’s definition applies to any element.</span>}
        </div>
      </div>
      {preset === 'successive' ? <Successive key={sym} e={mustEl(sym)} /> : <FirstIE key={sym} e={mustEl(sym)} />}
    </div>
  );
}

function FirstIE({ e }: { e: ElementRecord }) {
  const ie = e.ie[0];
  const rows = [
    ['atom', 'Isolated gas atom', 3, `One neutral ${e.name.toLowerCase()} atom in the gas phase, in its ground state, far from any neighbor.`, 'One single atom floating by itself.'],
    ['energy', 'Put energy in', 4, `Removing an electron always costs energy. For ${e.symbol} the first ionization energy is ${ie.toFixed(0)} kJ/mol.`, 'You have to pay energy to pull an electron off.'],
    ['remove', 'The electron leaves', 4, 'The outermost, least tightly held electron is the one removed.', 'The outside electron is pulled away.'],
    ['ion', 'Cation + free electron', 4, `${e.symbol}(g) → ${e.symbol}⁺(g) + e⁻, ΔE = +${ie.toFixed(0)} kJ/mol (endothermic). Larger Zeff and smaller size → larger IE.`, 'Now you have a positive ion and a loose electron.'],
  ] as const;
  return (
    <AnimatedScene rows={rows} legend={<><LegendDot color="var(--electron)">Valence electron</LegendDot><LegendDot color="#f5b301">Electron being removed</LegendDot></>}
      note="Energies: first ionization energies (NIST/CRC-derived, via Wikipedia). The energy bar is drawn to scale against He, the largest first ionization energy (2372 kJ/mol).">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 420 : 320)} label={`Removing one electron from ${e.name}`}>
          {(W, H) => {
            const narrow = W < 560;
            const cx = narrow ? W * 0.42 : W * 0.32, cy = narrow ? 150 : H / 2;
            const radii = ringRadii(e.shells.length, narrow ? 100 : 110, 14);
            const pE = ease(stageProgress(tl, 'energy'));
            const pR = ease(stageProgress(tl, 'remove'));
            const ionNow = atOrAfter(tl, 'ion');
            const shells = pR > 0.98 ? ionShells(e.symbol, 1) : e.shells;
            const lastN = e.shells.length;
            const valR = radii[lastN - 1];
            const ang = -0.6;
            const d = lerp(valR, valR + (narrow ? 60 : 95), pR);
            const bx = narrow ? 30 : W * 0.66, by = narrow ? 320 : 50, bw = narrow ? W - 60 : W * 0.28, bh = narrow ? 26 : H - 110;
            const frac = (ie / 2372.3) * pE;
            return (
              <g>
                <ShellAtom cx={cx} cy={cy} z={e.z} shells={shells} radii={ringRadii(shells.length, narrow ? 100 : 110, 14)} rot={tl.t * 0.3} nucleusR={14} electronR={4}
                  fade={(s, i) => (pR > 0 && pR <= 0.98 && s === lastN && i === e.shells[lastN - 1] - 1 ? 0 : 1)} />
                {pR > 0 ? <circle cx={cx + d * Math.cos(ang)} cy={cy + d * Math.sin(ang)} r={7} className="e-track" /> : null}
                {ionNow ? <Label x={cx + d * Math.cos(ang)} y={cy + d * Math.sin(ang) - 16} text="free e⁻" size={12} bg /> : null}
                {pE > 0 && pR < 0.3 ? <Arrow x1={Math.max(8, cx - 170)} y1={cy + 120} x2={cx - valR * 0.7} y2={cy + valR * 0.5} color="var(--warn)" width={4} opacity={pE} /> : null}
                {pE > 0 && pR < 0.3 ? <Label x={Math.max(70, cx - 150)} y={cy + 140} text="energy in" color="var(--warn)" bg /> : null}
                <Label x={cx} y={cy - (narrow ? 100 : 110) - 14} text={ionNow ? `${e.symbol}⁺(g) + e⁻` : `${e.symbol}(g)`} essential bg size={16} />
                {narrow ? (
                  <g>
                    <text x={bx} y={by - 8} fontSize={12} fontWeight={700} className="svg-txt">IE₁ = {Math.round(ie * pE)} kJ/mol</text>
                    <rect x={bx} y={by} width={bw} height={bh} rx={4} fill="var(--panel2)" />
                    <rect x={bx} y={by} width={bw * frac} height={bh} rx={4} fill="var(--warn)" />
                    <text x={bx + bw} y={by + bh + 14} fontSize={11} textAnchor="end" className="svg-txt2">He 2372</text>
                  </g>
                ) : (
                  <g>
                    <text x={bx} y={by - 14} fontSize={13} fontWeight={700} className="svg-txt">IE₁ = {Math.round(ie * pE)} kJ/mol</text>
                    <rect x={bx} y={by} width={bw} height={bh} rx={6} fill="var(--panel2)" />
                    <rect x={bx} y={by + bh * (1 - frac)} width={bw} height={bh * frac} rx={6} fill="var(--warn)" />
                    {[500, 1000, 1500, 2000].map((v) => <g key={v}><line x1={bx + bw} x2={bx + bw + 6} y1={by + bh * (1 - v / 2372.3)} y2={by + bh * (1 - v / 2372.3)} stroke="var(--ink3)" /><text x={bx + bw + 9} y={by + bh * (1 - v / 2372.3) + 4} fontSize={10} className="svg-txt2">{v}</text></g>)}
                  </g>
                )}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

function Successive({ e }: { e: ElementRecord }) {
  const val = e.shells[e.shells.length - 1];
  const steps = val + 1;
  const ies = e.ie.slice(0, steps);
  const rows = useMemo(() => ies.map((v, i) => {
    const core = i === val;
    const from = formatConfig(ionConfig(parseConfig(e.config), i), 'shell').split(' ').slice(-2).join(' ');
    return [`ie${i + 1}`, `IE${'₁₂₃₄₅₆'[i]}`, core ? 5 : 3.5,
      core ? `IE${'₁₂₃₄₅₆'[i]} = ${v.toFixed(0)} kJ/mol: the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][i]} electron must come from the n = ${e.shells.length - 1} core, much closer and under much higher Zeff. Huge jump: ${(v / ies[i - 1]).toFixed(1)}× the previous step. Count the steps before the jump: ${val} valence electrons.`
        : `IE${'₁₂₃₄₅₆'[i]} = ${v.toFixed(0)} kJ/mol. ${i === 0 ? `Remove a valence electron from neutral ${e.symbol} (…${from}).` : `Harder than the last step: the electron now leaves a ${i}+ ion, still from shell ${e.shells.length}.`}`,
      core ? 'Now you have to dig into the inside layer. That costs a huge amount.' : 'Pulling off an outside electron.'] as const;
  }), [e, ies, val]);
  return (
    <AnimatedScene rows={rows} beforeAfter legend={<><LegendDot color="var(--electron)">Valence electron</LegendDot><LegendDot color="var(--core-e)">Core electron</LegendDot><LegendDot color="var(--warn)" square>Energy for that step (to scale)</LegendDot></>}
      note={`Successive ionization energies for ${e.name} (NIST/CRC-derived, via Wikipedia). Bars are to scale.${e.symbol === 'Mg' ? ' Matches accuracy note A9: 738, 1451, 7733 kJ/mol.' : ''}`}>
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 470 : 340)} label={`Successive ionization energies of ${e.name}`}>
          {(W, H) => {
            const narrow = W < 560;
            const cx = narrow ? W / 2 : W * 0.24, cy = narrow ? 120 : H / 2;
            const done = tl.stage + (stageProgress(tl, tl.stages[tl.stage].id) > 0.5 ? 1 : 0);
            const shells = ionShells(e.symbol, Math.min(done, steps));
            const radii = ringRadii(shells.length, narrow ? 90 : 120, 14);
            const bx = narrow ? 44 : W * 0.48, by = narrow ? 250 : 30, bw = narrow ? W - 64 : W * 0.48, bh = narrow ? 180 : H - 80;
            const max = Math.max(...ies) * 1.05;
            const barW = bw / steps;
            return (
              <g>
                <ShellAtom cx={cx} cy={cy} z={e.z} shells={shells} radii={radii} rot={tl.t * 0.3} nucleusR={14} electronR={4} />
                <Label x={cx} y={cy - (narrow ? 90 : 120) - 12} text={`${e.symbol}${chargeLabel(Math.min(done, steps))}: ${shells.join(' + ')} e⁻`} essential bg size={15} />
                {niceTicks(max).map((v) => (
                  <g key={v}><line x1={bx} x2={bx + bw} y1={by + bh * (1 - v / max)} y2={by + bh * (1 - v / max)} className="grid-line" /><text x={bx - 6} y={by + bh * (1 - v / max) + 4} textAnchor="end" fontSize={10} className="svg-txt2">{v}</text></g>
                ))}
                {ies.map((v, i) => {
                  const st = tl.stages[i];
                  const grow = ease(seg(tl.t, st.start, st.start + 1.2));
                  const h = (v / max) * bh * grow;
                  const core = i === val;
                  return (
                    <g key={i}>
                      <rect x={bx + i * barW + barW * 0.18} y={by + bh - h} width={barW * 0.64} height={h} rx={4} fill={core ? 'var(--bad)' : 'var(--warn)'} />
                      {grow > 0.6 ? <text x={bx + i * barW + barW / 2} y={by + bh - h - 6} textAnchor="middle" fontSize={12} fontWeight={700} className="svg-txt">{Math.round(v)}</text> : null}
                      <text x={bx + i * barW + barW / 2} y={by + bh + 16} textAnchor="middle" fontSize={12} fontWeight={600} className="svg-txt">IE{'₁₂₃₄₅₆'[i]}</text>
                    </g>
                  );
                })}
                <text x={bx} y={by + bh + 34} fontSize={11} className="svg-txt2">kJ/mol</text>
                {atOrAfter(tl, `ie${steps}`) ? <Label x={bx + val * barW + barW * 0.18 - 6} y={by + bh * 0.4} anchor="end" text="core electron: huge jump →" color="var(--bad)" bg size={12} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ IE graph */
export function IeGraphScene() {
  const [hover, setHover] = useState<number | null>(null);
  const [showDips, setShowDips] = useState(true);
  const [asTable, setAsTable] = useState(false);
  const data = ELEMENTS.filter((x) => x.z <= 54).map((x) => ({ e: x, v: x.ie[0] }));
  const NOBLE = [2, 10, 18, 36, 54], ALKALI = [3, 11, 19, 37], DIPS = [5, 8, 13, 16];
  return (
    <div className="scene">
      <div className="legend"><LegendDot color="var(--accent)">IE₁ (kJ/mol)</LegendDot><LegendDot color="var(--nonmetal)">Noble-gas peaks</LegendDot><LegendDot color="var(--metal)">Alkali-metal drops</LegendDot>{showDips ? <LegendDot color="var(--bad)">Dips (B, O, Al, S)</LegendDot> : null}</div>
      <div className="ctrl-row">
        <label className="toggle"><input type="checkbox" checked={showDips} onChange={(ev) => setShowDips(ev.target.checked)} />Mark the dips</label>
        <label className="toggle"><input type="checkbox" checked={asTable} onChange={(ev) => setAsTable(ev.target.checked)} />Table view</label>
        <span className="muted small">Hover or tap the line for values.</span>
      </div>
      {asTable ? (
        <div className="scroll" style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 10 }}>
          <table className="data"><thead><tr><th className="num">Z</th><th>Element</th><th className="num">IE₁ (kJ/mol)</th></tr></thead>
            <tbody>{data.map((d) => <tr key={d.e.z}><td className="num">{d.e.z}</td><td>{d.e.name}</td><td className="num">{d.v.toFixed(1)}</td></tr>)}</tbody></table>
        </div>
      ) : (
        <Figure height={(w) => (w < 560 ? 320 : 360)} label="First ionization energy versus atomic number, hydrogen to xenon">
          {(W, H) => {
            const m = { l: 46, r: 12, t: 18, b: 38 };
            const x = (z: number) => m.l + ((z - 1) / 53) * (W - m.l - m.r);
            const y = (v: number) => H - m.b - (v / 2500) * (H - m.t - m.b);
            const narrow = W < 560;
            return (
              <g onMouseLeave={() => setHover(null)}>
                {[0, 500, 1000, 1500, 2000, 2500].map((v) => <g key={v}><line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} className="grid-line" /><text x={m.l - 6} y={y(v) + 4} textAnchor="end" fontSize={10} className="svg-txt2">{v}</text></g>)}
                {[1, 10, 20, 30, 40, 50].map((z) => <text key={z} x={x(z)} y={H - m.b + 15} textAnchor="middle" fontSize={10} className="svg-txt2">{z}</text>)}
                <text x={W - m.r} y={H - 6} textAnchor="end" fontSize={11} className="svg-txt2">atomic number Z</text>
                <polyline points={data.map((d) => `${x(d.e.z)},${y(d.v)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth={2} />
                {data.map((d) => {
                  const isN = NOBLE.includes(d.e.z), isA = ALKALI.includes(d.e.z), isD = showDips && DIPS.includes(d.e.z);
                  return (
                    <g key={d.e.z} onMouseEnter={() => setHover(d.e.z)} onClick={() => setHover(d.e.z)}>
                      <rect x={x(d.e.z) - (W - m.l) / 108} y={m.t} width={(W - m.l) / 54} height={H - m.t - m.b} fill="transparent" />
                      <circle cx={x(d.e.z)} cy={y(d.v)} r={isN || isA || isD ? 4.5 : 2.5} fill={isN ? 'var(--nonmetal)' : isA ? 'var(--metal)' : isD ? 'var(--bad)' : 'var(--accent)'} stroke="var(--bg)" strokeWidth={1.5} />
                      {isN || (isA && !narrow) || (isD && !narrow) ? <text x={x(d.e.z)} y={isA || isD ? y(d.v) + 16 : y(d.v) - 9} textAnchor="middle" fontSize={11} fontWeight={700} className="svg-txt">{d.e.symbol}</text> : null}
                    </g>
                  );
                })}
                {hover != null ? (() => {
                  const d = data[hover - 1];
                  const tx = Math.min(W - 150, Math.max(m.l, x(d.e.z) - 70));
                  return (
                    <g pointerEvents="none">
                      <line x1={x(d.e.z)} x2={x(d.e.z)} y1={m.t} y2={H - m.b} stroke="var(--ink3)" strokeDasharray="3 3" />
                      <rect x={tx} y={m.t} width={142} height={40} rx={8} fill="var(--bg)" stroke="var(--line2)" />
                      <text x={tx + 10} y={m.t + 17} fontSize={12} fontWeight={700} className="svg-txt">{d.e.z} · {d.e.name}</text>
                      <text x={tx + 10} y={m.t + 32} fontSize={12} className="svg-txt">{d.v.toFixed(1)} kJ/mol</text>
                    </g>
                  );
                })() : null}
              </g>
            );
          }}
        </Figure>
      )}
      <p className="scene-note">Source: first ionization energies (NIST/CRC-derived, via Wikipedia). Dips: B and Al lose an np electron that sits higher than ns; O and S lose a paired np electron that is repelled by its partner.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ electron affinity */
const EA_SET = ['F', 'Cl', 'Br', 'I', 'O', 'S', 'Se', 'N', 'C'];

export function EaScene() {
  const [sym, setSym] = useState('Cl');
  const [conv, setConv] = useState<'released' | 'dE'>('released');
  return (
    <div>
      <div className="scene" style={{ paddingBottom: 0 }}>
        <div className="ctrl-row">
          <span className="seg" role="group" aria-label="Element">{EA_SET.map((s) => <button key={s} aria-pressed={sym === s} onClick={() => setSym(s)}>{s}</button>)}</span>
          <span className="seg" role="group" aria-label="Sign convention">
            <button aria-pressed={conv === 'released'} onClick={() => setConv('released')}>Energy released (+)</button>
            <button aria-pressed={conv === 'dE'} onClick={() => setConv('dE')}>ΔE (−)</button>
          </span>
        </div>
      </div>
      <EaInner key={sym} e={mustEl(sym)} conv={conv} />
    </div>
  );
}

function EaInner({ e, conv }: { e: ElementRecord; conv: 'released' | 'dE' }) {
  const ea = e.ea ?? 0;
  const bound = ea > 0;
  const val = (v: number) => (conv === 'released' ? `${v.toFixed(0)} kJ/mol released` : `ΔE = ${v > 0 ? '−' : '+'}${Math.abs(v).toFixed(0)} kJ/mol`);
  const rows = [
    ['approach', 'Atom + electron', 3, `An isolated gas-phase ${e.name.toLowerCase()} atom and a free electron.`, 'A single atom and a loose electron.'],
    ['capture', 'Electron added', 3, `${e.symbol}(g) + e⁻ → ${e.symbol}⁻(g).`, 'The atom grabs the electron.'],
    ['energy', bound ? 'Energy released' : 'Not favorable', 5, bound
      ? `The anion is lower in energy: ${val(ea)}. ${e.symbol === 'Cl' ? 'Chlorine releases more than fluorine (328): fluorine’s small 2p region crowds the incoming electron.' : e.symbol === 'F' ? 'Less than chlorine (349): fluorine’s compact 2p region crowds the new electron.' : ''}`
      : `For ${e.name.toLowerCase()} the gas-phase anion is not stable (the dataset value is ${ea.toFixed(0)}, estimated). A half-filled 2p³ subshell gains little from another electron.`,
      bound ? 'The ion is more comfortable, so energy comes out.' : 'This atom does not really want the extra electron.'],
  ] as const;
  const compare = ['F', 'Cl', 'Br', 'I', 'O', 'S', 'Se'].map(mustEl);
  return (
    <AnimatedScene rows={rows} legend={<><LegendDot color="var(--electron)">Electron</LegendDot><LegendDot color="var(--good)">Energy released</LegendDot></>}
      note="Electron affinities as energy released (kJ/mol), via Periodic-Table-JSON / Wikipedia. Sign conventions differ between books: “EA = 349 kJ/mol” and “ΔE = −349 kJ/mol” describe the same event.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 520 : 340)} label={`Energy diagram for ${e.name} gaining an electron`}>
          {(W) => {
            const narrow = W < 560;
            const pA = ease(stageProgress(tl, 'approach')), pC = ease(stageProgress(tl, 'capture')), pE = ease(stageProgress(tl, 'energy'));
            const cx = narrow ? W / 2 : Math.max(90, W * 0.15), cy = narrow ? 100 : 120;
            const radii = ringRadii(e.shells.length, 60, 12);
            const shells = pC > 0.95 ? ionShells(e.symbol, -1) : e.shells;
            const ex = lerp(cx + (narrow ? 160 : 110), cx + radii[radii.length - 1], pC);
            const dx = narrow ? 40 : W * 0.3, dw = narrow ? W - 80 : W * 0.26, top = narrow ? 230 : 70, scaleE = (narrow ? 120 : 160) / 360;
            const yTop = top + 20, yBot = yTop + Math.max(0, ea) * scaleE * pE;
            const yUp = yTop - Math.max(0, -ea) * scaleE * pE * 3;
            const gx = narrow ? 40 : W * 0.66, gw = narrow ? W - 70 : W - W * 0.66 - 12, gy0 = narrow ? 400 : 60;
            return (
              <g>
                <ShellAtom cx={cx} cy={cy} z={e.z} shells={shells} radii={ringRadii(shells.length, 60, 12)} rot={tl.t * 0.3} nucleusR={12} electronR={3.5} />
                {pC < 0.95 ? <circle cx={ex} cy={cy - 10 * (1 - pA)} r={6} className="e-track" opacity={0.3 + 0.7 * pA} /> : null}
                <Label x={cx} y={cy - 78} text={pC > 0.95 ? `${e.symbol}⁻(g)` : `${e.symbol}(g) + e⁻`} essential bg size={15} />
                <text x={dx} y={top - 12} fontSize={13} fontWeight={700} className="svg-txt">Energy</text>
                <line x1={dx} x2={dx + dw * 0.4} y1={yTop} y2={yTop} stroke="var(--ink)" strokeWidth={3} />
                <text x={dx} y={yTop - 6} fontSize={12} className="svg-txt">{e.symbol}(g) + e⁻</text>
                {pE > 0 ? (
                  <g>
                    <line x1={dx + dw * 0.6} x2={dx + dw} y1={bound ? yBot : yUp} y2={bound ? yBot : yUp} stroke={bound ? 'var(--good)' : 'var(--bad)'} strokeWidth={3} />
                    <text x={dx + dw} y={(bound ? yBot : yUp) + (bound ? 16 : -6)} textAnchor="end" fontSize={12} className="svg-txt">{e.symbol}⁻(g)</text>
                    <Arrow x1={dx + dw * 0.5} y1={yTop} x2={dx + dw * 0.5} y2={bound ? yBot : yUp} color={bound ? 'var(--good)' : 'var(--bad)'} width={3} />
                    <Label x={dx + dw * 0.5 + 8} y={(yTop + (bound ? yBot : yUp)) / 2 + 4} anchor="start" text={bound ? val(ea) : 'anion not stable'} bg size={12} essential />
                  </g>
                ) : null}
                <text x={gx} y={gy0 - 10} fontSize={12} fontWeight={700} className="svg-txt">EA, energy released (kJ/mol)</text>
                {compare.map((c, i) => {
                  const v = c.ea ?? 0;
                  const y = gy0 + i * 15;
                  return (
                    <g key={c.symbol}>
                      <text x={gx} y={y + 10} fontSize={11} fontWeight={c.symbol === e.symbol ? 800 : 600} className="svg-txt">{c.symbol}</text>
                      <rect x={gx + 24} y={y + 2} width={Math.max(0, (v / 360) * (gw - 60))} height={10} rx={3} fill={c.symbol === e.symbol ? 'var(--good)' : 'var(--seq-3)'} />
                      <text x={gx + 28 + (v / 360) * (gw - 60)} y={y + 11} fontSize={10} className="svg-txt2">{v.toFixed(0)}</text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ trends */
const TREND_PRESET: Record<string, { initial: PropKey; choices: PropKey[] }> = {
  bundle: { initial: 'rCalc', choices: ['rCalc', 'ie1', 'en'] },
  radius: { initial: 'rCalc', choices: ['rCalc', 'rEmp', 'rCov'] },
  ie: { initial: 'ie1', choices: ['ie1', 'rCalc'] },
  ea: { initial: 'ea', choices: ['ea', 'ie1'] },
  en: { initial: 'en', choices: ['en', 'ie1', 'rCalc'] },
};
export function TrendsScene({ preset = 'bundle' }: { preset?: string }) {
  const p = TREND_PRESET[preset] ?? TREND_PRESET.bundle;
  return <div className="scene"><TrendExplorer initial={p.initial} choices={p.choices} /></div>;
}
