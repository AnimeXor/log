import { expect, test } from '@playwright/test';
import { go, noHorizontalOverflow, watchErrors } from './helpers';

const posOf = async (scene: import('@playwright/test').Locator) => Number(await scene.locator('input[type=range]').inputValue());

test('playback controls all do what they say', async ({ page }) => {
  const errs = watchErrors(page);
  await go(page, 's02');
  const scene = page.locator('section.scene').first();
  await scene.scrollIntoViewIfNeeded();
  const play = scene.getByRole('button', { name: 'Play', exact: true });
  await play.click();
  await expect(scene.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.waitForTimeout(1200);
  const t1 = await posOf(scene);
  expect(t1).toBeGreaterThan(0.5);
  await scene.getByRole('button', { name: 'Pause' }).click();
  const t2 = await posOf(scene);
  await page.waitForTimeout(600);
  expect(await posOf(scene)).toBeCloseTo(t2, 1);

  await scene.getByRole('button', { name: 'Restart' }).click();
  await expect.poll(() => posOf(scene)).toBeLessThan(0.05);
  await expect(scene.locator('.stepno')).toContainText(/^1\//);

  await scene.getByRole('button', { name: 'Next step' }).click();
  await expect(scene.locator('.stepno')).toContainText(/^2\//);
  await scene.getByRole('button', { name: 'Previous step' }).click();
  await expect(scene.locator('.stepno')).toContainText(/^1\//);

  const speed = scene.getByRole('group', { name: 'Playback speed' });
  await speed.getByRole('button', { name: '2×' }).click();
  await expect(speed.getByRole('button', { name: '2×' })).toHaveAttribute('aria-pressed', 'true');

  const labels = scene.getByRole('group', { name: 'Labels' });
  const hide = labels.getByRole('button', { name: 'Hide' });
  await hide.click();
  await expect(hide).toHaveAttribute('aria-pressed', 'true');

  const arrows = scene.getByRole('checkbox', { name: 'Arrows' });
  const was = await arrows.isChecked();
  await arrows.click();
  expect(await arrows.isChecked()).toBe(!was);

  await scene.getByRole('button', { name: 'Before / after' }).click();
  await expect(scene.locator('.compare figure')).toHaveCount(2);
  await scene.getByRole('button', { name: 'Before / after' }).click();

  await scene.getByRole('button', { name: 'Show me again' }).click();
  await expect(scene).toHaveClass(/again/);
  await scene.getByRole('button', { name: /Done/ }).click();
  await expect(scene).not.toHaveClass(/again/);

  await scene.locator('summary', { hasText: 'How am I viewing this?' }).click();
  await expect(scene.locator('.howview p').first()).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errs).toEqual([]);
});

test('keyboard: Space plays and pauses, arrows step', async ({ page }) => {
  await go(page, 's05');
  const scene = page.locator('section.scene').first();
  const stage = scene.locator('.stage');
  await stage.focus();
  await page.keyboard.press('Space');
  await expect(scene.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(scene.locator('.controls').getByRole('button', { name: /^Play/ })).toBeVisible();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(scene.locator('.stepno')).toContainText(/^2\//);
  await page.keyboard.press('ArrowLeft');
  await expect(scene.locator('.stepno')).toContainText(/^1\//);
});

test('full screen opens and closes', async ({ page }) => {
  await go(page, 's04');
  const scene = page.locator('section.scene').first();
  await scene.getByRole('button', { name: 'Full screen' }).click();
  await expect(page.locator('.overlay')).toBeVisible();
  await page.getByRole('button', { name: 'Exit full screen' }).click();
  await expect(page.locator('.overlay')).toHaveCount(0);
});

test('Explain-like-I’m-six and MCAT mode change the page', async ({ page }) => {
  await go(page, 's04');
  const cap = page.locator('section.scene .caption p').first();
  const tech = await cap.innerText();
  await page.getByLabel('Explain like I’m six').check();
  await expect(cap).not.toHaveText(tech);
  await page.getByLabel('Explain like I’m six').uncheck();
  await expect(cap).toHaveText(tech);
  const mcat = page.getByRole('group', { name: 'Lecture or MCAT mode' }).getByRole('button', { name: 'MCAT' });
  await mcat.click();
  await expect(mcat).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('group', { name: 'Lecture or MCAT mode' }).getByRole('button', { name: 'Lecture' }).click();
});

test('3D viewer loads a molecule (or its 2D fallback)', async ({ page }) => {
  const errs = watchErrors(page);
  await go(page, 's01');
  const btn = page.locator('section.scene').getByRole('button', { name: '3D' }).first();
  await btn.click();
  const panel = page.locator('.panel3d').first();
  await expect(panel.locator('canvas, svg.fallback2d').first()).toBeVisible({ timeout: 15_000 });
  expect(errs.filter((e) => !/WebGL|GPU stall|GL_/i.test(e))).toEqual([]);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('animations step through stages instead of moving', async ({ page }) => {
    await go(page, 's02');
    const scene = page.locator('section.scene').first();
    await expect(scene.locator('.repr')).toContainText('Reduced motion is on');
    await scene.getByRole('button', { name: 'Play', exact: true }).click();
    await page.waitForTimeout(400);
    await expect(scene.locator('.stepno')).toBeVisible();
  });
});
