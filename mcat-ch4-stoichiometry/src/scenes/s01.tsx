import { useState } from 'react';
import { clamp, easeInOut, easeOut, lerp } from '../anim/easing';
import { CARBON_ISOTOPES } from '../science/elements';
import { Arrow, Atom, Bond, Electron, T } from './svg';
import { fade, Fo, Lbl, Mark, PanelTitle, rand, useArrows, type SceneDef, type SceneProps } from './kit';

/* ═════════ Molecule vs ionic lattice ═════════ */

const MVL_STEPS = [
  { id: 'water', dur: 4.5, tech: 'Two hydrogen atoms each share a pair of electrons with one oxygen atom. Those shared pairs are **covalent bonds**, and the result is one discrete **molecule** of {H2O}.', simple: 'Two H atoms and one O atom share electrons and stick together as one little team: a water molecule.', focus: ['water'] },
  { id: 'count', dur: 3.5, tech: 'A molecule is a unit you can count: one {H2O} molecule = 2 H + 1 O. Its molecular weight adds every atom: 2(1) + 16 = 18 u.', simple: 'You can count molecules one by one. One water = 2 H + 1 O.', focus: ['water'] },
  { id: 'lattice', dur: 4.5, tech: 'Sodium chloride is different: Na⁺ and Cl⁻ ions pack into a continuous, repeating array — an **ionic lattice**. This is one flat slice of it.', simple: 'Salt is a huge checkerboard of + ions and − ions.', focus: ['lattice'] },
  { id: 'neighbors', dur: 4.5, tech: 'Ionic attraction acts in every direction. The highlighted Na⁺ is attracted equally to the 4 Cl⁻ around it in this slice — plus 1 above and 1 below: **6 nearest neighbours** in 3D.', simple: 'Each + ion is pulled by all the − ions around it, not by one partner.', focus: ['lattice'] },
  { id: 'pull', dur: 4.5, tech: 'Try to lift out one “NaCl molecule”: every other neighbour pulls back just as strongly. No particular Na⁺–Cl⁻ pair belongs together, so there is **no NaCl molecule**.', simple: 'Try to pull one pair out — everyone else pulls back. There is no special pair.', focus: ['lattice'] },
  { id: 'unit', dur: 4, tech: 'So the formula NaCl only states the ratio — 1 Na⁺ for every 1 Cl⁻. That smallest ratio is one **formula unit**; its mass is the **formula weight**.', simple: '“NaCl” just means one Na for every one Cl. That ratio is called a formula unit.', focus: ['lattice'] },
  { id: 'mgo', dur: 4, tech: 'MgO adopts the same rock-salt arrangement with Mg²⁺ and O²⁻ (1 : 1). Ordinary ionic solids like NaCl and MgO are excluded from the category of molecules.', simple: 'Magnesium oxide is the same kind of checkerboard, with 2+ and 2− ions.', focus: ['lattice'] },
];

