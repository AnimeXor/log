import { useState } from 'react';
import { clamp, easeInOut, lerp } from '../anim/easing';
import { longDivision, simplifySteps } from '../science/fraction';
import { gcd } from '../science/equation';
import { Arrow, Pill, T, estimateWidth } from './svg';
import { fade, Fo, Lbl, Mark, PanelTitle, type SceneDef, type SceneProps } from './kit';

/** A stacked fraction drawn in SVG. */
function Frac({ x, y, top, bot, size = 20, color = 'var(--ink)', topColor, botColor, opacity = 1, strikeTop = 0, strikeBot = 0, scaleY = 1 }: { x: number; y: number; top: string; bot: string; size?: number; color?: string; topColor?: string; botColor?: string; opacity?: number; strikeTop?: number; strikeBot?: number; scaleY?: number }) {
  if (opacity <= 0.01) return null;
  const w = Math.max(estimateWidth(top, size), estimateWidth(bot, size)) + 16;
  return (
    <g opacity={opacity} transform={scaleY !== 1 ? `translate(0 ${y}) scale(1 ${scaleY}) translate(0 ${-y})` : undefined}>
      <T x={x} y={y - size * 0.75} size={size} weight={700} color={topColor ?? color}>
        {top}
      </T>
      <line x1={x - w / 2} x2={x + w / 2} y1={y} y2={y} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <T x={x} y={y + size * 0.8} size={size} weight={700} color={botColor ?? color}>
        {bot}
      </T>
      {strikeTop > 0 ? <UnitStrike x={x} y={y - size * 0.75} text={top} size={size} p={strikeTop} /> : null}
      {strikeBot > 0 ? <UnitStrike x={x} y={y + size * 0.8} text={bot} size={size} p={strikeBot} /> : null}
    </g>
  );
}

/** Strikes only the unit part of "180 g glucose" (everything after the first space) in a centred label. */
function UnitStrike({ x, y, text, size, p }: { x: number; y: number; text: string; size: number; p: number }) {
  const cut = text.indexOf(' ');
  const w = estimateWidth(text, size);
  const wn = cut < 0 ? 0 : estimateWidth(text.slice(0, cut + 1), size);
  return <Strike x={x - w / 2 + wn} y={y} w={(w - wn) * 0.9} p={p} anchor="start" />;
}

function Strike({ x, y, w, p, anchor = 'middle' }: { x: number; y: number; w: number; p: number; anchor?: 'start' | 'middle' }) {
  const x0 = anchor === 'middle' ? x - w / 2 - 3 : x - 3;
  return <line x1={x0} y1={y + 6} x2={x0 + (w + 6) * clamp(p)} y2={y - 6} stroke="var(--bad)" strokeWidth={3} strokeLinecap="round" />;
}

/* ═════════ Multiply by one (Part 8) ═════════ */

const MB1_STEPS = [
  { id: 'start', dur: 3.5, tech: 'Start with the molecule-scale ratio: **180 u per 1 molecule** of glucose.', simple: 'One glucose molecule weighs 180 u.', focus: ['a'] },
  { id: 'times', dur: 4, tech: 'The “little magic trick”: multiply top **and** bottom by Avogadro’s number. (6.022 × 10²³)/(6.022 × 10²³) = **1**, so the value cannot change.', simple: 'Multiply the top and the bottom by the same giant number. That’s the same as multiplying by 1.', focus: ['a', 'b'] },
  { id: 'top', dur: 4, tech: 'Upstairs: 6.022 × 10²³ copies of 180 u = 180 × (6.022 × 10²³ u) ≈ **180 g**.', simple: 'Top: that many 180 u molecules weigh 180 g.', focus: ['b', 'c'] },
  { id: 'bottom', dur: 4, tech: 'Downstairs: 6.022 × 10²³ molecules = exactly **1 mol**.', simple: 'Bottom: that many molecules is one mole.', focus: ['b', 'c'] },
  { id: 'result', dur: 4, tech: '180 u / 1 molecule = **180 g / 1 mol**. Same ratio, new scale — like zooming a photograph.', simple: 'Same ratio, bigger scale: 180 grams per mole.', focus: ['c', 'zoom'] },
  { id: 'flip', dur: 4.5, tech: 'Because both forms equal one, the flipped factor **1 mol / 180 g** is also a conversion factor. It finishes the 48 g problem next.', simple: 'Flip it upside down and it’s still worth 1: 1 mol per 180 g.', focus: ['flip'] },
];

