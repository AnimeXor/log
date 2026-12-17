import { AVOGADRO_4SF } from './elements';

export type Quantity = 'particles' | 'moles' | 'grams';

export interface ConversionStep {
  from: Quantity;
  to: Quantity;
  op: 'multiply' | 'divide';
  by: 'NA' | 'M';
  factorLabel: string;
}

/** The path between quantities on the particles ⇄ moles ⇄ grams map. Moles are always the hub. */
export function conversionPath(from: Quantity, to: Quantity): ConversionStep[] {
  if (from === to) return [];
  const steps: ConversionStep[] = [];
  let cur: Quantity = from;
  while (cur !== to) {
    if (cur === 'particles') {
      steps.push({ from: 'particles', to: 'moles', op: 'divide', by: 'NA', factorLabel: '÷ 6.022 × 10²³' });
      cur = 'moles';
    } else if (cur === 'grams') {
      steps.push({ from: 'grams', to: 'moles', op: 'divide', by: 'M', factorLabel: '÷ molar mass' });
      cur = 'moles';
    } else if (to === 'particles') {
      steps.push({ from: 'moles', to: 'particles', op: 'multiply', by: 'NA', factorLabel: '× 6.022 × 10²³' });
      cur = 'particles';
    } else {
      steps.push({ from: 'moles', to: 'grams', op: 'multiply', by: 'M', factorLabel: '× molar mass' });
      cur = 'grams';
    }
  }
  return steps;
}

export function convert(value: number, from: Quantity, to: Quantity, molarMassGPerMol: number, na = AVOGADRO_4SF): number {
  let v = value;
  for (const s of conversionPath(from, to)) {
    const k = s.by === 'NA' ? na : molarMassGPerMol;
    v = s.op === 'multiply' ? v * k : v / k;
  }
  return v;
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };

/** Format in scientific notation with unicode exponent: 1.204 × 10²⁴ */
export function sci(v: number, sig = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(v)));
  if (exp >= -2 && exp < 5) return trimNumber(v, sig);
  const mant = v / 10 ** exp;
  // guard against 9.9995 rounding to 10.00
  let m = Number(mant.toPrecision(sig));
  let e = exp;
  if (Math.abs(m) >= 10) {
    m /= 10;
    e += 1;
  }
  const expStr = String(e)
    .split('')
    .map((c) => SUP[c] ?? c)
    .join('');
  return `${m.toFixed(Math.max(0, sig - 1))} × 10${expStr}`;
}

export function trimNumber(v: number, sig = 4): string {
  const p = Number(v.toPrecision(sig));
  return String(p);
}

/** Round to a fixed number of decimals and strip trailing zeros. */
export function fmt(v: number, decimals = 2): string {
  return String(Number(v.toFixed(decimals)));
}
