import { useState } from 'react';
import { PeriodicTable, classStyler, ElementPanel, CLASS_FILL, CELL, PAD_L, PAD_T, tileX, type Styler } from '../components/PeriodicTable';
import { elZ, mainGroupValence, FAMILY_LABEL } from '../model/elements';
import type { ElementRecord } from '../model/types';
import { AnimatedScene, LegendDot, stageProgress, atOrAfter } from './kit';
import { useSettings } from '../lib/settings';
import { ease } from '../model/timeline';

const gx = (c: number) => PAD_L + c * CELL;
const gy = (r: number) => PAD_T + r * CELL;
/** Classic metal / nonmetal staircase: left of B, then down and right to At. */
export const STAIR = `M${gx(12)},${gy(1)} V${gy(2)} H${gx(13)} V${gy(3)} H${gx(14)} V${gy(4)} H${gx(15)} V${gy(5)} H${gx(16)} V${gy(6)} H${gx(17)}`;

function ClassLegend() {
  return (
    <div className="legend">
      <LegendDot color={CLASS_FILL.metal} square>Metal</LegendDot>
      <LegendDot color={CLASS_FILL.metalloid} square>Metalloid</LegendDot>
      <LegendDot color={CLASS_FILL.nonmetal} square>Nonmetal</LegendDot>
      <span>Striped: boundary case (Po, At) · Faded: properties mostly predicted (Z ≥ 104)</span>
    </div>
  );
}

export function TableScene({ preset = 'full' }: { preset?: string }) {
  if (preset === 'periods-groups') return <PeriodsGroups />;
  if (preset === 'valence') return <ValenceTable />;
  return <ClassTable withStair={preset === 'classes'} />;
}

function ClassTable({ withStair }: { withStair: boolean }) {
  const [sel, setSel] = useState(withStair ? 11 : 6);
  const e = elZ(sel);
  const { s } = useSettings();
  const showLbl = s.labels !== 'hide';
  return (
    <div className="scene">
      <ClassLegend />
      <PeriodicTable styler={classStyler} selected={sel} onSelect={(x) => setSel(x.z)} label="Periodic table colored by metal, metalloid and nonmetal"
        overlay={withStair ? (
          <g aria-hidden="true">
            <path d={STAIR} fill="none" stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" />
            {showLbl ? (
              <>
                <rect x={gx(2) + 6} y={gy(0) + 6} width={CELL * 10 - 12} height={CELL * 3 - 12} rx={8} fill="var(--bg)" stroke="var(--line)" />
                <text x={gx(2) + 18} y={gy(0) + 28} fontSize={13} fontWeight={700} className="svg-txt">Metals: left and center, plus both f-block rows</text>
                <text x={gx(2) + 18} y={gy(0) + 48} fontSize={13} fontWeight={700} className="svg-txt" style={{ fill: 'var(--nonmetal)' }}>Nonmetals: upper right, plus hydrogen</text>
                <text x={gx(2) + 18} y={gy(0) + 68} fontSize={13} fontWeight={700} className="svg-txt" style={{ fill: 'var(--metalloid)' }}>Metalloids: along the staircase</text>
                <text x={gx(2) + 18} y={gy(0) + 88} fontSize={11} className="svg-txt2">H sits in group 1 but is a nonmetal.</text>
              </>
            ) : null}
          </g>
        ) : undefined} />
      {e ? <ElementPanel e={e} /> : null}
      <p className="scene-note">Use the arrow keys to move between tiles. Ordered by atomic number (number of protons), left to right, top to bottom.</p>
    </div>
  );
}

const PG_ROWS = [
  ['row', 'A period is a row', 6, 'Period 2 lights up left to right: Li, Be, B, C, N, O, F, Ne. A period is read across.', 'A period is a row. Read it left to right like a line of text.'],
  ['col', 'A group is a column', 6, 'Group 17 lights up top to bottom: F, Cl, Br, I, At, Ts. A group (family) is read down.', 'A group is a column. Read it top to bottom.'],
  ['shell', 'Period = outer shell', 7, 'For main-group elements the period number is the outer shell: period 3 elements put their valence electrons in shell n = 3.', 'The row number tells you which layer the outside electrons live in.'],
] as const;