function MoleculeVsLattice({ f, narrow }: SceneProps) {
  const arrows = useArrows();
  const p = (id: string) => f.pid(id);
  // ── water panel
  const wc = narrow ? { x: 190, y: 150 } : { x: 160, y: 190 };
  const bond = 96;
  const half = (104.5 / 2) * (Math.PI / 180);
  const pw = easeOut(p('water'));
  const O = { x: wc.x, y: wc.y - 18 };
  const Hf = (s: number) => ({ x: O.x + s * Math.sin(half) * bond, y: O.y + Math.cos(half) * bond });
  const HL0 = { x: wc.x - 130, y: wc.y + 70 };
  const HR0 = { x: wc.x + 130, y: wc.y + 70 };
  const HL = { x: lerp(HL0.x, Hf(-1).x, pw), y: lerp(HL0.y, Hf(-1).y, pw) };
  const HR = { x: lerp(HR0.x, Hf(1).x, pw), y: lerp(HR0.y, Hf(1).y, pw) };
  const pairOp = fade(p('water'), 0.55, 0.9);
  const pairDots = (h: { x: number; y: number }) => {
    const mx = (O.x + h.x) / 2;
    const my = (O.y + h.y) / 2;
    const dx = h.x - O.x;
    const dy = h.y - O.y;
    const l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * 6;
    const ny = (dx / l) * 6;
    return (
      <g opacity={pairOp}>
        <Electron x={mx + nx} y={my + ny} r={4.2} />
        <Electron x={mx - nx} y={my - ny} r={4.2} />
      </g>
    );
  };

  // ── lattice panel
  const cols = 7;
  const rows = 5;
  const sp = narrow ? 48 : 54;
  const lc = narrow ? { x: 190, y: 482 } : { x: 545, y: 198 };
  const x0 = lc.x - ((cols - 1) * sp) / 2;
  const y0 = lc.y - ((rows - 1) * sp) / 2;
  const pl = p('lattice');
  const mg = easeInOut(p('mgo'));
  const center = { c: 3, r: 2 };
  const pullP = p('pull');
  const pullAmt = Math.sin(Math.PI * clamp(pullP * 1.15)) * 20;
  const ions = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const na = (c + r) % 2 === 1;
      const gx = x0 + c * sp;
      const gy = y0 + r * sp;
      const sx = lc.x + (rand(i + 1) - 0.5) * (narrow ? 360 : 420);
      const sy = lc.y + (rand(i + 50) - 0.5) * 300;
      const delay = (i / (rows * cols)) * 0.5;
      const lp = easeInOut(clamp((pl - delay) / 0.5));
      let x = lerp(sx, gx, lp);
      let y = lerp(sy, gy, lp);
      const isPair = (r === center.r && (c === center.c || c === center.c + 1));
      if (isPair) {
        x += pullAmt * 0.7;
        y -= pullAmt;
      }
      const el = na ? (mg > 0.5 ? 'Mg' : 'Na') : mg > 0.5 ? 'O' : 'Cl';
      const rad = na ? lerp(11.5, 13, mg) : lerp(20, 19, mg);
      ions.push({ i, r, c, x, y, na, el, rad, op: lp <= 0 ? 0 : Math.min(1, lp * 3), gx, gy });
    }
  const ctr = ions.find((o) => o.r === center.r && o.c === center.c)!;
  const neigh = ions.filter((o) => Math.abs(o.r - center.r) + Math.abs(o.c - center.c) === 1);
  const nb = p('neighbors');
  const chargeNa = mg > 0.5 ? '2+' : '+';
  const unitOp = fade(p('unit'), 0.05, 0.4) * (1 - fade(p('mgo'), 0.0, 0.3));

  return (
    <g>
      <Fo id="water">
        <PanelTitle x={narrow ? 20 : 24} y={28} text="Covalent molecule" />
        <Bond a={O} b={HL} ra={28} rb={18} opacity={fade(p('water'), 0.45, 0.8)} width={4} />
        <Bond a={O} b={HR} ra={28} rb={18} opacity={fade(p('water'), 0.45, 0.8)} width={4} />
        <Atom el="O" x={O.x} y={O.y} r={28} />
        <Atom el="H" x={HL.x} y={HL.y} r={18} />
        <Atom el="H" x={HR.x} y={HR.y} r={18} />
        {pairDots(HL)}
        {pairDots(HR)}
        <Lbl id="mvl-pair" x={wc.x} y={wc.y + 100} text="shared electron pairs = covalent bonds" opacity={pairOp} size={14} />
        <Lbl id="mvl-mol" x={wc.x} y={wc.y - 82} text="one H₂O molecule" opacity={fade(p('water'), 0.6, 1)} size={16} weight={700} />
        <g opacity={fade(p('count'), 0, 0.4)}>
          <T x={wc.x} y={wc.y + (narrow ? 124 : 132)} size={15} color="var(--q-mass)" weight={700}>
            2(1) + 16 = 18 u
          </T>
        </g>
      </Fo>
      {!narrow ? <line x1={318} y1={20} x2={318} y2={360} stroke="var(--stage-line)" strokeWidth={1.5} /> : <line x1={16} y1={298} x2={364} y2={298} stroke="var(--stage-line)" strokeWidth={1.5} />}
      <Fo id="lattice">
        <PanelTitle x={narrow ? 20 : 340} y={narrow ? 322 : 28} text={mg > 0.5 ? 'Ionic lattice · MgO' : 'Ionic lattice · NaCl (one slice)'} />
        {/* formula-unit box */}
        {unitOp > 0 ? (
          <g opacity={unitOp}>
            <rect x={ctr.gx - 26} y={ctr.gy - 28} width={sp + 52} height={56} rx={12} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeDasharray="7 5" />
          </g>
        ) : null}
        {/* attraction arrows */}
        {arrows && nb > 0
          ? neigh.map((n, k) => {
              const a = fade(nb, 0.1 + k * 0.08, 0.4 + k * 0.08) * (1 - fade(pullP, 0, 0.15));
              const dx = n.x - ctr.x;
              const dy = n.y - ctr.y;
              const l = Math.hypot(dx, dy) || 1;
              return <Arrow key={k} x1={n.x - (dx / l) * 22} y1={n.y - (dy / l) * 22} x2={ctr.x + (dx / l) * 16} y2={ctr.y + (dy / l) * 16} color="var(--accent)" width={2.5} size={9} opacity={a} />;
            })
          : null}
        {arrows && pullP > 0 && pullP < 1
          ? neigh
              .filter((n) => !(n.r === center.r && n.c === center.c + 1))
              .map((n, k) => {
                const a = Math.sin(Math.PI * pullP);
                return <Arrow key={`p${k}`} x1={ctr.x} y1={ctr.y} x2={lerp(ctr.x, n.x, 0.55)} y2={lerp(ctr.y, n.y, 0.55)} color="var(--bad)" width={2.5} size={9} opacity={a} />;
              })
          : null}
        {ions.map((o) =>
          o.op > 0 ? (
            <Atom key={o.i} el={o.el} x={o.x} y={o.y} r={o.rad} charge={undefined} opacity={o.op} highlight={nb > 0.05 && p('unit') < 0.3 && o === ctr} label={o.rad > 14} />
          ) : null,
        )}
        {ions.map((o) =>
          o.op > 0 && o.na ? (
            <text key={`c${o.i}`} x={o.x} y={o.y + 1} fontSize={11} fontWeight={800} fill="#fff" textAnchor="middle" dominantBaseline="central" opacity={o.op}>
              {chargeNa}
            </text>
          ) : null,
        )}
        {pullP > 0.15 && pullP < 0.95 ? (
          <g opacity={Math.sin(Math.PI * pullP)}>
            <Mark x={lc.x - 130} y={lc.y + (rows * sp) / 2 + 14} ok={false} size={18} />
            <Lbl id="mvl-nopair" x={lc.x - 114} y={lc.y + (rows * sp) / 2 + 14} text="every neighbour pulls back: no pair belongs together" size={13} color="var(--bad)" weight={700} anchor="start" />
          </g>
        ) : null}
        {unitOp > 0 ? (
          <g opacity={unitOp}>
            <Lbl id="mvl-fu" x={lc.x} y={lc.y + (rows * sp) / 2 + 14} text="formula unit NaCl = the 1 Na⁺ : 1 Cl⁻ ratio" size={14} weight={700} color="var(--accent)" />
          </g>
        ) : null}
        <g opacity={fade(nb, 0.5, 0.9) * (1 - fade(p('pull'), 0, 0.2))}>
          <Lbl id="mvl-six" x={lc.x} y={lc.y + (rows * sp) / 2 + 14} text="4 neighbours in this slice + 1 above + 1 below = 6" size={13} bg />
        </g>
        <g opacity={pl > 0.6 ? 1 : 0}>
          <Lbl id="mvl-key-na" level="x" x={narrow ? 30 : 740} y={narrow ? 342 : 50} text={`small = ${mg > 0.5 ? 'Mg²⁺' : 'Na⁺'} · large = ${mg > 0.5 ? 'O²⁻' : 'Cl⁻'}`} size={12} anchor={narrow ? 'start' : 'end'} color="var(--ink2)" />
        </g>
      </Fo>
    </g>
  );
}

