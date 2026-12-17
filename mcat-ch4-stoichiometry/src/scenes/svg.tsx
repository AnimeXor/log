import { Fragment, type ReactNode, type SVGProps } from 'react';
import { formulaSegments } from '../science/formula';
import { elementColor, elementInk } from '../science/elements';

/** Formula text inside SVG with real subscripts/superscripts (uses dy shifts, which Safari supports). */
export function SvgFormula({ f, size }: { f: string; size: number }) {
  const segs = formulaSegments(f);
  const out: ReactNode[] = [];
  let shift = 0;
  segs.forEach((s, i) => {
    const target = s.kind === 'sub' ? size * 0.3 : s.kind === 'sup' ? -size * 0.42 : 0;
    const dy = target - shift;
    shift = target;
    out.push(
      <tspan key={i} dy={dy || undefined} fontSize={s.kind === 'base' ? undefined : size * 0.68}>
        {s.text}
      </tspan>,
    );
  });
  // reset the baseline with a zero-width character: some engines ignore dy on an empty tspan
  if (shift !== 0) out.push(<tspan key="r" dy={-shift}>{'\u200B'}</tspan>);
  return <>{out}</>;
}

type TextProps = Omit<SVGProps<SVGTextElement>, 'children'> & {
  x: number;
  y: number;
  size?: number;
  weight?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
};

/** Text that may contain {formula} tokens, e.g. "1 mol {C6H12O6}" */
export function T({ x, y, size = 16, weight = 500, color = 'var(--ink)', anchor = 'middle', children, ...rest }: TextProps & { children: string | number }) {
  const str = String(children);
  const parts = str.split(/(\{[^}]+\}|N_A)/g).filter(Boolean);
  return (
    <text x={x} y={y} fontSize={size} fontWeight={weight} fill={color} textAnchor={anchor} dominantBaseline="middle" {...rest}>
      {parts.map((p, i) =>
        p === 'N_A' ? (
          // Avogadro's constant: N with a subscript capital A
          <Fragment key={i}>
            <tspan>N</tspan>
            <tspan dy={size * 0.3} fontSize={size * 0.68}>
              A
            </tspan>
            <tspan dy={-size * 0.3}>{'\u200B'}</tspan>
          </Fragment>
        ) : p.startsWith('{') ? (
          <SvgFormula key={i} f={p.slice(1, -1)} size={size} />
        ) : (
          <tspan key={i}>{p}</tspan>
        ),
      )}
    </text>
  );
}

export interface AtomProps {
  el: string;
  x: number;
  y: number;
  r?: number;
  label?: boolean;
  charge?: string;
  opacity?: number;
  highlight?: boolean;
  dim?: boolean;
  id?: string;
  stroke?: string;
}

/** A space-filling-style atom: CPK-coloured disc with its symbol. */
export function Atom({ el, x, y, r = 16, label = true, charge, opacity = 1, highlight, dim, stroke }: AtomProps) {
  const fill = elementColor(el);
  const ink = elementInk(el);
  const fs = el.length > 1 ? r * 0.82 : r * 0.95;
  return (
    <g opacity={dim ? opacity * 0.28 : opacity}>
      {highlight ? <circle cx={x} cy={y} r={r + 6} fill="none" stroke="var(--accent)" strokeWidth={3} /> : null}
      <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke ?? 'var(--atom-stroke)'} strokeWidth={1.2} />
      <circle cx={x - r * 0.32} cy={y - r * 0.34} r={r * 0.32} fill="#ffffff" opacity={0.22} />
      {label ? (
        <text x={x} y={y + 0.5} fontSize={fs} fontWeight={700} fill={ink} textAnchor="middle" dominantBaseline="central">
          {el}
        </text>
      ) : null}
      {charge ? (
        <text x={x + r * 0.95} y={y - r * 0.8} fontSize={Math.max(11, r * 0.72)} fontWeight={800} fill="var(--ink)" textAnchor="middle" dominantBaseline="central">
          {charge}
        </text>
      ) : null}
    </g>
  );
}

/** Bond line(s) between two points, trimmed by the atom radii. */
export function Bond({ a, b, order = 1, ra = 0, rb = 0, color = 'var(--ink2)', width = 3, opacity = 1, gap = 5 }: { a: { x: number; y: number }; b: { x: number; y: number }; order?: number; ra?: number; rb?: number; color?: string; width?: number; opacity?: number; gap?: number }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const x1 = a.x + ux * ra;
  const y1 = a.y + uy * ra;
  const x2 = b.x - ux * rb;
  const y2 = b.y - uy * rb;
  const nx = -uy;
  const ny = ux;
  const offs = order === 1 ? [0] : order === 2 ? [-gap / 2, gap / 2] : [-gap, 0, gap];
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round">
      {offs.map((o, i) => (
        <line key={i} x1={x1 + nx * o} y1={y1 + ny * o} x2={x2 + nx * o} y2={y2 + ny * o} />
      ))}
    </g>
  );
}

