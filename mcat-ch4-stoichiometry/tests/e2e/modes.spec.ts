import { expect, test } from '@playwright/test';
import { go, noHorizontalOverflow, watchErrors } from './helpers';

const VIEWS = ['', 'story', 'review', 'recall', 'quiz', 'ions', 'formulas', 'glossary', 'lab', 'coverage', 'sources'];

for (const v of VIEWS) {
  test(`view #${v || 'home'} renders without errors or sideways scroll`, async ({ page }) => {
    const errs = watchErrors(page);
    await go(page, v);
    await expect(page.locator('h1').first()).toBeVisible();
    await noHorizontalOverflow(page);
    expect(errs).toEqual([]);
  });
}

test('quiz: answering shows feedback, score and reset', async ({ page }) => {
  await go(page, 'quiz');
  const q = page.locator('.q').first();
  const opts = q.locator('.opt');
  await opts.first().click();
  await expect(q.locator('.why')).toBeVisible();
  await expect(q.locator('.opt.correct')).toHaveCount(1);
  await expect(page.getByText(/Score: \d \/ 1 answered correctly/)).toBeVisible();
  await page.getByRole('button', { name: /Reset quiz/ }).click();
  await page.getByRole('button', { name: /Yes, clear/ }).click();
  await expect(page.getByText(/Score: 0 \/ 0/)).toBeVisible();
});

test('recall: reveal then rate', async ({ page }) => {
  await go(page, 'recall');
  const first = page.locator('.recall').first();
  await first.getByRole('button', { name: 'Reveal answer' }).click();
  await first.getByRole('button', { name: /Got it/ }).click();
  await expect(page.getByRole('button', { name: /Got it \(1\)/ })).toBeVisible();
});

test('ion flashcards flip and advance', async ({ page }) => {
  await go(page, 'ions');
  const card = page.locator('.flashcard');
  await card.click();
  await expect(card).toHaveClass(/flipped/);
  await expect(card).toContainText('Chlorate');
  await page.getByRole('button', { name: 'Next card' }).click();
  await expect(card).not.toHaveClass(/flipped/);
  await expect(page.locator('.fc-count')).toContainText('2 / 16');
});

test('formula sheet converter: 48 g glucose', async ({ page }) => {
  await go(page, 'formulas');
  await expect(page.locator('.conv-out')).toContainText('0.2667 mol');
  await expect(page.locator('.conv-out')).toContainText('1.606 × 10');
  const formula = page.getByRole('textbox', { name: 'Formula' });
  await formula.fill('Xq2');
  await expect(page.locator('#conv-m')).toHaveClass(/bad/);
  await formula.fill('H2O');
  await expect(page.getByText(/Molar mass of .* = 18 g\/mol/)).toBeVisible();
});

test('glossary search filters terms', async ({ page }) => {
  await go(page, 'glossary');
  const all = await page.locator('.gloss-item').count();
  await page.getByRole('searchbox', { name: 'Search terms' }).fill('avogadro');
  await expect.poll(() => page.locator('.gloss-item').count()).toBeLessThan(all);
  await expect(page.locator('.gloss-item').first()).toContainText(/Avogadro/i);
});

test('story mode plays in lecture order', async ({ page }) => {
  const errs = watchErrors(page);
  await go(page, 'story');
  await page.getByRole('button', { name: 'Start the story' }).click();
  await expect(page.locator('section.scene')).toHaveCount(1);
  await expect(page.locator('#story-h')).toContainText('What are you actually counting?');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Next animation' }).click();
  await expect(page.getByText(/Animation 2 of 33/)).toBeVisible();
  await page.getByRole('combobox').selectOption({ index: 32 });
  await expect(page.getByText(/Animation 33 of 33/)).toBeVisible();
  await expect(page.locator('#story-h')).toContainText('Final naming round');
  expect(errs).toEqual([]);
});

test('coverage report has a row for every part', async ({ page }) => {
  await go(page, 'coverage');
  await expect(page.locator('.cov-table tbody tr')).toHaveCount(29);
});

test('progress survives a reload', async ({ page }) => {
  await go(page, 'quiz');
  await page.locator('.q').first().locator('.opt').first().click();
  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/Score: \d \/ 1 answered correctly/)).toBeVisible();
});

test('typed text survives a republish through the host’s hot-state hook', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { claude: unknown; __snap?: () => unknown };
    w.claude = {
      hot: {
        ready: (fn: (d: Record<string, unknown>) => void) => fn({ 'conv-formula': 'H2SO4', 'conv-amount': '2' }),
        snapshot: (fn: () => unknown) => {
          w.__snap = fn;
        },
      },
    };
  });
  await go(page, 'formulas');
  const formula = page.getByRole('textbox', { name: 'Formula' });
  await expect(formula).toHaveValue('H2SO4');
  await expect(page.locator('.conv-out')).toContainText('mol');
  await formula.fill('NaCl');
  const snap = await page.evaluate(() => (window as unknown as { __snap: () => Record<string, unknown> }).__snap());
  expect(snap['conv-formula']).toBe('NaCl');
  expect(snap['conv-amount']).toBe('2');
  expect(snap.route).toBe('formulas');
  expect(snap.prefs).toMatchObject({ lens: 'lecture' });
});