function PeriodsGroups() {
  const [pick, setPick] = useState<{ period: number | null; group: number | null }>({ period: null, group: null });
  return (
    <AnimatedScene rows={PG_ROWS} legend={<><LegendDot color="var(--accent)" square>Highlighted</LegendDot><span>Click a period or group number to highlight it yourself.</span></>}
      controls={
        <div className="ctrl-row">
          <label htmlFor="pg-p">Period</label>
          <select id="pg-p" className="sel" value={pick.period ?? ''} onChange={(e) => setPick({ period: e.target.value ? Number(e.target.value) : null, group: null })}>
            <option value="">—</option>{[1, 2, 3, 4, 5, 6, 7].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <label htmlFor="pg-g">Group</label>
          <select id="pg-g" className="sel" value={pick.group ?? ''} onChange={(e) => setPick({ group: e.target.value ? Number(e.target.value) : null, period: null })}>
            <option value="">—</option>{Array.from({ length: 18 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
          {pick.period || pick.group ? <button className="btn ghost" onClick={() => setPick({ period: null, group: null })}>Back to the animation</button> : null}
        </div>
      }>
      {(tl) => {
        const p1 = stageProgress(tl, 'row'), p2 = stageProgress(tl, 'col');
        const inShell = atOrAfter(tl, 'shell');
        const rowLit = (e: ElementRecord) => e.period === 2 && e.y === 2 && e.x <= 1 + Math.floor(ease(p1) * 18.99) && tl.stage === 0;
        const colLit = (e: ElementRecord) => e.group === 17 && e.y <= 7 && e.y <= 1 + Math.floor(ease(p2) * 7.99) && tl.stage === 1;
        const shellLit = (e: ElementRecord) => inShell && e.period === 3 && e.y === 3;
        const lit = (e: ElementRecord) => (pick.period ? e.period === pick.period && e.y <= 7 : pick.group ? e.group === pick.group && e.y <= 7 : rowLit(e) || colLit(e) || shellLit(e));
        const styler: Styler = (e) => (lit(e) ? { fill: 'var(--accent)', ink: 'var(--accent-ink)' } : { fill: 'var(--panel2)', ink: 'var(--ink2)' });
        const label = pick.period ? `Period ${pick.period}: valence shell n = ${pick.period}` : pick.group ? `Group ${pick.group}` : tl.stage === 0 ? 'Period 2 →' : tl.stage === 1 ? 'Group 17 ↓' : 'Period 3 → valence shell n = 3';
        return (
          <PeriodicTable styler={styler} label="Periodic table with one period or group highlighted" highlight={lit}
            overlay={
              <g aria-hidden="true">
                <rect x={gx(2) + 6} y={gy(0) + 6} width={CELL * 10 - 12} height={CELL * 2 - 12} rx={8} fill="var(--bg)" stroke="var(--line)" />
                <text x={gx(2) + 18} y={gy(0) + 32} fontSize={15} fontWeight={700} className="svg-txt">{label}</text>
                <text x={gx(2) + 18} y={gy(0) + 52} fontSize={11} className="svg-txt2">Periods are numbered at the left, groups along the top.</text>
              </g>
            } />
        );
      }}
    </AnimatedScene>
  );
}

const FAMILY_HEADS: Array<{ x: number; v: string }> = [
  { x: 1, v: '1' }, { x: 2, v: '2' }, { x: 13, v: '3' }, { x: 14, v: '4' },
  { x: 15, v: '5' }, { x: 16, v: '6' }, { x: 17, v: '7' }, { x: 18, v: '8' },
];

function ValenceTable() {
  const [sel, setSel] = useState(8);
  const e = elZ(sel);
  const v = e ? mainGroupValence(e) : null;
  const isMain = (x: ElementRecord) => mainGroupValence(x) != null;
  const styler: Styler = (x) => (isMain(x) ? classStyler(x) : { fill: 'var(--panel2)', ink: 'var(--ink3)' });
  return (
    <div className="scene">
      <ClassLegend />
      <PeriodicTable styler={styler} selected={sel} onSelect={(x) => setSel(x.z)} extraTop={34} showHeaders={false}
        label="Periodic table with valence-electron counts above each main-group column"
        overlay={
          <g aria-hidden="true">
            {FAMILY_HEADS.map((f) => (
              <text key={f.x} x={tileX(f) + CELL / 2} y={-12} textAnchor="middle" fontSize={17} fontWeight={800} className="svg-disp">{f.v}</text>
            ))}
            <text x={(tileX({ x: 3 }) + tileX({ x: 12 }) + CELL) / 2} y={-12} textAnchor="middle" fontSize={13} className="svg-txt2">groups 3–12: count differently</text>
          </g>
        } />
      <p className="caption">
        Bold numbers = valence electrons for the main-group column below. Family names: group 1 alkali metals · 2 alkaline earth metals · 16 chalcogens · 17 halogens · 18 noble gases (8, except helium with 2). Groups 3–12 are the transition metals (d-block), where the simple count does not apply.
      </p>
      {e ? (
        <div className="readout" aria-live="polite">
          <b>{e.symbol}</b>: {v != null ? `${v} valence electron${v === 1 ? '' : 's'} (group ${e.group}${e.group >= 13 ? `: ${e.group} − 10 = ${e.group - 10}` : ''}${e.symbol === 'He' ? '; helium has only 1s²' : ''})` : 'a transition or inner-transition metal; the simple group count does not apply'} · {FAMILY_LABEL[e.family]}
        </div>
      ) : null}
      {e ? <ElementPanel e={e} /> : null}
    </div>
  );
}