export const moleculeVsLattice: SceneDef = {
  id: 'molecule-vs-lattice',
  title: 'A molecule versus an ionic lattice',
  steps: MVL_STEPS,
  how: 'Left: one water molecule drawn flat, as if looking straight at the plane of its three atoms. Right: a single flat slice through a sodium chloride crystal, seen face-on; the real crystal continues in every direction, including in front of and behind this slice. Use the **3D** button to rotate the full rock-salt arrangement.',
  repr: 'Atoms and ions are coloured discs (element colours are used consistently across the app). The two shared-electron dots per bond are a bookkeeping picture of a bonding pair, not electron positions. Ion sizes keep the real Cl⁻ : Na⁺ radius ratio (181 pm : 102 pm ≈ 1.8 : 1), but spacing is opened up so labels fit.',
  view: (n) => (n ? { w: 380, h: 640 } : { w: 760, h: 370 }),
  Draw: MoleculeVsLattice,
  mol3d: { keys: ['nacl-lattice', 'water'], caption: 'Each Na⁺ touches six Cl⁻ and each Cl⁻ touches six Na⁺.' },
  source: 'mixed',
  sourceNote: 'NaCl and MgO as non-molecular ionic solids are from the lecture and study guide; the six-neighbour rock-salt detail is added by this app.',
};

