import type { Question } from '../data/quiz';

export function gradeMcq(q: Extract<Question, { type: 'mcq' }>, choice: number): boolean {
  return choice === q.answer;
}

export function gradeOrder(q: Extract<Question, { type: 'order' }>, order: string[]): boolean {
  return order.length === q.items.length && order.every((v, i) => v === q.items[i]);
}

export function gradeNumeric(q: Extract<Question, { type: 'numeric' }>, raw: string): boolean {
  const v = Number(String(raw).replace(/,/g, '').trim());
  if (!Number.isFinite(v) || raw.trim() === '') return false;
  return Math.abs(v - q.answer) <= q.tolerance;
}

/** Deterministic shuffle that never returns the already-correct order (so ordering questions are never pre-solved). */
export function initialOrder(items: string[], seedText: string): string[] {
  let seed = 0;
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  if (a.every((v, i) => v === items[i]) && a.length > 1) [a[0], a[1]] = [a[1]!, a[0]!];
  return a;
}
