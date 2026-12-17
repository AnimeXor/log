import { useMemo, useState } from 'react';
import { clamp, easeInOut, easeOut, lerp } from '../anim/easing';
import { AVOGADRO_4SF, element } from '../science/elements';
import { molarMass } from '../science/formula';
import { conversionPath, convert, sci, type Quantity } from '../science/units';
import { Chem } from '../ui/Chem';
import { Arrow, Atom, Pill, T } from './svg';
import { fade, Fo, Lbl, Mark, PanelTitle, type SceneDef, type SceneProps } from './kit';

/* ═════════ Mole balance (Part 4) ═════════ */

const MB_STEPS = [
  { id: 'load', dur: 4.5, tech: 'Put **1 mol** of hydrogen atoms on the left pan and **1 mol** of carbon atoms on the right: 6.022 × 10²³ particles on each side. The beam is locked while we load.', simple: 'Put the same number of particles on each side: one mole of hydrogen atoms and one mole of carbon atoms.', focus: ['pans'] },
  { id: 'release', dur: 4, tech: 'Unlock the beam: it tips toward carbon. Same count, different mass — about 1 g of H versus 12 g of C, because each C atom is about 12 times heavier.', simple: 'Let go: the carbon side drops. Same number of atoms, but carbon atoms are heavier.', focus: ['pans', 'read'] },
  { id: 'oxygen', dur: 5.5, tech: 'Moles of **what**? 1 mol of O atoms ≈ 16 g, but 1 mol of {O2} molecules ≈ 32 g — each particle on the right contains two O atoms.', simple: 'A mole of oxygen atoms weighs 16 g; a mole of oxygen molecules (pairs) weighs 32 g. Always ask: a mole of what?', focus: ['pans', 'read'] },
  { id: 'rule', dur: 4.5, tech: 'The count is fixed; the mass depends on what you counted. In grams, one mole weighs the atomic or molecular weight: H 1, C 12, O 16, {O2} 32.', simple: 'Same number every time; the grams match the periodic-table number.', focus: ['table'] },
];

const PAN_ICONS = 10;

function particleIcons(kind: 'H' | 'C' | 'O' | 'O2', cx: number, cy: number, sp: number, p: number, out = 0) {
  const icons = [];
  for (let i = 0; i < PAN_ICONS; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = cx + (col - 2) * sp * (kind === 'O2' ? 1.12 : 1);
    const yT = cy - 10 - row * (sp * 0.9);
    const lp = easeOut(clamp((p - i * 0.05) / 0.5));
    const y = lerp(yT - 70, yT, lp) - out * 80;
    const op = Math.min(1, lp * 3) * (1 - out);
    if (op <= 0.01) continue;
    if (kind === 'O2') {
      icons.push(
        <g key={i} opacity={op}>
          <Atom el="O" x={x - 4.5} y={y} r={6} label={false} />
          <Atom el="O" x={x + 4.5} y={y} r={6} label={false} />
        </g>,
      );
    } else {
      icons.push(<Atom key={i} el={kind} x={x} y={y} r={kind === 'H' ? 6 : 8.5} label={false} opacity={op} />);
    }
  }
  return icons;
}