/* ═════════ Isotope-weighted average ═════════ */

const C12 = CARBON_ISOTOPES[0];
const C13 = CARBON_ISOTOPES[1];
const AVG = C12.mass * C12.abundance + C13.mass * C13.abundance; // 12.0107

const ISO_STEPS = [
  { id: 'sample', dur: 4.5, tech: 'A sample of ordinary carbon is a mixture of isotopes. Out of every 100 atoms, about 99 are carbon-12 and about 1 is carbon-13 (98.93% : 1.07%).', simple: 'Natural carbon is a mix: about 99 out of 100 atoms are carbon-12, about 1 is carbon-13.', focus: ['grid'] },
  { id: 'nuclei', dur: 4.5, tech: 'Isotopes have the same number of protons (6 for carbon) but different numbers of neutrons. Carbon-12 has an **atomic mass** of exactly 12 u by definition; carbon-13 is 13.003 u.', simple: 'Both have 6 protons. Carbon-13 has one extra neutron, so it is a little heavier.', focus: ['cards'] },
  { id: 'weigh', dur: 5.5, tech: 'Weight each isotope mass by its abundance: 0.9893 × 12.000 + 0.0107 × 13.003 = **12.011 u**. The balance point sits very close to 12 because carbon-12 dominates.', simple: 'Average them, giving carbon-12 far more weight because there is far more of it: 12.011.', focus: ['beam'] },
  { id: 'zoom', dur: 4.5, tech: 'Zoomed ×20: 12.011 is just above 12.000. That abundance-weighted average is the **atomic weight** printed on the periodic table.', simple: 'Zoom in: 12.011 is a hair above 12. That average is the number on the periodic table.', focus: ['beam', 'tile'] },
  { id: 'use', dur: 4, tech: 'Use table values unless a question names a specific isotope: nobody checks atoms one by one in a real sample, so the average matches what is in the bottle.', simple: 'Use the table number unless the question tells you exactly which isotope you have.', focus: ['tile'] },
];

