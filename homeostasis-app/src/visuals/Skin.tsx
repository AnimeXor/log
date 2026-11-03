import { useMemo, useState, type ReactElement } from 'react';
import { DiagramShell, Hot, Lbl, type DiagramItem } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { lerp, progress, ease, seeded, frac, spline } from '../lib/geometry';
import { C } from '../lib/palette';
import { Segmented, Toggle } from '../components/ui';

export type SkinPreset = 'epidermis' | 'keratinocyte' | 'cells' | 'dermis';

const W = 900;
interface Geo {
  thick: boolean;
  surf: number;
  corneumBot: number;
  lucidumBot: number;
  granBot: number;
  base: (x: number) => number; // basement membrane y (dermal papillae point UP = smaller y)
  dermPapBot: number;
  retBot: number;
  hypoBot: number;
}
function geo(thick: boolean, callus: boolean): Geo {
  const surf = 50;
  const corneum = thick ? (callus ? 96 : 60) : callus ? 64 : 34;
  const corneumBot = surf + corneum;
  const lucidumBot = thick ? corneumBot + 14 : corneumBot;
  const granBot = lucidumBot + 28;
  const baseMid = granBot + (thick ? 150 : 136);
  const amp = thick ? 24 : 15;
  const base = (x: number) => baseMid + amp * Math.sin((x / W) * Math.PI * 2 * 7 + 0.4);
  return { thick, surf, corneumBot, lucidumBot, granBot, base, dermPapBot: baseMid + 66, retBot: 596, hypoBot: 720 };
}

const ITEMS: DiagramItem[] = [
  { id: 'corneum', name: 'Stratum corneum', essential: true, what: 'Outermost layer: many rows of flattened, dead, anucleate keratin-filled cells (corneocytes) — the “horny layer.”', does: 'Main barrier against water loss, microbes and abrasion; cells shed continuously (desquamation).', mcat: 'Callus = thickened corneum (A22).' },
  { id: 'lucidum', name: 'Stratum lucidum', essential: true, what: 'Thin, clear layer of dead cells just below the corneum.', from: 'Present only in THICK skin (palms, soles).' },
  { id: 'granulosum', name: 'Stratum granulosum', essential: true, what: 'A few rows of flattening keratinocytes with dark keratohyalin granules.', does: 'Terminal differentiation: nuclei and organelles are destroyed (denucleation); lipids are released to seal the barrier.' },
  { id: 'spinosum', name: 'Stratum spinosum', essential: true, what: 'Several rows of polygonal keratinocytes linked by many desmosomes (spiny look in histology).', does: 'Resists mechanical stress; home of Langerhans cells.' },
  { id: 'basale', name: 'Stratum basale', essential: true, what: 'Deepest single row of cuboidal/columnar cells on the basement membrane.', does: 'Proliferative (stem) layer: divides to supply keratinocytes that migrate outward. Also contains melanocytes and Merkel cells.', mcat: 'Basal cell carcinoma arises from this lineage.' },
  { id: 'bm', name: 'Basement membrane / dermal papillae', what: 'Wavy boundary between epidermis and dermis; dermal papillae poke up into the epidermis.', does: 'Interlocking increases contact area and resists shearing; nutrients diffuse up from papillary capillaries (epidermis is avascular).' },
  { id: 'papillary', name: 'Papillary dermis', essential: true, what: 'Superficial, loose connective tissue including the dermal papillae.', does: 'Capillary loops, Meissner corpuscles.' },
  { id: 'reticular', name: 'Reticular dermis', essential: true, what: 'Deeper, dense irregular connective tissue (collagen, elastin).', does: 'Strength and elasticity; contains glands, follicles, larger vessels, Ruffini endings.' },
  { id: 'hypo', name: 'Hypodermis (subcutaneous fat)', what: 'Adipose and loose connective tissue beneath the dermis (not part of skin proper).', does: 'Insulation, energy storage; Pacinian corpuscles, deep gland coils.' },
  { id: 'hair', name: 'Hair follicle', what: 'Epidermal down-growth into the dermis producing a hair (thin skin only).' },
  { id: 'arrector', name: 'Arrector pili muscle', what: 'Small SMOOTH muscle from follicle to papillary dermis.', does: 'Contracts (sympathetic) → hair stands up, goosebumps.' },
  { id: 'sebaceous', name: 'Sebaceous gland', what: 'Oil gland emptying into the hair follicle.' },
  { id: 'sweat', name: 'Eccrine sweat gland', essential: true, what: 'Coiled secretory part in the deep dermis/hypodermis; duct spirals up to a surface pore.', does: 'Secretes watery sweat for evaporative cooling.' },
  { id: 'vessels', name: 'Dermal blood vessels', what: 'Superficial and deep plexuses with capillary loops into the papillae.', does: 'Nourish the avascular epidermis; adjust heat loss.' },
  { id: 'merkel', name: 'Merkel cell / disc', essential: true, what: 'Touch cell in the stratum basale contacting a disc-shaped nerve ending.', does: 'Sustained light pressure, edges, texture (slowly adapting).' },
  { id: 'meissner', name: 'Meissner corpuscle', essential: true, what: 'Encapsulated stack of flattened cells in dermal papillae.', does: 'Light touch / flutter (rapidly adapting).' },
  { id: 'ruffini', name: 'Ruffini ending', essential: true, what: 'Spindle-shaped capsule in the reticular dermis.', does: 'Skin stretch (slowly adapting).' },
  { id: 'pacinian', name: 'Pacinian corpuscle', essential: true, what: 'Large onion-like capsule of lamellae around a nerve ending, deep dermis/hypodermis.', does: 'Deep pressure and high-frequency vibration (rapidly adapting).' },
  { id: 'melanocyte', name: 'Melanocyte', essential: true, what: 'Pigment cell in the stratum basale with long dendrites between keratinocytes.', does: 'Makes melanin in melanosomes and transfers them to keratinocytes, which cap their nuclei against UV.', mcat: 'Melanocyte = normal cell; melanoma = its cancer.' },
  { id: 'langerhans', name: 'Langerhans cell', essential: true, what: 'Dendritic antigen-presenting immune cell, mainly in the stratum spinosum (A26).', does: 'Captures antigen and migrates to lymph nodes to activate T cells.' },
  { id: 'lymph', name: 'Lymphatic vessel', what: 'Drains tissue fluid; route for Langerhans cells to lymph nodes.' },
  { id: 'kc', name: 'Tracked keratinocyte', what: 'One keratinocyte followed from birth in the basale to shedding from the surface.' },
];

