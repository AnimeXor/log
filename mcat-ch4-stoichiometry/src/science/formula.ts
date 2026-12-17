import { ELEMENTS } from './elements';

/**
 * Chemical formula notation used in this app's data:
 *   C6H12O6, Cu(NO3)2, Cr2O7^2-, NH4^+, CH3COO^-, PO4^3-
 * A charge is written after '^' as [digits][+|-].
 */

export type Counts = Record<string, number>;

export interface ParsedFormula {
  counts: Counts;
  charge: number;
  /** element symbols in first-appearance order (Hill order is not imposed) */
  order: string[];
}

export class FormulaError extends Error {}

export function parseFormula(src: string): ParsedFormula {
  const [body, chargePart] = splitCharge(src.trim());
  let i = 0;
  const order: string[] = [];

  function readNumber(): number {
    let s = '';
    while (i < body.length && /[0-9]/.test(body[i]!)) s += body[i++];
    return s ? parseInt(s, 10) : 1;
  }

  function readGroup(): Counts {
    const counts: Counts = {};
    while (i < body.length) {
      const ch = body[i]!;
      if (ch === '(') {
        i++;
        const inner = readGroup();
        if (body[i] !== ')') throw new FormulaError(`Unclosed parenthesis in ${src}`);
        i++;
        const n = readNumber();
        for (const [el, c] of Object.entries(inner)) counts[el] = (counts[el] ?? 0) + c * n;
      } else if (ch === ')') {
        return counts;
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < body.length && /[a-z]/.test(body[i]!)) sym += body[i++];
        if (!ELEMENTS[sym]) throw new FormulaError(`Unknown element ${sym} in ${src}`);
        const n = readNumber();
        counts[sym] = (counts[sym] ?? 0) + n;
        if (!order.includes(sym)) order.push(sym);
      } else {
        throw new FormulaError(`Unexpected '${ch}' in ${src}`);
      }
    }
    return counts;
  }

  const counts = readGroup();
  if (i !== body.length) throw new FormulaError(`Unbalanced parenthesis in ${src}`);
  return { counts, charge: parseCharge(chargePart), order };
}

function splitCharge(src: string): [string, string] {
  const k = src.indexOf('^');
  if (k < 0) return [src, ''];
  return [src.slice(0, k), src.slice(k + 1)];
}

function parseCharge(s: string): number {
  if (!s) return 0;
  const m = /^(\d*)([+-])$/.exec(s);
  if (!m) throw new FormulaError(`Bad charge '${s}'`);
  const mag = m[1] ? parseInt(m[1], 10) : 1;
  return m[2] === '+' ? mag : -mag;
}

export type Precision = 'rounded' | 'precise';

export function molarMass(formula: string, precision: Precision = 'precise'): number {
  const { counts } = parseFormula(formula);
  let m = 0;
  for (const [el, n] of Object.entries(counts)) {
    const info = ELEMENTS[el]!;
    m += n * (precision === 'rounded' ? info.rounded : info.weight);
  }
  return m;
}

export interface MassContribution {
  element: string;
  count: number;
  perAtom: number;
  subtotal: number;
}

export function massContributions(formula: string, precision: Precision = 'rounded'): MassContribution[] {
  const { counts, order } = parseFormula(formula);
  return order.map((el) => {
    const info = ELEMENTS[el]!;
    const perAtom = precision === 'rounded' ? info.rounded : info.weight;
    const count = counts[el]!;
    return { element: el, count, perAtom, subtotal: count * perAtom };
  });
}

export function totalAtoms(formula: string): number {
  return Object.values(parseFormula(formula).counts).reduce((a, b) => a + b, 0);
}

/** Display segments for rendering subscripts and superscripts. */
export interface FormulaSegment {
  text: string;
  kind: 'base' | 'sub' | 'sup';
}

const SUP_DIGITS: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
const SUB_DIGITS: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };

export function formulaSegments(src: string): FormulaSegment[] {
  const [body, charge] = splitCharge(src);
  const segs: FormulaSegment[] = [];
  let buf = '';
  let mode: 'base' | 'sub' = 'base';
  const flush = () => {
    if (buf) segs.push({ text: buf, kind: mode });
    buf = '';
  };
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!;
    const isDigit = /[0-9]/.test(ch);
    // digits directly after an element symbol or ')' are subscripts; a leading digit is a coefficient
    const prev = i > 0 ? body[i - 1]! : '';
    const subscript: boolean = isDigit && ((mode as string) === 'sub' || /[A-Za-z)]/.test(prev));
    const next: 'base' | 'sub' = subscript ? 'sub' : 'base';
    if (next !== mode) {
      flush();
      mode = next;
    }
    buf += ch;
  }
  flush();
  if (charge) segs.push({ text: charge === '-' || charge === '+' ? charge.replace('-', '−') : charge.replace('-', '−'), kind: 'sup' });
  return segs;
}

/** Plain-text unicode version, e.g. "C₆H₁₂O₆" or "Cr₂O₇²⁻" (for aria-labels and compact text). */
export function formulaUnicode(src: string): string {
  const [body, charge] = splitCharge(src);
  let out = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!;
    const prev = i > 0 ? body[i - 1]! : '';
    if (/[0-9]/.test(ch) && (/[A-Za-z)]/.test(prev) || /[₀-₉]/.test(out.slice(-1)))) out += SUB_DIGITS[ch];
    else out += ch;
  }
  for (const ch of charge) out += SUP_DIGITS[ch] ?? ch;
  return out;
}

/** Words for screen readers: "C 6 H 12 O 6" is unhelpful, so spell element names. */
export function formulaSpoken(src: string): string {
  const { counts, order, charge } = parseFormula(src);
  const parts = order.map((el) => `${ELEMENTS[el]!.name.toLowerCase()} ${counts[el]}`);
  const c = charge === 0 ? '' : `, charge ${charge > 0 ? 'plus' : 'minus'} ${Math.abs(charge)}`;
  return parts.join(', ') + c;
}
