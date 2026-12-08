import { useState } from 'react';
import { ease, lerp, seg } from '../model/timeline';
import { mustEl, elZ } from '../model/elements';
import { AUFBAU, label as subLabel, parseConfig, ionConfig, formatConfig, hundBoxes, chargeLabel, type Subshell } from '../model/config';
import { photonFromWavelength, wavelengthToRgb } from '../model/physics';
import { AnimatedScene, Figure, Label, LegendDot, Arrow, Wave, ShellAtom, ringRadii, stageProgress, atOrAfter, hash01 } from './kit';

/* ------------------------------------------------------------------ neon discharge */
// Neon I levels (eV above ground), rounded; NIST Atomic Spectra Database values.
const NE = { s3: 16.7, p3: 18.7, ion: 21.56 };
const RED = 640.2, UV = 74.4;
const NEON_LINES = [585.2, 588.2, 594.5, 597.6, 603.0, 607.4, 609.6, 614.3, 616.4, 621.7, 626.6, 630.5, 633.4, 638.3, 640.2, 650.7, 653.3, 659.9, 667.8, 671.7, 692.9, 703.2, 717.4, 724.5];

const NEON_ROWS = [
  ['ground', 'Ground state', 4, 'Neon-20: 10 protons, 10 neutrons, 10 electrons arranged 2, 8 (1s² 2s² 2p⁶). Higher levels such as 3s and 3p exist but are empty.', 'Neon has 10 electrons in two shells. Higher shelves exist but are empty.'],
  ['collide', 'Excitation', 5, 'A fast electron from the discharge hits the atom and hands over energy: one 2p electron jumps to an empty 3p level (≈ 18.7 eV). Configuration 1s² 2s² 2p⁵ 3p¹: an excited state.', 'A speeding electron bumps neon, and one of its electrons jumps up.'],
  ['visible', 'Visible photon', 5, `It drops from 3p to 3s (≈ 2 eV gap) and emits a photon: E = hν. For the strong ${RED} nm line, E ≈ ${photonFromWavelength(RED).energyEv.toFixed(2)} eV: red-orange light.`, 'It drops a little and gives off red-orange light.'],
  ['uv', 'Back to ground', 5, `The drop from 3s to the ground state is much bigger (≈ 16.7 eV): the photon is far ultraviolet (≈ ${UV} nm), invisible to the eye.`, 'Then it drops the rest of the way, giving off light we cannot see.'],
  ['tube', 'The glowing tube', 6, 'Billions of atoms repeat this. Only photons matching neon’s energy gaps come out, so neon has a characteristic line spectrum dominated by red-orange lines.', 'Lots of atoms doing this makes the orange-red glow.'],
] as const;

