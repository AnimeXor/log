import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { go } from './helpers';

const PAGES = ['', 's02', 's11', 's23', 's26', 'story', 'review', 'recall', 'quiz', 'ions', 'formulas', 'glossary', 'lab', 'coverage', 'sources'];

for (const p of PAGES) {
  test(`no serious accessibility violations on #${p || 'home'}`, async ({ page }) => {
    await go(page, p);
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const bad = res.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
    expect(bad).toEqual([]);
  });
}

test.describe('dark theme', () => {
  test.use({ colorScheme: 'dark' });
  for (const p of ['', 's02', 's23', 's26', 'quiz', 'review', 'coverage']) {
    test(`no serious accessibility violations on #${p || 'home'} (dark)`, async ({ page }) => {
      await go(page, p);
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const bad = res.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
      expect(bad).toEqual([]);
    });
  }
});
