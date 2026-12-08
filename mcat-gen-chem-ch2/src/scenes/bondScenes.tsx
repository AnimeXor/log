import { useState } from 'react';
import { mustEl } from '../model/elements';
import { deltaEN, classifyBond, NONPOLAR_CUTOFF, IONIC_CUTOFF, CUTOFF_EXCEPTIONS } from '../model/bonds';
import { ease, lerp } from '../model/timeline';
import { AnimatedScene, Figure, Label, Arrow, ShellAtom, ringRadii, LegendDot, stageProgress, atOrAfter } from './kit';

const BOND_SYMS = ['H', 'C', 'N', 'O', 'F', 'Na', 'Mg', 'Cl', 'K', 'Br', 'I', 'Cs', 'Li', 'S', 'P'];
const EXAMPLES: Array<[string, string]> = [['C', 'H'], ['H', 'Cl'], ['O', 'H'], ['H', 'F'], ['Na', 'Cl'], ['K', 'F']];

function enOf(s: string) { return mustEl(s).en ?? 0; }

/** Bond lab: shared-pair position, δ labels, ΔEN class and the continuum with classroom cutoffs. */
export function BondScene({ preset = 'hf' }: { preset?: string }) {
  const [a, setA] = useState('H');
  const [b, setB] = useState('F');
  const ea = enOf(a), eb = enOf(b);
  const d = deltaEN(ea, eb);
  const cls = classifyBond(d);
  const exc = CUTOFF_EXCEPTIONS[`${a}-${b}`];
  const neg = eb >= ea ? b : a, pos = neg === a ? b : a;
  const cont = preset === 'continuum';
  return (
    <div className="scene">
      <div className="legend"><LegendDot color="var(--electron)">Shared electron density</LegendDot><LegendDot color="var(--proton)">δ+ end</LegendDot><LegendDot color="var(--nonmetal)">δ− end</LegendDot></div>
      <div className="ctrl-row">
        <label htmlFor="b-a">Atom 1</label>
        <select id="b-a" className="sel" value={a} onChange={(e) => setA(e.target.value)}>{BOND_SYMS.map((s) => <option key={s} value={s}>{s} ({enOf(s).toFixed(2)})</option>)}</select>
        <label htmlFor="b-b">Atom 2</label>
        <select id="b-b" className="sel" value={b} onChange={(e) => setB(e.target.value)}>{BOND_SYMS.map((s) => <option key={s} value={s}>{s} ({enOf(s).toFixed(2)})</option>)}</select>
      </div>
      <div className="ctrl-row">
        <span className="muted small">Examples:</span>
        {EXAMPLES.map(([x, y]) => <button key={x + y} className="btn" onClick={() => { setA(x); setB(y); }}>{x}–{y}</button>)}
      </div>
      {!cont ? (
        <Figure height={(w) => (w < 560 ? 230 : 240)} label={`${a}–${b} bond with the shared pair pulled toward ${neg}`}>
          {(W, H) => {
            const cx = W / 2, cy = H / 2 + 4;
            const sep = Math.min(W * 0.36, 220);
            const xA = cx - sep / 2, xB = cx + sep / 2;
            const shift = d === 0 ? 0.5 : 0.5 + 0.45 * Math.tanh(d / 1.2) * (eb > ea ? 1 : -1);
            const px = lerp(xA, xB, shift);
            const ionic = d >= IONIC_CUTOFF && !exc;
            return (
              <g>
                <defs>
                  <radialGradient id="bond-g"><stop offset="0%" stopColor="var(--electron)" stopOpacity={0.55} /><stop offset="100%" stopColor="var(--electron)" stopOpacity={0} /></radialGradient>
                </defs>
                <ellipse cx={px} cy={cy} rx={sep * (ionic ? 0.42 : 0.6)} ry={58} fill="url(#bond-g)" />
                <circle cx={xA} cy={cy} r={30} fill="var(--panel2)" stroke="var(--line2)" />
                <circle cx={xB} cy={cy} r={30} fill="var(--panel2)" stroke="var(--line2)" />
                <text x={xA} y={cy + 7} textAnchor="middle" fontSize={20} className="svg-disp">{a}</text>
                <text x={xB} y={cy + 7} textAnchor="middle" fontSize={20} className="svg-disp">{b}</text>
                <circle cx={Math.min(xB - 42, Math.max(xA + 42, px)) - 6} cy={cy} r={5} className="e-val" />
                <circle cx={Math.min(xB - 42, Math.max(xA + 42, px)) + 6} cy={cy} r={5} className="e-val" />
                <Label x={Math.min(xB - 42, Math.max(xA + 42, px))} y={cy - 14} text={ionic ? 'electron pair' : 'shared pair'} size={12} />
                {d > 0.001 ? (
                  <>
                    <Label x={neg === a ? xA : xB} y={cy - 40} text={ionic ? '−' : 'δ−'} essential color="var(--nonmetal)" size={18} weight={800} />
                    <Label x={pos === a ? xA : xB} y={cy - 40} text={ionic ? '+' : 'δ+'} essential color="var(--proton)" size={18} weight={800} />
                    <Arrow x1={pos === a ? xA + 10 : xB - 10} y1={cy + 52} x2={neg === a ? xA + 10 : xB - 10} y2={cy + 52} color="var(--ink)" width={2.5} />
                    <line x1={(pos === a ? xA + 10 : xB - 10) + (pos === a ? 10 : -10)} x2={(pos === a ? xA + 10 : xB - 10) + (pos === a ? 10 : -10)} y1={cy + 45} y2={cy + 59} stroke="var(--ink)" strokeWidth={2.5} />
                    <Label x={cx} y={cy + 76} text="bond dipole (points to δ−)" size={11} />
                  </>
                ) : <Label x={cx} y={cy + 60} text="equal sharing: no dipole" size={12} />}
                <Label x={xA} y={cy + 30 + 16} text={enOf(a).toFixed(2)} size={11} />
                <Label x={xB} y={cy + 30 + 16} text={enOf(b).toFixed(2)} size={11} />
              </g>
            );
          }}
        </Figure>
      ) : null}
      <Continuum d={d} pair={`${a}–${b}`} big={cont} />
      <div className="readout" aria-live="polite">
        ΔEN = |{ea.toFixed(2)} − {eb.toFixed(2)}| = <b>{d.toFixed(2)}</b> → <b>{cls}</b>{d === 0.5 ? ' (exactly 0.5: the lecture left this boundary open; placed with polar here)' : ''}
        {d > 0 ? <> · {neg} carries δ−</> : null}
      </div>
      {exc ? <div className="feedback no" role="note"><b>Exception:</b> {exc}</div> : null}
      <p className="scene-note">Pauling electronegativities (via Periodic-Table-JSON / Wikipedia). Cutoffs {NONPOLAR_CUTOFF} and {IONIC_CUTOFF} are the lecture’s classroom convention on a continuum, not sharp physical boundaries. The density picture is qualitative.</p>
    </div>
  );
}

