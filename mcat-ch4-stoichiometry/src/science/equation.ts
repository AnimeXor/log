import { parseFormula, type Counts } from './formula';

export interface Term {
  formula: string;
  coef: number;
  /** optional state label such as (s), (aq), (g), (l) */
  state?: string;
}

export interface Equation {
  reactants: Term[];
  products: Term[];
}

export interface LedgerRow {
  element: string;
  left: number;
  right: number;
  balanced: boolean;
}

export interface Ledger {
  rows: LedgerRow[];
  chargeLeft: number;
  chargeRight: number;
  atomsBalanced: boolean;
  chargeBalanced: boolean;
  balanced: boolean;
}

function sideCounts(terms: Term[]): { counts: Counts; charge: number; order: string[] } {
  const counts: Counts = {};
  const order: string[] = [];
  let charge = 0;
  for (const t of terms) {
    const p = parseFormula(t.formula);
    for (const el of p.order) if (!order.includes(el)) order.push(el);
    for (const [el, n] of Object.entries(p.counts)) counts[el] = (counts[el] ?? 0) + n * t.coef;
    charge += p.charge * t.coef;
  }
  return { counts, charge, order };
}

export function ledger(eq: Equation): Ledger {
  const L = sideCounts(eq.reactants);
  const R = sideCounts(eq.products);
  const order = [...L.order];
  for (const el of R.order) if (!order.includes(el)) order.push(el);
  const rows = order.map((el) => {
    const left = L.counts[el] ?? 0;
    const right = R.counts[el] ?? 0;
    return { element: el, left, right, balanced: left === right };
  });
  const atomsBalanced = rows.every((r) => r.balanced);
  const chargeBalanced = L.charge === R.charge;
  return { rows, chargeLeft: L.charge, chargeRight: R.charge, atomsBalanced, chargeBalanced, balanced: atomsBalanced && chargeBalanced };
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function gcdAll(nums: number[]): number {
  return nums.reduce((g, n) => gcd(g, n), 0);
}

/** True when coefficients are positive integers with no common factor above one. */
export function isSmallestWholeNumbers(eq: Equation): boolean {
  const coefs = [...eq.reactants, ...eq.products].map((t) => t.coef);
  return coefs.every((c) => Number.isInteger(c) && c > 0) && gcdAll(coefs) === 1;
}

export function withCoefs(eq: Equation, coefs: number[]): Equation {
  const n = eq.reactants.length;
  return {
    reactants: eq.reactants.map((t, i) => ({ ...t, coef: coefs[i] ?? 1 })),
    products: eq.products.map((t, i) => ({ ...t, coef: coefs[n + i] ?? 1 })),
  };
}

/** Parse "C9H20 + 14 O2 -> 10 H2O + 9 CO2" (states in parentheses allowed: "Cu(s)"). */
export function parseEquation(src: string): Equation {
  const [lhs, rhs] = src.split(/->|→/).map((s) => s.trim());
  if (!lhs || !rhs) throw new Error(`Bad equation: ${src}`);
  const side = (s: string): Term[] =>
    s.split(/\s\+\s/).map((raw) => {
      const m = /^(\d+)?\s*([^\s(]+(?:\([A-Za-z0-9]+\)\d*)*[^\s(]*)\s*(\((?:s|l|g|aq)\))?$/.exec(raw.trim());
      if (!m) throw new Error(`Bad term: ${raw}`);
      const term: Term = { formula: m[2]!, coef: m[1] ? parseInt(m[1], 10) : 1 };
      if (m[3]) term.state = m[3];
      return term;
    });
  return { reactants: side(lhs), products: side(rhs) };
}

export function formatEquationPlain(eq: Equation): string {
  const side = (ts: Term[]) => ts.map((t) => `${t.coef === 1 ? '' : t.coef}${t.formula}`).join(' + ');
  return `${side(eq.reactants)} → ${side(eq.products)}`;
}