export function NeonScene() {
  return (
    <AnimatedScene rows={NEON_ROWS}
      legend={<><LegendDot color="var(--proton)">Proton</LegendDot><LegendDot color="var(--neutron)">Neutron</LegendDot><LegendDot color="var(--electron)">Electron</LegendDot><LegendDot color="#f5b301">Tracked electron</LegendDot></>}
      note="Energy axis to scale (0 to 22 eV). Neon levels and lines from standard atomic data (NIST ASD), rounded. Photon colors are display approximations.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 560 : 360)} label="Neon atom excited by a collision, emitting a visible photon and then an ultraviolet photon, beside an energy-level diagram">
          {(W, H) => {
            const narrow = W < 560;
            const id = tl.stages[tl.stage]?.id ?? 'ground';
            if (id === 'tube') return <NeonTube tl={tl} W={W} H={H} />;
            const atomCx = narrow ? W / 2 : W * 0.27, atomCy = narrow ? 140 : H / 2;
            const pC = stageProgress(tl, 'collide'), pV = stageProgress(tl, 'visible'), pU = stageProgress(tl, 'uv');
            // tracked electron level: 0 ground(2p), 2 = 3p, 1 = 3s
            const lvl = pU >= 0.4 ? 0 : pV >= 0.4 ? 1 : pC >= 0.55 ? 2 : 0;
            const shells = [2, 7]; // the tracked (yellow) electron is the eighth n = 2 electron
            const radii = ringRadii(3, narrow ? 110 : 120, 16);
            const rTracked = lvl === 2 ? radii[2] : lvl === 1 ? lerp(radii[1], radii[2], 0.55) : radii[1];
            const ang = tl.t * 0.8;
            // incoming electron in collide stage
            const inc = id === 'collide' ? ease(seg(pC, 0, 0.55)) : 0;
            // energy diagram
            const dx = narrow ? 30 : W * 0.56, dw = narrow ? W - 60 : W * 0.4;
            const dy0 = narrow ? H - 30 : H - 36, dy1 = narrow ? 300 : 30;
            const ey = (ev: number) => lerp(dy0, dy1, ev / 22);
            const lvlEv = [0, NE.s3, NE.p3][lvl];
            const showVis = id === 'visible' && pV > 0.4, showUV = id === 'uv' && pU > 0.4;
            const phP = showVis ? ease(seg(pV, 0.4, 1)) : showUV ? ease(seg(pU, 0.4, 1)) : 0;
            const phAng = -0.6;
            const phX0 = atomCx + (radii[2] + 6) * Math.cos(phAng), phY0 = atomCy + (radii[2] + 6) * Math.sin(phAng);
            const phLen = narrow ? 80 : 120;
            const visCol = wavelengthToRgb(RED);
            return (
              <g>
                <ShellAtom cx={atomCx} cy={atomCy} z={10} shells={shells} radii={radii.slice(0, 2)} rot={tl.t * 0.3} nucleusR={20} electronR={4.5} />
                <circle cx={atomCx} cy={atomCy} r={radii[2]} className="ring" strokeDasharray="5 6" opacity={0.7} />
                <Label x={atomCx - radii[2] * 0.72} y={atomCy - radii[2] * 0.72 - 6} text="empty 3s / 3p" anchor="end" size={11} />
                <circle cx={atomCx + rTracked * Math.cos(ang)} cy={atomCy + rTracked * Math.sin(ang)} r={6} className="e-track" />
                {id === 'collide' && inc < 1 ? (
                  <g>
                    <circle cx={lerp(narrow ? 10 : 16, atomCx - radii[1], inc)} cy={atomCy + 6} r={6} className="e-val" />
                    <Arrow x1={lerp(narrow ? 0 : 4, atomCx - radii[1] - 24, inc)} y1={atomCy + 6} x2={lerp(narrow ? 2 : 6, atomCx - radii[1] - 10, inc) + 1} y2={atomCy + 6} color="var(--electron)" />
                  </g>
                ) : null}
                {id === 'collide' && pC > 0.55 ? <Arrow x1={atomCx - radii[1] - 10} y1={atomCy + 20} x2={narrow ? 8 : 20} y2={atomCy + 60} color="var(--electron)" dash="4 4" /> : null}
                {phP > 0 ? <Wave x1={phX0} y1={phY0} x2={phX0 + phLen * phP * Math.cos(phAng)} y2={phY0 + phLen * phP * Math.sin(phAng)} color={showVis ? visCol : 'var(--uv)'} phase={tl.t * 12} amp={showVis ? 7 : 4} wavelength={showVis ? 22 : 7} width={3} /> : null}
                {phP > 0.5 ? <Label x={phX0 + phLen * Math.cos(phAng) * 0.6} y={phY0 + phLen * Math.sin(phAng) - 14} text={showVis ? `${RED} nm (visible)` : `≈ ${UV} nm (UV, invisible)`} essential size={12} weight={700} anchor="start" /> : null}
                <Label x={atomCx} y={atomCy + radii[2] + 26} text={lvl === 0 ? '1s² 2s² 2p⁶ (ground)' : lvl === 2 ? '1s² 2s² 2p⁵ 3p¹ (excited)' : '1s² 2s² 2p⁵ 3s¹ (excited)'} essential bg size={13} />
                {/* energy diagram */}
                <line x1={dx} y1={dy0} x2={dx} y2={dy1} stroke="var(--ink3)" />
                <text x={dx - 4} y={dy1 - 8} fontSize={11} className="svg-txt2">Energy (eV)</text>
                {[0, 5, 10, 15, 20].map((v) => <g key={v}><line x1={dx - 4} y1={ey(v)} x2={dx} y2={ey(v)} stroke="var(--ink3)" /><text x={dx - 7} y={ey(v) + 4} textAnchor="end" fontSize={10} className="svg-txt2">{v}</text></g>)}
                {([['2p⁶ ground', 0], ['2p⁵3s', NE.s3], ['2p⁵3p', NE.p3], ['ionized', NE.ion]] as const).map(([name, ev], i) => (
                  <g key={name}>
                    <line x1={dx + 10} y1={ey(ev)} x2={dx + dw - 70} y2={ey(ev)} stroke={i === 3 ? 'var(--ink3)' : 'var(--ink)'} strokeWidth={i === 3 ? 1 : 2.5} strokeDasharray={i === 3 ? '4 4' : undefined} />
                    <text x={dx + dw - 64} y={ey(ev) + (i === 1 ? 10 : i === 2 ? -2 : 4)} fontSize={11} fontWeight={700} className="svg-txt">{name}</text>
                  </g>
                ))}
                <circle cx={dx + 10 + (dw - 80) * 0.5} cy={ey(lvlEv) - 7} r={6} className="e-track" />
                {id === 'collide' && pC > 0.55 ? <Arrow x1={dx + 10 + (dw - 80) * 0.3} y1={ey(0) - 4} x2={dx + 10 + (dw - 80) * 0.3} y2={ey(NE.p3) + 6} color="var(--electron)" /> : null}
                {showVis ? <Arrow x1={dx + 10 + (dw - 80) * 0.7} y1={ey(NE.p3) + 2} x2={dx + 10 + (dw - 80) * 0.7} y2={ey(NE.s3) - 2} color={visCol} width={3} head={7} /> : null}
                {showUV ? <Arrow x1={dx + 10 + (dw - 80) * 0.7} y1={ey(NE.s3) + 2} x2={dx + 10 + (dw - 80) * 0.7} y2={ey(0) - 4} color="var(--uv)" width={3} /> : null}
                {showVis ? <Label x={dx + 10 + (dw - 80) * 0.7 + 8} y={ey(NE.p3 - 1) + 4} text="≈ 1.9 eV" anchor="start" size={11} /> : null}
                {showUV ? <Label x={dx + 10 + (dw - 80) * 0.7 + 8} y={ey(8)} text="≈ 16.7 eV" anchor="start" size={11} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

function NeonTube({ tl, W, H }: { tl: { t: number }; W: number; H: number }) {
  const narrow = W < 560;
  const tx = 24, tw = W - 48, ty = narrow ? 70 : 60, th = narrow ? 60 : 70;
  const glow = wavelengthToRgb(RED);
  const sx = 24, sw = W - 48, sy = narrow ? 230 : 210, sh = 44;
  const xOf = (nm: number) => sx + ((nm - 380) / (750 - 380)) * sw;
  const dy = Math.max(0, (H - (sy + sh + 70)) / 2);
  return (
    <g transform={`translate(0 ${dy})`}>
      <rect x={tx} y={ty} width={tw} height={th} rx={th / 2} fill={glow} opacity={0.18 + 0.1 * Math.sin(tl.t * 3)} />
      <rect x={tx} y={ty} width={tw} height={th} rx={th / 2} fill="none" stroke="var(--ink3)" strokeWidth={2} />
      <rect x={tx - 8} y={ty + th / 2 - 12} width={14} height={24} rx={3} fill="var(--ink2)" />
      <rect x={tx + tw - 6} y={ty + th / 2 - 12} width={14} height={24} rx={3} fill="var(--ink2)" />
      {Array.from({ length: narrow ? 14 : 26 }, (_, k) => {
        const x = tx + 20 + hash01(k, 1) * (tw - 40), y = ty + 14 + hash01(k, 2) * (th - 28);
        const on = Math.sin(tl.t * (2 + hash01(k, 3) * 3) + k) > 0.3;
        return on
          ? <g key={k}><circle cx={x} cy={y} r={11} fill={glow} opacity={0.25} /><circle cx={x} cy={y} r={6} fill={glow} /></g>
          : <circle key={k} cx={x} cy={y} r={5} fill="var(--panel)" stroke="var(--ink3)" strokeWidth={1.5} />;
      })}
      {Array.from({ length: 8 }, (_, k) => {
        const x = tx + ((tl.t * 160 + k * (tw / 8)) % tw);
        return <circle key={`e${k}`} cx={x} cy={ty + th / 2 + (hash01(k) - 0.5) * (th - 24)} r={3} className="e-val" />;
      })}
      <Label x={W / 2} y={ty - 14} text="Neon discharge tube: electrons accelerated by the voltage" essential size={narrow ? 12 : 14} />
      <Label x={W / 2} y={sy - 16} text="Neon’s visible emission lines" essential size={13} weight={800} />
      <rect x={sx} y={sy} width={sw} height={sh} fill="#0b0b10" rx={4} />
      {NEON_LINES.map((nm) => <rect key={nm} x={xOf(nm) - 1} y={sy} width={nm === RED || nm === 585.2 ? 3 : 2} height={sh} fill={wavelengthToRgb(nm)} />)}
      {[400, 500, 600, 700].map((nm) => <g key={nm}><line x1={xOf(nm)} y1={sy + sh} x2={xOf(nm)} y2={sy + sh + 5} stroke="var(--ink3)" /><text x={xOf(nm)} y={sy + sh + 18} textAnchor="middle" fontSize={10} className="svg-txt2">{nm} nm</text></g>)}
      <Label x={xOf(RED)} y={sy + sh + 36} text={`${RED}`} size={11} />
      <Label x={xOf(585.2) - 4} y={sy + sh + 36} text="585.2" anchor="end" size={11} />
      <text x={W / 2} y={sy + sh + 62} textAnchor="middle" fontSize={12} className="svg-txt2">{narrow ? 'Lines cluster in yellow–red: an orange-red glow.' : 'Lines cluster in the yellow–red, so the tube looks orange-red.'}</text>
      <text x={W / 2} y={ty + th + 22} textAnchor="middle" fontSize={11} className="svg-txt2">Glowing: an atom emitting · hollow: an atom in its ground state</text>
    </g>
  );
}

/* ------------------------------------------------------------------ Aufbau & 4s/3d */
const DIAG_ROWS: string[][] = [['1s'], ['2s', '2p'], ['3s', '3p', '3d'], ['4s', '4p', '4d', '4f'], ['5s', '5p', '5d', '5f'], ['6s', '6p', '6d'], ['7s', '7p']];
const ORDER = AUFBAU.filter((a) => a.n + a.l <= 8).map(subLabel).slice(0, 19);

const AUF_ROWS = [
  ['diagonal', 'Diagonal rule', 7, 'Write the subshells in rows and read along the diagonals: 1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p, 5s, 4d, 5p, 6s, 4f … (the n + ℓ rule). 4s comes before 3d.', 'Follow the slanted arrows to get the filling order. 4s comes before 3d.'],
  ['fill', 'Fill iron', 6, 'Iron (26 electrons) fills in that order: [Ar] 4s² 3d⁶. The 4s pair goes in before the 3d electrons.', 'Iron’s electrons fill the boxes in order, 4s before 3d.'],
  ['ion', 'Fe → Fe²⁺ → Fe³⁺', 6, 'Forming the cation removes the 4s electrons first: Fe²⁺ = [Ar] 3d⁶. One more from 3d: Fe³⁺ = [Ar] 3d⁵. In the ion, 3d lies below 4s.', 'When iron loses electrons, the 4s ones leave first.'],
  ['cu', 'Copper', 6, 'Copper is a ground-state exception: [Ar] 3d¹⁰ 4s¹ (like chromium, 3d⁵ 4s¹). Cu²⁺ loses the 4s electron and one 3d: [Ar] 3d⁹, the ion in blue copper sulfate.', 'Copper is a special case, and Cu²⁺ ends up with nine d electrons.'],
] as const;

/** [Ar]-core notation for first-row transition metals and their ions, written in shell order (3d before 4s). */
function argonCore(cfg: readonly Subshell[]): string {
  return `[Ar] ${formatConfig(cfg.filter((x) => (x.n === 3 && x.l === 2) || x.n >= 4), 'shell')}`.trim();
}

function OrbitalBoxes({ x, y, sub, count, box = 22, highlight, leaving = 0 }: { x: number; y: number; sub: Subshell | { n: number; l: number }; count: number; box?: number; highlight?: boolean; leaving?: number }) {
  const boxes = hundBoxes(sub.l, count);
  return (
    <g>
      {boxes.map((b, i) => (
        <g key={i}>
          <rect x={x + i * box} y={y} width={box} height={box} fill={highlight ? 'color-mix(in srgb, #f5b301 22%, var(--panel))' : 'var(--panel)'} stroke="var(--ink2)" />
          {b.up ? <text x={x + i * box + box * 0.32} y={y + box * 0.78} textAnchor="middle" fontSize={box * 0.72} fontWeight={800} style={{ fill: 'var(--electron)' }}>↑</text> : null}
          {b.down ? <text x={x + i * box + box * 0.68} y={y + box * 0.78} textAnchor="middle" fontSize={box * 0.72} fontWeight={800} style={{ fill: 'var(--electron)' }} opacity={1 - leaving}>↓</text> : null}
        </g>
      ))}
      <text x={x - 6} y={y + box * 0.72} textAnchor="end" fontSize={13} fontWeight={700} className="svg-txt">{subLabel(sub)}</text>
    </g>
  );
}

export function AufbauScene() {
  return (
    <>
      <AnimatedScene rows={AUF_ROWS}
        legend={<><LegendDot color="var(--electron)">Electron (↑↓ = spin)</LegendDot><LegendDot color="#f5b301">Subshell in focus</LegendDot></>}
        note="Orbital boxes are ordered by filling sequence, not drawn to an energy scale. Neutral Cr and Cu are the usual exceptions (4s¹).">
        {(tl) => (
          <Figure height={(w) => (w < 560 ? 420 : 340)} label="Aufbau diagonal filling order, then iron and copper losing 4s electrons first">
            {(W, H) => {
              const narrow = W < 560;
              const id = tl.stages[tl.stage]?.id ?? 'diagonal';
              if (id === 'diagonal') {
                const p = stageProgress(tl, 'diagonal');
                const cw = Math.min(60, (W - 40) / 5.5), rh = Math.min(36, (H - 110) / 7.5);
                const ox = narrow ? 20 : W * 0.08, oy = 20;
                const pos: Record<string, [number, number]> = {};
                DIAG_ROWS.forEach((row, r) => row.forEach((s, c) => { pos[s] = [ox + c * cw + cw / 2, oy + r * rh + rh / 2]; }));
                const shown = Math.floor(p * ORDER.length * 1.1);
                const diagStarts = ['1s', '2s', '2p', '3p', '3d', '4d', '4f', '5f'];
                return (
                  <g>
                    {Object.entries(pos).map(([s, [x, y]]) => {
                      const k = ORDER.indexOf(s);
                      const lit = k >= 0 && k < shown;
                      return <g key={s}><rect x={x - cw * 0.42} y={y - rh * 0.4} width={cw * 0.84} height={rh * 0.8} rx={6} fill={lit ? (s === '4s' || s === '3d' ? '#f5b301' : 'var(--panel2)') : 'var(--panel)'} stroke="var(--line2)" /><text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={700} className="svg-txt">{s}</text></g>;
                    })}
                    {diagStarts.map((s, i) => {
                      // arrow from the top-right element of the diagonal down-left
                      const [x0, y0] = pos[s] ?? [0, 0];
                      const q = ease(seg(p, i * 0.1, i * 0.1 + 0.12));
                      const steps = Math.min(...[0, 1, 2, 3, 4].filter((d) => { const r = DIAG_ROWS.findIndex((row) => row.includes(s)) + d + 1; const c = DIAG_ROWS[DIAG_ROWS.findIndex((row) => row.includes(s))].indexOf(s) - d - 1; return !(r < DIAG_ROWS.length && c >= 0 && DIAG_ROWS[r][c]); }));
                      const x1 = x0 + cw * 0.35, y1 = y0 - rh * 0.35;
                      const x2 = x0 - steps * cw - cw * 0.35, y2 = y0 + steps * rh + rh * 0.35;
                      return q > 0 ? <Arrow key={s} x1={x1} y1={y1} x2={lerp(x1, x2, q)} y2={lerp(y1, y2, q)} color="var(--metalloid)" width={2} head={7} opacity={0.75} /> : null;
                    })}
                    <g>
                      {ORDER.slice(0, Math.min(shown, ORDER.length)).map((s, i) => {
                        const perRow = narrow ? 7 : 10;
                        const x = (narrow ? 20 : W * 0.08) + (i % perRow) * (narrow ? (W - 40) / 7 : 46);
                        const y = H - (narrow ? 70 : 50) + Math.floor(i / perRow) * 24;
                        return <text key={s} x={x} y={y} fontSize={14} fontWeight={s === '4s' || s === '3d' ? 800 : 600} className="svg-txt" style={s === '4s' || s === '3d' ? { fill: '#b37f00' } : undefined}>{s}{i < ORDER.length - 1 ? ' →' : ''}</text>;
                      })}
                    </g>
                    {!narrow ? <Label x={W * 0.72} y={60} text="Read each diagonal from top-right to bottom-left" size={12} /> : null}
                  </g>
                );
              }
              const isCu = id === 'cu';
              const el = mustEl(isCu ? 'Cu' : 'Fe');
              const neutral = parseConfig(el.config);
              const pF = stageProgress(tl, 'fill'), pI = stageProgress(tl, 'ion'), pCu = stageProgress(tl, 'cu');
              const charge = id === 'ion' ? (pI > 0.7 ? 3 : pI > 0.3 ? 2 : 0) : isCu ? (pCu > 0.5 ? 2 : 0) : 0;
              const cfg = charge ? ionConfig(neutral, charge) : neutral;
              const get = (n: number, l: number) => cfg.find((s) => s.n === n && s.l === l)?.count ?? 0;
              const order = [{ n: 1, l: 0 }, { n: 2, l: 0 }, { n: 2, l: 1 }, { n: 3, l: 0 }, { n: 3, l: 1 }, { n: 4, l: 0 }, { n: 3, l: 2 }];
              const box = narrow ? 24 : 28;
              const ox = narrow ? 50 : W * 0.18;
              let filledSoFar = 0;
              const total = 26;
              const fillLimit = id === 'fill' ? Math.floor(pF * 1.15 * total) : 99;
              return (
                <g>
                  <Label x={W / 2} y={22} text={`${charge ? el.symbol + chargeLabel(charge) : el.name}: ${argonCore(cfg)}${isCu && !charge ? ' (exception)' : ''}`} essential bg size={narrow ? 13 : 15} />
                  {order.map((o, i) => {
                    const cap = 2 * (2 * o.l + 1);
                    const want = get(o.n, o.l);
                    const fullBefore = filledSoFar;
                    filledSoFar += Math.min(cap, want);
                    const shownCount = id === 'fill' ? Math.max(0, Math.min(want, fillLimit - fullBefore)) : want;
                    const y = (narrow ? H - 40 : H - 44) - i * (narrow ? 48 : 40);
                    const focus = (o.n === 4 && o.l === 0) || (o.n === 3 && o.l === 2);
                    return (
                      <g key={i}>
                        <OrbitalBoxes x={ox} y={y - box} sub={o} count={shownCount} box={box} highlight={focus} />
                        {focus ? <text x={ox + 5 * box + 12} y={y - box * 0.3} fontSize={12} fontWeight={700} className="svg-txt2">{o.l === 0 ? (charge ? '4s empties first' : 'fills before 3d') : `${shownCount} e⁻`}</text> : null}
                      </g>
                    );
                  })}
                  {!narrow ? <Label x={Math.min(W - 110, ox + 5 * box + 240)} y={H - 44 - 5.5 * 40 + 5} text={id === 'fill' ? 'Filling: 4s before 3d' : 'Removing: 4s before 3d'} essential bg size={14} weight={800} /> : null}
                </g>
              );
            }}
          </Figure>
        )}
      </AnimatedScene>
      <ConfigTry />
    </>
  );
}

function ConfigTry() {
  const [z, setZ] = useState(26);
  const [q, setQ] = useState(2);
  const e = elZ(z)!;
  const neutral = parseConfig(e.config);
  const ion = q ? ionConfig(neutral, q) : neutral;
  return (
    <div className="scene" style={{ marginTop: 12 }}>
      <h3 className="h4">Try it: any first-row transition metal</h3>
      <div className="ctrl-row">
        <label htmlFor="cfg-el">Element</label> <select id="cfg-el" className="sel" value={z} onChange={(ev) => setZ(Number(ev.target.value))}>{Array.from({ length: 10 }, (_, i) => 21 + i).map((zz) => <option key={zz} value={zz}>{elZ(zz)!.symbol} · {elZ(zz)!.name}</option>)}</select>
        <div className="seg" role="group" aria-label="Charge">{[0, 1, 2, 3].map((c) => <button key={c} className={q === c ? 'on' : ''} aria-pressed={q === c} onClick={() => setQ(c)}>{c ? `+${c}` : 'neutral'}</button>)}</div>
      </div>
      <div className="readout" aria-live="polite">
        <div><b>{e.symbol}</b> (neutral): {argonCore(neutral)}{(e.symbol === 'Cr' || e.symbol === 'Cu') ? ' · ground-state exception (4s¹)' : ''}</div>
        {q ? <div><b>{e.symbol}{chargeLabel(q)}</b>: {argonCore(ion)} · {q} electron{q > 1 ? 's' : ''} removed, 4s first</div> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ crystal field & color */
const CF_ROWS = [
  ['free', 'Free Cu²⁺ ion', 5, 's has 1 orbital, p has 3, d has 5. In an isolated Cu²⁺ ion ([Ar] 3d⁹) the five d orbitals have the same energy.', 'Copper ion: five d boxes, all at the same height.'],
  ['ligands', 'Water ligands', 6, 'Six water molecules surround Cu²⁺ (octahedral). The d orbitals pointing at them rise; the three pointing between them drop: 3 lower + 2 higher, separated by Δₒ.', 'Water molecules crowd around and push two boxes up.'],
  ['absorb', 'Light is absorbed', 7, 'White room light passes through. Photons with energy ≈ Δₒ (red to near-IR, around 800 nm) are absorbed and promote a d electron from a lower to a higher orbital.', 'Light shines in; the red part gets eaten to lift an electron.'],
  ['see', 'You see the rest', 5, 'The light that is NOT absorbed (blue to blue-green) passes through to your eye. The color comes from absorption, not emission.', 'What is left over looks blue.'],
  ['compare', 'Absorption vs emission', 6, 'Neon: energy from the voltage excites atoms, which emit their own light. Copper sulfate solution: incoming light is absorbed; you see the complementary color. (Lecture correction A14.)', 'Neon makes its own light. Blue copper water only filters light.'],
] as const;

export function CrystalFieldScene() {
  return (
    <AnimatedScene rows={CF_ROWS}
      legend={<><LegendDot color="var(--electron)">d electrons</LegendDot><LegendDot color="#e0433f">O of water</LegendDot><LegendDot color="#2f8fd8">Transmitted (seen) light</LegendDot></>}
      note="Schematic energy levels (not to scale). Cu²⁺(aq) absorbs broadly with a maximum near 800 nm; real [Cu(H₂O)₆]²⁺ is distorted (Jahn–Teller), which splits the levels further without changing the absorption explanation.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 476 : 330)} label="Copper(II) d orbitals splitting in water and absorbing red-orange light so the solution looks blue">
          {(W, H) => {
            const narrow = W < 560;
            const id = tl.stages[tl.stage]?.id ?? 'free';
            if (id === 'compare') return <AbsVsEm W={W} H={H} t={tl.t} />;
            const pL = ease(stageProgress(tl, 'ligands')), pA = stageProgress(tl, 'absorb'), pS = stageProgress(tl, 'see');
            const lvX = narrow ? W / 2 - 80 : W * 0.06, lvY = narrow ? 100 : H * 0.52;
            const box = 28, split = 34 * pL;
            const promoted = pA > 0.6 || atOrAfter(tl, 'see');
            const lower = promoted ? 5 : 6, upper = promoted ? 4 : 3;
            const ionX = narrow ? W * 0.5 : W * 0.38, ionY = narrow ? 238 : H * 0.42;
            const lightY = narrow ? 392 : H * 0.42;
            return (
              <g>
                <Label x={lvX + 2.5 * box} y={narrow ? 26 : 34} text={pL > 0.5 ? 'd orbitals in [Cu(H₂O)₆]²⁺' : 'd orbitals in free Cu²⁺'} essential size={13} weight={800} />
                {pL < 0.05 ? (
                  <OrbitalBoxes x={lvX + 16} y={lvY - box / 2} sub={{ n: 3, l: 2 }} count={9} box={box} />
                ) : (
                  <g>
                    {/* lower 3 (t2g), upper 2 (eg) */}
                    <g transform={`translate(${lvX + 16} ${lvY - box / 2 + split})`}>
                      {[0, 1, 2].map((i) => <g key={i}><rect x={i * box} y={0} width={box} height={box} fill="var(--panel)" stroke="var(--ink2)" />{lower >= (i + 1) ? <text x={i * box + box * 0.32} y={box * 0.78} textAnchor="middle" fontSize={20} fontWeight={800} style={{ fill: 'var(--electron)' }}>↑</text> : null}{lower >= i + 4 ? <text x={i * box + box * 0.68} y={box * 0.78} textAnchor="middle" fontSize={20} fontWeight={800} style={{ fill: 'var(--electron)' }}>↓</text> : null}</g>)}
                      <text x={3 * box + 8} y={box * 0.7} fontSize={12} className="svg-txt2">3 lower</text>
                    </g>
                    <g transform={`translate(${lvX + 16 + box / 2} ${lvY - box / 2 - split})`}>
                      {[0, 1].map((i) => <g key={i}><rect x={i * box} y={0} width={box} height={box} fill="var(--panel)" stroke="var(--ink2)" />{upper >= i + 1 ? <text x={i * box + box * 0.32} y={box * 0.78} textAnchor="middle" fontSize={20} fontWeight={800} style={{ fill: 'var(--electron)' }}>↑</text> : null}{upper >= i + 3 ? <text x={i * box + box * 0.68} y={box * 0.78} textAnchor="middle" fontSize={20} fontWeight={800} style={{ fill: 'var(--electron)' }}>↓</text> : null}</g>)}
                      <text x={2 * box + 8} y={box * 0.7} fontSize={12} className="svg-txt2">2 higher</text>
                    </g>
                    {pL > 0.6 ? <g><line x1={lvX + 6} y1={lvY - split + box / 2} x2={lvX + 6} y2={lvY + split - box / 2} stroke="var(--ink2)" /><text x={lvX + 2} y={lvY + 4} textAnchor="end" fontSize={13} fontWeight={700} className="svg-txt">Δₒ</text></g> : null}
                    {id === 'absorb' && pA > 0.3 && pA < 0.7 ? <Arrow x1={lvX + 16 + box * 2.5} y1={lvY + split - box / 2} x2={lvX + 16 + box * 2.5} y2={lvY - split + box / 2} color="#f5b301" width={3} /> : null}
                  </g>
                )}
                {/* ion with ligands */}
                {(
                  <g>
                    {[0, 1, 2, 3, 4, 5].map((k) => {
                      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.55, -0.45], [-0.55, 0.45]];
                      const d = lerp(narrow ? 92 : 130, 52, pL);
                      const [ux, uy] = dirs[k];
                      const x = ionX + ux * d, y = ionY + uy * d;
                      return pL > 0 ? <g key={k} opacity={Math.min(1, pL * 2)}><line x1={ionX} y1={ionY} x2={x} y2={y} stroke="var(--line2)" strokeWidth={2} /><circle cx={x} cy={y} r={11} fill="#e0433f" /><circle cx={x - 9} cy={y - 7} r={5} fill="#dfe6ee" stroke="var(--line2)" /><circle cx={x + 9} cy={y - 7} r={5} fill="#dfe6ee" stroke="var(--line2)" /></g> : null;
                    })}
                    <circle cx={ionX} cy={ionY} r={18} fill="var(--metal)" />
                    <text x={ionX} y={ionY + 5} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff">Cu²⁺</text>
                  </g>
                )}
                {/* light path */}
                {atOrAfter(tl, 'absorb') ? <LightPath W={W} y={lightY} narrow={narrow} pA={pA} pS={pS} t={tl.t} see={atOrAfter(tl, 'see')} /> : null}
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

function LightPath({ W, y, narrow, pA, pS, t, see }: { W: number; y: number; narrow: boolean; pA: number; pS: number; t: number; see: boolean }) {
  const cuvX = narrow ? W / 2 - 40 : W * 0.66, cuvW = 70;
  const x0 = narrow ? 12 : W * 0.5;
  const x2 = narrow ? W - 30 : W - 30;
  const cols = [450, 500, 560, 600, 650, 700];
  const into = ease(seg(pA, 0, 0.4));
  const out = see ? ease(seg(pS, 0, 0.6)) : 0;
  return (
    <g>
      <rect x={cuvX} y={y - 45} width={cuvW} height={90} rx={6} fill="#2f8fd8" opacity={0.35} stroke="var(--ink3)" />
      <text x={cuvX + cuvW / 2} y={y + 62} textAnchor="middle" fontSize={11} className="svg-txt2">Cu²⁺(aq)</text>
      {cols.map((nm, i) => {
        const yy = y - 25 + i * 10;
        const xe = lerp(x0, cuvX, into);
        const absorbed = nm >= 590;
        return (
          <g key={nm}>
            {into > 0 ? <Wave x1={x0} y1={yy} x2={xe} y2={yy} color={wavelengthToRgb(nm)} phase={t * 10} amp={2.5} wavelength={10 + i * 2} width={2} /> : null}
            {out > 0 && !absorbed ? <Wave x1={cuvX + cuvW} y1={yy} x2={lerp(cuvX + cuvW, x2, out)} y2={yy} color={wavelengthToRgb(nm)} phase={t * 10} amp={2.5} wavelength={10 + i * 2} width={2} /> : null}
          </g>
        );
      })}
      {into > 0.9 ? <Label x={cuvX + cuvW / 2} y={y - 54} text="red-orange absorbed" essential size={11} /> : null}
      {out > 0.8 ? (
        <g>
          <circle cx={x2 + 10} cy={y} r={9} fill="var(--panel)" stroke="var(--ink2)" strokeWidth={2} /><circle cx={x2 + 13} cy={y} r={4} fill="var(--ink)" />
          <Label x={narrow ? W / 2 : (cuvX + cuvW + x2) / 2} y={y + 62} text="looks blue" essential size={13} weight={800} />
        </g>
      ) : null}
      {!narrow ? <Label x={x0} y={y - 40} text="white room light" anchor="start" size={11} /> : null}
    </g>
  );
}

function AbsVsEm({ W, H, t }: { W: number; H: number; t: number }) {
  const narrow = W < 560;
  const half = narrow ? H / 2 : W / 2;
  const glow = wavelengthToRgb(RED);
  const panel = (i: number) => (narrow ? { x: 10, y: i * half + 8, w: W - 20, h: half - 16 } : { x: i * half + 10, y: 10, w: half - 20, h: H - 20 });
  const a = panel(0), b = panel(1);
  return (
    <g>
      <rect x={a.x} y={a.y} width={a.w} height={a.h} rx={12} fill="var(--panel2)" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={12} fill="var(--panel2)" />
      <text x={a.x + a.w / 2} y={a.y + 24} textAnchor="middle" fontSize={15} fontWeight={800} className="svg-txt">Neon: emission</text>
      <rect x={a.x + 24} y={a.y + a.h / 2 - 18} width={a.w - 48} height={36} rx={18} fill={glow} opacity={0.6 + 0.2 * Math.sin(t * 3)} />
      {[0, 1, 2].map((k) => <Wave key={k} x1={a.x + a.w / 2 - 40 + k * 40} y1={a.y + a.h / 2 + 22} x2={a.x + a.w / 2 - 40 + k * 40 + 10} y2={a.y + a.h / 2 + 62} color={glow} phase={t * 10} amp={3} wavelength={12} />)}
      <text x={a.x + a.w / 2} y={a.y + a.h - 32} textAnchor="middle" fontSize={12} className="svg-txt2">Voltage excites the atoms;</text>
      <text x={a.x + a.w / 2} y={a.y + a.h - 14} textAnchor="middle" fontSize={12} className="svg-txt2">they give off their own light.</text>
      <text x={b.x + b.w / 2} y={b.y + 24} textAnchor="middle" fontSize={15} fontWeight={800} className="svg-txt">Cu²⁺(aq): absorption</text>
      <rect x={b.x + b.w / 2 - 30} y={b.y + b.h / 2 - 34} width={60} height={68} rx={6} fill="#2f8fd8" opacity={0.4} stroke="var(--ink3)" />
      {[450, 650].map((nm, k) => <Wave key={nm} x1={b.x + 16} y1={b.y + b.h / 2 - 10 + k * 20} x2={b.x + b.w / 2 - 30} y2={b.y + b.h / 2 - 10 + k * 20} color={wavelengthToRgb(nm)} phase={t * 10} amp={2.5} wavelength={12} />)}
      <Wave x1={b.x + b.w / 2 + 30} y1={b.y + b.h / 2 - 10} x2={b.x + b.w - 16} y2={b.y + b.h / 2 - 10} color={wavelengthToRgb(450)} phase={t * 10} amp={2.5} wavelength={12} />
      <text x={b.x + b.w / 2} y={b.y + b.h - 32} textAnchor="middle" fontSize={12} className="svg-txt2">White light in; red-orange absorbed;</text>
      <text x={b.x + b.w / 2} y={b.y + b.h - 14} textAnchor="middle" fontSize={12} className="svg-txt2">blue passes through.</text>
    </g>
  );
}