function Epidermis({ g }: { g: Geo }) {
  const els: ReactElement[] = [];
  // corneum: flat squames
  const rows = Math.max(3, Math.round((g.corneumBot - g.surf) / 7));
  for (let r = 0; r < rows; r++) {
    const y = g.surf + 3 + r * ((g.corneumBot - g.surf - 4) / rows);
    for (let x = -20 + (r % 2) * 26; x < W; x += 54) {
      els.push(<rect key={`c${r}-${x}`} x={x} y={y} width={50} height={5} rx={2.5} fill="#f1e2c4" stroke="#c9b48a" strokeWidth={0.6} />);
    }
  }
  // lucidum
  if (g.thick) els.push(<rect key="luc" x={0} y={g.corneumBot} width={W} height={g.lucidumBot - g.corneumBot} fill="#fbf6ea" opacity={0.9} />);
  // granulosum
  for (let r = 0; r < 2; r++) {
    const y = g.lucidumBot + 4 + r * 11;
    for (let x = -10 + r * 20; x < W; x += 40) {
      els.push(
        <g key={`g${r}-${x}`}>
          <ellipse cx={x + 18} cy={y + 5} rx={18} ry={5.5} fill="#e9c9a8" stroke="#b08a63" strokeWidth={0.6} />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={x + 8 + k * 9 + seeded(x + k) * 3} cy={y + 4 + seeded(x * 3 + k) * 3} r={1.4} fill="#5b3a2a" />
          ))}
        </g>,
      );
    }
  }
  return <g>{els}</g>;
}

function Spinosum({ g }: { g: Geo }) {
  const els: ReactElement[] = [];
  const top = g.granBot;
  for (let r = 0; r < 14; r++) {
    const y = top + 8 + r * 20;
    for (let x = (r % 2) * 13; x < W; x += 26) {
      if (y > g.base(x) - 30) continue;
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        return `${x + 12 * Math.cos(a)},${y + 10 * Math.sin(a)}`;
      }).join(' ');
      els.push(
        <g key={`s${r}-${x}`}>
          <polygon points={pts} fill="#f0cfb7" stroke="#b9876a" strokeWidth={0.7} />
          <circle cx={x} cy={y} r={3.2} fill="#8a5a8a" opacity={0.7} />
        </g>,
      );
    }
  }
  return <g>{els}</g>;
}