function IsotopeAverage({ f, narrow }: SceneProps) {
  const arrows = useArrows();
  const ps = f.pid('sample');
  const pn = f.pid('nuclei');
  const pw = f.pid('weigh');
  const pz = f.pid('zoom');
  const pu = f.pid('use');
  // grid of 100 atoms, one carbon-13 (1.07% ≈ 1 in 100)
  const gs = narrow ? 22 : 21;
  const gx0 = narrow ? 190 - 4.5 * gs : 40;
  const gy0 = narrow ? 52 : 70;
  const heavy = 67;
  const atoms = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const op = fade(ps, (i / 100) * 0.6, (i / 100) * 0.6 + 0.12);
    atoms.push(
      <g key={i} opacity={op}>
        <circle cx={gx0 + c * gs} cy={gy0 + r * gs} r={i === heavy ? 8.6 : 8} fill={i === heavy ? '#1d2127' : '#4a505a'} stroke={i === heavy ? 'var(--accent)' : 'none'} strokeWidth={2.5} />
      </g>,
    );
  }
  // number line / beam
  const bx0 = narrow ? 40 : 300;
  const bx1 = narrow ? 340 : 700;
  const by = narrow ? 430 : 200;
  const toX = (m: number) => lerp(bx0, bx1, (m - 12) / (C13.mass - 12));
  const fulX = lerp((bx0 + bx1) / 2, toX(AVG), easeInOut(fade(pw, 0.25, 0.8)));
  const tilt = (1 - easeInOut(fade(pw, 0.25, 0.85))) * -9 * fade(pw, 0.05, 0.25);
  const beamOp = fade(pw, 0, 0.2);
  const rot = (x: number) => {
    const a = (tilt * Math.PI) / 180;
    return { x: fulX + (x - fulX) * Math.cos(a), y: by - 26 + (x - fulX) * Math.sin(a) };
  };
  const L = rot(bx0);
  const R = rot(bx1);
  // zoom inset
  const zx0 = narrow ? 40 : 440;
  const zx1 = narrow ? 340 : 690;
  const zy = narrow ? 555 : 312;
  const zoomOp = fade(pz, 0, 0.35) * (narrow ? 1 - fade(pu, 0, 0.3) : 1);
  const zToX = (m: number) => lerp(zx0, zx1, (m - 12) / 0.05);
  const cardsY = narrow ? 300 : 70;
  const cardX = narrow ? [30, 200] : [300, 510];

  return (
    <g>
      <Fo id="grid">
        <PanelTitle x={narrow ? 20 : 24} y={narrow ? 24 : 34} text="100 atoms of natural carbon" />
        {atoms}
        <g opacity={fade(ps, 0.7, 1)}>
          <Lbl id="iso-99" x={narrow ? 190 : 134} y={gy0 + 10 * gs + 4} text="99 × carbon-12 · 1 × carbon-13" size={14} />
          {arrows ? <Arrow x1={gx0 + 9 * gs + 24} y1={gy0 + Math.floor(heavy / 10) * gs} x2={gx0 + (heavy % 10) * gs + 12} y2={gy0 + Math.floor(heavy / 10) * gs} color="var(--accent)" size={8} /> : null}
          <Lbl id="iso-c13" x={gx0 + 9 * gs + 28} y={gy0 + Math.floor(heavy / 10) * gs} text="¹³C" anchor="start" size={14} color="var(--accent)" weight={800} />
        </g>
      </Fo>
      <Fo id="cards">
        <g opacity={fade(pn, 0, 0.3) * (1 - fade(pw, 0, 0.25))}>
          {[C12, C13].map((iso, k) => {
            const x = cardX[k]!;
            const n = k === 0 ? 6 : 7;
            const nuc = [];
            for (let j = 0; j < 6 + n; j++) {
              const a = j * 2.4;
              const rr = 4 + Math.sqrt(j) * 5.2;
              nuc.push(<circle key={j} cx={x + 40 + Math.cos(a) * rr} cy={cardsY + 60 + Math.sin(a) * rr} r={5.5} fill={j % 2 === 0 && j / 2 < 6 ? 'var(--bad)' : '#8b95a5'} stroke="rgba(0,0,0,.25)" />);
            }
            return (
              <g key={iso.label}>
                <rect x={x} y={cardsY} width={narrow ? 150 : 190} height={118} rx={12} fill="var(--panel)" stroke="var(--line2)" />
                {nuc}
                <T x={x + (narrow ? 82 : 86)} y={cardsY + 28} size={15} weight={800} anchor="start">
                  {iso.label}
                </T>
                <T x={x + (narrow ? 82 : 86)} y={cardsY + 54} size={13} anchor="start" color="var(--ink2)">
                  {`6 p · ${n} n`}
                </T>
                <T x={x + (narrow ? 82 : 86)} y={cardsY + 80} size={14} anchor="start" weight={700} color="var(--q-mass)">
                  {k === 0 ? '12.000 u' : '13.003 u'}
                </T>
                <T x={x + (narrow ? 75 : 95)} y={cardsY + 104} size={12} color="var(--ink3)">
                  {k === 0 ? 'exact, by definition' : `${(iso.abundance * 100).toFixed(2)}% of atoms`}
                </T>
              </g>
            );
          })}
          <Lbl id="iso-legend" level="x" x={narrow ? 190 : 500} y={cardsY + 138} text="red = proton · grey = neutron" size={12} color="var(--ink3)" />
        </g>
      </Fo>
      <Fo id="beam">
        <g opacity={beamOp}>
          <PanelTitle x={bx0 - (narrow ? 20 : 0)} y={by - (narrow ? 134 : 120)} text="Abundance-weighted balance" />
          {/* blocks proportional to abundance (area) */}
          <rect x={L.x - 30} y={L.y - 64} width={60} height={60} rx={6} fill="#4a505a" />
          <T x={L.x} y={L.y - 34} size={13} weight={700} color="#fff">
            98.93%
          </T>
          <rect x={R.x - 3.3} y={R.y - 10} width={6.6} height={6.6} rx={1} fill="#1d2127" stroke="var(--accent)" strokeWidth={1.5} />
          <T x={R.x} y={R.y - 26} size={13} weight={700} color="var(--accent)">
            1.07%
          </T>
          <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke="var(--ink2)" strokeWidth={5} strokeLinecap="round" />
          <polygon points={`${fulX},${by - 24} ${fulX - 14},${by} ${fulX + 14},${by}`} fill="var(--accent)" />
          {/* number line */}
          <line x1={bx0} y1={by + 26} x2={bx1} y2={by + 26} stroke="var(--line2)" strokeWidth={2} />
          {[12, 12.25, 12.5, 12.75, 13].map((m) => (
            <g key={m}>
              <line x1={toX(m)} x2={toX(m)} y1={by + 20} y2={by + 32} stroke="var(--line2)" strokeWidth={2} />
              <T x={toX(m)} y={by + 46} size={12} color="var(--ink3)">
                {m.toFixed(2)}
              </T>
            </g>
          ))}
          <g opacity={fade(pw, 0.75, 1)}>
            <line x1={fulX} x2={fulX} y1={by + 4} y2={by + 30} stroke="var(--accent)" strokeWidth={2} />
            <Lbl id="iso-avg" x={fulX + 6} y={by + 66} text="balance point ≈ 12.011" anchor="start" size={14} weight={800} color="var(--accent)" />
          </g>
          <g opacity={fade(pw, 0.4, 0.75)}>
            <T x={(bx0 + bx1) / 2} y={by - (narrow ? 110 : 100)} size={narrow ? 13 : 15} weight={600}>
              0.9893 × 12.000 + 0.0107 × 13.003 = 12.011 u
            </T>
          </g>
        </g>
        {zoomOp > 0 ? (
          <g opacity={zoomOp}>
            <rect x={zx0 - 16} y={zy - 30} width={zx1 - zx0 + 32} height={70} rx={10} fill="var(--panel)" stroke="var(--brand)" strokeWidth={1.5} strokeDasharray="5 4" />
            <T x={zx1 + 6} y={zy - 16} size={11} weight={800} anchor="end" color="var(--brand)">
              ZOOM ×20 · 12.000 – 12.050
            </T>
            <line x1={zx0} x2={zx1} y1={zy + 8} y2={zy + 8} stroke="var(--line2)" strokeWidth={2} />
            {[12, 12.01, 12.02, 12.03, 12.04, 12.05].map((m) => (
              <g key={m}>
                <line x1={zToX(m)} x2={zToX(m)} y1={zy + 2} y2={zy + 14} stroke="var(--line2)" strokeWidth={1.5} />
                <T x={zToX(m)} y={zy + 26} size={11} color="var(--ink3)">
                  {m.toFixed(2)}
                </T>
              </g>
            ))}
            <circle cx={zToX(AVG)} cy={zy + 8} r={6} fill="var(--accent)" />
            <T x={zToX(AVG) + 10} y={zy - 4} size={13} weight={800} anchor="start" color="var(--accent)">
              12.011
            </T>
          </g>
        ) : null}
      </Fo>
      <Fo id="tile">
        {(() => {
          const show = narrow ? fade(pu, 0, 0.3) : fade(pz, 0.4, 0.8);
          const tx = narrow ? 20 : 40;
          const ty = narrow ? 534 : 300;
          if (show <= 0) return null;
          return (
            <g opacity={show}>
              <rect x={tx} y={ty - 6} width={78} height={66} rx={8} fill="var(--panel)" stroke="var(--ink)" strokeWidth={2} />
              <T x={tx + 39} y={ty + 8} size={11} color="var(--ink2)">
                6
              </T>
              <T x={tx + 39} y={ty + 28} size={24} weight={800}>
                C
              </T>
              <T x={tx + 39} y={ty + 48} size={12} weight={700}>
                12.011
              </T>
              <Lbl id="iso-aw" x={tx + 92} y={ty + 12} text="atomic weight (table average)" anchor="start" size={13} weight={700} />
              <Lbl id="iso-am" x={tx + 92} y={ty + 36} text={narrow ? '≠ mass of one isotope' : '≠ atomic mass of one isotope (¹²C = 12)'} anchor="start" size={12} color="var(--ink2)" />
            </g>
          );
        })()}
      </Fo>
    </g>
  );
}

