import { useState } from 'react';
import { mustEl } from '../model/elements';
import { parseConfig, ionConfig, formatConfig, chargeLabel } from '../model/config';
import { ease, lerp } from '../model/timeline';
import { AnimatedScene, Figure, Label, Arrow, LegendDot, stageProgress, atOrAfter, hash01 } from './kit';

const SEA_LEGEND = <><LegendDot color="var(--metal)">Metal cation (+)</LegendDot><LegendDot color="var(--electron)">Delocalized electron</LegendDot></>;

/** Deterministic wandering electron positions inside a box (motion illustrative and slowed enormously). */
function seaElectron(i: number, t: number, w: number, h: number, drift = 0) {
  const ax = hash01(i, 1), ay = hash01(i, 2), ph = hash01(i, 3) * 6.28, sp = 0.4 + hash01(i, 4) * 0.6;
  let x = ax * w + 18 * Math.sin(t * sp * 1.7 + ph) + drift;
  x = ((x % w) + w) % w;
  const y = ay * h + 14 * Math.cos(t * sp * 1.3 + ph * 1.3);
  return { x: 6 + (x * (w - 12)) / w, y: Math.min(h - 6, Math.max(6, y)) };
}

const PROP_ROWS = [
  ['sea', 'Electron sea', 4, 'A metal is a lattice of cations surrounded by valence electrons that belong to the whole solid (delocalized).', 'Metal atoms share their outside electrons in a big “sea”.'],
  ['luster', 'Luster', 4, 'Free electrons absorb and re-emit visible light right at the surface, so metals look shiny.', 'The loose electrons bounce light back, so metals shine.'],
  ['malleable', 'Malleability', 5, 'Hammer it: whole layers of cations slide past each other, and the electron sea keeps bonding them, so the metal bends instead of shattering.', 'Hit it and the layers slide, but stay stuck together.'],
  ['ductile', 'Ductility', 5, 'Pull it: the same sliding lets the lattice be drawn into a long, thin wire.', 'You can stretch metal into a wire.'],
  ['electropositive', 'Electropositive', 4, 'Metals give up valence electrons readily (low ionization energy, low Zeff on the valence electrons), forming cations such as Na⁺, Mg²⁺, Fe²⁺.', 'Metals let go of electrons easily and become positive.'],
] as const;
const CONDUCT_ROWS = [
  ['off', 'No voltage', 4, 'Without a voltage the electrons move randomly in every direction: no net flow, no current.', 'The electrons wander around but don’t go anywhere overall.'],
  ['on', 'Voltage on', 6, 'Connect a battery: electrons drift toward the positive terminal while still jiggling. That steady drift is an electric current.', 'Hook up a battery and the electrons all drift the same way.'],
  ['why', 'Why metals', 5, 'Metals conduct because their valence electrons are delocalized across the solid. Atoms with low Zeff on their valence electrons release them into this sea easily.', 'Metals conduct because their electrons are free to move through the whole piece.'],
] as const;