function Basale({ g, melano }: { g: Geo; melano: boolean }) {
  const els: ReactElement[] = [];
  for (let x = 6; x < W; x += 16) {
    const y = g.base(x);
    const isMel = melano && Math.round(x / 16) % 13 === 4;
    if (isMel) continue;
    els.push(
      <g key={`b${x}`}>
        <rect x={x - 7} y={y - 28} width={14} height={26} rx={4} fill="#e2b293" stroke="#a5725a" strokeWidth={0.6} transform={`rotate(${Math.cos((x / W) * Math.PI * 14 + 0.4) * 18} ${x} ${y - 14})`} />
        <ellipse cx={x} cy={y - 14} rx={4} ry={6} fill="#6a3f6a" opacity={0.75} />
      </g>,
    );
  }
  return <g>{els}</g>;
}

const KC_STEPS: TimelineStep[] = [
  { at: 0, label: 'Born in the stratum basale', caption: 'A basal stem/progenitor cell on the basement membrane divides (mitosis). One daughter stays; the other begins its journey outward.' },
  { at: 5, label: 'Stratum spinosum', caption: 'Pushed up by newer cells, it becomes a polygonal keratinocyte firmly linked to its neighbours by desmosomes (the “spines”) and makes keratin.' },
  { at: 11, label: 'Stratum granulosum', caption: 'Terminal differentiation: the cell flattens, fills with keratohyalin granules, and destroys its nucleus and organelles (denucleation). It is dying on purpose.' },
  { at: 18, label: 'Stratum lucidum (thick skin only)', caption: 'In palms and soles it passes through the clear stratum lucidum. In thin skin this layer is absent.' },
  { at: 21, label: 'Stratum corneum', caption: 'Now a flat, dead, keratin-packed corneocyte — a brick in the outer barrier.' },
  { at: 27, label: 'Shed', caption: 'Finally it flakes off the surface (desquamation). Whole journey ≈ about a month (approximate; varies by site and age).' },
];