function IsotopeWhatIf() {
  const [pct, setPct] = useState(1.07);
  const avg = 12 * (1 - pct / 100) + C13.mass * (pct / 100);
  return (
    <div className="widget">
      <h3>What if? Change the carbon-13 share</h3>
      <p className="small muted">Added by this app. Natural carbon is about 1.07% carbon-13; drag to see how the table value would move.</p>
      <div className="field">
        <label htmlFor="c13">Carbon-13: {pct.toFixed(2)}% of atoms</label>
        <input id="c13" type="range" min={0} max={100} step={0.01} value={pct} onChange={(e) => setPct(Number(e.target.value))} />
      </div>
      <p className="result">
        Average atomic weight = {(1 - pct / 100).toFixed(4)} × 12.000 + {(pct / 100).toFixed(4)} × 13.003 = <strong>{avg.toFixed(3)} u</strong>
      </p>
      <div className="row">
        <button type="button" className="btn small" onClick={() => setPct(1.07)}>
          Natural (1.07%)
        </button>
        <button type="button" className="btn small" onClick={() => setPct(0)}>
          Pure carbon-12
        </button>
        <button type="button" className="btn small" onClick={() => setPct(50)}>
          50 : 50
        </button>
      </div>
      <p className="small">
        {pct === 0 ? 'Pure carbon-12: exactly 12.000 u, the definition of the unit.' : pct < 5 ? 'Close to 12 because carbon-12 dominates.' : 'The average moves toward 13.003 as carbon-13 becomes more common.'}
      </p>
    </div>
  );
}

export const isotopeAverage: SceneDef = {
  id: 'isotope-average',
  title: 'Why carbon is 12.011, not exactly 12',
  steps: ISO_STEPS,
  how: 'Left: 100 carbon atoms seen from above, one dot per atom (one is carbon-13). Right: a balance beam on a number line; each block’s size is proportional to how common that isotope is, and the pivot slides to where the beam balances — the weighted average.',
  repr: 'Nuclei are schematic (protons red, neutrons grey; real nuclei are not arranged in spirals). The balance beam uses block area for abundance. Carbon-14 (about one part per trillion) is too rare to affect the average and is not drawn.',
  view: (n) => (n ? { w: 380, h: 610 } : { w: 760, h: 400 }),
  Draw: IsotopeAverage,
  Extra: IsotopeWhatIf,
  source: 'mixed',
  sourceNote: 'Atomic weight versus atomic mass is from the lecture. The isotope percentages (98.93% / 1.07%) and 13.003 u are added by this app (IUPAC representative values).',
};