function MoleBalance({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const piv = { x: W / 2, y: narrow ? 120 : 110 };
  const arm = narrow ? 128 : 210;
  const hang = narrow ? 92 : 100;
  const panW = narrow ? 104 : 150;
  const sp = narrow ? 18 : 24;
  const pr = P('release');
  const po = P('oxygen');
  const tiltHC = 14 * (12 - 1) / 13;
  const tiltOO = 14 * (32 - 16) / 48;
  let theta = 0;
  if (pr > 0) theta = tiltHC * easeInOut(fade(pr, 0.05, 0.6));
  if (po > 0) theta = po < 0.3 ? lerp(tiltHC, 0, easeInOut(po / 0.3)) : po < 0.6 ? 0 : lerp(0, tiltOO, easeInOut((po - 0.6) / 0.4));
  const a = (theta * Math.PI) / 180;
  const L = { x: piv.x - Math.cos(a) * arm, y: piv.y - Math.sin(a) * arm };
  const R = { x: piv.x + Math.cos(a) * arm, y: piv.y + Math.sin(a) * arm };
  const panL = { x: L.x, y: L.y + hang };
  const panR = { x: R.x, y: R.y + hang };
  const swapOut = fade(po, 0.05, 0.3);
  const swapIn = fade(po, 0.3, 0.6);
  const leftKind = po > 0.3 ? 'O' : 'H';
  const rightKind = po > 0.3 ? 'O2' : 'C';
  const pLoad = P('load');
  const massL = po > 0.3 ? 16 : 1;
  const massR = po > 0.3 ? 32 : 12;
  const readOp = po > 0 ? (po < 0.3 ? 1 - swapOut : po < 0.6 ? 0 : fade(po, 0.6, 0.85)) : fade(pr, 0.4, 0.8);
  const locked = pr < 0.05;
  const tableOp = fade(P('rule'), 0, 0.4);
  const ry = narrow ? 318 : 340;

  const pan = (c: { x: number; y: number }, end: { x: number; y: number }) => (
    <g>
      <line x1={end.x} y1={end.y} x2={c.x - panW / 2 + 8} y2={c.y} stroke="var(--ink3)" strokeWidth={1.5} />
      <line x1={end.x} y1={end.y} x2={c.x + panW / 2 - 8} y2={c.y} stroke="var(--ink3)" strokeWidth={1.5} />
      <path d={`M${c.x - panW / 2},${c.y} Q${c.x},${c.y + 22} ${c.x + panW / 2},${c.y}`} fill="var(--bg3)" stroke="var(--ink2)" strokeWidth={2.5} />
    </g>
  );
  const reading = (x: number, m: number, kind: string) => (
    <g opacity={readOp}>
      <rect x={x - 56} y={ry - 20} width={112} height={40} rx={8} fill="#11151b" />
      <T x={x} y={ry + 1} size={20} weight={800} color="#f0b44c">
        {`${m} g`}
      </T>
      <T x={x} y={ry + 36} size={13} color="var(--ink2)" weight={600}>
        {kind}
      </T>
    </g>
  );
  const kindLabel = (k: string) => (k === 'H' ? '1 mol H atoms' : k === 'C' ? '1 mol C atoms' : k === 'O' ? '1 mol O atoms' : '1 mol O₂ molecules');

  return (
    <g>
      <Fo id="pans">
        {/* stand */}
        <line x1={piv.x} y1={piv.y} x2={piv.x} y2={narrow ? 250 : 260} stroke="var(--ink2)" strokeWidth={6} strokeLinecap="round" />
        <rect x={piv.x - 50} y={narrow ? 248 : 258} width={100} height={10} rx={4} fill="var(--ink2)" />
        {locked ? <rect x={piv.x - 6} y={piv.y + 6} width={12} height={22} rx={3} fill="var(--accent)" /> : null}
        <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke="var(--ink)" strokeWidth={6} strokeLinecap="round" />
        <circle cx={piv.x} cy={piv.y} r={8} fill="var(--accent)" />
        {pan(panL, L)}
        {pan(panR, R)}
        {particleIcons(po > 0.3 ? 'O' : 'H', panL.x, panL.y, sp, po > 0.3 ? swapIn : pLoad, po > 0.3 ? 0 : swapOut)}
        {particleIcons(po > 0.3 ? 'O2' : 'C', panR.x, panR.y, sp, po > 0.3 ? swapIn : pLoad, po > 0.3 ? 0 : swapOut)}
        <g opacity={fade(pLoad, 0.6, 1) * (po > 0 && po < 0.6 ? fade(po, 0.45, 0.6) : 1)}>
          <Lbl id="mb-cl" x={panL.x} y={panL.y + 32} text="6.022 × 10²³" size={narrow ? 12 : 14} weight={700} color="var(--q-particles)" />
          <Lbl id="mb-cr" x={panR.x} y={panR.y + 32} text="6.022 × 10²³" size={narrow ? 12 : 14} weight={700} color="var(--q-particles)" />
        </g>
        <Lbl id="mb-icons" level="x" x={W / 2} y={18} text="each pan: 10 icons standing for 6.022 × 10²³ particles" size={12} color="var(--ink3)" />
      </Fo>
      <Fo id="read">
        {reading(narrow ? 82 : 170, massL, kindLabel(leftKind))}
        {reading(narrow ? 298 : 590, massR, kindLabel(rightKind))}
      </Fo>
      <Fo id="table">
        <g opacity={tableOp}>
          {(['H', 'C', 'O', 'O2'] as const).map((k, i) => {
            const x = narrow ? 52 + i * 92 : 200 + i * 120;
            const y = narrow ? 410 : 420;
            const m = k === 'O2' ? 32 : element(k).rounded;
            return (
              <g key={k}>
                <rect x={x - 42} y={y - 26} width={84} height={58} rx={10} fill="var(--panel)" stroke="var(--line2)" />
                <T x={x} y={y - 8} size={15} weight={800}>
                  {k === 'O2' ? '{O2}' : k}
                </T>
                <T x={x} y={y + 16} size={15} weight={800} color="var(--q-mass)">
                  {`${m} g/mol`}
                </T>
              </g>
            );
          })}
          <T x={W / 2} y={narrow ? 466 : 472} size={narrow ? 13 : 14} color="var(--ink2)">
            same count (1 mol) every time · mass depends on the particle
          </T>
        </g>
      </Fo>
    </g>
  );
}

export const moleBalance: SceneDef = {
  id: 'mole-balance',
  title: 'Same count, different mass',
  steps: MB_STEPS,
  how: 'A two-pan balance seen from the front. Each pan holds exactly one mole of particles; 10 icons stand in for 6.022 × 10²³. The digital readouts under the pans give each mole’s mass.',
  repr: 'A real two-pan balance would tip all the way down; the tilt here is limited so you can keep reading the pans. Particle icons are not to scale.',
  view: (n) => (n ? { w: 380, h: 486 } : { w: 760, h: 492 }),
  Draw: MoleBalance,
  source: 'lecture',
  sourceNote: 'H ≈ 1 g, C ≈ 12 g, O ≈ 16 g per mole and O₂ vs O are from the lecture; the balance is this app’s picture of it.',
};

/* ═════════ How big is a mole? (Part 4) ═════════ */

const MAG_STEPS = [
  { id: 'dozen', dur: 3.5, tech: 'A dozen means 12 of anything. A mole is the same kind of counting word — just vastly bigger. Each tick on this scale is **10 times** the one before.', simple: 'A dozen is 12 of anything. A mole is also just a number of things — a giant one. Each step on this ruler is ×10.', focus: ['axis'] },
  { id: 'climb', dur: 6, tech: 'Climb by powers of ten: 10³ thousand, 10⁶ million, 10⁹ billion … until **6.022 × 10²³** — one mole.', simple: 'Thousand, million, billion … keep going all the way to 6.022 × 10²³.', focus: ['axis'] },
  { id: 'count', dur: 5.5, tech: 'Counting one particle per second, a mole would take about 1.9 × 10¹⁶ years — over a million times the age of the universe (≈ 1.38 × 10¹⁰ years).', simple: 'If you counted one per second, it would take over a million times longer than the universe has existed.', focus: ['time'] },
  { id: 'tiny', dur: 4.5, tech: 'Yet 12 g of carbon — a pile you can hold in your hand — already contains a mole of atoms. The sheer size of the number tells you how tiny atoms must be.', simple: 'A small handful of carbon already has a mole of atoms. So atoms must be incredibly tiny.', focus: ['pile'] },
];

function MoleMagnitude({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const x0 = narrow ? 30 : 60;
  const x1 = narrow ? 350 : 700;
  const ay = narrow ? 90 : 96;
  const toX = (log: number) => lerp(x0, x1, log / 24);
  const climb = easeInOut(P('climb'));
  const logNow = lerp(Math.log10(12), Math.log10(AVOGADRO_4SF), climb);
  const named: [number, string][] = [
    [3, 'thousand'],
    [6, 'million'],
    [9, 'billion'],
    [12, 'trillion'],
  ];
  // time panel (log years)
  const ty = narrow ? 250 : 230;
  const tx0 = narrow ? 30 : 60;
  const tx1 = narrow ? 350 : 700;
  const tX = (log: number) => lerp(tx0, tx1, log / 17);
  const pc = P('count');
  const universe = Math.log10(1.38e10);
  const moleYears = Math.log10(AVOGADRO_4SF / (365.25 * 24 * 3600));
  const tp = P('tiny');
  return (
    <g>
      <Fo id="axis">
        <PanelTitle x={x0} y={ay - 50} text="Counting scale (each tick ×10)" />
        <line x1={x0} x2={x1} y1={ay} y2={ay} stroke="var(--line2)" strokeWidth={3} />
        {Array.from({ length: 25 }, (_, i) => (
          <line key={i} x1={toX(i)} x2={toX(i)} y1={ay - (i % 3 === 0 ? 9 : 5)} y2={ay + (i % 3 === 0 ? 9 : 5)} stroke="var(--line2)" strokeWidth={i % 3 === 0 ? 2 : 1} />
        ))}
        {[0, 6, 12, 18, 24].map((i) => (
          <T key={i} x={toX(i)} y={ay + 26} size={12} color="var(--ink3)">
            {i === 0 ? '1' : `10${String(i).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!)}`}
          </T>
        ))}
        {named.map(([lg, name], k) => (
          <g key={lg} opacity={fade(P('climb'), lg / 24 - 0.05, lg / 24 + 0.1)}>
            {/* phone: alternate two rows so neighbouring names never collide */}
            <T x={toX(lg)} y={narrow && k % 2 === 1 ? ay - 32 : ay - 18} size={narrow ? 10 : 11} color="var(--ink2)" weight={600}>
              {name}
            </T>
          </g>
        ))}
        <g opacity={fade(P('dozen'), 0, 0.3)}>
          <circle cx={toX(Math.log10(12))} cy={ay} r={7} fill="var(--q-particles)" />
          <Lbl id="mag-dozen" x={toX(Math.log10(12)) + 4} y={ay + 50} text="12 (a dozen)" size={13} anchor="start" color="var(--q-particles)" weight={700} />
        </g>
        {P('climb') > 0 ? (
          <g>
            <line x1={toX(Math.log10(12))} x2={toX(logNow)} y1={ay} y2={ay} stroke="var(--q-moles)" strokeWidth={5} strokeLinecap="round" />
            <circle cx={toX(logNow)} cy={ay} r={9} fill="var(--q-moles)" />
            <T x={Math.min(x1 - 40, toX(logNow))} y={ay - 32} size={14} weight={800} color="var(--q-moles)">
              {climb >= 0.999 ? '6.022 × 10²³ = 1 mol' : `≈ 10${String(Math.floor(logNow)).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!)}`}
            </T>
          </g>
        ) : null}
      </Fo>
      <Fo id="time">
        <g opacity={fade(pc, 0, 0.25)}>
          <PanelTitle x={tx0} y={ty - 40} text="Counting one per second (time in years, log scale)" />
          <line x1={tx0} x2={tx1} y1={ty + 64} y2={ty + 64} stroke="var(--line2)" strokeWidth={2} />
          {[0, 4, 8, 12, 16].map((i) => (
            <g key={i}>
              <line x1={tX(i)} x2={tX(i)} y1={ty + 58} y2={ty + 70} stroke="var(--line2)" strokeWidth={1.5} />
              <T x={tX(i)} y={ty + 84} size={12} color="var(--ink3)">
                {i === 0 ? '1 yr' : `10${String(i).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!)}`}
              </T>
            </g>
          ))}
          <rect x={tx0} y={ty - 16} width={(tX(universe) - tx0) * easeOut(fade(pc, 0.1, 0.45))} height={22} rx={5} fill="var(--ink3)" />
          <T x={tx0 + 6} y={ty - 5} size={12} weight={700} color="#fff" anchor="start" opacity={fade(pc, 0.3, 0.5)}>
            {narrow ? 'universe 1.38 × 10¹⁰ yr' : 'age of the universe ≈ 1.38 × 10¹⁰ years'}
          </T>
          <rect x={tx0} y={ty + 18} width={(tX(moleYears) - tx0) * easeOut(fade(pc, 0.45, 0.85))} height={22} rx={5} fill="var(--q-moles)" />
          <T x={tx0 + 6} y={ty + 29} size={12} weight={700} color="#fff" anchor="start" opacity={fade(pc, 0.65, 0.85)}>
            {narrow ? 'one mole ≈ 1.9 × 10¹⁶ yr' : 'counting one mole ≈ 1.9 × 10¹⁶ years'}
          </T>
          <g opacity={fade(pc, 0.85, 1)}>
            <T x={tx1} y={ty + 108} size={narrow ? 13 : 14} weight={800} anchor="end" color="var(--q-moles)">
              ≈ 1.4 million × the age of the universe
            </T>
          </g>
        </g>
      </Fo>
      <Fo id="pile">
        <g opacity={fade(tp, 0, 0.3)}>
          {(() => {
            const px = narrow ? 110 : 190;
            const py = narrow ? 470 : 430;
            const dots = [];
            for (let r = 0; r < 6; r++) {
              const n = 12 - 2 * r;
              for (let k = 0; k < n; k++) {
                const jitter = ((r * 7 + k * 13) % 5) - 2;
                dots.push(<circle key={`${r}-${k}`} cx={px - (n - 1) * 7 + k * 14 + jitter * 0.6} cy={py - r * 11} r={7} fill="#3a3f47" stroke="#1d2127" />);
              }
            }
            return (
              <g>
                {dots}
                <T x={px} y={py + 30} size={14} weight={800} color="var(--q-mass)">
                  12 g of carbon
                </T>
                <Arrow x1={px + 80} y1={py - 10} x2={px + (narrow ? 120 : 170)} y2={py - 10} color="var(--ink2)" />
                <T x={px + (narrow ? 128 : 180)} y={py - 20} size={15} weight={800} anchor="start" color="var(--q-particles)">
                  6.022 × 10²³
                </T>
                <T x={px + (narrow ? 128 : 180)} y={py + 2} size={14} anchor="start" color="var(--ink2)">
                  carbon atoms (1 mol)
                </T>
              </g>
            );
          })()}
        </g>
      </Fo>
    </g>
  );
}

export const moleMagnitude: SceneDef = {
  id: 'mole-magnitude',
  title: 'How big is 6.022 × 10²³?',
  steps: MAG_STEPS,
  how: 'A logarithmic ruler: each tick is ten times the previous one, so 12 and 6.022 × 10²³ fit on one line. The time bars use the same kind of scale, in years.',
  repr: 'Log scales compress huge ranges; equal distances mean equal multiplication factors. The carbon pile is a sketch (it is not a count of atoms).',
  view: (n) => (n ? { w: 380, h: 530 } : { w: 760, h: 490 }),
  Draw: MoleMagnitude,
  source: 'mixed',
  sourceNote: 'The mole as a counting word and 12 g of carbon are from the lecture; the counting-time comparison is added by this app.',
};

/* ═════════ One molecule vs one mole (Part 5) ═════════ */

const SB_STEPS = [
  { id: 'one', dur: 3.5, tech: 'One glucose molecule has a mass of about **180 u** (atomic mass units, also written amu) — the sum of its atoms’ atomic weights.', simple: 'One glucose molecule weighs 180 tiny units, called u.', focus: ['mol'] },
  { id: 'scale', dur: 6.5, tech: 'Multiply the count and the mass together: 10 molecules weigh 1800 u, 1000 weigh 180 000 u … the count and the mass grow in lockstep.', simple: 'More molecules, more mass: 10 molecules, 100, 1000 … the mass grows the same way.', focus: ['dial'] },
  { id: 'gram', dur: 5, tech: 'At **6.022 × 10²³** molecules (1 mol) the mass is 180 × 6.022 × 10²³ u. Because about 6.022 × 10²³ u = 1 g, that is **180 g**. The digits stay; the unit changes from u to g.', simple: 'At one mole of molecules, the mass is 180 grams. Same number, but now in grams.', focus: ['dial'] },
  { id: 'clips', dur: 4.5, tech: 'One mole of glucose ≈ 180 g — roughly the weight of 180 small paper clips (the lecture’s rough picture). Moles give amounts that make sense in our hands.', simple: 'That’s about as heavy as 180 small paper clips — something you can hold.', focus: ['clips'] },
  { id: 'notation', dur: 4, tech: 'Notation: **mol** = mole (amount), **m** = meter, **M** = molarity (mol/L, coming in Part 13).', simple: 'mol means mole, m means meter, and capital M means molarity.', focus: ['cards'] },
];

const SUP = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!);

function ScaleBridge({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const ps = P('scale');
  const pg = P('gram');
  const logN = ps <= 0 ? 0 : lerp(0, 23, easeInOut(ps));
  const final = pg > 0.15;
  const countText = final ? '6.022 × 10²³' : logN < 0.5 ? '1' : logN < 3.5 ? String(Math.round(10 ** Math.round(logN))) : `10${SUP(Math.round(logN))}`;
  const massText = final ? (pg > 0.55 ? '180 g' : '180 × 6.022 × 10²³ u') : logN < 0.5 ? '180 u' : logN < 3.5 ? `${(180 * 10 ** Math.round(logN)).toLocaleString('en-US')} u` : `180 × 10${SUP(Math.round(logN))} u`;
  const hx = narrow ? 190 : 150;
  const hy = narrow ? 110 : 150;
  const hex = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
    }).join(' ');
  // crowd of glucose glyphs grows with log N
  const crowd = [];
  const nShow = Math.min(64, Math.round(1 + (logN / 23) * 63));
  for (let i = 0; i < nShow; i++) {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const s = narrow ? 13 : 15;
    crowd.push(<polygon key={i} points={hex(hx - 3.5 * s + col * s, hy - 3.5 * s + row * s, s * 0.42)} fill="none" stroke="var(--q-particles)" strokeWidth={1.6} />);
  }
  const dialX = narrow ? 190 : 470;
  const dialY = narrow ? 250 : 120;
  const clipsOp = fade(P('clips'), 0, 0.3) * (1 - fade(P('notation'), 0, 0.3));
  const cardsOp = fade(P('notation'), 0.1, 0.4);
  return (
    <g>
      <Fo id="mol">
        {ps <= 0 ? (
          <g>
            <polygon points={hex(hx, hy, 38)} fill="var(--q-particles)" fillOpacity={0.12} stroke="var(--q-particles)" strokeWidth={3} />
            <T x={hx} y={hy} size={14} weight={800} color="var(--q-particles)">
              {'{C6H12O6}'}
            </T>
          </g>
        ) : (
          <g>{crowd}</g>
        )}
        <Lbl id="sb-one" x={hx} y={hy + (narrow ? 72 : 80)} text={final ? '1 mole of glucose molecules' : logN < 0.5 ? 'one glucose molecule' : 'more and more molecules'} size={14} weight={700} />
      </Fo>
      <Fo id="dial">
        <g opacity={fade(P('one'), 0.2, 0.6)}>
          <rect x={dialX - (narrow ? 160 : 190)} y={dialY - 50} width={narrow ? 320 : 380} height={136} rx={16} fill="var(--panel)" stroke="var(--line2)" />
          <T x={dialX - (narrow ? 140 : 166)} y={dialY - 24} size={13} weight={800} color="var(--q-particles)" anchor="start">
            COUNT
          </T>
          <T x={dialX + (narrow ? 140 : 166)} y={dialY - 24} size={20} weight={800} color="var(--q-particles)" anchor="end">
            {`${countText} molecule${countText === '1' ? '' : 's'}`}
          </T>
          <line x1={dialX - (narrow ? 140 : 166)} x2={dialX + (narrow ? 140 : 166)} y1={dialY + 2} y2={dialY + 2} stroke="var(--line)" />
          <T x={dialX - (narrow ? 140 : 166)} y={dialY + 30} size={13} weight={800} color="var(--q-mass)" anchor="start">
            MASS
          </T>
          <T x={dialX + (narrow ? 140 : 166)} y={dialY + 30} size={pg > 0.55 ? 26 : 20} weight={800} color="var(--q-mass)" anchor="end">
            {massText}
          </T>
          <T x={dialX} y={dialY + 66} size={12} color="var(--ink3)">
            mass = 180 u × number of molecules
          </T>
        </g>
        <g opacity={fade(pg, 0.3, 0.6)}>
          <rect x={dialX - (narrow ? 160 : 190)} y={dialY + 100} width={narrow ? 320 : 380} height={40} rx={10} fill="var(--brand-soft)" />
          <T x={dialX} y={dialY + 121} size={narrow ? 13 : 15} weight={700} color="var(--brand)">
            bridge: 6.022 × 10²³ u ≈ 1 g
          </T>
        </g>
      </Fo>
      <Fo id="clips">
        <g opacity={clipsOp}>
          {(() => {
            const sx = narrow ? 190 : 470;
            const sy = narrow ? 470 : 330;
            const clips = [];
            for (let i = 0; i < 40; i++) {
              const row = Math.floor(i / 10);
              const col = i % 10;
              const x = sx - 90 + col * 20 + (row % 2) * 8;
              const y = sy - 22 - row * 9;
              clips.push(<rect key={i} x={x} y={y} width={16} height={7} rx={3.5} fill="none" stroke="var(--ink2)" strokeWidth={1.5} transform={`rotate(${(i * 23) % 30 - 15} ${x + 8} ${y + 3})`} />);
            }
            return (
              <g>
                {clips}
                <rect x={sx - 110} y={sy} width={220} height={14} rx={4} fill="var(--ink2)" />
                <rect x={sx - 60} y={sy + 14} width={120} height={30} rx={6} fill="#11151b" />
                <T x={sx} y={sy + 30} size={16} weight={800} color="#f0b44c">
                  ≈ 180 g
                </T>
                <T x={sx} y={sy + 62} size={13} color="var(--ink2)">
                  roughly 180 small paper clips (rough picture)
                </T>
              </g>
            );
          })()}
        </g>
      </Fo>
      <Fo id="cards">
        <g opacity={cardsOp}>
          {[
            ['mol', 'mole', 'amount'],
            ['m', 'meter', 'length'],
            ['M', 'molarity', 'mol per L'],
          ].map(([sym, name, what], i) => {
            const x = narrow ? 70 + i * 120 : 350 + i * 135;
            const y = narrow ? 450 : 330;
            return (
              <g key={sym}>
                <rect x={x - 54} y={y - 34} width={108} height={84} rx={12} fill="var(--panel)" stroke={sym === 'M' ? 'var(--q-volume)' : 'var(--line2)'} strokeWidth={sym === 'M' ? 2 : 1} />
                <T x={x} y={y - 8} size={24} weight={800} color={sym === 'mol' ? 'var(--q-moles)' : sym === 'M' ? 'var(--q-volume)' : 'var(--ink)'}>
                  {sym!}
                </T>
                <T x={x} y={y + 18} size={14} weight={700}>
                  {name!}
                </T>
                <T x={x} y={y + 36} size={12} color="var(--ink3)">
                  {what!}
                </T>
              </g>
            );
          })}
        </g>
      </Fo>
    </g>
  );
}