export function MetalLabScene({ preset = 'properties' }: { preset?: string }) {
  const conduct = preset === 'conduct';
  return (
    <AnimatedScene rows={conduct ? CONDUCT_ROWS : PROP_ROWS} loop={conduct} legend={SEA_LEGEND}
      note="Illustrative model: electron positions are computed deterministically and motion is slowed by many orders of magnitude. Real drift velocities are tiny (~mm/s) compared with random thermal speeds.">
      {(tl) => (
        <Figure height={(w) => (w < 560 ? 300 : 300)} label={conduct ? 'Electrons drifting through a metal under a voltage' : 'Metal lattice in an electron sea: luster, malleability, ductility'}>
          {(W) => {
            const narrow = W < 560;
            const cols = narrow ? 6 : 9, rows = 4;
            const bw = W - (conduct ? 120 : 40), bh = 180;
            const ox = conduct ? 60 : 20, oy = 60;
            const sp = Math.min(bw / cols, 46);
            const gx0 = ox + (bw - sp * (cols - 1)) / 2, gy0 = oy + (bh - sp * (rows - 1)) / 2;
            const pM = conduct ? 0 : ease(stageProgress(tl, 'malleable'));
            const pD = conduct ? 0 : ease(stageProgress(tl, 'ductile'));
            const pL = conduct ? 0 : stageProgress(tl, 'luster');
            const pE = conduct ? 0 : ease(stageProgress(tl, 'electropositive'));
            const ions: Array<{ x: number; y: number }> = [];
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
              let x = gx0 + c * sp, y = gy0 + r * sp;
              if (r < 2) x += pM * sp;
              if (pD > 0) {
                const idx = r * cols + c;
                const wc = cols * 2;
                const spT = Math.min(sp * 0.9, bw / (wc - 1));
                const tx = ox + (bw - spT * (wc - 1)) / 2 + (idx % wc) * spT;
                const ty = oy + bh / 2 - spT / 2 + Math.floor(idx / wc) * spT;
                x = lerp(x, tx, pD); y = lerp(y, ty, pD);
              }
              ions.push({ x, y });
            }
            const on = conduct && atOrAfter(tl, 'on');
            const driftT = conduct && on ? (tl.t - (tl.stages[1]?.start ?? 0)) * 45 : 0;
            const nE = cols * rows;
            const minX = Math.min(...ions.map((p) => p.x)) - sp / 2, maxX = Math.max(...ions.map((p) => p.x)) + sp / 2;
            const minY = Math.min(...ions.map((p) => p.y)) - sp / 2, maxY = Math.max(...ions.map((p) => p.y)) + sp / 2;
            return (
              <g>
                <rect x={minX} y={minY} width={maxX - minX} height={maxY - minY} rx={12} fill="var(--accent-soft)" opacity={0.7} />
                {ions.map((p, i) => (
                  <g key={i}>
                    <circle cx={p.x} cy={p.y} r={13} fill="var(--metal)" opacity={pE > 0 && i === 0 ? 1 : 0.95} />
                    <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff">+</text>
                  </g>
                ))}
                {Array.from({ length: nE }, (_, i) => {
                  const q = seaElectron(i, tl.t, maxX - minX, maxY - minY, driftT);
                  return <circle key={i} cx={minX + q.x} cy={minY + q.y} r={4} className="e-val" />;
                })}
                {pL > 0 && pL < 1 ? [0, 1, 2].map((k) => {
                  const x0 = minX + (maxX - minX) * (0.25 + k * 0.25);
                  const ph = Math.min(1, pL * 1.6);
                  return <g key={k}><Arrow x1={x0 - 60} y1={10} x2={lerp(x0 - 60, x0, Math.min(1, ph * 2))} y2={lerp(10, minY - 2, Math.min(1, ph * 2))} color="#f5b301" width={3} />
                    {ph > 0.5 ? <Arrow x1={x0} y1={minY - 2} x2={lerp(x0, x0 + 60, (ph - 0.5) * 2)} y2={lerp(minY - 2, 10, (ph - 0.5) * 2)} color="#f5b301" width={3} /> : null}</g>;
                }) : null}
                {pM > 0 && pM < 1 ? (() => {
                  const hy = gy0 + sp / 2, hx = minX - 12 + pM * sp; // hammer pushes the top two layers sideways
                  return <g aria-hidden="true"><rect x={hx - 22} y={hy - 26} width={20} height={52} rx={4} fill="var(--ink2)" /><rect x={hx - 84} y={hy - 5} width={64} height={10} rx={3} fill="var(--ink3)" /></g>;
                })() : null}
                {pM > 0 && pD === 0 ? <Arrow x1={gx0} y1={minY - 10} x2={gx0 + sp * pM} y2={minY - 10} color="var(--ink)" /> : null}
                {pD > 0 && pE === 0 ? <><Arrow x1={W / 2 - 24} y1={maxY + 18} x2={Math.max(12, minX + 6)} y2={maxY + 18} color="var(--ink)" /><Arrow x1={W / 2 + 24} y1={maxY + 18} x2={Math.min(W - 12, maxX - 6)} y2={maxY + 18} color="var(--ink)" /><text x={W / 2} y={maxY + 22} textAnchor="middle" fontSize={12} fontWeight={700} className="svg-txt">pull</text></> : null}
                {pE > 0 ? (
                  <g>
                    <circle cx={lerp(ions[0].x, Math.max(10, ions[0].x - 30), pE)} cy={lerp(ions[0].y, minY - 20, pE)} r={7} className="e-track" />
                    {pE > 0.6 ? <text x={Math.max(10, ions[0].x - 30) + 12} y={minY - 16} fontSize={13} fontWeight={700} className="svg-txt">e⁻</text> : null}
                    <Label x={W / 2} y={maxY + 30} text="M → M⁺ + e⁻ (electron leaves easily)" essential bg size={13} />
                  </g>
                ) : null}
                {conduct ? (
                  <g>
                    <rect x={8} y={oy + bh / 2 - 40} width={34} height={80} rx={6} fill="var(--panel2)" stroke="var(--line2)" />
                    <text x={25} y={oy + bh / 2 + 6} textAnchor="middle" fontSize={22} fontWeight={800} className="svg-txt">−</text>
                    <rect x={W - 42} y={oy + bh / 2 - 40} width={34} height={80} rx={6} fill="var(--panel2)" stroke="var(--line2)" />
                    <text x={W - 25} y={oy + bh / 2 + 7} textAnchor="middle" fontSize={22} fontWeight={800} className="svg-txt">+</text>
                    {on ? <><Arrow x1={W * 0.3} y1={oy + bh + 34} x2={W * 0.7} y2={oy + bh + 34} color="var(--electron)" width={3} /><Label x={W / 2} y={oy + bh + 54} text="electron drift (− → +)" essential size={12} /></> : <Label x={W / 2} y={oy + bh + 44} text="no voltage: random motion, no net flow" essential size={12} />}
                  </g>
                ) : null}
                <Label x={W / 2} y={22} text={conduct ? (on ? 'Battery connected' : 'Battery disconnected') : ['Electron sea', 'Luster', 'Malleability', 'Ductility', 'Electropositive'][tl.stage]} essential size={14} />
              </g>
            );
          }}
        </Figure>
      )}
    </AnimatedScene>
  );
}