export function Skin({ preset = 'epidermis' }: { preset?: SkinPreset }) {
  const [thick, setThick] = useState(preset === 'epidermis');
  const [callus, setCallus] = useState(false);
  const g = useMemo(() => geo(thick, callus), [thick, callus]);
  const kcTl = useTimeline({ duration: 31, steps: KC_STEPS });
  const loopTl = useTimeline({ duration: 1e6, loop: true, autoplay: true });
  const [focusCell, setFocusCell] = useState<'melanocyte' | 'langerhans'>('melanocyte');
  const showHair = !thick;
  const t = preset === 'keratinocyte' ? kcTl.time : loopTl.time;

  const basePath = useMemo(() => {
    let d = `M0 ${g.base(0)}`;
    for (let x = 6; x <= W; x += 6) d += ` L${x} ${g.base(x).toFixed(1)}`;
    return d;
  }, [g]);
  const epiClip = `${basePath} L${W} 0 L0 0Z`;
  const dermClip = `${basePath} L${W} ${g.hypoBot} L0 ${g.hypoBot}Z`;

  // ---- tracked keratinocyte ----
  let kc: ReactElement | null = null;
  if (preset === 'keratinocyte') {
    const x = 470;
    const yBase = g.base(x) - 14;
    const ySpin = lerp(yBase, g.granBot + 30, ease(progress(t, 5, 11)));
    const yGran = lerp(ySpin, g.lucidumBot + 10, ease(progress(t, 11, 18)));
    const yLuc = lerp(yGran, g.thick ? (g.corneumBot + g.lucidumBot) / 2 : g.corneumBot - 4, ease(progress(t, 18, 21)));
    const yCorn = lerp(yLuc, g.surf + 6, ease(progress(t, 21, 27)));
    const yShed = lerp(yCorn, g.surf - 40, ease(progress(t, 27, 31)));
    const y = yShed;
    const xs = x + lerp(0, 40, ease(progress(t, 27, 31)));
    const wdt = lerp(14, lerp(26, lerp(38, 52, progress(t, 18, 23)), progress(t, 11, 17)), progress(t, 4, 9));
    const hgt = lerp(26, lerp(20, lerp(10, 5, progress(t, 18, 23)), progress(t, 11, 17)), progress(t, 4, 9));
    const nuc = 1 - progress(t, 13, 17.5);
    const granules = progress(t, 11, 13) * (1 - progress(t, 21, 23));
    const split = progress(t, 0.8, 3.5);
    const rot = lerp(0, 25, ease(progress(t, 27, 31)));
    kc = (
      <Hot id="kc" label="Tracked keratinocyte">
        <g transform={`rotate(${rot} ${xs} ${y})`}>
          {t < 5 ? (
            <>
              <rect x={x - 7 - split * 9} y={yBase - 13} width={14} height={26} rx={4} fill="#ffcf6b" stroke="#b07a10" strokeWidth={2} />
              <rect x={x - 7 + split * 9} y={yBase - 13 - split * 18} width={14} height={26} rx={4} fill="#ffcf6b" stroke="#b07a10" strokeWidth={2} />
              <ellipse cx={x + split * 9} cy={yBase - split * 18} rx={4} ry={6} fill="#6a3f6a" />
              <ellipse cx={x - split * 9} cy={yBase} rx={4} ry={6} fill="#6a3f6a" />
            </>
          ) : (
            <>
              <rect x={xs - wdt / 2} y={y - hgt / 2} width={wdt} height={hgt} rx={Math.min(6, hgt / 2)} fill="#ffcf6b" stroke="#b07a10" strokeWidth={2.2} />
              {nuc > 0 ? <ellipse cx={xs} cy={y} rx={4 * nuc} ry={Math.min(6, hgt / 2.5) * nuc} fill="#6a3f6a" opacity={nuc} /> : null}
              {granules > 0 ? [0, 1, 2, 3].map((k) => <circle key={k} cx={xs - wdt / 2 + 6 + k * (wdt - 12) / 3} cy={y - 1 + (k % 2) * 2} r={1.8} fill="#4a2a1a" opacity={granules} />) : null}
              {t >= 5 && t < 11 ? [0, 1, 2, 3].map((k) => <line key={`d${k}`} x1={xs + (k < 2 ? -wdt / 2 : wdt / 2)} y1={y - 5 + (k % 2) * 10} x2={xs + (k < 2 ? -wdt / 2 - 6 : wdt / 2 + 6)} y2={y - 5 + (k % 2) * 10} stroke="#b07a10" strokeWidth={2} />) : null}
            </>
          )}
          <circle cx={t < 5 ? x : xs} cy={t < 5 ? yBase - 10 : y} r={30} fill="none" stroke="#ffb300" strokeWidth={2} strokeDasharray="4 4" />
        </g>
      </Hot>
    );
  }

  // ---- melanocytes & melanosome transfer; Langerhans ----
  const melXs = Array.from({ length: 4 }, (_, i) => 6 + (4 + i * 13) * 16).filter((x) => x < W - 20);
  const melanocytes = (
    <Hot id="melanocyte" label="Melanocytes">
      {melXs.map((x, i) => {
        const y = g.base(x) - 14;
        const dendrites = [
          [x - 26, y - 40],
          [x + 24, y - 38],
          [x + 4, y - 56],
        ];
        return (
          <g key={i}>
            {dendrites.map(([dx, dy], j) => (
              <path key={j} d={`M${x} ${y} Q${(x + dx!) / 2 + 6} ${(y + dy!) / 2} ${dx} ${dy}`} stroke="#6b4128" strokeWidth={2} fill="none" strokeLinecap="round" />
            ))}
            <ellipse cx={x} cy={y} rx={10} ry={13} fill="#5a3420" stroke="#2e1a0f" />
            {preset === 'cells' && focusCell === 'melanocyte'
              ? dendrites.map(([dx, dy], j) => {
                  const ph = frac(t / 2.5 + j / 3 + i * 0.2);
                  return <circle key={`m${j}`} cx={lerp(x, dx!, ph)} cy={lerp(y, dy!, ph)} r={2.6} fill="#2b170c" />;
                })
              : null}
            {preset === 'cells' && focusCell === 'melanocyte'
              ? dendrites.map(([dx, dy], j) => (
                  <path key={`cap${j}`} d={`M${dx! - 6} ${dy! - 3} q6 -6 12 0`} stroke="#2b170c" strokeWidth={3} fill="none" />
                ))
              : null}
          </g>
        );
      })}
    </Hot>
  );
  const lcPhase = preset === 'cells' && focusCell === 'langerhans' ? frac(t / 10) : 0;
  const lcX = 640;
  const lcY0 = g.granBot + 40;
  const lcY = lerp(lcY0, lcY0, 0) + (lcPhase > 0.45 ? lerp(0, g.dermPapBot + 40 - lcY0, ease(progress(lcPhase, 0.45, 0.9))) : 0);
  const langerhans = (
    <Hot id="langerhans" label="Langerhans cells">
      {[180, lcX, 860].map((x, i) => {
        const y = i === 1 ? lcY : g.granBot + 44 + (i % 2) * 18;
        return (
          <g key={i}>
            {[0, 1, 2, 3, 4].map((k) => {
              const a = (k / 5) * Math.PI * 2 + i;
              return <path key={k} d={`M${x} ${y} q${Math.cos(a) * 14} ${Math.sin(a) * 6} ${Math.cos(a) * 28} ${Math.sin(a) * 18}`} stroke="#6b3fa0" strokeWidth={2.4} fill="none" strokeLinecap="round" />;
            })}
            <circle cx={x} cy={y} r={8} fill="#8a5ac4" stroke="#4b2a78" />
          </g>
        );
      })}
      {preset === 'cells' && focusCell === 'langerhans' ? (
        <g>
          {lcPhase < 0.45 ? <polygon points={`${lerp(lcX + 40, lcX + 6, progress(lcPhase, 0.05, 0.4))},${lerp(g.surf - 10, lcY0 - 4, progress(lcPhase, 0.05, 0.4))} l8 0 l-4 -8z`} fill={C.glucose} /> : <polygon points={`${lcX + 4},${lcY - 4} l8 0 l-4 -8z`} fill={C.glucose} />}
        </g>
      ) : null}
    </Hot>
  );

  // Hair follicle
  const fx = 690;
  const hair = showHair ? (
    <g>
      <Hot id="hair" label="Hair follicle">
        <path d={`M${fx - 18} ${g.surf} L${fx + 36} ${500} Q${fx + 50} ${530} ${fx + 76} ${500} L${fx + 26} ${g.surf}Z`} fill="#e7c2a4" stroke="#9a6a4a" strokeWidth={2} />
        <path d={`M${fx + 4} ${g.surf - 40} L${fx + 56} ${508}`} stroke="#3a2618" strokeWidth={6} strokeLinecap="round" />
        <ellipse cx={fx + 56} cy={516} rx={20} ry={14} fill="#c98a6a" stroke="#8a4a2a" />
      </Hot>
      <Hot id="sebaceous" label="Sebaceous gland">
        <path d={`M${fx - 10} ${g.dermPapBot + 30} q-40 10 -36 40 q4 30 34 20 q20 -10 14 -40z`} fill="#f2dc8a" stroke="#b39a3a" strokeWidth={1.5} />
      </Hot>
      <Hot id="arrector" label="Arrector pili">
        <path d={`M${fx + 38} ${g.dermPapBot + 120} Q${fx + 80} ${g.dermPapBot + 60} ${fx + 120} ${g.base(fx + 120) + 18}`} stroke={C.smooth} strokeWidth={9} fill="none" strokeLinecap="round" />
      </Hot>
    </g>
  ) : null;

  // Sweat gland
  const sx = 300;
  const ductPts: [number, number][] = [];
  for (let y = g.retBot - 30; y >= g.surf; y -= 6) {
    const inEpi = y < g.base(sx);
    ductPts.push([sx + (inEpi ? Math.sin(y / 6) * 8 : Math.sin(y / 40) * 4), y]);
  }
  const duct = spline(ductPts);
  const sweat = (
    <Hot id="sweat" label="Eccrine sweat gland">
      <path d={duct.d} stroke="#9ad0e8" strokeWidth={8} fill="none" />
      <path d={duct.d} stroke="#e6f6fd" strokeWidth={3} fill="none" />
      {Array.from({ length: 7 }, (_, i) => (
        <ellipse key={i} cx={sx - 30 + (i % 4) * 20} cy={g.retBot - 24 + Math.floor(i / 4) * 18} rx={14} ry={9} fill="#9ad0e8" stroke="#3f88aa" strokeWidth={1.5} />
      ))}
    </Hot>
  );

  // vessels
  const capLoops = Array.from({ length: 14 }, (_, i) => {
    const x = ((i + 0.5) / 14) * W;
    // dermal papillae tips where base(x) is smallest: approximate using the sine phase
    return x;
  });
  const vessels = (
    <Hot id="vessels" label="Dermal blood vessels">
      <path d={`M0 ${g.dermPapBot + 6} H${W}`} stroke={C.artery} strokeWidth={4} opacity={0.75} />
      <path d={`M0 ${g.dermPapBot + 14} H${W}`} stroke={C.vein} strokeWidth={4} opacity={0.65} />
      <path d={`M0 ${g.retBot - 10} H${W}`} stroke={C.artery} strokeWidth={6} opacity={0.75} />
      <path d={`M0 ${g.retBot + 2} H${W}`} stroke={C.vein} strokeWidth={6} opacity={0.65} />
      {capLoops.map((x, i) => (
        <path key={i} d={`M${x - 4} ${g.dermPapBot + 6} Q${x - 6} ${g.base(x) + 8} ${x} ${g.base(x) + 10} Q${x + 6} ${g.base(x) + 8} ${x + 4} ${g.dermPapBot + 14}`} stroke={C.capillary} strokeWidth={2} fill="none" opacity={0.8} />
      ))}
    </Hot>
  );

  // receptors
  const mx = 120;
  const receptors = (
    <>
      <Hot id="merkel" label="Merkel cell">
        <ellipse cx={mx} cy={g.base(mx) - 12} rx={9} ry={7} fill="#7fd1b9" stroke="#2f7a64" strokeWidth={2} />
        <path d={`M${mx - 10} ${g.base(mx) - 3} q10 6 20 0`} stroke={C.nerve} strokeWidth={4} fill="none" />
        <path d={`M${mx} ${g.base(mx)} L${mx + 10} ${g.dermPapBot + 60}`} stroke={C.nerve} strokeWidth={2.5} />
      </Hot>
      {(() => {
        // place Meissner in a dermal papilla (local minimum of base)
        let bx = 430;
        let best = Infinity;
        for (let x = 380; x < 520; x += 2) {
          if (g.base(x) < best) {
            best = g.base(x);
            bx = x;
          }
        }
        return (
          <Hot id="meissner" label="Meissner corpuscle">
            <ellipse cx={bx} cy={best + 22} rx={9} ry={17} fill="#f6e3a6" stroke="#a88a2a" strokeWidth={2} />
            {[0, 1, 2, 3].map((k) => (
              <line key={k} x1={bx - 7} x2={bx + 7} y1={best + 12 + k * 7} y2={best + 12 + k * 7} stroke="#a88a2a" />
            ))}
            <path d={`M${bx} ${best + 39} L${bx + 6} ${g.dermPapBot + 70}`} stroke={C.nerve} strokeWidth={2.5} />
          </Hot>
        );
      })()}
      <Hot id="ruffini" label="Ruffini ending">
        <path d="M500 470 Q540 450 580 470 Q540 490 500 470Z" fill="#f3dfb0" stroke="#a88a2a" strokeWidth={2} />
        <path d="M508 470 l12 -6 m0 0 l14 8 m0 0 l14 -8 m0 0 l14 6" stroke={C.nerve} strokeWidth={2} fill="none" />
        <path d="M540 482 L548 570" stroke={C.nerve} strokeWidth={2.5} />
      </Hot>
      <Hot id="pacinian" label="Pacinian corpuscle">
        {[34, 28, 22, 16, 10].map((r, k) => (
          <ellipse key={k} cx={560} cy={650} rx={r * 1.5} ry={r} fill={k === 0 ? '#f5e8c8' : 'none'} stroke="#a88a2a" strokeWidth={1.4} />
        ))}
        <ellipse cx={560} cy={650} rx={6} ry={4} fill={C.nerve} />
        <path d="M560 654 L572 720" stroke={C.nerve} strokeWidth={3} />
      </Hot>
    </>
  );

  // lymphatic (cells preset)
  const lymph =
    preset === 'cells' ? (
      <Hot id="lymph" label="Lymphatic vessel">
        <path d={`M600 ${g.dermPapBot + 70} Q700 ${g.dermPapBot + 90} 900 ${g.dermPapBot + 80}`} stroke="#9fd8a8" strokeWidth={12} fill="none" opacity={0.8} />
      </Hot>
    ) : null;

  const labelX = 20;
  const labels = (
    <>
      <Lbl id="corneum" x={labelX} y={(g.surf + g.corneumBot) / 2 + 4} text="Stratum corneum" anchor="start" size={12} />
      {g.thick ? <Lbl id="lucidum" x={W - 16} y={(g.corneumBot + g.lucidumBot) / 2 + 4} text="Stratum lucidum" anchor="end" size={12} /> : null}
      <Lbl id="granulosum" x={labelX} y={g.lucidumBot + 18} text="Stratum granulosum" anchor="start" size={12} />
      <Lbl id="spinosum" x={labelX} y={(g.granBot + g.base(labelX + 60)) / 2} text="Stratum spinosum" anchor="start" size={12} />
      <Lbl id="basale" x={labelX} y={g.base(labelX + 60) - 10} text="Stratum basale" anchor="start" size={12} />
      <Lbl id="papillary" x={labelX} y={g.dermPapBot - 10} text="Papillary dermis" anchor="start" size={12} />
      <Lbl id="reticular" x={labelX} y={(g.dermPapBot + g.retBot) / 2} text="Reticular dermis" anchor="start" size={12} />
      <Lbl id="hypo" x={labelX} y={680} text="Hypodermis" anchor="start" size={12} />
      <Lbl id="sweat" x={sx + 40} y={g.retBot - 30} text="Sweat gland" anchor="start" size={12} />
      {showHair ? <Lbl id="hair" x={fx + 90} y={300} text="Hair follicle" anchor="start" size={12} /> : null}
      {showHair ? <Lbl id="arrector" x={fx + 130} y={g.dermPapBot + 50} text="Arrector pili" anchor="start" size={12} /> : null}
      {showHair ? <Lbl id="sebaceous" x={fx - 60} y={g.dermPapBot + 100} text="Sebaceous" anchor="end" size={12} /> : null}
      <Lbl id="merkel" x={mx + 10} y={g.dermPapBot + 80} text="Merkel" anchor="start" size={12} />
      <Lbl id="meissner" x={470} y={g.dermPapBot + 90} text="Meissner" anchor="start" size={12} />
      <Lbl id="ruffini" x={590} y={460} text="Ruffini" anchor="start" size={12} />
      <Lbl id="pacinian" x={612} y={660} text="Pacinian" anchor="start" size={12} />
      <Lbl id="melanocyte" x={melXs[1]! + 16} y={g.base(melXs[1]!) + 30} text="Melanocyte" anchor="start" size={12} />
      <Lbl id="langerhans" x={196} y={g.granBot + 30} text="Langerhans cell" anchor="start" size={12} />
      <Lbl id="vessels" x={820} y={g.dermPapBot + 34} text="Vessels" anchor="middle" size={12} />
      {preset === 'cells' ? <Lbl id="lymph" x={860} y={g.dermPapBot + 110} text="Lymphatic" anchor="end" size={12} /> : null}
    </>
  );

  const essentialsFor: Record<SkinPreset, string> = {
    epidermis: 'Epidermal strata, thick vs thin skin',
    keratinocyte: 'Track one keratinocyte from basale to surface',
    cells: 'Melanocytes and Langerhans cells',
    dermis: 'Dermis, appendages and mechanoreceptors',
  };

  return (
    <DiagramShell
      title={`Skin cross-section — ${essentialsFor[preset]}`}
      viewing="Vertical section through skin, surface at the top. Epidermis drawn much thicker than real proportion so its five strata are visible (real epidermis ≈ 0.1 mm in thin skin vs dermis ≈ 1–4 mm). Cells and receptors are schematic and enlarged."
      items={ITEMS}
      timeline={preset === 'keratinocyte' ? kcTl : undefined}
      viewBoxWidth={W}
      defaultLabels="essentials"
      controls={
        <>
          <Segmented small label="Skin type" value={thick ? 'thick' : 'thin'} onChange={(v) => setThick(v === 'thick')} options={[{ value: 'thin', label: 'Thin skin (hairy)' }, { value: 'thick', label: 'Thick skin (palm/sole)' }]} />
          {preset === 'epidermis' ? <Toggle label="Callus (repeated friction)" checked={callus} onChange={setCallus} hint="Hyperkeratosis: thicker stratum corneum (A22)" /> : null}
          {preset === 'cells' ? (
            <Segmented small label="Focus cell" value={focusCell} onChange={setFocusCell} options={[{ value: 'melanocyte', label: 'Melanocytes: pigment transfer' }, { value: 'langerhans', label: 'Langerhans: catch & carry antigen' }]} />
          ) : null}
        </>
      }
      caption={
        preset === 'epidermis'
          ? thick
            ? callus
              ? 'Callus: the stratum CORNEUM thickens (hyperkeratosis) where skin is repeatedly rubbed — not extra lucidum.'
              : 'Thick skin (palms, soles): hairless, thick corneum, and an extra stratum lucidum just beneath it. Outer → inner: corneum, lucidum, granulosum, spinosum, basale.'
            : 'Thin skin (most of the body): hair follicles present, no stratum lucidum. Outer → inner: corneum, granulosum, spinosum, basale.'
          : preset === 'cells'
            ? focusCell === 'melanocyte'
              ? 'Melanocytes sit in the stratum basale, make melanin in melanosomes, and pass them along dendrites to keratinocytes, which cap their nuclei to shield DNA from UV.'
              : 'A Langerhans cell (dendritic antigen-presenting cell) in the stratum spinosum captures an antigen (green) that breached the surface, then migrates down into a dermal lymphatic toward a lymph node.'
            : preset === 'dermis'
              ? 'Dermis: superficial papillary layer (papillae, capillary loops, Meissner) over the dense reticular layer (glands, follicles, Ruffini). Pacinian corpuscles lie deep, at the dermis/hypodermis border. The epidermis has no blood vessels.'
              : undefined
      }
    >
      <svg viewBox={`0 0 ${W} 720`} className="svg" role="img" aria-label="Cross-section of skin: epidermal strata, dermis, hypodermis, appendages and receptors">
        <defs>
          <clipPath id="sk-epi">
            <path d={epiClip} />
          </clipPath>
          <clipPath id="sk-derm">
            <path d={dermClip} />
          </clipPath>
          <pattern id="sk-coll" width="40" height="18" patternUnits="userSpaceOnUse">
            <path d="M0 9 q10 -8 20 0 t20 0" stroke="#e2b9a5" strokeWidth="2" fill="none" />
          </pattern>
        </defs>
        <rect x={0} y={0} width={W} height={g.surf} fill="#eaf4fb" />
        {/* dermis + hypodermis */}
        <g clipPath="url(#sk-derm)">
          <Hot id="papillary" label="Papillary dermis">
            <rect x={0} y={0} width={W} height={g.dermPapBot} fill="#f6d9cf" />
          </Hot>
          <Hot id="reticular" label="Reticular dermis">
            <rect x={0} y={g.dermPapBot} width={W} height={g.retBot - g.dermPapBot} fill="#efc7b8" />
            <rect x={0} y={g.dermPapBot} width={W} height={g.retBot - g.dermPapBot} fill="url(#sk-coll)" opacity={0.7} />
          </Hot>
          <Hot id="hypo" label="Hypodermis">
            <rect x={0} y={g.retBot} width={W} height={g.hypoBot - g.retBot} fill="#f7e7b5" />
            {Array.from({ length: 45 }, (_, i) => (
              <circle key={i} cx={(i % 15) * 62 + ((Math.floor(i / 15) % 2) * 31)} cy={g.retBot + 20 + Math.floor(i / 15) * 40} r={19} fill="#fbefc8" stroke="#e0c77e" />
            ))}
          </Hot>
        </g>
        {vessels}
        {lymph}
        {sweat}
        {hair}
        {receptors}
        {/* epidermis */}
        <g clipPath="url(#sk-epi)">
          <rect x={0} y={g.surf} width={W} height={600} fill="#f3d6c2" />
          <Hot id="spinosum" label="Stratum spinosum">
            <Spinosum g={g} />
          </Hot>
          <Hot id="basale" label="Stratum basale">
            <Basale g={g} melano />
          </Hot>
          <Hot id="granulosum" label="Stratum granulosum">
            <g>
              <Epidermis g={{ ...g }} />
            </g>
          </Hot>
        </g>
        <Hot id="corneum" label="Stratum corneum">
          <rect x={0} y={g.surf} width={W} height={g.corneumBot - g.surf} fill="transparent" />
        </Hot>
        {g.thick ? (
          <Hot id="lucidum" label="Stratum lucidum">
            <rect x={0} y={g.corneumBot} width={W} height={g.lucidumBot - g.corneumBot} fill="transparent" stroke="#d8cdb0" strokeDasharray="3 3" />
          </Hot>
        ) : null}
        <Hot id="bm" label="Basement membrane">
          <path d={basePath} stroke="#8a5a4a" strokeWidth={2.5} fill="none" />
        </Hot>
        {melanocytes}
        {langerhans}
        {kc}
        {labels}
      </svg>
    </DiagramShell>
  );
}
