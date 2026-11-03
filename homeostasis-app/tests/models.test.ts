import { spline, stream, morph, clamp, progress } from '../src/lib/geometry';
import { initialCC, pump, flow, LEVELS } from '../src/visuals/Countercurrent';
import { interstitium, parcelState } from '../src/visuals/NephronRoute';
import { adhFraction, urineFor } from '../src/visuals/Osmoregulation';
import { gradeMcq, gradeNumeric, gradeOrder, initialOrder } from '../src/lib/quizLogic';
import { QUESTIONS } from '../src/data/quiz';
import { stepIndexAt } from '../src/lib/useTimeline';
import { __test as rec } from '../src/visuals/Receptors';

describe('geometry', () => {
  it('spline passes through its endpoints and samples by arc length', () => {
    const s = spline([[0, 0], [100, 0], [200, 0]]);
    expect(s.at(0).x).toBeCloseTo(0);
    expect(s.at(1).x).toBeCloseTo(200);
    expect(s.at(0.5).x).toBeCloseTo(100, 0);
    expect(s.length).toBeCloseTo(200, 0);
  });
  it('particle streams are deterministic (scrubbing is reversible)', () => {
    expect(stream(12.3, 0, 300, 60, 0.5)).toEqual(stream(12.3, 0, 300, 60, 0.5));
    expect(stream(-1, 0, 300, 60, 0.5)).toEqual([]);
    for (const p of stream(20, 0, 300, 60, 0.5)) expect(p.f).toBeGreaterThanOrEqual(0);
  });
  it('morph keeps point identity and interpolates', () => {
    expect(morph([[0, 0]], [[10, 20]], 0.5)).toEqual([[5, 10]]);
  });
  it('clamp/progress', () => {
    expect(clamp(2)).toBe(1);
    expect(progress(5, 0, 10)).toBe(0.5);
  });
  it('timeline step lookup', () => {
    const steps = [{ at: 0, label: '', caption: '' }, { at: 5, label: '', caption: '' }];
    expect(stepIndexAt(steps, 4.99)).toBe(0);
    expect(stepIndexAt(steps, 5)).toBe(1);
  });
});

describe('countercurrent multiplier model', () => {
  it('pump conserves solute at each level and creates the 200 mOsm single effect', () => {
    const s = pump(initialCC());
    for (let i = 0; i < LEVELS; i++) {
      expect(s.d[i]! + s.a[i]!).toBeCloseTo(600);
      expect(s.d[i]! - s.a[i]!).toBeCloseTo(200);
    }
  });
  it('reproduces the classic textbook first cycle (top 350/150, bottom 500/300)', () => {
    const s = pump(flow(pump(initialCC())));
    expect(s.d[0]).toBeCloseTo(350);
    expect(s.a[0]).toBeCloseTo(150);
    expect(s.d[LEVELS - 1]).toBeCloseTo(500);
    expect(s.a[LEVELS - 1]).toBeCloseTo(300);
  });
  it('the deep medulla gets saltier with each cycle', () => {
    let s = initialCC();
    let prev = 0;
    for (let c = 0; c < 6; c++) {
      s = flow(pump(s));
      const deep = pump(s).d[LEVELS - 1]!;
      expect(deep).toBeGreaterThan(prev);
      prev = deep;
    }
  });
});

describe('nephron physiology model', () => {
  it('interstitium rises from 300 (cortex) to 1200 (papilla)', () => {
    expect(interstitium(100)).toBe(300);
    expect(interstitium(690)).toBeCloseTo(1200);
  });
  it('PCT is isosmotic and removes ~2/3 of volume', () => {
    const endPct = parcelState(2 + 6 - 0.001, 0.8);
    expect(endPct.osm).toBe(300);
    expect(endPct.vol).toBeCloseTo(33, 0);
  });
  it('fluid is ~1200 at the hairpin and dilute (~100) in the DCT', () => {
    const hairpin = parcelState(2 + 6 + 5 - 0.05, 0.8);
    expect(hairpin.osm).toBeGreaterThan(1100);
    const dct = parcelState(2 + 6 + 5 + 6 + 2, 0.8);
    expect(dct.osm).toBe(100);
  });
  it('ADH sets final urine osmolarity', () => {
    const end = 2 + 6 + 5 + 6 + 4 + 6;
    expect(parcelState(end, 1).osm).toBeCloseTo(1200, -1);
    expect(parcelState(end, 0).osm).toBeLessThan(120);
  });
  it('ADH secretion model: off below 280, maximal by 300, forced on by hypovolemia', () => {
    expect(adhFraction(275, false)).toBe(0);
    expect(adhFraction(300, false)).toBe(1);
    expect(adhFraction(270, true)).toBeGreaterThanOrEqual(0.9);
    expect(urineFor(1).Uosm).toBe(1200);
    expect(urineFor(0).litersPerDay).toBeCloseTo(12);
  });
});

describe('receptor adaptation model', () => {
  it('Merkel fires during sustained pressure; Pacinian only at on/off', () => {
    const merkelMid = rec.spikesFor('merkel', 'press').filter((t) => t > 1.5 && t < 2.5).length;
    const pacMid = rec.spikesFor('pacinian', 'press').filter((t) => t > 1.5 && t < 2.5).length;
    expect(merkelMid).toBeGreaterThan(20);
    expect(pacMid).toBe(0);
  });
  it('Pacinian is the vibration specialist', () => {
    expect(rec.spikesFor('pacinian', 'vibration').length).toBeGreaterThan(rec.spikesFor('meissner', 'vibration').length * 5);
  });
});

describe('quiz grading', () => {
  it('grades every MCQ correctly only at its key', () => {
    for (const q of QUESTIONS) {
      if (q.type !== 'mcq') continue;
      q.options.forEach((_, i) => expect(gradeMcq(q, i)).toBe(i === q.answer));
    }
  });
  it('ordering questions never start solved and grade correctly', () => {
    for (const q of QUESTIONS) {
      if (q.type !== 'order') continue;
      const start = initialOrder(q.items, q.id);
      expect(gradeOrder(q, start)).toBe(false);
      expect(gradeOrder(q, q.items)).toBe(true);
    }
  });
  it('numeric grading respects tolerance and rejects junk', () => {
    const q = QUESTIONS.find((x) => x.id === 'q10');
    if (!q || q.type !== 'numeric') throw new Error('missing q10');
    expect(gradeNumeric(q, '125')).toBe(true);
    expect(gradeNumeric(q, '2.08')).toBe(false);
    expect(gradeNumeric(q, '')).toBe(false);
    expect(gradeNumeric(q, 'abc')).toBe(false);
    const q29 = QUESTIONS.find((x) => x.id === 'q29');
    if (!q29 || q29.type !== 'numeric') throw new Error('missing q29');
    expect(gradeNumeric(q29, String((70 * 70) / 1000 * 19))).toBe(true);
  });
});