/* ------------------------------------------------------------------ oxidation states */
const OX: Record<string, { min: number; max: number; note: string }> = {
  Fe: { min: 0, max: 3, note: 'Common: +2, +3' },
  Cu: { min: 0, max: 2, note: 'Common: +1, +2' },
  Na: { min: 0, max: 1, note: 'Only +1 in compounds' },
  Mg: { min: 0, max: 2, note: 'Only +2 in compounds' },
  Al: { min: 0, max: 3, note: 'Only +3 in compounds' },
  Cl: { min: -1, max: 0, note: 'As a monatomic ion: −1' },
  O: { min: -2, max: 0, note: 'As a monatomic ion: −2' },
  S: { min: -2, max: 0, note: 'As a monatomic ion: −2' },
};

export function OxidationScene() {
  const [sym, setSym] = useState('Fe');
  const [q, setQ] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const lim = OX[sym];
  const e = mustEl(sym);
  const step = (d: number) => {
    const nq = q + d;
    if (nq < lim.min || nq > lim.max) return;
    setLog((l) => [`${sym}${chargeLabel(q)} → ${sym}${chargeLabel(nq)}: ${d > 0 ? 'lost' : 'gained'} 1 e⁻, oxidation number ${fmt(q)} → ${fmt(nq)} → ${d > 0 ? 'OXIDATION' : 'REDUCTION'}`, ...l].slice(0, 6));
    setQ(nq);
  };
  const pick = (s: string, start = 0) => { setSym(s); setQ(start); setLog([]); };
  const cfg = formatConfig(ionConfig(parseConfig(e.config), q), 'shell');
  return (
    <div className="scene">
      <div className="ctrl-row">
        <span className="seg" role="group" aria-label="Element">{Object.keys(OX).map((s) => <button key={s} aria-pressed={sym === s} onClick={() => pick(s)}>{s}</button>)}</span>
        <button className="btn" onClick={() => pick('Fe', 3)}>Lecture example: start at Fe³⁺</button>
      </div>
      <Figure height={(w) => (w < 440 ? 172 : 150)} label={`Oxidation number line for ${e.name}, currently ${fmt(q)}`}>
        {(W) => {
          const m = 28, x = (v: number) => m + ((v + 4) / 11) * (W - 2 * m);
          return (
            <g>
              <line x1={x(-4)} x2={x(7)} y1={80} y2={80} stroke="var(--ink2)" strokeWidth={2} />
              {Array.from({ length: 12 }, (_, i) => i - 4).map((v) => (
                <g key={v}>
                  <line x1={x(v)} x2={x(v)} y1={74} y2={86} stroke="var(--ink2)" />
                  <text x={x(v)} y={104} textAnchor="middle" fontSize={13} fontWeight={v === q ? 800 : 500} className="svg-txt">{fmt(v)}</text>
                </g>
              ))}
              <rect x={x(lim.min) - 6} y={68} width={x(lim.max) - x(lim.min) + 12} height={24} rx={12} fill="var(--accent-soft)" opacity={0.8} />
              <circle cx={x(q)} cy={80} r={14} fill="var(--accent)" />
              <text x={x(q)} y={50} textAnchor="middle" fontSize={20} fontWeight={800} className="svg-disp">{sym}{chargeLabel(q)}</text>
              <Arrow x1={x(0.2)} y1={128} x2={x(2.8)} y2={128} color="var(--bad)" width={2.5} />
              <text x={W < 440 ? W - 8 : x(0.3)} y={W < 440 ? 166 : 145} textAnchor={W < 440 ? 'end' : 'start'} fontSize={11} fontWeight={700} style={{ fill: 'var(--bad)' }}>oxidation: lose e⁻, number ↑</text>
              <Arrow x1={x(-0.2)} y1={128} x2={x(-2.8)} y2={128} color="var(--good)" width={2.5} />
              <text x={W < 440 ? 8 : x(-0.3)} y={146} textAnchor={W < 440 ? 'start' : 'end'} fontSize={11} fontWeight={700} style={{ fill: 'var(--good)' }}>reduction: gain e⁻, number ↓</text>
            </g>
          );
        }}
      </Figure>
      <div className="ctrl-row">
        <button className="btn" onClick={() => step(1)} disabled={q + 1 > lim.max}>Remove an electron</button>
        <button className="btn" onClick={() => step(-1)} disabled={q - 1 < lim.min}>Add an electron</button>
        <span className="readout">{sym}{chargeLabel(q)}: {e.z - q} electrons · {cfg} · {lim.note}</span>
      </div>
      {log.length ? <ul className="small" style={{ margin: 0, paddingLeft: 18 }} aria-live="polite">{log.map((l, i) => <li key={i} style={i ? { color: 'var(--ink2)' } : undefined}>{l}</li>)}</ul> : <p className="muted small" style={{ margin: 0 }}>Remove or add electrons and watch the oxidation number move.</p>}
      <p className="scene-note">For a monatomic ion the oxidation number equals its charge. Fe³⁺ → Fe²⁺ is a reduction even though the number stays positive. Memory aid: OIL RIG (Oxidation Is Loss, Reduction Is Gain of electrons). The highlighted band shows the states this demo allows for each element.</p>
    </div>
  );
}

const fmt = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0');
