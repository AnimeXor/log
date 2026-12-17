import { expect, type Page } from '@playwright/test';

/** Collects console errors and uncaught page errors for the whole test. */
export function watchErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errs.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
  return errs;
}

export async function noHorizontalOverflow(page: Page) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over, 'page scrolls sideways').toBeLessThanOrEqual(0);
}

export async function go(page: Page, hash: string) {
  await page.goto(`./#${hash}`);
  await page.waitForLoadState('networkidle');
}
