import { useMemo, useState } from 'react';
import { ELEMENTS, mustEl } from '../model/elements';
import type { ElementRecord } from '../model/types';
import { parseConfig, hundBoxes, sortAufbau, label as subLabel } from '../model/config';
import { slater, zeffShortcut } from '../model/zeff';
import { coulombForceN } from '../model/physics';
import { ease, lerp, seg } from '../model/timeline';
import { AnimatedScene, Figure, Label, Arrow, ShellAtom, ringRadii, Nucleus, Cloud, LegendDot, stageProgress, atOrAfter } from './kit';
import type { Timeline } from '../lib/useTimeline';

const PARTICLE_LEGEND = (
  <>
    <LegendDot color="var(--proton)">Proton / nuclear charge</LegendDot>
    <LegendDot color="var(--core-e)">Core electron</LegendDot>
    <LegendDot color="var(--electron)">Valence electron</LegendDot>
  </>
);
const BOHR_NOTE = 'Shell rings are bookkeeping for how many electrons are in each shell, not orbits; real electrons occupy orbitals described by probability clouds. Motion is illustrative.';

const MAIN_UP_TO_KR = ELEMENTS.filter((e) => e.z <= 36 && (e.group <= 2 || e.group >= 13));

function ElementSelect({ id, value, onChange, list = MAIN_UP_TO_KR, label }: { id: string; value: string; onChange: (s: string) => void; list?: readonly ElementRecord[]; label: string }) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <select id={id} className="sel" value={value} onChange={(e) => onChange(e.target.value)}>
        {list.map((e) => <option key={e.symbol} value={e.symbol}>{e.z} · {e.name} ({e.symbol})</option>)}
      </select>
    </>
  );
}

/* ------------------------------------------------------------------ shell atom (period ↔ shell) */
const SHELL_ROWS = [
  ['nuc', 'Nucleus', 2, 'The nucleus holds all the protons. Its charge (+Z) is what pulls on every electron.', 'In the middle is the nucleus, full of positive protons.'],
  ['fill', 'Fill the shells', 7, 'Electrons are counted into shells from the inside out. The number of occupied shells matches the period number for main-group elements.', 'Electrons fill the inside layers first, then the next layer out.'],
  ['valence', 'Valence vs core', 5, 'The outermost shell holds the valence electrons (bright blue). Everything inside is the core (pale).', 'The outside electrons are the valence electrons. The inside ones are the core.'],
  ['hill', 'Top of the hill', 6, 'Valence electrons sit higher in potential energy, farther from the nucleus and screened by the core, so less extra energy frees them. Core electrons sit deep in the well.', 'Outside electrons are like people near the top of a hill: a small push gets them over.'],
] as const;