export const scaleBridge: SceneDef = {
  id: 'scale-bridge',
  title: '180 u per molecule becomes 180 g per mole',
  steps: SB_STEPS,
  how: 'Left: glucose molecules drawn as hexagon icons; the crowd grows as the count climbs. Right: a counter showing the number of molecules and their total mass, updated together.',
  repr: 'The crowd stops at 64 icons — no picture can show 10²³ objects. Counts between steps jump by powers of ten.',
  view: (n) => (n ? { w: 380, h: 540 } : { w: 760, h: 410 }),
  Draw: ScaleBridge,
  source: 'lecture',
};

/* ═════════ Conversion map (Part 6) ═════════ */

const CM_STEPS = [
  { id: 'map', dur: 4, tech: 'Three stations: **particles**, **moles**, **grams**. Moles is the hub: grams ⇄ moles uses the molar mass; moles ⇄ particles uses Avogadro’s number.', simple: 'Three stops: particles, moles, grams. Moles is in the middle.', focus: ['map'] },
  { id: 'g2mol', dur: 5.5, tech: 'Start with what you have: 48 g glucose × (1 mol / 180 g) — grams cancel → **0.267 mol**. Toward moles: divide by the molar mass.', simple: 'Grams to moles: divide by 180. 48 g → 0.267 mol.', focus: ['map', 'eq'] },
  { id: 'mol2n', dur: 5.5, tech: '0.267 mol × (6.022 × 10²³ molecules / mol) = **1.61 × 10²³ molecules**. Away from moles: multiply.', simple: 'Moles to particles: multiply by 6.022 × 10²³.', focus: ['map', 'eq'] },
  { id: 'wrong', dur: 6, tech: 'The automatic captions said to **multiply** particles by Avogadro’s number to get moles: 1.61 × 10²³ × 6.022 × 10²³ ≈ 9.7 × 10⁴⁶ “mol” — absurd, far more moles than molecules. Particles → moles: **divide** → 0.267 mol ✓.', simple: 'Multiplying here gives a crazy-huge number. Going from particles to moles you must divide.', focus: ['map', 'eq'] },
  { id: 'rule', dur: 4, tech: 'Rule: **toward moles, divide; away from moles, multiply.** Sanity check: particles → moles must make the number much smaller.', simple: 'Going to moles? Divide. Leaving moles? Multiply.', focus: ['map'] },
];

