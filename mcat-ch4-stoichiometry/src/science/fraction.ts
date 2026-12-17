import { gcd } from './equation';

export interface FractionStep {
  num: number;
  den: number;
  /** factor divided out to reach this step from the previous one (undefined for the first) */
  dividedBy?: number;
}

/**
 * Simplify num/den by dividing out the given factors in order (as the lecture does:
 * 48/180 → ÷2 → ÷2 → ÷3), verifying each factor divides both parts. Any remaining
 * common factor is divided out at the end so the final step is always fully reduced.
 */
export function simplifySteps(num: number, den: number, factors: number[] = []): FractionStep[] {
  const steps: FractionStep[] = [{ num, den }];
  let n = num;
  let d = den;
  for (const f of factors) {
    if (n % f !== 0 || d % f !== 0) throw new Error(`${f} does not divide ${n}/${d}`);
    n /= f;
    d /= f;
    steps.push({ num: n, den: d, dividedBy: f });
  }
  const g = gcd(n, d);
  if (g > 1) steps.push({ num: n / g, den: d / g, dividedBy: g });
  return steps;
}

export interface LongDivisionStep {
  /** the partial dividend brought down at this step */
  partial: number;
  digit: number;
  product: number;
  remainder: number;
}

/** Long division of num ÷ den producing `places` decimal digits (num < den assumed for the lecture case). */
export function longDivision(num: number, den: number, places: number): { integer: number; steps: LongDivisionStep[]; digits: string } {
  const integer = Math.floor(num / den);
  let rem = num - integer * den;
  const steps: LongDivisionStep[] = [];
  let digits = '';
  for (let k = 0; k < places; k++) {
    const partial = rem * 10;
    const digit = Math.floor(partial / den);
    const product = digit * den;
    rem = partial - product;
    steps.push({ partial, digit, product, remainder: rem });
    digits += String(digit);
  }
  return { integer, steps, digits };
}

export function toDecimal(num: number, den: number): number {
  return num / den;
}