function Continuum({ d, pair, big }: { d: number; pair: string; big: boolean }) {
  return (
    <Figure height={(w) => (big ? (w < 560 ? 220 : 190) : 150)} label={`Bond-type continuum with cutoffs 0.5 and 1.7; ${pair} at ${d.toFixed(2)}`}>
      {(W, H) => {
        const m = 24, x = (v: number) => m + (Math.min(v, 3.3) / 3.3) * (W - 2 * m);
        const y0 = big ? H - 70 : H - 56;
        const ex = EXAMPLES.map(([p, q]) => ({ k: `${p}–${q}`, v: deltaEN(enOf(p), enOf(q)) }));
        return (
          <g>
            <rect x={x(0)} y={y0} width={x(NONPOLAR_CUTOFF) - x(0)} height={18} fill="var(--panel2)" />
            <rect x={x(NONPOLAR_CUTOFF)} y={y0} width={x(IONIC_CUTOFF) - x(NONPOLAR_CUTOFF)} height={18} fill="var(--seq-2)" />
            <rect x={x(IONIC_CUTOFF)} y={y0} width={x(3.3) - x(IONIC_CUTOFF)} height={18} fill="var(--seq-4)" />
            {[0, 0.5, 1, 1.5, 1.7, 2, 2.5, 3].map((v) => <text key={v} x={x(v)} y={y0 + 34} textAnchor="middle" fontSize={10} className="svg-txt2">{v}</text>)}
            <text x={(x(0) + x(0.5)) / 2} y={y0 + 50} textAnchor="middle" fontSize={W < 560 ? 10 : 12} fontWeight={700} className="svg-txt">nonpolar</text>
            <text x={(x(0.5) + x(1.7)) / 2} y={y0 + 50} textAnchor="middle" fontSize={12} fontWeight={700} className="svg-txt">polar covalent</text>
            <text x={(x(1.7) + x(3.3)) / 2} y={y0 + 50} textAnchor="middle" fontSize={12} fontWeight={700} className="svg-txt">ionic (≥ 1.7)</text>
            {big ? ex.map((e, i) => (
              <g key={e.k}>
                <line x1={x(e.v)} x2={x(e.v)} y1={y0 - 4} y2={y0 - 22 - (i % 3) * 22} stroke="var(--ink3)" />
                <text x={x(e.v)} y={y0 - 26 - (i % 3) * 22} textAnchor="middle" fontSize={11} fontWeight={600} className="svg-txt" style={e.k === 'H–F' ? { fill: 'var(--warn)' } : undefined}>{e.k} {e.v.toFixed(2)}{e.k === 'H–F' ? ' *' : ''}</text>
              </g>
            )) : null}
            <path d={`M${x(d)},${y0 - 2} l-7,-12 h14 z`} fill="var(--proton)" />
            <Label x={Math.min(W - 60, Math.max(60, x(d)))} y={big ? 18 : y0 - 20} text={`${pair}: ${d.toFixed(2)}`} essential bg size={13} />
            {big ? <text x={W - m} y={H - 4} textAnchor="end" fontSize={10} className="svg-txt2">* HF is covalent despite ΔEN ≈ 1.78</text> : null}
          </g>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ dipoles */
const DIP_ROWS = [
  ['co2', 'CO₂ bond dipoles', 4, 'Each C=O bond is polar: O (3.44) pulls harder than C (2.55). Both bond dipoles point outward, toward the oxygens.', 'Each oxygen pulls the electrons toward itself.'],
  ['cancel', 'They cancel', 4, 'CO₂ is linear, so the two equal dipoles point in opposite directions and add to zero: a nonpolar molecule built from polar bonds.', 'The two pulls are equal and opposite, so they cancel out.'],
  ['h2o', 'H₂O bond dipoles', 4, 'Water’s O–H bonds are polar too, but the molecule is bent (about 104.5°).', 'Water is bent like a boomerang.'],
  ['net', 'Net dipole', 5, 'Bent geometry: the two bond dipoles add to a net dipole pointing toward the oxygen side. Water is polar. Geometry decides.', 'Because water is bent, the pulls add up instead of cancelling.'],
] as const;

export function DipolesScene() {
  return (
    <AnimatedScene rows={DIP_ROWS} legend={<><LegendDot color="#e5484d">O</LegendDot><LegendDot color="#6b7280">C</LegendDot><LegendDot color="#d9dde3">H</LegendDot><span>Arrows point toward δ− (cross at the δ+ tail)</span></>}
      note="The notes do not identify the molecule drawn on the board for “polar bonds, nonpolar molecule”; CO₂ is used here as a stand-in. Bond lengths and the H–O–H angle are drawn to scale (C=O 116 pm, O–H 96 pm, 104.5°).">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 480 : 280)} label="Carbon dioxide dipoles cancel; water dipoles add">
          {(W, H) => {
            const narrow = W < 560;
            const pB = ease(stageProgress(tl, 'co2')), pC = ease(stageProgress(tl, 'cancel'));
            const pW = ease(stageProgress(tl, 'h2o')), pN = ease(stageProgress(tl, 'net'));
            const s = 0.95;
            const c1 = { x: narrow ? W / 2 : W * 0.27, y: narrow ? 110 : H / 2 - 10 };
            const c2 = { x: narrow ? W / 2 : W * 0.73, y: narrow ? 330 : H / 2 - 30 };
            const co = 116 * s;
            const oh = 96 * s, half = (104.5 / 2) * (Math.PI / 180);
            const h1 = { x: c2.x - oh * Math.sin(half), y: c2.y + oh * Math.cos(half) };
            const h2 = { x: c2.x + oh * Math.sin(half), y: c2.y + oh * Math.cos(half) };
            const dip = (x1: number, y1: number, x2: number, y2: number, p: number) => {
              if (p <= 0) return null;
              const xe = lerp(x1, x2, p), ye = lerp(y1, y2, p);
              const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
              const tx = x1 + ux * 8, ty = y1 + uy * 8;
              return <g><Arrow x1={x1} y1={y1} x2={xe} y2={ye} color="var(--ink)" width={2.5} /><line x1={tx - uy * 7} y1={ty + ux * 7} x2={tx + uy * 7} y2={ty - ux * 7} stroke="var(--ink)" strokeWidth={2.5} /></g>;
            };
            return (
              <g>
                <g>
                  <line x1={c1.x - co} x2={c1.x + co} y1={c1.y} y2={c1.y} stroke="var(--ink2)" strokeWidth={6} />
                  <circle cx={c1.x} cy={c1.y} r={20} fill="#6b7280" /><text x={c1.x} y={c1.y + 6} textAnchor="middle" fontSize={16} fontWeight={800} fill="#fff">C</text>
                  {[-1, 1].map((k) => <g key={k}><circle cx={c1.x + k * co} cy={c1.y} r={22} fill="#e5484d" /><text x={c1.x + k * co} y={c1.y + 6} textAnchor="middle" fontSize={16} fontWeight={800} fill="#fff">O</text></g>)}
                  {dip(c1.x - 14, c1.y - 42, c1.x - co + 6, c1.y - 42, pB)}
                  {dip(c1.x + 14, c1.y - 42, c1.x + co - 6, c1.y - 42, pB)}
                  {pB > 0.5 ? <><Label x={c1.x} y={c1.y + 46} text="δ+" color="var(--proton)" size={14} /><Label x={c1.x - co} y={c1.y + 46} text="δ−" color="var(--nonmetal)" size={14} /><Label x={c1.x + co} y={c1.y + 46} text="δ−" color="var(--nonmetal)" size={14} /></> : null}
                  {pC > 0 ? <Label x={c1.x} y={c1.y + 76} text="net dipole = 0 → nonpolar" essential bg size={14} /> : null}
                  <Label x={c1.x} y={narrow ? c1.y - 66 : c2.y - 60} text="CO₂ (linear)" essential size={15} />
                </g>
                <g opacity={0.25 + 0.75 * Math.max(pW, atOrAfter(tl, 'h2o') ? 1 : 0)}>
                  <line x1={c2.x} y1={c2.y} x2={h1.x} y2={h1.y} stroke="var(--ink2)" strokeWidth={6} />
                  <line x1={c2.x} y1={c2.y} x2={h2.x} y2={h2.y} stroke="var(--ink2)" strokeWidth={6} />
                  <circle cx={c2.x} cy={c2.y} r={22} fill="#e5484d" /><text x={c2.x} y={c2.y + 6} textAnchor="middle" fontSize={16} fontWeight={800} fill="#fff">O</text>
                  {[h1, h2].map((h, k) => <g key={k}><circle cx={h.x} cy={h.y} r={14} fill="#d9dde3" stroke="var(--ink3)" /><text x={h.x} y={h.y + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#111">H</text></g>)}
                  {dip(h1.x - 26, h1.y - 4, c2.x - 30, c2.y + 6, pW)}
                  {dip(h2.x + 26, h2.y - 4, c2.x + 30, c2.y + 6, pW)}
                  {pN > 0 ? <Arrow x1={c2.x} y1={c2.y + oh * Math.cos(half) + 34} x2={c2.x} y2={lerp(c2.y + oh * Math.cos(half) + 34, c2.y + 25, pN)} color="var(--accent)" width={5} head={14} /> : null}
                  {pN > 0.5 ? <Label x={c2.x} y={c2.y + oh * Math.cos(half) + 56} text="net dipole ↑ toward O → polar" essential bg size={14} color="var(--accent)" /> : null}
                  <Label x={c2.x} y={c2.y - 60} text="H₂O (bent, 104.5°)" essential size={15} />
                </g>
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ salts */
const SALT_ROWS = [
  ['atoms', 'Na and Cl', 3, 'Sodium (2, 8, 1) has one loosely held 3s electron. Chlorine (2, 8, 7) is one electron short of an octet.', 'Sodium has one extra outside electron. Chlorine needs one more.'],
  ['transfer', 'Electron transfer', 4, 'The 3s electron moves from Na to Cl. On its own this step costs energy: IE₁(Na) 496 − EA(Cl) 349 ≈ +147 kJ/mol.', 'The electron hops from sodium to chlorine.'],
  ['ions', 'Na⁺ and Cl⁻', 3, 'Now Na⁺ (2, 8: neon-like, smaller) and Cl⁻ (2, 8, 8: argon-like, larger). Opposite charges.', 'Now one is positive and one is negative.'],
  ['attract', 'Opposites attract', 3, 'Coulomb attraction pulls the ions together. This strong attraction, repeated through a crystal, is what makes forming a salt favorable overall.', 'Plus and minus pull toward each other.'],
  ['lattice', 'A crystal lattice', 5, 'Solid NaCl is a lattice of alternating Na⁺ and Cl⁻ (no NaCl molecules). Same pattern: NaBr, NaI, KCl: group 1 cation + halide anion.', 'Lots of them stack into a salt crystal, like a checkerboard.'],
] as const;

export function SaltsScene() {
  return (
    <AnimatedScene rows={SALT_ROWS} legend={<><LegendDot color="var(--metal)">Na / Na⁺</LegendDot><LegendDot color="var(--nonmetal)">Cl / Cl⁻</LegendDot><LegendDot color="#f5b301">Transferred electron</LegendDot></>}
      note="Energies: IE₁(Na) and EA(Cl) from the element data. Ion sizes follow Shannon radii (Na⁺ 102 pm, Cl⁻ 181 pm) at one scale; neutral atoms are drawn with their shells only. Shell rings are bookkeeping, not orbits.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 330 : 300)} label="Sodium transfers an electron to chlorine, forming ions that build a lattice">
          {(W, H) => {
            const pT = ease(stageProgress(tl, 'transfer')), pA = ease(stageProgress(tl, 'attract')), pL = ease(stageProgress(tl, 'lattice'));
            const ions = atOrAfter(tl, 'ions');
            const gap = lerp(W * 0.42, 102 * 0.45 + 181 * 0.45, pA);
            const cy = H / 2 - 6;
            const xNa = W / 2 - gap / 2, xCl = W / 2 + gap / 2;
            const naSh = ions ? [2, 8] : [2, 8, 1], clSh = ions ? [2, 8, 8] : [2, 8, 7];
            const rNa = ions ? 102 * 0.45 : 64, rCl = ions ? 181 * 0.45 : 64;
            const naR = ringRadii(naSh.length, rNa - 4, 10), clR = ringRadii(clSh.length, rCl - 4, 10);
            const eP = { x: lerp(xNa + naR[naR.length - 1], xCl - clR[clR.length - 1], pT), y: cy - 50 * Math.sin(Math.PI * pT) };
            if (pL > 0) {
              const n = W < 560 ? 6 : 10, rows = 4, sp = Math.min((W - 40) / n, 52);
              const ox = (W - sp * (n - 1)) / 2, oy = (H - sp * (rows - 1)) / 2;
              return (
                <g opacity={pL}>
                  {Array.from({ length: n * rows }, (_, i) => {
                    const c = i % n, r = Math.floor(i / n), na = (c + r) % 2 === 0;
                    return <g key={i}><circle cx={ox + c * sp} cy={oy + r * sp} r={na ? 102 * 0.16 : 181 * 0.16} fill={na ? 'var(--metal)' : 'var(--nonmetal)'} /><text x={ox + c * sp} y={oy + r * sp + 4} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fff">{na ? '+' : '−'}</text></g>;
                  })}
                  <Label x={W / 2} y={18} text="NaCl(s): alternating Na⁺ and Cl⁻" essential bg size={14} />
                </g>
              );
            }
            return (
              <g>
                {ions ? <circle cx={xNa} cy={cy} r={rNa} fill="var(--metal-bg)" stroke="var(--metal)" /> : null}
                {ions ? <circle cx={xCl} cy={cy} r={rCl} fill="var(--nonmetal-bg)" stroke="var(--nonmetal)" /> : null}
                <ShellAtom cx={xNa} cy={cy} z={11} shells={naSh} radii={naR} rot={tl.t * 0.3} nucleusR={10} electronR={3}
                  fade={(s, i) => (!ions && s === 3 && i === 0 && pT > 0 ? 0 : 1)} />
                <ShellAtom cx={xCl} cy={cy} z={17} shells={clSh} radii={clR} rot={tl.t * 0.3} nucleusR={10} electronR={3} />
                {pT > 0 && !ions ? <circle cx={eP.x} cy={eP.y} r={6} className="e-track" /> : null}
                <Label x={xNa} y={cy - Math.max(rNa, 64) - 10} text={ions ? 'Na⁺' : 'Na'} essential size={16} weight={800} />
                <Label x={xCl} y={cy - Math.max(rCl, 64) - 10} text={ions ? 'Cl⁻' : 'Cl'} essential size={16} weight={800} />
                {pA > 0 ? <><Arrow x1={xNa + rNa + 4} y1={cy + rCl + 20} x2={xNa + rNa + 30} y2={cy + rCl + 20} color="var(--ink)" /><Arrow x1={xCl - rCl - 4} y1={cy + rCl + 20} x2={xCl - rCl - 30} y2={cy + rCl + 20} color="var(--ink)" /></> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}