function ConversionMap({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const st = narrow
    ? { particles: { x: 190, y: 70 }, moles: { x: 190, y: 220 }, grams: { x: 190, y: 370 } }
    : { particles: { x: 110, y: 140 }, moles: { x: 380, y: 140 }, grams: { x: 650, y: 140 } };
  const rr = narrow ? 48 : 60;
  const station = (k: 'particles' | 'moles' | 'grams', label: string, sub: string, color: string) => (
    <g>
      <circle cx={st[k].x} cy={st[k].y} r={rr} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={3} />
      <T x={st[k].x} y={st[k].y - 6} size={narrow ? 15 : 17} weight={800} color={color}>
        {label}
      </T>
      <T x={st[k].x} y={st[k].y + 16} size={narrow ? 10 : 11} color="var(--ink2)">
        {sub}
      </T>
    </g>
  );
  // edge labels
  const edge = (a: { x: number; y: number }, b: { x: number; y: number }, fwd: string, back: string) => {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    if (narrow) {
      return (
        <g>
          <Arrow x1={a.x + 16} y1={a.y + rr + 6} x2={b.x + 16} y2={b.y - rr - 6} color="var(--ink3)" width={2} />
          <Arrow x1={b.x - 16} y1={b.y - rr - 6} x2={a.x - 16} y2={a.y + rr + 6} color="var(--ink3)" width={2} />
          <T x={mx + 26} y={my} size={12} weight={700} anchor="start">
            {fwd}
          </T>
          <T x={mx - 26} y={my} size={12} weight={700} anchor="end">
            {back}
          </T>
        </g>
      );
    }
    return (
      <g>
        <Arrow x1={a.x + rr + 6} y1={a.y - 14} x2={b.x - rr - 6} y2={b.y - 14} color="var(--ink3)" width={2} />
        <Arrow x1={b.x - rr - 6} y1={b.y + 14} x2={a.x + rr + 6} y2={a.y + 14} color="var(--ink3)" width={2} />
        <T x={mx} y={my - 32} size={13} weight={700}>
          {fwd}
        </T>
        <T x={mx} y={my + 34} size={13} weight={700}>
          {back}
        </T>
      </g>
    );
  };
  // token path
  const pg = P('g2mol');
  const pn = P('mol2n');
  const pw = P('wrong');
  let tok: { x: number; y: number; text: string; color: string; bad?: boolean } | null = null;
  const along = (a: { x: number; y: number }, b: { x: number; y: number }, p: number) => ({ x: lerp(a.x, b.x, easeInOut(p)), y: lerp(a.y, b.y, easeInOut(p)) - (narrow ? 0 : Math.sin(Math.PI * easeInOut(p)) * 50) });
  if (pg > 0 && pn === 0) {
    const pos = pg < 0.2 ? st.grams : pg < 0.7 ? along(st.grams, st.moles, (pg - 0.2) / 0.5) : st.moles;
    tok = { ...pos, text: pg < 0.7 ? '48 g' : '0.267 mol', color: pg < 0.7 ? 'var(--q-mass)' : 'var(--q-moles)' };
  } else if (pn > 0 && pw === 0) {
    const pos = pn < 0.2 ? st.moles : pn < 0.7 ? along(st.moles, st.particles, (pn - 0.2) / 0.5) : st.particles;
    tok = { ...pos, text: pn < 0.7 ? '0.267 mol' : '1.61 × 10²³', color: pn < 0.7 ? 'var(--q-moles)' : 'var(--q-particles)' };
  } else if (pw > 0) {
    const pos = pw < 0.15 ? st.particles : pw < 0.45 ? along(st.particles, st.moles, (pw - 0.15) / 0.3) : st.moles;
    const bad = pw >= 0.45 && pw < 0.72;
    tok = { ...pos, text: pw < 0.45 ? '1.61 × 10²³' : bad ? '9.7 × 10⁴⁶ ?!' : '0.267 mol', color: pw < 0.45 ? 'var(--q-particles)' : bad ? 'var(--bad)' : 'var(--q-moles)', bad };
  }
  const eqY = narrow ? 470 : 300;
  let eq = '';
  let eqColor = 'var(--ink)';
  if (pg > 0.15 && pn === 0) eq = '48 g glucose × (1 mol / 180 g glucose) = 0.267 mol';
  else if (pn > 0.15 && pw === 0) eq = '0.267 mol × (6.022 × 10²³ molecules / 1 mol) = 1.61 × 10²³ molecules';
  else if (pw > 0.1 && pw < 0.72) {
    eq = 'caption: 1.61 × 10²³ × 6.022 × 10²³ ≈ 9.7 × 10⁴⁶ mol  ✗';
    eqColor = 'var(--bad)';
  } else if (pw >= 0.72) {
    eq = 'correct: 1.61 × 10²³ ÷ 6.022 × 10²³ = 0.267 mol  ✓';
    eqColor = 'var(--ok)';
  }
  const ruleOp = fade(P('rule'), 0, 0.3);
  const eqLines = narrow && eq.length > 44 ? splitEq(eq) : [eq];
  return (
    <g>
      <Fo id="map">
        {edge(st.particles, st.moles, '÷ 6.022 × 10²³', '× 6.022 × 10²³')}
        {edge(st.moles, st.grams, '× molar mass', '÷ molar mass')}
        {station('particles', 'particles', 'atoms, molecules', 'var(--q-particles)')}
        {station('moles', 'moles', 'the hub', 'var(--q-moles)')}
        {station('grams', 'grams', 'on the balance', 'var(--q-mass)')}
        {/* phone: the token rides beside the column of stations so it never hides their labels */}
        {tok ? <Pill x={tok.x + (narrow ? rr + 60 : 0)} y={tok.y + (narrow ? 0 : -rr - 34)} text={tok.text} color={tok.color} size={14} /> : null}
        {tok?.bad ? <Mark x={tok.x + (narrow ? rr + 60 : 0)} y={tok.y + (narrow ? -30 : -rr - 64)} ok={false} size={20} /> : null}
        <g opacity={ruleOp}>
          <rect x={W / 2 - (narrow ? 175 : 260)} y={(narrow ? 530 : 360) - 22} width={narrow ? 350 : 520} height={44} rx={12} fill="var(--brand-soft)" />
          <T x={W / 2} y={narrow ? 531 : 361} size={narrow ? 14 : 16} weight={800} color="var(--brand)">
            toward moles: divide · away from moles: multiply
          </T>
        </g>
      </Fo>
      <Fo id="eq">
        {eqLines.map((ln, i) => (
          <T key={i} x={W / 2} y={eqY + i * 22} size={narrow ? 13 : 15} weight={700} color={eqColor}>
            {ln}
          </T>
        ))}
      </Fo>
    </g>
  );
}

function splitEq(s: string): string[] {
  const i = s.indexOf(' = ');
  if (i < 0) return [s];
  return [s.slice(0, i), s.slice(i + 1)];
}

const SUBSTANCES = [
  { f: 'C6H12O6', name: 'glucose' },
  { f: 'H2O', name: 'water' },
  { f: 'CO2', name: 'carbon dioxide' },
  { f: 'O2', name: 'oxygen gas' },
  { f: 'NaCl', name: 'sodium chloride (formula units)' },
  { f: 'C', name: 'carbon atoms' },
];

function ConverterWhatIf() {
  const [value, setValue] = useState('48');
  const [from, setFrom] = useState<Quantity>('grams');
  const [to, setTo] = useState<Quantity>('particles');
  const [sub, setSub] = useState('C6H12O6');
  const [mistake, setMistake] = useState(false);
  const M = molarMass(sub, 'rounded');
  const v = Number(value);
  const path = useMemo(() => conversionPath(from, to), [from, to]);
  const valid = Number.isFinite(v) && v > 0;
  const unit = (q: Quantity) => (q === 'grams' ? 'g' : q === 'moles' ? 'mol' : sub === 'NaCl' ? 'formula units' : sub === 'C' ? 'atoms' : 'molecules');
  let cur = v;
  const lines: string[] = [];
  for (const s of path) {
    const wrongHere = mistake && s.from === 'particles' && s.to === 'moles';
    const factor = s.by === 'NA' ? AVOGADRO_4SF : M;
    const op = wrongHere ? 'multiply' : s.op;
    const next = op === 'multiply' ? cur * factor : cur / factor;
    lines.push(`${fmtQ(cur)} ${unit(s.from)} ${op === 'multiply' ? '×' : '÷'} ${s.by === 'NA' ? '6.022 × 10²³' : `${M} g/mol`} = ${fmtQ(next)} ${unit(s.to)}${wrongHere ? '   ✗ (the caption’s mistake: much too big)' : ''}`);
    cur = next;
  }
  const correct = valid ? convert(v, from, to, M) : NaN;
  return (
    <div className="widget">
      <h3>What if? Convert any amount</h3>
      <p className="small muted">
        Added by this app. Rounded molar masses; N<sub>A</sub> = 6.022 × 10²³ mol⁻¹.
      </p>
      <div className="row">
        <div className="field">
          <label htmlFor="cv-v">Amount</label>
          <input id="cv-v" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="cv-f">From</label>
          <select id="cv-f" value={from} onChange={(e) => setFrom(e.target.value as Quantity)}>
            <option value="grams">grams</option>
            <option value="moles">moles</option>
            <option value="particles">particles</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="cv-t">To</label>
          <select id="cv-t" value={to} onChange={(e) => setTo(e.target.value as Quantity)}>
            <option value="grams">grams</option>
            <option value="moles">moles</option>
            <option value="particles">particles</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="cv-s">Substance</label>
          <select id="cv-s" value={sub} onChange={(e) => setSub(e.target.value)}>
            {SUBSTANCES.map((s) => (
              <option key={s.f} value={s.f}>
                {s.name} ({s.f}, {molarMass(s.f, 'rounded')} g/mol)
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="switch">
        <input type="checkbox" checked={mistake} onChange={(e) => setMistake(e.target.checked)} /> Show the caption’s mistake (multiply particles by N<sub>A</sub>)
      </label>
      {!valid ? (
        <p className="bad">Enter a positive number (e.g. 48 or 3.011e23).</p>
      ) : from === to ? (
        <p className="result">Same unit: nothing to convert.</p>
      ) : (
        <div className="result" role="status">
          <p className="small">
            Path for <Chem f={sub} />: {path.map((s) => `${s.from} → ${s.to}`).join(', then ')}
          </p>
          <ol className="steps-list">
            {lines.map((l, i) => (
              <li key={i} className={l.includes('✗') ? 'bad' : undefined}>
                {l}
              </li>
            ))}
          </ol>
          <p>
            Correct answer: <strong>{fmtQ(correct)} {unit(to)}</strong>
          </p>
        </div>
      )}
    </div>
  );
}

function fmtQ(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) return sci(v, 3);
  return String(Number(v.toPrecision(4)));
}

export const conversionMap: SceneDef = {
  id: 'conversion-map',
  title: 'Particles ⇄ moles ⇄ grams: which way do I go?',
  steps: CM_STEPS,
  how: 'A route map. Each circle is a way of expressing the same amount; arrows show the conversion factor for each direction. The pill travelling between circles carries the running value.',
  repr: 'Values are rounded to 3–4 significant figures. 48 g of glucose is the lecture’s worked example (Part 7); the particle count is calculated here.',
  view: (n) => (n ? { w: 380, h: 560 } : { w: 760, h: 400 }),
  Draw: ConversionMap,
  Extra: ConverterWhatIf,
  source: 'mixed',
  sourceNote: 'The multiply-vs-divide caption error (15:20, 15:50) and the rule come from the lecture’s accuracy notes; the numeric path is calculated by this app.',
};