export function ShellAtomScene() {
  const [sym, setSym] = useState('P');
  const e = mustEl(sym);
  const shells = e.shells;
  const total = shells.reduce((a, b) => a + b, 0);
  return (
    <AnimatedScene rows={SHELL_ROWS} legend={PARTICLE_LEGEND} note={BOHR_NOTE}
      controls={<div className="ctrl-row"><ElementSelect id="sa-el" label="Element" value={sym} onChange={setSym} />
        <span className="readout">Period {e.period} → {shells.length} occupied shell{shells.length > 1 ? 's' : ''} · valence shell n = {shells.length} · {shells[shells.length - 1]} valence e⁻{e.block === 'p' && e.period >= 4 ? ' (the filled 3d subshell counts as core)' : ''}</span></div>}>
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 560 : 380)} label={`Shell model of ${e.name} with ${shells.length} shells`}>
          {(W, H) => {
            const narrow = W < 560;
            const cx = narrow ? W / 2 : W * 0.3, cy = narrow ? 165 : H / 2;
            const maxR = narrow ? Math.min(150, W / 2 - 16) : Math.min(165, W * 0.27);
            const radii = ringRadii(shells.length, maxR - 8);
            const fillP = stageProgress(tl, 'fill');
            const shown = Math.floor(fillP * total + 1e-6);
            const showVal = atOrAfter(tl, 'valence');
            const nucOp = ease(stageProgress(tl, 'nuc') * 2);
            let k = 0;
            const order: Array<{ shell: number; i: number; idx: number }> = [];
            shells.forEach((c, s) => { for (let i = 0; i < c; i++) order.push({ shell: s + 1, i, idx: k++ }); });
            const visible = (shell: number, i: number) => {
              const o = order.find((x) => x.shell === shell && x.i === i);
              return o && o.idx < shown ? 1 : 0;
            };
            const lx = narrow ? 30 : W * 0.62, ly = narrow ? 345 : 40, lh = narrow ? 190 : H - 80, lw = narrow ? W - 60 : W * 0.33;
            const hillP = stageProgress(tl, 'hill');
            const N = shells.length;
            const levelY = (n: number) => ly + lh - ((lh - 30) * (1 - 1 / (n * n))) / (1 - 1 / ((N + 0.5) * (N + 0.5)));
            return (
              <g>
                <g opacity={nucOp}>
                  <ShellAtom cx={cx} cy={cy} z={e.z} shells={shells} radii={radii} rot={tl.t * 0.6} nucleusR={Math.max(13, Math.min(20, 9 + e.z * 0.3))}
                    dimCore={showVal} valenceShell={shells.length} fade={visible} electronR={narrow ? 4.5 : 5} />
                </g>
                <Label x={cx} y={cy - maxR - 6} text={`${e.name}: ${shells.join(' + ')} electrons`} essential />
                {showVal ? (
                  <>
                    <Label x={cx + radii[radii.length - 1] * 0.72} y={cy + radii[radii.length - 1] * 0.72 + 22} text={`valence shell n = ${shells.length}`} essential bg color="var(--electron)" />
                    {shells.length > 1 ? <Label x={cx} y={cy + radii[0] + 20} text="core" bg /> : null}
                  </>
                ) : null}
                {atOrAfter(tl, 'hill') ? (
                  <g opacity={ease(hillP * 2)}>
                    <text x={lx} y={ly - 14} fontSize={13} fontWeight={700} className="svg-txt">Energy (qualitative, not to scale)</text>
                    <line x1={lx} x2={lx + lw} y1={ly + 4} y2={ly + 4} stroke="var(--ink3)" strokeDasharray="5 4" />
                    <text x={lx + lw} y={ly - 2} fontSize={11} textAnchor="end" className="svg-txt2">free electron (removed)</text>
                    {shells.map((c, s) => {
                      const y = levelY(s + 1);
                      const isVal = s === shells.length - 1;
                      return (
                        <g key={s}>
                          <line x1={lx + 40} x2={lx + lw} y1={y} y2={y} stroke={isVal ? 'var(--electron)' : 'var(--line2)'} strokeWidth={isVal ? 3 : 2} />
                          <text x={lx} y={y + 4} fontSize={12} fontWeight={600} className="svg-txt">n = {s + 1}</text>
                          {Array.from({ length: Math.min(c, 18) }, (_, j) => (
                            <circle key={j} cx={lx + 52 + j * Math.min(11, (lw - 60) / Math.max(1, c))} cy={y - 7} r={3.6} className={isVal ? 'e-val' : 'e-core'} />
                          ))}
                        </g>
                      );
                    })}
                    <Arrow x1={lx + lw - 16} y1={levelY(shells.length) - 4} x2={lx + lw - 16} y2={ly + 8} color="var(--good)" width={3} />
                    {shells.length > 1 ? <Arrow x1={lx + lw - 46} y1={levelY(1) - 4} x2={lx + lw - 46} y2={ly + 8} color="var(--bad)" width={3} dash="6 4" /> : null}
                    <Label x={shells.length > 1 ? lx + lw - 54 : lx + lw - 22} y={(levelY(shells.length) + ly) / 2} anchor="end" text="small push" color="var(--good)" bg size={12} />
                    {shells.length > 1 ? <Label x={lx + lw - 50} y={(levelY(1) + ly) / 2 + 30} anchor="end" text="big push" color="var(--bad)" bg size={12} /> : null}
                  </g>
                ) : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ Zeff */
export function ZeffScene({ preset = 'intro' }: { preset?: string }) {
  if (preset === 'period3') return <ZeffRow syms={['Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl']} />;
  if (preset === 'period2') return <ZeffCloud />;
  if (preset === 'shells') return <ZeffShells />;
  return <ZeffIntro />;
}

const INTRO_ROWS = [
  ['pull', 'The nucleus pulls', 4, 'Sodium’s nucleus has +11. On its own it would pull the outer electron with all eleven charges.', 'The middle of the atom pulls the outside electron toward it.'],
  ['screen', 'Core electrons screen', 5, 'Ten core electrons sit between the nucleus and the outer electron. They repel it, canceling much of the pull. That is shielding.', 'The inside electrons get in the way and push the outside electron away a bit.'],
  ['net', 'Net pull = Zeff', 5, 'What is left is the effective nuclear charge. Lecture shortcut: 11 − 10 ≈ +1. Slater’s rules: about +2.2. Either way, small: sodium’s outer electron is loosely held.', 'What is left over is a weak pull, so sodium lets go of that electron easily.'],
] as const;

function zeffOf(e: ElementRecord) {
  const cfg = parseConfig(e.config);
  const n = e.shells.length;
  const lmax = Math.max(...cfg.filter((s) => s.n === n).map((s) => Math.min(1, s.l)));
  return { shortcut: zeffShortcut(e.z, e.shells, n), slater: slater(e.z, cfg, n, lmax).zeff, n };
}

function ZeffIntro() {
  const [sym, setSym] = useState('Na');
  const e = mustEl(sym);
  const z = zeffOf(e);
  return (
    <AnimatedScene rows={INTRO_ROWS} legend={PARTICLE_LEGEND} note={BOHR_NOTE}
      controls={<div className="ctrl-row"><ElementSelect id="zi-el" label="Try another" value={sym} onChange={setSym} list={ELEMENTS.filter((x) => x.period === 3)} />
        <span className="readout">{e.symbol}: Z = {e.z}, core = {e.z - e.shells[e.shells.length - 1]} e⁻ → shortcut Zeff ≈ <b>+{z.shortcut}</b> · Slater ≈ <b>+{z.slater.toFixed(2)}</b></span></div>}>
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 420 : 360)} label={`${e.name}: nuclear pull, core screening and net effective nuclear charge`}>
          {(W, H) => {
            const narrow = W < 560;
            const cx = narrow ? W / 2 : W * 0.36, cy = narrow ? 190 : H / 2;
            const R = narrow ? Math.min(150, W / 2 - 20) : 150;
            const radii = ringRadii(e.shells.length, R);
            const ang = Math.PI * 0.75; // lower left: room for the outward push arrow in every layout
            const ex = cx + radii[radii.length - 1] * Math.cos(ang), ey = cy + radii[radii.length - 1] * Math.sin(ang);
            const ux = (cx - ex) / Math.hypot(cx - ex, cy - ey), uy = (cy - ey) / Math.hypot(cx - ex, cy - ey);
            const pPull = ease(stageProgress(tl, 'pull'));
            const pScr = ease(stageProgress(tl, 'screen'));
            const pNet = ease(stageProgress(tl, 'net'));
            const pullLen = 80 * pPull;
            const coreN = e.z - e.shells[e.shells.length - 1];
            const repLen = 80 * (coreN / e.z) * pScr;
            const netLen = Math.max(14, 90 * (z.slater / e.z) * 2.2) * pNet;
            return (
              <g>
                <Cloud id="zi-core" cx={cx} cy={cy} r={radii[radii.length - 2] ?? 30 + 14} strength={0.28 * pScr} color="var(--core-e)" />
                <ShellAtom cx={cx} cy={cy} z={e.z} shells={e.shells} radii={radii} rot={0} nucleusR={18} fade={(s) => (s < e.shells.length ? pScr : 1)} electronR={4.5} />
                <circle cx={ex} cy={ey} r={7} className="e-track" />
                {pPull > 0.02 ? <Arrow x1={ex - uy * 14} y1={ey + ux * 14} x2={ex - uy * 14 + ux * pullLen} y2={ey + ux * 14 + uy * pullLen} color="var(--proton)" width={3} /> : null}
                {pScr > 0.02 ? <Arrow x1={ex + uy * 14} y1={ey - ux * 14} x2={ex + uy * 14 - ux * repLen} y2={ey - ux * 14 - uy * repLen} color="var(--core-e)" width={3} /> : null}
                {pNet > 0.02 ? <Arrow x1={ex} y1={ey} x2={ex + ux * netLen} y2={ey + uy * netLen} color="var(--ink)" width={4} /> : null}
                {narrow ? null : (
                  <g>
                    <text x={W * 0.66} y={70} fontSize={14} fontWeight={700} className="svg-txt">Outer electron of {e.name}</text>
                    <text x={W * 0.66} y={100} fontSize={14} className="svg-txt" style={{ fill: 'var(--proton)' }} opacity={pPull}>Pull of +{e.z} nucleus</text>
                    <text x={W * 0.66} y={126} fontSize={14} className="svg-txt" opacity={pScr}>− push from {coreN} core electrons</text>
                    <line x1={W * 0.66} x2={W * 0.95} y1={140} y2={140} stroke="var(--line2)" opacity={pNet} />
                    <text x={W * 0.66} y={164} fontSize={15} fontWeight={700} className="svg-txt" opacity={pNet}>= Zeff ≈ +{z.shortcut} (shortcut)</text>
                    <text x={W * 0.66} y={188} fontSize={13} className="svg-txt2" opacity={pNet}>Slater’s rules: +{z.slater.toFixed(2)}</text>
                  </g>
                )}
                {narrow ? <Label x={W / 2} y={22} text={pNet > 0.5 ? `Zeff ≈ +${z.shortcut} (shortcut), +${z.slater.toFixed(2)} (Slater)` : pScr > 0.3 ? `${coreN} core electrons screen` : `+${e.z} nucleus pulls`} essential bg /> : null}
                <Label x={ex + 12} y={ey + 28} anchor="start" text="outer electron" size={12} bg />
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/** Period 3 walk: core fixed at 10, Z rising; outer radius drawn to scale with calculated radii. */
function ZeffRow({ syms }: { syms: string[] }) {
  const els = syms.map(mustEl);
  const rows = els.map((e, i) => {
    const z = zeffOf(e);
    const cap = i === 0
      ? 'Neon: 10 protons, 2 + 8 electrons. Shell 2 is full, so neon is a closed shell.'
      : i === 1
        ? `Sodium: one more proton, but electron 11 must start shell 3. Ten core electrons screen it: 11 − 10 ≈ +1 (Slater ${z.slater.toFixed(1)}). The atom jumps in size.`
        : `${e.name}: ${e.z} protons, still 10 core electrons. Shortcut Zeff ${e.z} − 10 ≈ +${z.shortcut} (Slater ${z.slater.toFixed(1)}). Stronger pull, smaller atom (${e.rCalc} pm).`;
    return [e.symbol.toLowerCase(), e.symbol, i === 1 ? 4.5 : 3.2, cap, i === 0 ? 'Neon has a full second layer.' : `${e.name} has ${e.z} protons pulling, but the same 10 inside electrons blocking.`] as const;
  });
  return (
    <AnimatedScene rows={rows} legend={<>{PARTICLE_LEGEND}<span>Outer circle drawn to scale (calculated radius)</span></>} note={`${BOHR_NOTE} Bars: lecture shortcut (Z − 10); dots: Slater’s rules.`}>
      {(tl) => <ZeffRowFig tl={tl} els={els} />}
    </AnimatedScene>
  );
}

function ZeffRowFig({ tl, els }: { tl: Timeline; els: ElementRecord[] }) {
  const i = tl.stage;
  const st = tl.stages[i];
  const p = ease(seg(tl.t, st.start, st.start + Math.min(1.4, st.end - st.start)));
  const prev = els[Math.max(0, i - 1)], cur = els[i];
  const zs = els.map(zeffOf);
  return (
    <Figure height={(w) => (w < 560 ? 600 : 380)} label={`Atom size and effective nuclear charge across period 3, currently ${cur.name}`}>
      {(W, H) => {
        const narrow = W < 560;
        const scale = narrow ? Math.min(0.78, (W / 2 - 20) / 190) : Math.min(0.9, (W * 0.25) / 190);
        const r = lerp((i === 0 ? cur : prev).rCalc ?? 100, cur.rCalc ?? 100, p) * scale;
        const cx = narrow ? W / 2 : W * 0.27, cy = narrow ? 175 : H / 2;
        const z = Math.round(lerp(i === 0 ? cur.z : prev.z, cur.z, p));
        const nVal = cur.shells.length;
        const radii = nVal === 2 ? [18, Math.max(34, r)] : [18, 34, Math.max(46, r)];
        const bx = narrow ? 34 : W * 0.55, by = narrow ? 380 : 40, bw = narrow ? W - 50 : W * 0.42, bh = narrow ? 170 : H - 100;
        const list = els.slice(1);
        const barW = bw / list.length;
        const yv = (v: number) => by + bh - (v / 8) * bh;
        return (
          <g>
            <circle cx={cx} cy={cy} r={r} fill="var(--cloud)" stroke="var(--electron)" strokeDasharray="4 4" />
            <ShellAtom cx={cx} cy={cy} z={z} shells={cur.shells} radii={radii} rot={tl.t * 0.5} nucleusR={11} valenceShell={nVal} electronR={4} />
            <Label x={cx} y={cy - Math.max(r, radii[radii.length - 1]) - 10} text={`${cur.name}: ${cur.rCalc} pm`} essential bg />
            <Label x={cx} y={cy + Math.max(r, radii[radii.length - 1]) + 22} text={`core = 10 e⁻ · Z = ${cur.z}`} bg size={13} />
            <text x={bx} y={by - 14} fontSize={13} fontWeight={700} className="svg-txt">Zeff on a valence electron</text>
            {[0, 2, 4, 6, 8].map((v) => (
              <g key={v}><line x1={bx} x2={bx + bw} y1={yv(v)} y2={yv(v)} className="grid-line" /><text x={bx - 6} y={yv(v) + 4} textAnchor="end" fontSize={11} className="svg-txt2">{v}</text></g>
            ))}
            {list.map((e, j) => {
              const zz = zs[j + 1];
              const on = j + 1 <= i;
              const isCur = j + 1 === i;
              const x = bx + j * barW + barW * 0.2;
              return (
                <g key={e.symbol} opacity={on ? 1 : 0.25}>
                  <rect x={x} y={yv(zz.shortcut)} width={barW * 0.6} height={bh - (yv(zz.shortcut) - by)} rx={3} fill={isCur ? 'var(--accent)' : 'var(--seq-3)'} />
                  <circle cx={x + barW * 0.3} cy={yv(zz.slater)} r={5} fill="var(--proton)" stroke="var(--bg)" strokeWidth={2} />
                  <text x={x + barW * 0.3} y={by + bh + 16} textAnchor="middle" fontSize={12} fontWeight={isCur ? 800 : 600} className="svg-txt">{e.symbol}</text>
                </g>
              );
            })}
            <g>
              <rect x={bx} y={by + bh + 26} width={12} height={12} rx={2} fill="var(--seq-3)" />
              <text x={bx + 18} y={by + bh + 36} fontSize={12} className="svg-txt">shortcut Z − 10</text>
              <circle cx={bx + 140} cy={by + bh + 32} r={5} fill="var(--proton)" />
              <text x={bx + 150} y={by + bh + 36} fontSize={12} className="svg-txt">Slater</text>
            </g>
          </g>
        );
      }}
    </Figure>
  );
}

const CLOUD_ROWS = ['C', 'N', 'O', 'F'].map((s, i) => {
  const e = mustEl(s);
  return [s.toLowerCase(), e.name, 4, i === 0
    ? 'Carbon: 6 protons attract the outer (2s, 2p) cloud; the two 1s electrons repel it. The balance sets the cloud’s size (67 pm).'
    : `${e.name}: one more proton, the same two core electrons. Net pull rises (shortcut ${e.z} − 2 = +${e.z - 2}), and the outer cloud contracts to ${e.rCalc} pm.`,
    i === 0 ? 'Carbon’s outside cloud is held by 6 protons and pushed by 2 inside electrons.' : `${e.name} has one more proton pulling, so its cloud squeezes in.`] as const;
});

function ZeffCloud() {
  const els = ['C', 'N', 'O', 'F'].map(mustEl);
  return (
    <AnimatedScene rows={CLOUD_ROWS} legend={<><LegendDot color="var(--proton)">Nucleus</LegendDot><LegendDot color="var(--core-e)">1s core cloud</LegendDot><LegendDot color="var(--electron)">Outer cloud (2s, 2p)</LegendDot></>}
      note="Cloud radius drawn to scale with calculated atomic radii (Clementi). Shading is a qualitative probability picture; real clouds have no hard edge.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 470 : 360)} label={`Electron cloud contracting from carbon to fluorine, currently ${els[tl.stage].name}`}>
          {(W, H) => {
            const narrow = W < 560;
            const i = tl.stage, st = tl.stages[i];
            const p = ease(seg(tl.t, st.start, st.start + 1.3));
            const prev = els[Math.max(0, i - 1)], cur = els[i];
            const scale = narrow ? Math.min(2.2, (W / 2 - 24) / 67) : 2.3;
            const r = lerp(prev.rCalc ?? 60, cur.rCalc ?? 60, i === 0 ? 1 : p) * scale;
            const cx = narrow ? W / 2 : W * 0.32, cy = narrow ? 175 : H / 2;
            const z = cur.z;
            const sl = zeffOf(cur).slater;
            const tx = narrow ? 24 : W * 0.62;
            return (
              <g>
                <circle cx={cx} cy={cy} r={(67 * scale)} fill="none" stroke="var(--line2)" strokeDasharray="3 5" />
                <Cloud id="zc-out" cx={cx} cy={cy} r={r} strength={0.42} />
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--electron)" strokeWidth={1.5} strokeDasharray="5 4" />
                <Cloud id="zc-core" cx={cx} cy={cy} r={26} color="var(--core-e)" strength={0.85} />
                <Nucleus cx={cx} cy={cy} z={z} r={14} />
                <Arrow x1={cx + r - 6} y1={cy} x2={cx + 40} y2={cy} color="var(--proton)" width={3} />
                <Arrow x1={cx - 30} y1={cy - 26} x2={cx - r * 0.72} y2={cy - r * 0.72 + 4} color="var(--core-e)" width={3} />
                <Label x={cx + (r + 40) / 2} y={cy - 10} text="attraction" color="var(--proton)" size={12} bg />
                <Label x={cx - r * 0.5} y={cy - r * 0.6 - 8} text="core repulsion" size={12} bg />
                <Label x={cx} y={cy + r + 22} text={`${cur.name}: ${cur.rCalc} pm`} essential bg />
                <Label x={cx} y={cy - 67 * scale - 8} text="carbon’s size (dashed)" size={11} bg />
                <g transform={`translate(${tx}, ${narrow ? 360 : 90})`}>
                  {[['Protons', `${z}`], ['Core electrons', '2 (1s²)'], ['Shortcut Zeff', `${z} − 2 = +${z - 2}`], ['Slater Zeff', `+${sl.toFixed(2)}`], ['Calculated radius', `${cur.rCalc} pm`]].map(([k, v], j) => (
                    <g key={k}>
                      <text x={0} y={j * 22} fontSize={13} className="svg-txt2">{k}</text>
                      <text x={narrow ? W - 48 : 220} y={j * 22} fontSize={13} fontWeight={700} textAnchor="end" className="svg-txt">{v}</text>
                    </g>
                  ))}
                </g>
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

function ZeffShells() {
  const [sym, setSym] = useState('Ne');
  const e = mustEl(sym);
  const [n, setN] = useState(2);
  const shells = e.shells;
  const nn = Math.min(n, shells.length);
  const inner = shells.slice(0, nn - 1).reduce((a, b) => a + b, 0);
  const cfg = parseConfig(e.config);
  const subs = cfg.filter((s) => s.n === nn);
  const outerSub = subs.length ? subs.reduce((a, b) => (Math.min(b.l, 1) > Math.min(a.l, 1) ? b : a)) : null;
  const sl = outerSub ? slater(e.z, cfg, nn, outerSub.l) : null;
  const preset = (s: string, k: number) => { setSym(s); setN(k); };
  return (
    <div className="scene">
      <div className="legend">{PARTICLE_LEGEND}<span>Shaded electrons screen the chosen shell in the shortcut.</span></div>
      <div className="ctrl-row">
        <ElementSelect id="zs-el" label="Element" value={sym} onChange={(s) => { setSym(s); setN(mustEl(s).shells.length); }} list={ELEMENTS.filter((x) => x.z <= 36)} />
        <label htmlFor="zs-n">Shell n</label>
        <select id="zs-n" className="sel" value={nn} onChange={(ev) => setN(Number(ev.target.value))}>
          {shells.map((_, k) => <option key={k} value={k + 1}>{k + 1}</option>)}
        </select>
      </div>
      <div className="ctrl-row">
        <span className="muted small">Lecture examples:</span>
        <button className="btn" onClick={() => preset('Ne', 2)}>Neon, shell 2 → 8</button>
        <button className="btn" onClick={() => preset('Na', 3)}>Sodium, shell 3 → 1</button>
        <button className="btn" onClick={() => preset('Al', 2)}>Aluminum, shell 2 → 11</button>
      </div>
      <Figure height={(w) => (w < 560 ? 340 : 330)} label={`${e.name}: electrons inside shell ${nn} screen it`}>
        {(W, H) => {
          const side = W >= 640;
          const cx = side ? W * 0.34 : W / 2, cy = H / 2;
          const radii = ringRadii(shells.length, Math.min(140, H / 2 - 20));
          return (
            <g>
              <circle cx={cx} cy={cy} r={radii[nn - 1]} fill="none" stroke="var(--accent)" strokeWidth={10} opacity={0.18} />
              {nn > 1 ? <Cloud id="zs-in" cx={cx} cy={cy} r={(radii[nn - 2] + radii[nn - 1]) / 2} color="var(--core-e)" strength={0.5} /> : null}
              <ShellAtom cx={cx} cy={cy} z={e.z} shells={shells} radii={radii} highlightShell={nn} valenceShell={nn} nucleusR={16} electronR={4.5}
                fade={(s) => (s > nn ? 0.35 : 1)} />
              {side ? (
                <g transform={`translate(${Math.min(W * 0.62, W - 270)}, 70)`}>
                  <text fontSize={14} fontWeight={700} className="svg-txt">{e.name}, shell n = {nn}</text>
                  <text y={30} fontSize={14} className="svg-txt">Z = {e.z} protons</text>
                  <text y={54} fontSize={14} className="svg-txt">electrons inside shell {nn}: {inner}</text>
                  <text y={86} fontSize={16} fontWeight={800} className="svg-txt">shortcut Zeff = {e.z} − {inner} = +{e.z - inner}</text>
                  {sl && outerSub ? <text y={112} fontSize={13} className="svg-txt2">Slater for a {subLabel(outerSub)} electron: +{sl.zeff.toFixed(2)}</text> : null}
                  <text y={140} fontSize={12} className="svg-txt2">Outer-shell electrons (faded)</text>
                  <text y={156} fontSize={12} className="svg-txt2">do not screen this shell.</text>
                </g>
              ) : null}
            </g>
          );
        }}
      </Figure>
      <div className="readout" aria-live="polite">Shortcut: Zeff(shell {nn}) = {e.z} − {inner} = <b>+{e.z - inner}</b>{sl && outerSub ? <> · Slater’s rules for a {subLabel(outerSub)} electron: <b>+{sl.zeff.toFixed(2)}</b></> : null}</div>
      <p className="scene-note">Shortcut: Zeff ≈ Z − (electrons in shells inside n). It ignores screening by electrons in the same shell, so it overestimates; Slater’s rules count those partially. Both show the same trends. {BOHR_NOTE}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ volunteer shielding demo */
const SHIELD_ROWS = [
  ['setup', 'The setup', 4, 'Analogy: the lecturer plays an outer electron. Two volunteers block (core electrons). The other side (protons) tries to pull him in.', 'Two friends block for the lecturer. The other team tries to grab him.'],
  ['grow1', 'More attackers', 4, 'Add attackers while the blockers stay at two. The same barrier has less effect against a stronger side.', 'More and more people join the grabbing team, but there are still only two blockers.'],
  ['grow2', 'Even more', 4, 'Keep adding: the net pull that gets through keeps growing, and the outer electron is drawn in closer.', 'The grabbing team wins more and more.'],
  ['map', 'Back to atoms', 6, 'Period 3: protons 11 → 17 (attackers), core electrons fixed at 10 (blockers). Net pull rises; atoms shrink and hold their valence electrons more tightly.', 'In atoms: more protons, same inside electrons, so the outside electrons are pulled tighter.'],
] as const;

function Person({ x, y, s = 1, color, label }: { x: number; y: number; s?: number; color: string; label?: string }) {
  return (
    <g>
      <circle cx={x} cy={y - 34 * s} r={9 * s} fill={color} />
      <path d={`M${x - 13 * s},${y} Q${x - 13 * s},${y - 22 * s} ${x},${y - 22 * s} Q${x + 13 * s},${y - 22 * s} ${x + 13 * s},${y} Z`} fill={color} />
      {label ? <text x={x} y={y + 14} textAnchor="middle" fontSize={11} className="svg-txt2">{label}</text> : null}
    </g>
  );
}

export function ShieldDemoScene() {
  return (
    <AnimatedScene rows={SHIELD_ROWS} legend={<><LegendDot color="var(--proton)">Attackers = protons</LegendDot><LegendDot color="var(--core-e)">Blockers = core electrons</LegendDot><LegendDot color="var(--electron)">Lecturer = outer electron</LegendDot></>}
      note="An acted-out analogy from the lecture, not a physical model: real screening is electrostatic repulsion spread through the electron cloud.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 340 : 262)} label="Analogy: blockers stand between attackers and the lecturer">
          {(W) => {
            const narrow = W < 560;
            const g1 = ease(stageProgress(tl, 'grow1')), g2 = ease(stageProgress(tl, 'grow2'));
            const attackers = 1 + Math.round(2 * g1 + 4 * g2);
            const net = attackers / 7;
            const ground = narrow ? 200 : 160;
            const s = narrow ? 0.8 : 1;
            const leftX = narrow ? 24 : W * 0.08;
            const blockX = narrow ? W * 0.55 : Math.max(W * 0.5, leftX + 14 + 6 * 34 + 70);
            const lectX = lerp(narrow ? W - 36 : W * 0.86, narrow ? W - 64 : W * 0.74, net);
            const showMap = atOrAfter(tl, 'map');
            return (
              <g>
                <line x1={10} x2={W - 10} y1={ground + 2} y2={ground + 2} stroke="var(--line2)" />
                {Array.from({ length: attackers }, (_, i) => {
                  const col = i % (narrow ? 4 : 7), row = Math.floor(i / (narrow ? 4 : 7));
                  return <Person key={i} x={leftX + 14 + col * (narrow ? 26 : 34) * s} y={ground - row * 54 * s} s={s} color="var(--proton)" />;
                })}
                <Person x={blockX - 18 * s} y={ground} s={s} color="var(--core-e)" />
                <Person x={blockX + 18 * s} y={ground} s={s} color="var(--core-e)" />
                <Person x={lectX} y={ground} s={s * 1.05} color="var(--electron)" />
                <Arrow x1={lectX - 18} y1={ground - 70 * s} x2={lectX - 18 - 30 - 90 * net} y2={ground - 70 * s} color="var(--ink)" width={3} />
                <Label x={lectX - 30} y={ground - 84 * s} anchor="end" text={`net pull felt: ${'▮'.repeat(Math.max(1, Math.round(net * 7)))}`} size={12} bg />
                <Label x={leftX + 40} y={ground + 26} text={`${attackers} attacker${attackers > 1 ? 's' : ''}`} essential />
                <Label x={blockX} y={ground + 26} text="2 blockers" essential />
                <Label x={lectX} y={ground + 26} text="lecturer" essential />
                {showMap ? (
                  <g opacity={ease(stageProgress(tl, 'map') * 2)}>
                    <rect x={narrow ? 12 : W / 2 - 180} y={narrow ? 250 : 198} width={narrow ? W - 24 : 360} height={narrow ? 80 : 56} rx={10} fill="var(--accent-soft)" />
                    <text x={W / 2} y={narrow ? 274 : 220} textAnchor="middle" fontSize={13} fontWeight={700} className="svg-txt">Na → Cl: protons 11 → 17, core stays 10</text>
                    <text x={W / 2} y={narrow ? 296 : 242} textAnchor="middle" fontSize={13} className="svg-txt">shortcut Zeff +1 → +7 · radius 190 → 79 pm</text>
                  </g>
                ) : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ radius comparison */
const RAD_ROWS = [
  ['a', 'First atom', 3, 'Nitrogen: 2 shells, calculated radius 56 pm (drawn to scale).', 'Here is nitrogen. It has two layers.'],
  ['b', 'Second atom', 3, 'Phosphorus: same group, one more shell; calculated radius 98 pm.', 'Phosphorus is right below nitrogen, with one more layer.'],
  ['shell', 'The extra shell', 4, 'The third shell puts phosphorus’s valence electrons much farther out. That outweighs its larger nuclear charge.', 'The new layer is farther out, so the atom is bigger.'],
  ['overlay', 'Overlay', 4, 'Overlaid at the same scale. Down a group: radius increases. Across a period: radius decreases. Bigger toward the left and the bottom, for two different reasons.', 'Put one on top of the other: the lower one is bigger.'],
] as const;

export function RadiusCompareScene() {
  const [a, setA] = useState('N');
  const [b, setB] = useState('P');
  const A = mustEl(a), B = mustEl(b);
  const list = ELEMENTS.filter((e) => e.z <= 56 && (e.group <= 2 || e.group >= 13) && e.rCalc != null);
  return (
    <AnimatedScene rows={RAD_ROWS} legend={PARTICLE_LEGEND} note={`Outer circles: calculated radii (Clementi), drawn to one scale. Rings inside show shell counts (bookkeeping, not orbits). Choose any two main-group atoms; captions describe the default N vs P example.`}
      controls={<div className="ctrl-row"><ElementSelect id="rc-a" label="Atom A" value={a} onChange={setA} list={list} /><ElementSelect id="rc-b" label="Atom B" value={b} onChange={setB} list={list} />
        <span className="readout">{A.symbol} {A.rCalc} pm · {B.symbol} {B.rCalc} pm · ratio {((B.rCalc ?? 1) / (A.rCalc ?? 1)).toFixed(2)}×</span></div>}>
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 440 : 340)} label={`${A.name} and ${B.name} drawn to scale`}>
          {(W, H) => {
            const narrow = W < 560;
            const maxR = Math.max(A.rCalc ?? 1, B.rCalc ?? 1);
            const sc = Math.min(narrow ? W * 0.36 : W * 0.21, narrow ? 115 : 140) / maxR;
            const rA = (A.rCalc ?? 0) * sc, rB = (B.rCalc ?? 0) * sc;
            const ov = ease(stageProgress(tl, 'overlay'));
            const cyA = narrow ? lerp(100, H / 2 - 10, ov) : H / 2;
            const cxA = narrow ? lerp(W / 2, W / 2, ov) : lerp(W * 0.27, W * 0.5, ov);
            const cxB = narrow ? W / 2 : lerp(W * 0.71, W * 0.5, ov);
            const cyB = narrow ? lerp(H - 150, H / 2 - 10, ov) : H / 2;
            const pa = ease(stageProgress(tl, 'a') * 1.5), pb = ease(stageProgress(tl, 'b') * 1.5);
            const extra = atOrAfter(tl, 'shell');
            const ra = ringRadii(A.shells.length, rA * 0.92, 10), rb = ringRadii(B.shells.length, rB * 0.92, 10);
            const barPm = 50 * sc;
            return (
              <g>
                <g opacity={pb}>
                  <circle cx={cxB} cy={cyB} r={rB} fill="var(--cloud)" stroke="var(--electron)" strokeDasharray="5 4" />
                  <ShellAtom cx={cxB} cy={cyB} z={B.z} shells={B.shells} radii={rb} rot={tl.t * 0.4} nucleusR={9} electronR={3.2} showZ={false}
                    highlightShell={extra && B.shells.length > A.shells.length ? B.shells.length : undefined} />
                  <Label x={cxB} y={cyB + rB + 20} text={`${B.symbol}: ${B.rCalc} pm, ${B.shells.length} shells`} essential bg />
                </g>
                <g opacity={pa * (ov > 0 ? 0.92 : 1)}>
                  <circle cx={cxA} cy={cyA} r={rA} fill={ov > 0 ? 'none' : 'var(--cloud)'} stroke="var(--proton)" strokeWidth={ov > 0 ? 2.5 : 1} strokeDasharray={ov > 0 ? undefined : '5 4'} />
                  {ov < 0.5 ? <ShellAtom cx={cxA} cy={cyA} z={A.z} shells={A.shells} radii={ra} rot={tl.t * 0.4} nucleusR={9} electronR={3.2} showZ={false} /> : null}
                  <Label x={cxA} y={cyA - rA - 10} text={`${A.symbol}: ${A.rCalc} pm, ${A.shells.length} shells`} essential bg />
                </g>
                <g>
                  <line x1={16} x2={16 + barPm} y1={H - 14} y2={H - 14} stroke="var(--ink)" strokeWidth={3} />
                  <text x={16} y={H - 22} fontSize={11} className="svg-txt2">50 pm</text>
                </g>
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ carbon-12 (and neighbors) */
const ISOTOPE_N: Record<string, number> = { B: 6, C: 6, N: 7, O: 8, F: 10 };
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** The last 2p electron added: boxes take mℓ = −1, 0, +1 in order (a labeling convention). */
function last2p(count: number): { box: number; ml: number; ms: string } {
  const box = count <= 3 ? count - 1 : count - 4;
  return { box, ml: box - 1, ms: count <= 3 ? '+½' : '−½' };
}
function carbonRows(sym: string) {
  const e = mustEl(sym);
  const n = ISOTOPE_N[sym] ?? 6;
  const A = e.z + n;
  const p = parseConfig(e.config).find((s) => s.n === 2 && s.l === 1)?.count ?? 0;
  const q = last2p(p);
  const W = (k: number) => WORDS[k] ?? String(k);
  const hund = p === 1 ? 'The last electron goes into one 2p orbital.'
    : p <= 3 ? `The ${W(p)} 2p electrons spread out one per orbital with parallel spins (${'↑ '.repeat(p).trim()}), not paired in one box. That is Hund’s rule.`
    : `Hund’s rule first puts one electron in each 2p orbital (↑ ↑ ↑); only then do the next ${W(p - 3)} pair up.`;
  return [
    ['protons', `${W(e.z)[0].toUpperCase()}${W(e.z).slice(1)} protons`, 3, `${W(e.z)[0].toUpperCase()}${W(e.z).slice(1)} protons make it ${e.name.toLowerCase()} (Z = ${e.z}). Change the proton count and you change the element.`, `${e.z} protons means ${e.name.toLowerCase()}. That is its ID number.`],
    ['neutrons', `${W(n)[0].toUpperCase()}${W(n).slice(1)} neutrons`, 3, `${e.name}-${A} adds ${W(n)} neutrons: mass number A = ${e.z} + ${n} = ${A}. The ${e.mass == null ? '' : Number(e.mass.toPrecision(5))} on the table is the abundance-weighted average atomic weight, not a mass number.`, `${n} neutrons join. Together that makes ${e.name.toLowerCase()}-${A}.`],
    ['s1', '1s²', 3, 'The first two electrons fill 1s, spins paired (↑↓).', 'Two electrons fill the first, smallest spot.'],
    ['s2', '2s²', 3, 'The next two fill 2s, also paired.', 'Two more go into the next spot.'],
    ['p2', `2p${'⁰¹²³⁴⁵⁶'[p]} (Hund)`, 4, hund, 'The 2p electrons spread out into separate boxes before they double up.'],
    ['qn', 'Quantum numbers', 4, `The highlighted 2p electron can be described by n = 2, ℓ = 1, mℓ = ${q.ml < 0 ? '−1' : q.ml}, mₛ = ${q.ms} (which box is called −1, 0 or +1 is a convention). The nucleus holds it by Coulomb attraction (next view).`, 'Every electron has an address made of four numbers.'],
  ] as const;
}

export function CarbonScene() {
  const [sym, setSym] = useState('C');
  return <CarbonInner key={sym} sym={sym} setSym={setSym} />;
}

function CarbonInner({ sym, setSym }: { sym: string; setSym: (s: string) => void }) {
  const e = mustEl(sym);
  const cfg = sortAufbau(parseConfig(e.config));
  const neutrons = ISOTOPE_N[sym] ?? 6;
  const rows = useMemo(() => carbonRows(sym), [sym]);
  return (
    <AnimatedScene rows={rows} legend={<><LegendDot color="var(--proton)">Proton</LegendDot><LegendDot color="var(--neutron)">Neutron</LegendDot><LegendDot color="var(--electron)">Electron</LegendDot></>}
      note={`${BOHR_NOTE} Isotope shown: the most common one (¹¹B, ¹²C, ¹⁴N, ¹⁶O, ¹⁹F).`}
      controls={<div className="ctrl-row"><span className="seg" role="group" aria-label="Element">{['B', 'C', 'N', 'O', 'F'].map((x) => <button key={x} aria-pressed={sym === x} onClick={() => setSym(x)}>{x}</button>)}</span>
        <span className="muted small">The lecture builds carbon; the others let you compare Hund filling.</span></div>}>
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 540 : 340)} label={`${e.name}: nucleus and electron configuration built step by step`}>
          {(W, H) => {
            const narrow = W < 560;
            const cx = narrow ? W / 2 : W * 0.26, cy = narrow ? 150 : H / 2;
            const pp = stageProgress(tl, 'protons'), pn = stageProgress(tl, 'neutrons');
            const zShown = pp <= 0 ? 0 : Math.min(e.z, Math.ceil(pp * e.z));
            const nShown = pn <= 0 ? 0 : Math.min(neutrons, Math.ceil(pn * neutrons));
            const e1 = Math.min(2, Math.round(stageProgress(tl, 's1') * 2));
            const s2Count = cfg.find((s) => s.n === 2 && s.l === 0)?.count ?? 0;
            const e2 = Math.min(s2Count, Math.round(stageProgress(tl, 's2') * s2Count));
            const pCount = cfg.find((s) => s.n === 2 && s.l === 1)?.count ?? 0;
            const e3 = Math.min(pCount, Math.round(stageProgress(tl, 'p2') * pCount));
            const shellA = [e1, e2 + e3];
            const radii = [46, 100];
            const trackOn = atOrAfter(tl, 'qn');
            const q = last2p(pCount);
            const bx = narrow ? 24 : W * 0.52, by = narrow ? 300 : 60;
            const boxW = 34;
            const levels = [
              { n: 1, l: 0, y: by + (narrow ? 180 : 220), count: e1 },
              { n: 2, l: 0, y: by + (narrow ? 110 : 130), count: e2 },
              { n: 2, l: 1, y: by + 40, count: e3 },
            ];
            return (
              <g>
                <ShellAtom cx={cx} cy={cy} z={e.z} shells={shellA} radii={radii} rot={tl.t * 0.5} nucleusR={0} showZ={false} electronR={6}
                  track={trackOn ? { shell: 2, i: shellA[1] - 1 } : undefined} />
                {zShown + nShown > 0 ? <Nucleus cx={cx} cy={cy} z={zShown} n={nShown} r={20} /> : null}
                <Label x={cx} y={cy - radii[1] - 12} text={`${e.name}-${e.z + neutrons}: ${zShown} p⁺, ${nShown} n⁰, ${shellA[0] + shellA[1]} e⁻`} essential bg />
                <text x={bx} y={by - 18} fontSize={13} fontWeight={700} className="svg-txt">Orbital diagram (energy ↑)</text>
                {levels.map((lv) => {
                  const boxes = hundBoxes(lv.l, lv.count);
                  return (
                    <g key={`${lv.n}${lv.l}`}>
                      <text x={bx} y={lv.y + 22} fontSize={14} fontWeight={700} className="svg-txt">{lv.n}{lv.l ? 'p' : 's'}</text>
                      {boxes.map((b, j) => {
                        const x = bx + 34 + j * (boxW + 4);
                        const isTrack = trackOn && lv.l === 1 && j === q.box;
                        return (
                          <g key={j}>
                            <rect x={x} y={lv.y} width={boxW} height={34} rx={4} fill={isTrack ? 'var(--warn-bg)' : 'var(--bg)'} stroke={isTrack ? 'var(--warn)' : 'var(--ink2)'} strokeWidth={isTrack ? 2 : 1} />
                            {b.up ? <text x={x + (b.down ? 11 : 17)} y={lv.y + 25} textAnchor="middle" fontSize={20} fontWeight={700} style={{ fill: 'var(--electron)' }}>↑</text> : null}
                            {b.down ? <text x={x + 23} y={lv.y + 25} textAnchor="middle" fontSize={20} fontWeight={700} style={{ fill: 'var(--electron)' }}>↓</text> : null}
                            {lv.l === 1 ? <text x={x + boxW / 2} y={lv.y - 5} textAnchor="middle" fontSize={10} className="svg-txt2">{j === 0 ? '−1' : j === 1 ? '0' : '+1'}</text> : null}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
                {trackOn ? <Label x={bx + 34} y={levels[2].y + 54} anchor="start" text={`n = 2, ℓ = 1, mℓ = ${q.ml < 0 ? '−1' : q.ml}, mₛ = ${q.ms}`} bg size={13} essential /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ Coulomb */
export function CoulombScene() {
  const [q, setQ] = useState(1);
  const [r, setR] = useState(100);
  const F = coulombForceN(q, -1, r);
  const nN = F * 1e9;
  const Fref = coulombForceN(1, -1, 100) * 1e9;
  const curve = useMemo(() => Array.from({ length: 60 }, (_, i) => { const rr = 30 + (i * 270) / 59; return { r: rr, f: coulombForceN(q, -1, rr) * 1e9 }; }), [q]);
  return (
    <div className="scene">
      <div className="legend"><LegendDot color="var(--proton)">Positive charge (nucleus or Zeff)</LegendDot><LegendDot color="var(--electron)">Electron (−1)</LegendDot></div>
      <div className="ctrl-row">
        <span className="ctrl-grp">
          <label htmlFor="cq">Charge q₁ = +{q}</label>
          <input id="cq" type="range" min={1} max={9} step={1} value={q} onChange={(e) => setQ(Number(e.target.value))} />
        </span>
        <span className="ctrl-grp">
          <label htmlFor="cr">Distance r = {r} pm</label>
          <input id="cr" type="range" min={30} max={300} step={5} value={r} onChange={(e) => setR(Number(e.target.value))} />
        </span>
      </div>
      <div className="ctrl-row">
        <button className="btn" onClick={() => setR(Math.min(300, r * 2))} disabled={r * 2 > 300}>Double the distance</button>
        <button className="btn" onClick={() => setR(Math.max(30, Math.round(r / 2)))} disabled={r / 2 < 30}>Halve the distance</button>
        <button className="btn" onClick={() => setQ(Math.min(9, q * 2))} disabled={q * 2 > 9}>Double the charge</button>
        <button className="btn ghost" onClick={() => { setQ(1); setR(100); }}>Reset</button>
      </div>
      <Figure height={(w) => (w < 560 ? 380 : 320)} label={`Coulomb force between +${q} and −1 at ${r} picometres`}>
        {(W, H) => {
          const narrow = W < 560;
          const topH = narrow ? 150 : 130;
          const px = (W - 80) / 300;
          const x1 = 40, x2 = 40 + r * px;
          const y = 70;
          const fMax = coulombForceN(9, -1, 30) * 1e9;
          const len = Math.max(4, Math.min(W * 0.3, 14 * Math.sqrt(nN / Fref) * 4));
          const cx0 = 50, cy0 = topH + 20, cw = W - 70, ch = H - topH - 50;
          const yf = (f: number) => cy0 + ch - (Math.log10(f) - Math.log10(0.05)) / (Math.log10(fMax) - Math.log10(0.05)) * ch;
          const xr = (rr: number) => cx0 + ((rr - 30) / 270) * cw;
          return (
            <g>
              <line x1={x1} x2={x2} y1={y + 34} y2={y + 34} stroke="var(--ink3)" strokeDasharray="4 3" />
              <text x={(x1 + x2) / 2} y={y + 50} textAnchor="middle" fontSize={12} className="svg-txt2">r = {r} pm</text>
              <circle cx={x1} cy={y} r={14 + q * 1.2} className="nuc" />
              <text x={x1} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#fff">+{q}</text>
              <circle cx={x2} cy={y} r={9} className="e-val" />
              <text x={x2} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill="#fff">−</text>
              <Arrow x1={x2 - 12} y1={y} x2={Math.max(x1 + 24, x2 - 12 - len)} y2={y} color="var(--ink)" width={3} />
              <Arrow x1={x1 + 18 + q} y1={y - 22} x2={Math.min(x2 - 10, x1 + 18 + q + len)} y2={y - 22} color="var(--ink)" width={3} />
              <Label x={W - 12} y={24} anchor="end" text={`F = k·|q₁q₂|/r² = ${nN.toPrecision(3)} nN`} essential bg size={14} />
              <text x={cx0} y={cy0 - 6} fontSize={12} fontWeight={700} className="svg-txt">Force vs distance (log scale), q₁ = +{q}</text>
              {[0.1, 1, 10, 100, 1000].filter((f) => f < fMax).map((f) => (
                <g key={f}><line x1={cx0} x2={cx0 + cw} y1={yf(f)} y2={yf(f)} className="grid-line" /><text x={cx0 - 6} y={yf(f) + 4} textAnchor="end" fontSize={10} className="svg-txt2">{f}</text></g>
              ))}
              {[50, 100, 150, 200, 250, 300].map((rr) => <text key={rr} x={xr(rr)} y={cy0 + ch + 16} textAnchor="middle" fontSize={10} className="svg-txt2">{rr}</text>)}
              <text x={cx0 + cw} y={cy0 + ch + 30} textAnchor="end" fontSize={11} className="svg-txt2">r (pm) · F (nN)</text>
              <polyline points={curve.map((p) => `${xr(p.r)},${yf(p.f)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth={2} />
              <circle cx={xr(r)} cy={yf(nN)} r={6} fill="var(--proton)" stroke="var(--bg)" strokeWidth={2} />
            </g>
          );
        }}
      </Figure>
      <div className="readout" aria-live="polite">F = (8.99 × 10⁹ N·m²/C²) × ({q} × 1.602 × 10⁻¹⁹ C)(1.602 × 10⁻¹⁹ C) / ({r} × 10⁻¹² m)² = <b>{nN.toPrecision(3)} nN</b> · {(nN / Fref).toPrecision(3)}× the +1 at 100 pm case</div>
      <p className="scene-note">Arrow length grows with the square root of the force so small and large values both fit; the number and the log-scale graph are exact. Doubling r divides F by 4; doubling the charge doubles F. In atoms, q₁ is best thought of as the effective nuclear charge.</p>
    </div>
  );
}

