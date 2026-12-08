import { useEffect, useId, useRef, useState } from 'react';
import { ease, lerp, seg } from '../model/timeline';
import { useReducedMotion } from '../lib/hooks';
import { AnimatedScene, Figure, Label, LegendDot, stageProgress, atOrAfter, hash01 } from './kit';

/* ------------------------------------------------------------------ arsenate in glycolysis */
const P_FILL = '#f08a24', P_INK = '#1b1b1b';
const AS_FILL = '#8e55c9', AS_INK = '#ffffff';

const ARS_ROWS = [
  ['normal', 'Normal: GAPDH', 6, 'Glyceraldehyde-3-phosphate dehydrogenase (GAPDH) oxidizes C1 of G3P (NAD⁺ → NADH) and attaches inorganic phosphate (Pᵢ): 1,3-bisphosphoglycerate. The new acyl phosphate on C1 is a high-energy bond.', 'An enzyme sticks a phosphate onto the sugar piece.'],
  ['pgk', 'Normal: ATP made', 6, 'Phosphoglycerate kinase moves that C1 phosphate onto ADP: ATP + 3-phosphoglycerate. This happens twice per glucose.', 'That phosphate is handed to ADP, making ATP: the cell gets paid.'],
  ['arsenate', 'Arsenate swaps in', 6, 'Arsenate (AsO₄³⁻) looks like phosphate: same group, tetrahedral, −3. GAPDH uses it instead: 1-arseno-3-phosphoglycerate (NADH is still made).', 'Arsenate looks like phosphate, so the enzyme grabs it by mistake.'],
  ['hydrolysis', 'Falls apart', 6, 'The arsenate ester is unstable: water breaks it spontaneously, giving 3-phosphoglycerate and free arsenate. The phosphoglycerate kinase step is skipped: no ATP.', 'The arsenic version falls apart in water, so no ATP is made.'],
  ['tally', 'ATP tally', 6, 'Per glucose: normally 2 ATP from phosphoglycerate kinase. With full arsenate substitution, 0 from that step, so net glycolysis ATP drops from 2 to 0.', 'Normal: the cell nets 2 ATP. With arsenate: 0.'],
] as const;

type C1State = 'CHO' | 'P' | 'As' | 'COO';
function Chain({ cx, cy, c1, pOn = true, scale = 1 }: { cx: number; cy: number; c1: C1State; pOn?: boolean; scale?: number }) {
  const s = 34 * scale;
  const xs = [cx - 2.6 * s, cx - 1.6 * s, cx - 0.6 * s, cx + 0.4 * s, cx + 1.4 * s];
  const lbl = ['', 'O', 'C3', 'C2', 'C1'];
  return (
    <g>
      <line x1={xs[0]} y1={cy} x2={xs[4]} y2={cy} stroke="var(--ink2)" strokeWidth={3} />
      <line x1={xs[3]} y1={cy} x2={xs[3]} y2={cy + 0.8 * s} stroke="var(--ink2)" strokeWidth={3} />
      <text x={xs[3]} y={cy + 0.8 * s + 14} textAnchor="middle" fontSize={12} className="svg-txt2">OH</text>
      {pOn ? <Badge x={xs[0]} y={cy} kind="P" r={15 * scale} /> : null}
      {[1, 2, 3, 4].map((k) => (
        <g key={k}>
          <circle cx={xs[k]} cy={cy} r={k === 1 ? 10 * scale : 13 * scale} fill={k === 1 ? '#e0433f' : 'var(--panel2)'} stroke="var(--ink2)" strokeWidth={1.5} />
          <text x={xs[k]} y={cy + 4} textAnchor="middle" fontSize={k === 1 ? 11 : 10} fontWeight={700} style={{ fill: k === 1 ? '#fff' : 'var(--ink)' }}>{lbl[k]}</text>
        </g>
      ))}
      {c1 === 'CHO' ? <text x={xs[4] + 20 * scale} y={cy + 5} fontSize={13} fontWeight={700} className="svg-txt">=O (aldehyde)</text> : null}
      {c1 === 'COO' ? <text x={xs[4] + 20 * scale} y={cy + 5} fontSize={13} fontWeight={700} className="svg-txt">OO⁻</text> : null}
      {c1 === 'P' || c1 === 'As' ? (
        <g>
          <line x1={xs[4]} y1={cy} x2={xs[4] + 1.1 * s} y2={cy} stroke="var(--ink2)" strokeWidth={3} strokeDasharray={c1 === 'As' ? '5 3' : undefined} />
          <Badge x={xs[4] + 1.15 * s} y={cy} kind={c1} r={15 * scale} />
        </g>
      ) : null}
    </g>
  );
}
function Badge({ x, y, kind, r = 15, opacity = 1 }: { x: number; y: number; kind: 'P' | 'As'; r?: number; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={kind === 'P' ? P_FILL : AS_FILL} stroke="var(--panel)" strokeWidth={2} />
      <text x={x} y={y + r * 0.33} textAnchor="middle" fontSize={r * 0.95} fontWeight={800} style={{ fill: kind === 'P' ? P_INK : AS_INK }}>{kind}</text>
    </g>
  );
}