function MultiplyByOne({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const A = narrow ? { x: 110, y: 90 } : { x: 110, y: 110 };
  const B = narrow ? { x: 270, y: 90 } : { x: 310, y: 110 };
  const C = narrow ? { x: 190, y: 250 } : { x: 615, y: 110 };
  const pt = P('times');
  const ptop = P('top');
  const pbot = P('bottom');
  const sz = narrow ? 19 : 22;
  const topText = ptop < 0.5 ? '180 u × 6.022 × 10²³' : '180 g';
  const botText = pbot < 0.5 ? '1 molecule × 6.022 × 10²³' : '1 mol';
  const cOp = fade(ptop, 0, 0.25);
  const zp = P('result');
  const fp = P('flip');
  const flipScale = fp < 0.5 ? lerp(1, -1, easeInOut(fp / 0.5)) : -1;
  const flipped = fp >= 0.25;
  return (
    <g>
      <Fo id="a">
        <Frac x={A.x} y={A.y} top="180 u" bot="1 molecule" size={sz} topColor="var(--q-mass)" botColor="var(--q-particles)" opacity={fade(P('start'), 0, 0.3)} />
        <Lbl id="m1-a" x={A.x} y={A.y + 64} text="one molecule’s mass" size={13} color="var(--ink2)" />
      </Fo>
      <Fo id="b">
        <g opacity={fade(pt, 0, 0.3)}>
          <T x={(A.x + B.x) / 2 + (narrow ? 4 : 0)} y={B.y + 2} size={22} color="var(--ink3)">
            ×
          </T>
          <Frac x={B.x} y={B.y} top="6.022 × 10²³" bot="6.022 × 10²³" size={narrow ? 16 : 20} color="var(--brand)" />
          <g opacity={fade(pt, 0.5, 0.8)}>
            <Pill x={B.x} y={B.y + (narrow ? 62 : 70)} text="= 1" color="var(--ok)" size={14} />
          </g>
        </g>
      </Fo>
      <Fo id="c">
        <g opacity={cOp}>
          {!narrow ? (
            <T x={440} y={C.y + 2} size={22} color="var(--ink3)">
              =
            </T>
          ) : (
            <T x={C.x} y={C.y - 74} size={20} color="var(--ink3)">
              ↓ =
            </T>
          )}
          <Frac x={C.x} y={C.y} top={topText} bot={pbot > 0 ? botText : '1 molecule × 6.022 × 10²³'} size={ptop > 0.5 && pbot > 0.5 ? sz + 4 : narrow ? 15 : 17} topColor="var(--q-mass)" botColor={pbot > 0.5 ? 'var(--q-moles)' : 'var(--q-particles)'} />
          <g opacity={fade(ptop, 0.5, 0.8) * (1 - fade(pbot, 0.4, 0.6))}>
            <Lbl id="m1-top" x={C.x} y={C.y - 62} text="6.022 × 10²³ u ≈ 1 g" size={13} color="var(--q-mass)" weight={700} />
          </g>
          <g opacity={fade(pbot, 0.5, 0.8) * (1 - fade(zp, 0.2, 0.4))}>
            <Lbl id="m1-bot" x={C.x} y={C.y + 62} text="6.022 × 10²³ molecules = 1 mol" size={13} color="var(--q-moles)" weight={700} />
          </g>
        </g>
      </Fo>
      <Fo id="zoom">
        <g opacity={fade(zp, 0.1, 0.4) * (1 - fade(fp, 0, 0.2))}>
          {(() => {
            const zx = narrow ? 190 : 380;
            const zy = narrow ? 400 : 270;
            const s = lerp(0.45, 1, easeInOut(fade(zp, 0.3, 1)));
            return (
              <g>
                <rect x={zx - 60} y={zy - 40} width={120} height={80} rx={8} fill="none" stroke="var(--ink3)" strokeDasharray="4 4" />
                <g transform={`translate(${zx} ${zy}) scale(${s})`}>
                  <rect x={-60} y={-40} width={120} height={80} rx={8} fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth={2 / s} />
                  <polygon points="-30,22 -6,-14 14,10 26,-4 44,22" fill="var(--brand)" opacity={0.5} />
                  <circle cx={-30} cy={-18} r={8} fill="var(--accent)" />
                </g>
                <T x={zx} y={zy + 62} size={13} color="var(--ink2)">
                  zoom changes the scale, not the picture
                </T>
              </g>
            );
          })()}
        </g>
      </Fo>
      <Fo id="flip">
        <g opacity={fade(fp, 0, 0.2)}>
          {(() => {
            const fx = narrow ? 190 : 380;
            const fy = narrow ? 400 : 270;
            return (
              <g>
                <Frac x={fx} y={fy} top={flipped ? '1 mol' : '180 g'} bot={flipped ? '180 g' : '1 mol'} size={24} topColor={flipped ? 'var(--q-moles)' : 'var(--q-mass)'} botColor={flipped ? 'var(--q-mass)' : 'var(--q-moles)'} scaleY={flipped ? -flipScale : flipScale} />
                <g opacity={fade(fp, 0.6, 0.9)}>
                  <Pill x={fx + (narrow ? 0 : 120)} y={fy + (narrow ? 64 : 0)} text="also = 1" color="var(--ok)" size={14} />
                </g>
              </g>
            );
          })()}
        </g>
      </Fo>
      <Lbl id="m1-key" level="x" x={W / 2} y={narrow ? 500 : 362} text="amber = mass · violet = particles · teal = moles" size={12} color="var(--ink3)" />
    </g>
  );
}

export const multiplyByOne: SceneDef = {
  id: 'multiply-by-one',
  title: 'Multiply by one: 180 u/molecule becomes 180 g/mol',
  steps: MB1_STEPS,
  how: 'Fractions are read left to right like an equation. Colours follow the app’s quantity code: amber for mass, violet for particle counts, teal for moles.',
  repr: '6.022 × 10²³ u ≈ 1 g is rounded (1 u = 1.66054 × 10⁻²⁴ g). The photo-zoom picture is an analogy only.',
  view: (n) => (n ? { w: 380, h: 510 } : { w: 760, h: 380 }),
  Draw: MultiplyByOne,
  source: 'lecture',
};

/* ═════════ Flip and cancel (Part 9) ═════════ */

const FC_STEPS = [
  { id: 'divide', dur: 3.5, tech: 'Moles = mass ÷ molar mass: 48 g glucose ÷ (180 g glucose / 1 mol glucose). Dividing by a fraction is awkward…', simple: 'We need 48 g divided by (180 g per mole). Dividing by a fraction is awkward…', focus: ['row1'] },
  { id: 'flip', dur: 3.5, tech: '…so multiply by its **reciprocal**: flip the fraction to 1 mol glucose / 180 g glucose.', simple: '…so flip the fraction and multiply instead.', focus: ['row1'] },
  { id: 'cancel', dur: 4, tech: '“g glucose” appears on top and on the bottom, so it cancels. What survives: **48/180 mol glucose**. Cancelling units toward the unit you want is **dimensional analysis**.', simple: 'Grams on top and grams on the bottom cancel out. What’s left: 48/180 moles.', focus: ['row1'] },
  { id: 'simplify', dur: 5, tech: 'Simplify without a calculator: 48/180 → ÷2 → 24/90 → ÷2 → 12/45 → ÷3 → **4/15**.', simple: 'Shrink the fraction: 24/90, 12/45, then 4/15.', focus: ['row2'] },
  { id: 'place', dur: 5, tech: '4/15 < 5/15 = 1/3. And 4 × 4 = 16 is close to 15, so 4/15 sits just above **1/4**.', simple: '4/15 is a bit more than a quarter and less than a third.', focus: ['row3'] },
  { id: 'longdiv', dur: 5.5, tech: 'Long division: 40 − 30 = 10, bring down a 0: 100 − 90 = 10 again, so the 6 repeats: **4/15 = 0.2666… ≈ 0.27 mol**.', simple: '4 ÷ 15 = 0.2666…, about 0.27 moles.', focus: ['row4'] },
];

function FlipAndCancel({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const pd = P('divide');
  const pf = P('flip');
  const pc = P('cancel');
  const ps = P('simplify');
  const pp = P('place');
  const pl = P('longdiv');
  const L = narrow
    ? { r1: 64, ax: 72, op: 160, fx: 262, res: { x: 190, y: 138, a: 'middle' as const }, t2: 184, f2: 230, x2: (i: number) => 44 + i * 98, unit: { x: 190, y: 284, a: 'middle' as const }, ny: 352, nx0: 30, nx1: 350, ly: 468, lx: 62, sx: 186, out: 540 }
    : { r1: 60, ax: 120, op: 236, fx: 350, res: { x: 470, y: 60, a: 'start' as const }, t2: 130, f2: 176, x2: (i: number) => 90 + i * 130, unit: { x: 535, y: 176, a: 'start' as const }, ny: 254, nx0: 140, nx1: 620, ly: 372, lx: 230, sx: 360, out: 436 };
  const sz = narrow ? 16 : 19;
  const flipS = pf <= 0 ? 1 : pf < 0.5 ? lerp(1, 0, easeInOut(pf / 0.5)) : lerp(0, 1, easeInOut((pf - 0.5) / 0.5));
  const flipped = pf >= 0.5;
  const steps = simplifySteps(48, 180, [2, 2, 3]);
  const nX = (v: number) => lerp(L.nx0, L.nx1, v / 0.5);
  const ld = longDivision(4, 15, 4);
  const shown = Math.max(0, Math.min(4, Math.floor(fade(pl, 0.1, 0.85) * 4 + 0.001)));
  return (
    <g>
      <Fo id="row1">
        <g opacity={fade(pd, 0, 0.3)}>
          <Qty x={L.ax} y={L.r1} num="48" unit="g glucose" size={sz + 2} color="var(--q-mass)" strike={easeInOut(fade(pc, 0.1, 0.5))} />
          <T x={L.op} y={L.r1} size={24} color={flipped ? 'var(--brand)' : 'var(--ink3)'}>
            {flipped ? '×' : '÷'}
          </T>
          <Frac
            x={L.fx}
            y={L.r1}
            top={flipped ? '1 mol glucose' : '180 g glucose'}
            bot={flipped ? '180 g glucose' : '1 mol glucose'}
            size={sz}
            topColor={flipped ? 'var(--q-moles)' : 'var(--q-mass)'}
            botColor={flipped ? 'var(--q-mass)' : 'var(--q-moles)'}
            scaleY={flipS}
            strikeBot={flipped ? easeInOut(fade(pc, 0.3, 0.7)) : 0}
          />
          <g opacity={fade(pc, 0.6, 0.9)}>
            <T x={L.res.x} y={L.res.y} size={sz + 2} weight={800} anchor={L.res.a}>
              = 48/180 mol glucose
            </T>
          </g>
          <g opacity={fade(pf, 0.6, 0.9) * (1 - fade(pc, 0, 0.2))}>
            <Lbl id="fc-recip" x={L.fx} y={L.r1 + 52} text="reciprocal (flipped)" size={13} color="var(--brand)" weight={700} />
          </g>
        </g>
      </Fo>
      <Fo id="row2">
        <g opacity={fade(ps, 0, 0.15)}>
          <PanelTitle x={narrow ? 16 : 40} y={L.t2} text="Simplify step by step" />
          {steps.map((st, i) => {
            const x = L.x2(i);
            const op = i === 0 ? 1 : fade(ps, 0.1 + (i - 1) * 0.28, 0.28 + (i - 1) * 0.28);
            const last = i === steps.length - 1;
            const gap = narrow ? 98 : 130;
            return (
              <g key={i} opacity={op}>
                {i > 0 ? (
                  <g>
                    <Arrow x1={x - gap + 30} y1={L.f2} x2={x - 30} y2={L.f2} color="var(--q-moles)" size={8} width={2} />
                    <T x={x - gap / 2} y={L.f2 - 14} size={12} weight={800} color="var(--q-moles)">
                      {`÷${st.dividedBy}`}
                    </T>
                  </g>
                ) : null}
                <Frac x={x} y={L.f2} top={String(st.num)} bot={String(st.den)} size={narrow ? 19 : 22} color={last ? 'var(--accent)' : 'var(--ink)'} />
              </g>
            );
          })}
          <g opacity={fade(ps, 0.9, 1)}>
            <T x={L.unit.x} y={L.unit.y - (narrow ? 0 : 10)} size={15} weight={700} anchor={L.unit.a} color="var(--accent)">
              mol glucose
            </T>
            {!narrow ? (
              <T x={L.unit.x} y={L.unit.y + 12} size={12} anchor="start" color="var(--ink3)">
                {`48 and 180 share a factor of ${gcd(48, 180)}`}
              </T>
            ) : null}
          </g>
        </g>
      </Fo>
      <Fo id="row3">
        <g opacity={fade(pp, 0, 0.2)}>
          <line x1={L.nx0} x2={L.nx1} y1={L.ny} y2={L.ny} stroke="var(--line2)" strokeWidth={3} />
          {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((v) => (
            <g key={v}>
              <line x1={nX(v)} x2={nX(v)} y1={L.ny - 6} y2={L.ny + 6} stroke="var(--line2)" strokeWidth={2} />
              <T x={nX(v)} y={L.ny + 22} size={12} color="var(--ink3)">
                {v.toFixed(1)}
              </T>
            </g>
          ))}
          {(
            [
              [0.25, '¼', 0.15],
              [1 / 3, '⅓ = 5/15', 0.3],
            ] as const
          ).map(([v, lbl, a]) => (
            <g key={lbl} opacity={fade(pp, a, a + 0.2)}>
              <line x1={nX(v)} x2={nX(v)} y1={L.ny - 16} y2={L.ny + 4} stroke="var(--q-moles)" strokeWidth={3} />
              <T x={nX(v) + (v === 0.25 ? -4 : 4)} y={L.ny - 28} size={13} weight={800} color="var(--q-moles)" anchor={v === 0.25 ? 'end' : 'start'}>
                {lbl}
              </T>
            </g>
          ))}
          <g opacity={fade(pp, 0.55, 0.8)}>
            <circle cx={nX(4 / 15)} cy={L.ny} r={8} fill="var(--accent)" />
            <T x={nX(4 / 15)} y={L.ny + 42} size={14} weight={800} color="var(--accent)">
              4/15
            </T>
          </g>
        </g>
      </Fo>
      <Fo id="row4">
        <g opacity={fade(pl, 0, 0.15)}>
          <T x={L.lx - 10} y={L.ly} size={20} weight={700} anchor="end">
            15
          </T>
          <path d={`M${L.lx - 4},${L.ly + 14} Q${L.lx + 4},${L.ly} ${L.lx - 4},${L.ly - 14} L${L.lx + 84},${L.ly - 14}`} fill="none" stroke="var(--ink)" strokeWidth={2} />
          <T x={L.lx + 4} y={L.ly} size={20} weight={700} anchor="start">
            4.0000
          </T>
          <T x={L.lx + 4} y={L.ly - 30} size={20} weight={800} anchor="start" color="var(--accent)">
            {'0.' + ld.digits.slice(0, shown)}
          </T>
          {ld.steps.slice(0, 3).map((s, i) => (
            <T key={i} x={L.sx} y={L.ly - 24 + i * 24} size={narrow ? 13 : 14} anchor="start" opacity={fade(pl, 0.1 + i * 0.25, 0.3 + i * 0.25)} color={i > 0 ? 'var(--ink2)' : 'var(--ink2)'}>
              {narrow ? `${s.partial} − ${s.product} = ${s.remainder}` : `${s.partial} − ${s.digit} × 15 = ${s.partial} − ${s.product} = ${s.remainder}`}
            </T>
          ))}
          <g opacity={fade(pl, 0.55, 0.75)}>
            <T x={L.sx + (narrow ? 120 : 220)} y={L.ly + 12} size={12} weight={700} anchor="start" color="var(--q-moles)">
              ↺ repeats
            </T>
          </g>
          <g opacity={fade(pl, 0.8, 1)}>
            <T x={W / 2} y={L.out} size={narrow ? 17 : 19} weight={800} color="var(--accent)">
              4/15 = 0.2666… ≈ 0.27 mol glucose
            </T>
          </g>
        </g>
      </Fo>
    </g>
  );
}

/** A number followed by a unit; the unit can be struck through when it cancels. */
function Qty({ x, y, num, unit, size, color, strike = 0 }: { x: number; y: number; num: string; unit: string; size: number; color: string; strike?: number }) {
  const wn = estimateWidth(num + ' ', size);
  const wu = estimateWidth(unit, size);
  const x0 = x - (wn + wu) / 2;
  return (
    <g>
      <T x={x0} y={y} size={size} weight={700} color={color} anchor="start">
        {num}
      </T>
      <T x={x0 + wn} y={y} size={size} weight={700} color={color} anchor="start">
        {unit}
      </T>
      {strike > 0 ? <Strike x={x0 + wn} y={y} w={wu * 0.9} p={strike} anchor="start" /> : null}
    </g>
  );
}

export const flipAndCancel: SceneDef = {
  id: 'flip-and-cancel',
  title: 'Flip, cancel, simplify, estimate: 48 g → 4/15 mol',
  steps: FC_STEPS,
  how: 'Four rows, top to bottom, follow the lecture’s order: set up the division, simplify the fraction, place it on a number line between ¼ and ⅓, then confirm by long division.',
  repr: 'Number-line positions are exact. Units are written with the substance name (“g glucose”) because the lecture insists on saying “of what”.',
  view: (n) => (n ? { w: 380, h: 560 } : { w: 760, h: 456 }),
  Draw: FlipAndCancel,
  source: 'lecture',
};

/* ═════════ Estimate bounds (Part 10) ═════════ */

const EB_STEPS = [
  { id: 'setup', dur: 3.5, tech: 'Estimate 48/180 quickly. Pretend 48 is an easier **50**.', simple: 'Make the numbers easy: call 48 “50”.', focus: ['line'] },
  { id: 'up', dur: 4.5, tech: '50/180 = 5/18 ≈ 0.278. Too high or too low? **Too high** — you made the top bigger.', simple: '50/180 is a bit too big, because we made the top bigger.', focus: ['line'] },
  { id: 'down', dur: 4.5, tech: 'Bring it down by making the bottom bigger too: 5/18 → 5/20 = **1/4 = 0.25**. The bottom grew proportionally more (18 → 20 is +11%, 48 → 50 only +4%), so this is **too low**.', simple: 'Make the bottom bigger too: 5/20 = 1/4. That overshoots, so it’s a bit too small.', focus: ['line'] },
  { id: 'bracket', dur: 4, tech: 'Together with the earlier upper bound 1/3, the answer is trapped: **0.25 < answer < 0.333**.', simple: 'Now the answer is trapped between a quarter and a third.', focus: ['line'] },
  { id: 'true', dur: 3.5, tech: 'The exact value 4/15 = 0.267 sits inside the bracket.', simple: 'The exact answer, 0.267, is inside the trap.', focus: ['line'] },
  { id: 'choices', dur: 5, tech: 'MCAT choices are usually spaced far apart: only one lands inside the bracket. 0.025 would be ten times too small even for the lower bound.', simple: 'On a test, only one answer choice lands inside the trap.', focus: ['choices'] },
];

function EstimateBounds({ f, narrow }: SceneProps) {
  const P = (id: string) => f.pid(id);
  const W = narrow ? 380 : 760;
  const x0 = narrow ? 30 : 70;
  const x1 = narrow ? 350 : 690;
  const ly = narrow ? 170 : 150;
  const X = (v: number) => lerp(x0, x1, (v - 0.2) / 0.15);
  const pu = P('up');
  const pdn = P('down');
  const pb = P('bracket');
  const pt = P('true');
  const pc = P('choices');
  const marker = (v: number, label: string, sub: string, color: string, op: number, above = true, arrowDir = 0) =>
    op > 0 ? (
      <g opacity={op}>
        <line x1={X(v)} x2={X(v)} y1={ly - 18} y2={ly + 18} stroke={color} strokeWidth={3} />
        <T x={X(v)} y={above ? ly - 60 : ly + 56} size={narrow ? 14 : 16} weight={800} color={color}>
          {label}
        </T>
        <T x={X(v)} y={above ? ly - 40 : ly + 76} size={12} color={color} weight={600}>
          {sub}
        </T>
        {arrowDir !== 0 ? <Arrow x1={X(v)} y1={ly - 70 - (above ? 10 : -80)} x2={X(v) + arrowDir * 26} y2={ly - 70 - (above ? 10 : -80)} color={color} size={8} width={2.5} /> : null}
      </g>
    ) : null;
  const wallL = X(0.25);
  const wallR = X(1 / 3);
  const bOp = fade(pb, 0, 0.4);
  const closeIn = easeInOut(fade(pb, 0, 0.7));
  const choices: [string, number, boolean][] = [
    ['A  0.025 mol', 0.025, false],
    ['B  0.27 mol', 0.27, true],
    ['C  2.7 mol', 2.7, false],
    ['D  27 mol', 27, false],
  ];
  return (
    <g>
      <Fo id="line">
        <T x={W / 2} y={36} size={narrow ? 18 : 20} weight={800}>
          {pu > 0.2 ? (pdn > 0.3 ? '48/180 ≈ 50/200 = 5/20 = 1/4' : '48/180 ≈ 50/180 = 5/18') : '48/180 ≈ ?'}
        </T>
        <line x1={x0} x2={x1} y1={ly} y2={ly} stroke="var(--line2)" strokeWidth={3} />
        {[0.2, 0.25, 0.3, 0.35].map((v) => (
          <g key={v}>
            <line x1={X(v)} x2={X(v)} y1={ly - 6} y2={ly + 6} stroke="var(--line2)" strokeWidth={2} />
            <T x={X(v)} y={ly + 22} size={12} color="var(--ink3)">
              {v.toFixed(2)}
            </T>
          </g>
        ))}
        {bOp > 0 ? (
          <g opacity={bOp}>
            <rect x={lerp(x0, wallL, closeIn)} y={ly - 18} width={lerp(x1, wallR, closeIn) - lerp(x0, wallL, closeIn)} height={30} rx={6} fill="var(--ok)" opacity={0.12} />
            <rect x={lerp(x0, wallL, closeIn) - 3.5} y={ly - 24} width={7} height={36} rx={3} fill="var(--ok)" />
            <rect x={lerp(x1, wallR, closeIn) - 3.5} y={ly - 24} width={7} height={36} rx={3} fill="var(--ok)" />
          </g>
        ) : null}
        {marker(5 / 18, '5/18 ≈ 0.278', 'too high', 'var(--bad)', fade(pu, 0.2, 0.5) * (1 - fade(pb, 0.3, 0.6) * 0.6), true)}
        {marker(0.25, '1/4 = 0.25', 'too low', 'var(--q-volume)', fade(pdn, 0.3, 0.6), false)}
        {marker(1 / 3, '1/3 ≈ 0.333', 'upper bound', 'var(--q-moles)', fade(pb, 0.1, 0.4), true)}
        {pt > 0 ? (
          <g opacity={fade(pt, 0, 0.4)}>
            <circle cx={X(4 / 15)} cy={ly} r={9} fill="var(--accent)" />
            <T x={X(4 / 15)} y={ly + (narrow ? 102 : 104)} size={15} weight={800} color="var(--accent)">
              4/15 = 0.267
            </T>
            <line x1={X(4 / 15)} x2={X(4 / 15)} y1={ly + 10} y2={ly + 88} stroke="var(--accent)" strokeWidth={1.5} strokeDasharray="3 3" />
          </g>
        ) : null}
        <g opacity={fade(pu, 0.5, 0.8) * (1 - fade(pb, 0, 0.3))}>
          <Lbl id="eb-why" x={W / 2} y={narrow ? 300 : 286} text={pdn > 0.5 ? 'bigger bottom → smaller fraction' : 'bigger top → bigger fraction'} size={14} color="var(--ink2)" weight={600} />
        </g>
      </Fo>
      <Fo id="choices">
        <g opacity={fade(pc, 0, 0.3)}>
          <PanelTitle x={narrow ? 20 : 70} y={narrow ? 322 : 300} text="Example answer choices (written by this app)" />
          {choices.map(([label, v, ok], i) => {
            const cx = narrow ? 100 + (i % 2) * 180 : 150 + i * 155;
            const cy = narrow ? 362 + Math.floor(i / 2) * 56 : 344;
            const show = fade(pc, 0.2 + i * 0.12, 0.35 + i * 0.12);
            return (
              <g key={label} opacity={show}>
                <rect x={cx - 70} y={cy - 20} width={140} height={40} rx={10} fill={ok ? 'var(--ok-soft)' : 'var(--panel)'} stroke={ok ? 'var(--ok)' : 'var(--line2)'} strokeWidth={ok ? 2 : 1} />
                <T x={cx - 8} y={cy} size={15} weight={700}>
                  {label}
                </T>
                <Mark x={cx + 56} y={cy} ok={ok} size={14} />
                {!ok && v < 0.2 && !narrow ? <T x={cx} y={cy + 32} size={11} color="var(--bad)">10× too small</T> : null}
              </g>
            );
          })}
        </g>
      </Fo>
    </g>
  );
}

function BracketWhatIf() {
  const [num, setNum] = useState(48);
  const [den, setDen] = useState(180);
  const exact = num / den;
  const rn = Math.ceil(num / 10) * 10;
  const rd = Math.ceil(den / 10) * 10 + (Math.ceil(den / 10) * 10 === den ? 10 : 0);
  const high = rn / den;
  const low = rn / rd;
  return (
    <div className="widget">
      <h3>What if? Bracket your own fraction</h3>
      <p className="small muted">Added by this app. Rounds the top up (estimate too high), then the bottom up as well (often too low) — check whether the bracket really traps the exact value.</p>
      <div className="row">
        <div className="field">
          <label htmlFor="eb-n">Numerator</label>
          <input id="eb-n" type="number" min={1} value={num} onChange={(e) => setNum(Math.max(1, Number(e.target.value) || 1))} />
        </div>
        <div className="field">
          <label htmlFor="eb-d">Denominator</label>
          <input id="eb-d" type="number" min={2} value={den} onChange={(e) => setDen(Math.max(2, Number(e.target.value) || 2))} />
        </div>
      </div>
      <p className="result">
        Top rounded up: {rn}/{den} = {high.toFixed(3)} (too high) · Bottom rounded up too: {rn}/{rd} = {low.toFixed(3)} ({low <= exact ? 'too low ✓' : 'still too high — round the bottom further'}) · Exact: <strong>{exact.toFixed(3)}</strong>
      </p>
    </div>
  );
}

export const estimateBounds: SceneDef = {
  id: 'estimate-bounds',
  title: 'Trap the answer between two easy fractions',
  steps: EB_STEPS,
  how: 'A zoomed number line from 0.20 to 0.35. Each estimate gets a marker; the green walls show the range the answer must lie in.',
  repr: 'Positions are exact. The four answer choices are an illustration written by this app, not from the lecture.',
  view: (n) => (n ? { w: 380, h: 470 } : { w: 760, h: 400 }),
  Draw: EstimateBounds,
  Extra: BracketWhatIf,
  source: 'mixed',
  sourceNote: '50/180 → 5/18 (too high) → 5/20 = ¼ (too low), the ⅓ bound and 4/15 are from the lecture; the answer choices are added by this app.',
};