function head(x: number, y: number, ang: number, size: number) {
  const a1 = ang + Math.PI * 0.85;
  const a2 = ang - Math.PI * 0.85;
  return `${x},${y} ${x + Math.cos(a1) * size},${y + Math.sin(a1) * size} ${x + Math.cos(a2) * size},${y + Math.sin(a2) * size}`;
}

export function Arrow({ x1, y1, x2, y2, color = 'var(--ink2)', width = 2.5, size = 10, opacity = 1, dash }: { x1: number; y1: number; x2: number; y2: number; color?: string; width?: number; size?: number; opacity?: number; dash?: string }) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const ex = x2 - Math.cos(ang) * size * 0.6;
  const ey = y2 - Math.sin(ang) * size * 0.6;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <polygon points={head(x2, y2, ang, size)} fill={color} />
    </g>
  );
}

/** Curved (electron-pushing style) arrow along a quadratic Bézier; `progress` draws it partially (0..1). */
export function CurvedArrow({ from, to, bend = 40, color = 'var(--accent)', width = 2.5, size = 10, progress = 1, opacity = 1, half = false }: { from: { x: number; y: number }; to: { x: number; y: number }; bend?: number; color?: string; width?: number; size?: number; progress?: number; opacity?: number; half?: boolean }) {
  if (progress <= 0) return null;
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * bend;
  const cy = my + (dx / len) * bend;
  const N = 24;
  const pts: string[] = [];
  const tEnd = Math.min(1, progress);
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * tEnd;
    const u = 1 - t;
    pts.push(`${u * u * from.x + 2 * u * t * cx + t * t * to.x},${u * u * from.y + 2 * u * t * cy + t * t * to.y}`);
  }
  const t = tEnd;
  const u = 1 - t;
  const ex = u * u * from.x + 2 * u * t * cx + t * t * to.x;
  const ey = u * u * from.y + 2 * u * t * cy + t * t * to.y;
  const tx = 2 * u * (cx - from.x) + 2 * t * (to.x - cx);
  const ty = 2 * u * (cy - from.y) + 2 * t * (to.y - cy);
  const ang = Math.atan2(ty, tx);
  const a1 = ang + Math.PI * 0.85;
  return (
    <g opacity={opacity}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
      {half ? (
        <polygon points={`${ex},${ey} ${ex + Math.cos(a1) * size},${ey + Math.sin(a1) * size} ${ex - Math.cos(ang) * size * 0.4},${ey - Math.sin(ang) * size * 0.4}`} fill={color} />
      ) : (
        <polygon points={head(ex, ey, ang, size)} fill={color} />
      )}
    </g>
  );
}

/** Rounded label pill */
export function Pill({ x, y, text, color = 'var(--brand)', ink = '#fff', size = 14, padX = 10, opacity = 1 }: { x: number; y: number; text: string; color?: string; ink?: string; size?: number; padX?: number; opacity?: number }) {
  const w = estimateWidth(text, size) + padX * 2;
  const h = size * 1.9;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} />
      <T x={x} y={y + 1} size={size} weight={700} color={ink}>
        {text}
      </T>
    </g>
  );
}

/** Rough text width estimate for layout (Inter ≈ 0.56em average). Formula braces are ignored. */
export function estimateWidth(text: string, size: number): number {
  const clean = text.replace(/[{}]/g, '').replace(/\^[0-9]*[+-]/g, '+');
  return clean.length * size * 0.56;
}

/** Electron dot */
export function Electron({ x, y, r = 5, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="var(--q-volume)" stroke="#fff" strokeWidth={1} />
    </g>
  );
}

/** A lone pair drawn as two dots at angle `deg` (SVG degrees) around (x,y) at distance d. */
export function LonePair({ x, y, deg, d = 22, color = 'var(--ink)', r = 2.6 }: { x: number; y: number; deg: number; d?: number; color?: string; r?: number }) {
  const a = (deg * Math.PI) / 180;
  const cx = x + Math.cos(a) * d;
  const cy = y + Math.sin(a) * d;
  const px = -Math.sin(a) * 5;
  const py = Math.cos(a) * 5;
  return (
    <g fill={color}>
      <circle cx={cx + px} cy={cy + py} r={r} />
      <circle cx={cx - px} cy={cy - py} r={r} />
    </g>
  );
}