export function ArsenateScene() {
  return (
    <AnimatedScene rows={ARS_ROWS}
      legend={<><LegendDot color={P_FILL}>Phosphate group</LegendDot><LegendDot color={AS_FILL}>Arsenate group</LegendDot><LegendDot color="#e0433f">Oxygen</LegendDot><LegendDot color="#e5b300">ATP</LegendDot></>}
      note="Schematic: only the carbon backbone and the groups that change are drawn. Reactions follow standard biochemistry (GAPDH and phosphoglycerate kinase steps of glycolysis).">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 330 : 290)} label="Glycolysis step where arsenate replaces phosphate, bypassing ATP formation">
          {(W, H) => {
            const narrow = W < 560;
            const sc = narrow ? 0.82 : 1;
            const cx = narrow ? W * 0.44 : W * 0.4, cy = H * 0.47;
            const atpX = narrow ? W - 46 : W - 90, atpY = narrow ? H - 58 : cy;
            const st = tl.stage;
            if (tl.stages[st]?.id === 'tally') {
              const p = ease(stageProgress(tl, 'tally'));
              const bw = Math.min(70, W / 8), base = H - 56, unit = (H - 130) / 2;
              const col = (x: number, label: string, n: number, color: string) => (
                <g key={label}>
                  {Array.from({ length: n }, (_, k) => (
                    <rect key={k} x={x - bw / 2} y={base - (k + 1) * unit + 3} width={bw} height={(unit - 6) * Math.min(1, p * 2)} rx={6} fill={color} transform={`translate(0 ${(unit - 6) * (1 - Math.min(1, p * 2))})`} />
                  ))}
                  <line x1={x - bw} y1={base} x2={x + bw} y2={base} stroke="var(--ink2)" />
                  <text x={x} y={base + 20} textAnchor="middle" fontSize={13} fontWeight={700} className="svg-txt">{label}</text>
                  <text x={x} y={base - n * unit - 10} textAnchor="middle" fontSize={22} fontWeight={800} className="svg-txt">{n} ATP</text>
                </g>
              );
              return (
                <g>
                  {narrow
                    ? <><Label x={W / 2} y={20} text="ATP from phosphoglycerate kinase" essential size={13} weight={800} /><Label x={W / 2} y={38} text="(per glucose)" essential size={12} /></>
                    : <Label x={W / 2} y={24} text="ATP from the phosphoglycerate kinase step, per glucose" essential size={15} weight={800} />}
                  {col(W * 0.3, 'Phosphate (normal)', 2, '#e5b300')}
                  {col(W * 0.7, 'Arsenate', 0, AS_FILL)}
                  {p > 0.5 ? <text x={W * 0.7} y={base - 50} textAnchor="middle" fontSize={13} className="svg-txt2">step bypassed</text> : null}
                  {p > 0.7 ? <Label x={W / 2} y={H - 8} text="Net glycolysis: 2 ATP → 0 ATP" essential bg size={13} /> : null}
                </g>
              );
            }
            const id = tl.stages[st]?.id ?? 'normal';
            const p = stageProgress(tl, id);
            const isAs = id === 'arsenate' || id === 'hydrolysis';
            let c1: C1State = 'CHO';
            if (id === 'normal') c1 = p > 0.7 ? 'P' : 'CHO';
            if (id === 'pgk') c1 = p > 0.55 ? 'COO' : 'P';
            if (id === 'arsenate') c1 = p > 0.7 ? 'As' : 'CHO';
            if (id === 'hydrolysis') c1 = p > 0.6 ? 'COO' : 'As';
            const s = 34 * sc;
            const c1x = cx + 1.4 * s, badgeX = c1x + 1.15 * s;
            const name = c1 === 'CHO' ? 'Glyceraldehyde-3-phosphate (G3P)' : c1 === 'P' ? '1,3-Bisphosphoglycerate' : c1 === 'As' ? '1-Arseno-3-phosphoglycerate (unstable)' : '3-Phosphoglycerate';
            const enzyme = id === 'normal' || id === 'arsenate' ? 'GAPDH' : id === 'pgk' ? 'Phosphoglycerate kinase' : 'No enzyme: water hydrolyzes it';
            const incoming = (id === 'normal' || id === 'arsenate') && p <= 0.7;
            const ip = ease(seg(p, 0.15, 0.7));
            const atpMade = id === 'pgk' && p > 0.55;
            const flyP = id === 'pgk' && p > 0.2 && p <= 0.55;
            const fp = ease(seg(p, 0.2, 0.55));
            const flyAs = id === 'hydrolysis' && p > 0.6;
            const ap = ease(seg(p, 0.6, 1));
            const waterP = id === 'hydrolysis' ? ease(seg(p, 0, 0.6)) : 0;
            return (
              <g>
                <rect x={8} y={8} width={W - 16} height={30} rx={8} fill={isAs ? 'var(--bad-bg)' : 'var(--panel2)'} />
                <text x={W / 2} y={28} textAnchor="middle" fontSize={narrow ? 12 : 14} fontWeight={800} style={{ fill: isAs ? 'var(--bad)' : 'var(--ink)' }}>{isAs ? 'With arsenate (AsO₄³⁻)' : 'Normal glycolysis (phosphate, Pᵢ)'}</text>
                <Label x={cx} y={cy - 46} text={enzyme} essential size={narrow ? 13 : 14} weight={800} />
                <Chain cx={cx} cy={cy} c1={c1} scale={sc} />
                <Label x={cx} y={cy + 70} text={name} essential size={narrow ? 12 : 14} weight={700} />
                {incoming ? <Badge x={lerp(badgeX + 30, badgeX, ip)} y={lerp(64, cy, ip)} kind={isAs ? 'As' : 'P'} r={15 * sc} /> : null}
                {incoming && ip < 0.2 ? <Label x={badgeX + 30} y={92} text={isAs ? 'AsO₄³⁻' : 'Pᵢ'} essential size={12} /> : null}
                {(id === 'normal' || id === 'arsenate') && p > 0.5 ? <Label x={cx - 2 * s} y={cy - 46} text="NAD⁺ → NADH" size={12} /> : null}
                <g>
                  <rect x={atpX - 36} y={atpY - 20} width={72} height={40} rx={10} fill={atpMade ? '#e5b300' : 'var(--panel2)'} stroke="var(--line2)" />
                  <text x={atpX} y={atpY + 5} textAnchor="middle" fontSize={15} fontWeight={800} style={{ fill: atpMade ? '#1b1b1b' : 'var(--ink)' }}>{atpMade ? 'ATP' : 'ADP'}</text>
                  {id === 'hydrolysis' && p > 0.6 ? <g><line x1={atpX - 30} y1={atpY - 16} x2={atpX + 30} y2={atpY + 16} stroke="var(--bad)" strokeWidth={3} /><text x={atpX} y={atpY + 36} textAnchor="middle" fontSize={12} fontWeight={700} style={{ fill: 'var(--bad)' }}>no ATP</text></g> : null}
                </g>
                {flyP ? <Badge x={lerp(badgeX, atpX, fp)} y={lerp(cy, atpY, fp) - 40 * Math.sin(Math.PI * fp)} kind="P" r={15 * sc} /> : null}
                {id === 'pgk' && atpMade ? <Label x={atpX} y={atpY - 30} text="+1 ATP (×2 per glucose)" essential size={12} /> : null}
                {waterP > 0 && waterP < 1 ? (
                  <g transform={`translate(${lerp(badgeX + 10, badgeX, waterP)} ${lerp(H - 20, cy + 26, waterP)})`}>
                    <circle r={9} fill="#e0433f" /><circle cx={-9} cy={6} r={5} fill="#dfe6ee" stroke="var(--line2)" /><circle cx={9} cy={6} r={5} fill="#dfe6ee" stroke="var(--line2)" />
                  </g>
                ) : null}
                {id === 'hydrolysis' && p < 0.6 ? <Label x={badgeX + 6} y={H - 34} text="H₂O" essential size={12} /> : null}
                {flyAs ? <Badge x={badgeX + 40 * ap} y={cy - 70 * ap} kind="As" r={15 * sc} opacity={1 - ap * 0.4} /> : null}
                {flyAs && ap > 0.5 ? <Label x={badgeX + 40} y={cy - 96} text="arsenate released" size={12} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ 3D oxyanions */
type V3 = [number, number, number];
interface Ion { id: string; name: string; formula: string; center: string; fill: string; ink: string; bondPm: number; angle: string; shape: string; charge: string; dirs: V3[]; group: string }
const T = 1 / Math.sqrt(3);
const TET: V3[] = [[T, T, T], [T, -T, -T], [-T, T, -T], [-T, -T, T]];
const TRI: V3[] = [0, 1, 2].map((k) => [Math.cos((k * 2 * Math.PI) / 3 + Math.PI / 2), Math.sin((k * 2 * Math.PI) / 3 + Math.PI / 2), 0] as V3);
const IONS: Ion[] = [
  { id: 'po4', name: 'Phosphate', formula: 'PO₄³⁻', center: 'P', fill: P_FILL, ink: P_INK, bondPm: 154, angle: '109.5°', shape: 'tetrahedral', charge: '−3', dirs: TET, group: 'Group 15, period 3' },
  { id: 'aso4', name: 'Arsenate', formula: 'AsO₄³⁻', center: 'As', fill: AS_FILL, ink: AS_INK, bondPm: 169, angle: '109.5°', shape: 'tetrahedral', charge: '−3', dirs: TET, group: 'Group 15, period 4' },
  { id: 'no3', name: 'Nitrate', formula: 'NO₃⁻', center: 'N', fill: '#3d6fe0', ink: '#ffffff', bondPm: 125, angle: '120°', shape: 'trigonal planar', charge: '−1', dirs: TRI, group: 'Group 15, period 2' },
];

function rotate(v: V3, yaw: number, pitch: number): V3 {
  const [x, y, z] = v;
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw), z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
  return [x1, y2, z2];
}

function IonModel({ ion, cx, cy, scale, yaw, pitch, gid }: { ion: Ion; cx: number; cy: number; scale: number; yaw: number; pitch: number; gid: string }) {
  const atoms = [{ el: ion.center, p: [0, 0, 0] as V3, r: 17, fill: ion.fill }, ...ion.dirs.map((d) => ({ el: 'O', p: d.map((c) => c * ion.bondPm) as V3, r: 13, fill: '#e0433f' }))];
  const proj = atoms.map((a) => { const [x, y, z] = rotate(a.p, yaw, pitch); const k = 1 + z / 900; return { ...a, x: cx + x * scale * k, y: cy - y * scale * k, z, k }; });
  const items: Array<{ z: number; node: JSX.Element }> = [];
  proj.slice(1).forEach((o, i) => {
    items.push({ z: o.z / 2 - 0.1, node: <line key={`b${i}`} x1={proj[0].x} y1={proj[0].y} x2={o.x} y2={o.y} stroke="var(--ink2)" strokeWidth={7 * o.k} strokeLinecap="round" /> });
  });
  proj.forEach((a, i) => {
    items.push({ z: a.z, node: (
      <g key={`a${i}`}>
        <circle cx={a.x} cy={a.y} r={a.r * a.k} fill={`url(#${gid}-${a.el === 'O' ? 'o' : ion.id})`} stroke="rgba(0,0,0,.25)" />
        {i === 0 ? <text x={a.x} y={a.y + 5} textAnchor="middle" fontSize={14} fontWeight={800} style={{ fill: ion.ink }}>{ion.center}</text> : null}
      </g>
    ) });
  });
  items.sort((a, b) => a.z - b.z);
  return <g>{items.map((it) => it.node)}</g>;
}

export function OxyanionsScene() {
  const reduced = useReducedMotion();
  const [yaw, setYaw] = useState(0.6);
  const [pitch, setPitch] = useState(0.35);
  const [spin, setSpin] = useState(!reduced);
  const gid = useId().replace(/:/g, '');
  const drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!spin || reduced) return;
    let raf = 0, last = performance.now();
    const loop = (now: number) => { const dt = Math.min(100, now - last); last = now; setYaw((y) => (y + dt * 0.0006) % (2 * Math.PI)); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [spin, reduced]);
  const nudge = (dy: number, dp: number) => { setSpin(false); setYaw((y) => y + dy); setPitch((p) => Math.max(-1.5, Math.min(1.5, p + dp))); };
  return (
    <div className="scene">
      <div className="legend"><LegendDot color={P_FILL}>P</LegendDot><LegendDot color={AS_FILL}>As</LegendDot><LegendDot color="#3d6fe0">N</LegendDot><LegendDot color="#e0433f">O</LegendDot></div>
      <div className="fig-3d" tabIndex={0} role="group" aria-label="3D models of phosphate, arsenate and nitrate. Drag sideways or use the arrow keys to rotate."
        style={{ touchAction: 'pan-y' }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; setSpin(false); }}
        onPointerMove={(e) => { if (!drag.current) return; const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y; drag.current = { x: e.clientX, y: e.clientY }; setYaw((y) => y + dx * 0.012); if (e.pointerType === 'mouse') setPitch((p) => Math.max(-1.5, Math.min(1.5, p + dy * 0.012))); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}
        onKeyDown={(e) => {
          const m: Record<string, [number, number]> = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] };
          if (m[e.key]) { e.preventDefault(); nudge(...m[e.key]); }
        }}>
        <Figure height={(w) => (w < 560 ? 3 * 232 + 6 : 312)} label="Ball-and-stick models: phosphate and arsenate are tetrahedral with a 3− charge; nitrate is flat with a 1− charge">
          {(W) => {
            const narrow = W < 560;
            const cellW = narrow ? W : W / 3;
            const scale = narrow ? 0.46 : Math.min(0.6, cellW / 400);
            return (
              <g>
                <defs>
                  {[...IONS.map((i) => [i.id, i.fill] as const), ['o', '#e0433f'] as const].map(([k, c]) => (
                    <radialGradient key={k} id={`${gid}-${k}`} cx="35%" cy="30%" r="70%">
                      <stop offset="0%" stopColor="#fff" stopOpacity={0.75} />
                      <stop offset="35%" stopColor={c} />
                      <stop offset="100%" stopColor={c} stopOpacity={0.85} />
                    </radialGradient>
                  ))}
                </defs>
                {IONS.map((ion, i) => {
                  const cx = narrow ? W / 2 : cellW * (i + 0.5);
                  const cy = narrow ? 232 * i + 100 : 125;
                  return (
                    <g key={ion.id}>
                      <IonModel ion={ion} cx={cx} cy={cy} scale={scale} yaw={yaw} pitch={pitch} gid={gid} />
                      <text x={cx} y={narrow ? cy + 112 : 262} textAnchor="middle" fontSize={16} fontWeight={800} className="svg-txt">{ion.name} {ion.formula}</text>
                      {narrow ? <text x={cx} y={cy + 130} textAnchor="middle" fontSize={12} className="svg-txt2">{ion.shape} · {ion.angle} · {ion.center}–O ≈ {ion.bondPm} pm</text> : <>
                        <text x={cx} y={282} textAnchor="middle" fontSize={13} className="svg-txt2">{ion.shape} · {ion.angle}</text>
                        <text x={cx} y={300} textAnchor="middle" fontSize={13} className="svg-txt2">{ion.center}–O ≈ {ion.bondPm} pm</text></>}
                    </g>
                  );
                })}
              </g>
            );
          }}
        </Figure>
      </div>
      <div className="ctrl-row">
        <button className="btn" onClick={() => nudge(-0.3, 0)} aria-label="Rotate left">⟲ Left</button>
        <button className="btn" onClick={() => nudge(0.3, 0)} aria-label="Rotate right">Right ⟳</button>
        <button className="btn" onClick={() => nudge(0, -0.3)} aria-label="Tilt up">Tilt up</button>
        <button className="btn" onClick={() => nudge(0, 0.3)} aria-label="Tilt down">Tilt down</button>
        <button className="btn ghost" onClick={() => { setYaw(0.6); setPitch(0.35); }}>Reset view</button>
        <label className="toggle"><input type="checkbox" checked={spin && !reduced} disabled={reduced} onChange={(e) => setSpin(e.target.checked)} />Auto-rotate{reduced ? ' (off: reduced motion)' : ''}</label>
      </div>
      <table className="data stack">
        <thead><tr><th>Ion</th><th>Charge</th><th>Oxygens</th><th>Shape</th><th>Angle</th><th>X–O length</th><th>Central atom</th></tr></thead>
        <tbody>
          {IONS.map((i) => (
            <tr key={i.id}>
              <td data-l="Ion"><b>{i.name}</b> {i.formula}</td><td data-l="Charge">{i.charge}</td><td data-l="Oxygens">{i.dirs.length}</td><td data-l="Shape">{i.shape}</td><td data-l="O–X–O angle">{i.angle}</td><td data-l="X–O length" className="nw">≈&nbsp;{i.bondPm}&nbsp;pm</td><td data-l="Central atom">{i.group}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="scene-note">Drawn to scale from typical X–O bond lengths (P–O ≈ 154 pm, As–O ≈ 169 pm, N–O ≈ 125 pm); ball sizes are reduced so the bonds are visible. Arsenate matches phosphate in shape, charge and oxygen count, so enzymes can mistake one for the other. Nitrate differs on all three; that, not “nitrogen lacks d orbitals”, is the useful comparison (accuracy note A6).</p>
    </div>
  );
}

/* ------------------------------------------------------------------ respiratory burst */
const ROS_ROWS = [
  ['engulf', 'Phagocytosis', 5, 'A neutrophil engulfs a bacterium. The membrane pinches off into a phagosome around it.', 'A white blood cell swallows a germ in a bubble.'],
  ['nox', 'NADPH oxidase', 6, 'NADPH oxidase in the phagosome membrane takes electrons from NADPH (cytosol side) and gives one to each O₂ inside: O₂ + e⁻ → O₂•⁻ (superoxide). Oxygen uptake jumps: the respiratory burst.', 'An enzyme in the bubble wall turns oxygen into a reactive form.'],
  ['dismute', 'Hydrogen peroxide', 5, 'Superoxide dismutates: 2 O₂•⁻ + 2 H⁺ → H₂O₂ + O₂.', 'That reactive oxygen becomes hydrogen peroxide.'],
  ['mpo', 'Myeloperoxidase → HOCl', 6, 'Myeloperoxidase uses peroxide and chloride (a halide): H₂O₂ + Cl⁻ + H⁺ → HOCl + H₂O. Hypochlorous acid is the bleach-like antimicrobial.', 'Another enzyme mixes peroxide with chloride to make bleach.'],
  ['kill', 'Bacterium damaged', 4, 'These reactive oxygen species (ROS) oxidize the bacterium’s proteins, lipids and DNA.', 'The bleach and peroxide damage the germ.'],
  ['perox', 'Elsewhere: peroxisomes', 5, 'ROS are not only weapons: peroxisomes make H₂O₂ during some oxidations and break it down with catalase (2 H₂O₂ → 2 H₂O + O₂). Which species, and where, matters.', 'Other parts of cells make peroxide too, and clean it up safely.'],
] as const;
const ROS_COL = { sup: '#e5484d', h2o2: '#e88a1a', hocl: '#c9b800', cl: '#1fa35b', o2: '#5c9bff' };

export function RespBurstScene() {
  return (
    <AnimatedScene rows={ROS_ROWS}
      legend={<><LegendDot color={ROS_COL.o2}>O₂</LegendDot><LegendDot color={ROS_COL.sup}>O₂•⁻ superoxide</LegendDot><LegendDot color={ROS_COL.h2o2}>H₂O₂</LegendDot><LegendDot color={ROS_COL.cl}>Cl⁻</LegendDot><LegendDot color={ROS_COL.hocl}>HOCl</LegendDot></>}
      note="Schematic, not to scale. A real phagosome holds far more molecules; the counts here only show which species form, in order.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 360 : 330)} label="Neutrophil respiratory burst: oxygen to superoxide to hydrogen peroxide to hypochlorous acid inside a phagosome">
          {(W, H) => {
            const narrow = W < 560;
            const id = tl.stages[tl.stage]?.id ?? 'engulf';
            if (id === 'perox') {
              const p = ease(stageProgress(tl, 'perox'));
              const cx = W / 2, cy = H / 2 + 10, r = Math.min(110, W * 0.3);
              return (
                <g>
                  <circle cx={cx} cy={cy} r={r} fill="var(--panel2)" stroke="var(--line2)" strokeWidth={3} />
                  <Label x={cx} y={cy - r - 14} text="Peroxisome" essential size={15} weight={800} />
                  {Array.from({ length: 6 }, (_, k) => {
                    const a = (k / 6) * 2 * Math.PI + 0.3, d = r * 0.55;
                    const x = cx + d * Math.cos(a), y = cy + d * Math.sin(a);
                    const q = seg(p, k * 0.08, k * 0.08 + 0.5);
                    return (
                      <g key={k}>
                        <circle cx={x} cy={y} r={11} fill={q > 0.5 ? '#5aa9e6' : ROS_COL.h2o2} />
                        <text x={x} y={y + 4} textAnchor="middle" fontSize={9} fontWeight={800} fill="#fff">{q > 0.5 ? 'H₂O' : 'H₂O₂'}</text>
                      </g>
                    );
                  })}
                  {[0, 1, 2].map((k) => { // 2 H2O2 → 2 H2O + O2: three O2 from six peroxides
                    const q = seg(p, 0.55 + k * 0.08, 0.8 + k * 0.08);
                    const a2 = (k / 3) * 2 * Math.PI + 1.2, d2 = r * 0.82;
                    return q > 0 ? <g key={`o${k}`} opacity={q}><circle cx={cx + d2 * Math.cos(a2) * (0.4 + 0.6 * q)} cy={cy + d2 * Math.sin(a2) * (0.4 + 0.6 * q)} r={10} fill={ROS_COL.o2} /><text x={cx + d2 * Math.cos(a2) * (0.4 + 0.6 * q)} y={cy + d2 * Math.sin(a2) * (0.4 + 0.6 * q) + 4} textAnchor="middle" fontSize={9} fontWeight={800} fill="#fff">O₂</text></g> : null;
                  })}
                  <rect x={cx - 34} y={cy - 16} width={68} height={32} rx={10} fill="var(--nonmetal)" />
                  <text x={cx} y={cy + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#fff">catalase</text>
                  <Label x={cx} y={H - 10} text="2 H₂O₂ → 2 H₂O + O₂" essential bg size={14} />
                </g>
              );
            }
            const cx = W / 2, cy = H / 2 + 6;
            const R = Math.min(narrow ? 130 : 150, H / 2 - 30);
            const pe = ease(stageProgress(tl, 'engulf'));
            const memR = lerp(R * 1.5, R, pe);
            const killP = ease(stageProgress(tl, 'kill'));
            const noxN = narrow ? 4 : 6;
            const nox = Array.from({ length: noxN }, (_, k) => (k / noxN) * 2 * Math.PI - Math.PI / 2 + 0.35);
            const pN = stageProgress(tl, 'nox'), pD = stageProgress(tl, 'dismute'), pM = stageProgress(tl, 'mpo');
            type Sp = 'o2' | 'sup' | 'h2o2' | 'hocl';
            const speciesOf = (k: number): Sp => {
              if (pD === 0) return ease(seg(pN, k * 0.08, k * 0.08 + 0.5)) > 0.6 ? 'sup' : 'o2';
              const paired = seg(pD, k * 0.06, k * 0.06 + 0.4) > 0.5;
              if (!paired) return 'sup';
              if (k % 2 === 1) return 'o2'; // 2 O2•− → H2O2 + O2: every second molecule returns to O2
              if (pM === 0) return 'h2o2';
              return seg(pM, 0.3 + k * 0.05, 0.6 + k * 0.05) > 0.5 ? 'hocl' : 'h2o2';
            };
            const COL: Record<Sp, string> = { o2: ROS_COL.o2, sup: ROS_COL.sup, h2o2: ROS_COL.h2o2, hocl: ROS_COL.hocl };
            const TXT: Record<Sp, string> = { o2: 'O₂', sup: 'O₂•⁻', h2o2: 'H₂O₂', hocl: 'HOCl' };
            const molecules: JSX.Element[] = [];
            nox.forEach((a, k) => {
              const ex = cx + R * Math.cos(a), ey = cy + R * Math.sin(a);
              const ix = cx + R * 0.62 * Math.cos(a + 0.2), iy = cy + R * 0.62 * Math.sin(a + 0.2);
              if (atOrAfter(tl, 'nox')) {
                const q = ease(seg(pN, k * 0.08, k * 0.08 + 0.5));
                const sp = speciesOf(k);
                const drift = atOrAfter(tl, 'dismute') ? ease(Math.min(1, (tl.t - tl.stages[2].start) / 4)) : 0;
                const mx = lerp(ix, cx + R * 0.42 * Math.cos(a + 0.5), drift), my = lerp(iy, cy + R * 0.42 * Math.sin(a + 0.5), drift);
                const atk = sp === 'hocl' && killP > 0 ? ease(seg(killP, 0, 0.8)) : 0;
                const fx = lerp(mx, cx + 56 * Math.cos(a), atk), fy = lerp(my, cy + 32 * Math.sin(a), atk);
                const rr = narrow ? 15 : 17;
                molecules.push(
                  <g key={`m${k}`} opacity={atk > 0.9 ? 1 - (atk - 0.9) * 5 : 1}>
                    <circle cx={fx} cy={fy} r={rr} fill={COL[sp]} />
                    <text x={fx} y={fy + 4} textAnchor="middle" fontSize={narrow ? 9 : 10} fontWeight={800} fill={sp === 'hocl' || sp === 'h2o2' ? '#1b1b1b' : '#fff'}>{TXT[sp]}</text>
                  </g>,
                );
                if (tl.stages[tl.stage]?.id === 'nox' && q > 0 && q < 0.6) molecules.push(<circle key={`e${k}`} cx={lerp(ex, ix, q / 0.6)} cy={lerp(ey, iy, q / 0.6)} r={5} className="e-track" />);
              }
              if (id === 'mpo' && k % 2 === 0) {
                const q = ease(seg(pM, k * 0.05, 0.35 + k * 0.05));
                const sx = cx + (R + 34) * Math.cos(a + 0.4), sy = cy + (R + 34) * Math.sin(a + 0.4);
                const tx = cx + R * 0.42 * Math.cos(a + 0.5) + 16, ty = cy + R * 0.42 * Math.sin(a + 0.5) - 12;
                if (q < 1) molecules.push(<g key={`c${k}`}><circle cx={lerp(sx, tx, q)} cy={lerp(sy, ty, q)} r={11} fill={ROS_COL.cl} /><text x={lerp(sx, tx, q)} y={lerp(sy, ty, q) + 4} textAnchor="middle" fontSize={9} fontWeight={800} fill="#fff">Cl⁻</text></g>);
              }
            });
            return (
              <g>
                <rect x={0} y={0} width={W} height={H} fill="var(--panel)" />
                <circle cx={cx} cy={cy} r={memR} fill="color-mix(in srgb, var(--nonmetal) 6%, transparent)" stroke="var(--ink3)" strokeWidth={5} opacity={0.9} />
                <circle cx={cx} cy={cy} r={memR} fill="none" stroke="var(--panel)" strokeWidth={1.5} />
                <g transform={`translate(${cx} ${cy}) rotate(-12)`} opacity={1 - killP * 0.35}>
                  <rect x={-46} y={-20} width={92} height={40} rx={20} fill="#8fbf5a" stroke="#4d7a25" strokeWidth={2} />
                  {killP > 0.3 ? Array.from({ length: 6 }, (_, k) => <circle key={k} cx={-34 + k * 14} cy={(hash01(k) - 0.5) * 24} r={3 + hash01(k, 2) * 3} fill="var(--panel)" opacity={killP} />) : null}
                </g>
                <Label x={cx} y={cy + 72} text={killP > 0.5 ? 'damaged bacterium' : 'bacterium'} essential size={12} bg />
                {atOrAfter(tl, 'nox') ? nox.map((a, k) => (
                  <g key={k} transform={`translate(${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)}) rotate(${(a * 180) / Math.PI + 90})`}>
                    <rect x={-13} y={-9} width={26} height={18} rx={5} fill="var(--metalloid)" stroke="var(--panel)" />
                  </g>
                )) : null}
                {atOrAfter(tl, 'nox') ? <Label x={cx + R * Math.cos(nox[0]) + 16} y={cy + R * Math.sin(nox[0]) - 14} text="NADPH oxidase" anchor="start" essential size={12} weight={700} /> : null}
                {id === 'nox' ? <Label x={narrow ? 8 : 16} y={H - 12} text="cytosol: NADPH → NADP⁺ + H⁺" anchor="start" size={12} /> : null}
                {molecules}
                {id === 'mpo' ? <Label x={W / 2} y={18} text="Myeloperoxidase: H₂O₂ + Cl⁻ + H⁺ → HOCl + H₂O" essential bg size={narrow ? 11 : 13} /> : null}
                {id === 'dismute' ? <Label x={W / 2} y={18} text="2 O₂•⁻ + 2 H⁺ → H₂O₂ + O₂" essential bg size={13} /> : null}
                {id === 'nox' ? <Label x={W / 2} y={18} text="O₂ + e⁻ → O₂•⁻" essential bg size={13} /> : null}
                {id === 'engulf' ? <Label x={W / 2} y={18} text="Neutrophil phagosome" essential bg size={13} /> : null}
                {id === 'kill' ? <Label x={W / 2} y={18} text="ROS attack the bacterium" essential bg size={13} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}
