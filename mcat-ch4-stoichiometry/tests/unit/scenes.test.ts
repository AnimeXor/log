import { describe, expect, it } from 'vitest';
import { SECTIONS } from '../../src/data/sections';
import MOLS from '../../src/data/molecules3d.json';
import { SCENES } from '../../src/scenes/registry';

const MOLECULES = MOLS as unknown as Record<string, unknown>;

describe('scene registry', () => {
  it('every diagram a part lists is built', () => {
    for (const s of SECTIONS) for (const id of s.scenes) expect(SCENES[id], `${s.id} → ${id}`).toBeTruthy();
  });
  it.each(Object.values(SCENES))('$id has timed steps in both wordings, notes and a valid 3D link', (def) => {
    expect(def.steps.length).toBeGreaterThan(0);
    expect(new Set(def.steps.map((s) => s.id)).size).toBe(def.steps.length);
    for (const st of def.steps) {
      expect(st.dur, st.id).toBeGreaterThan(0);
      expect(st.tech.trim().length, st.id).toBeGreaterThan(10);
      expect(st.simple.trim().length, st.id).toBeGreaterThan(5);
    }
    expect(def.how.length).toBeGreaterThan(10);
    expect(def.repr.length).toBeGreaterThan(10);
    const wide = def.view(false);
    const narrow = def.view(true);
    for (const v of [wide, narrow]) {
      expect(v.w).toBeGreaterThan(0);
      expect(v.h).toBeGreaterThan(0);
    }
    for (const k of def.mol3d?.keys ?? []) expect(k === 'nacl-lattice' || k in MOLECULES, k).toBe(true);
  });
});
