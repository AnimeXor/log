import { expect, test } from '@playwright/test';
import { SECTIONS } from '../../src/data/sections';
import { go, noHorizontalOverflow, watchErrors } from './helpers';

test.describe('every lecture part, in order', () => {
  for (const s of SECTIONS) {
    test(`Part ${s.seq}: ${s.short}`, async ({ page }) => {
      const errs = watchErrors(page);
      await go(page, s.id.toLowerCase());
      await expect(page.locator('#sec-title')).toContainText(s.title);
      await expect(page.locator('section.scene')).toHaveCount(s.scenes.length);
      // every diagram shows visible content before Play is pressed (no blank stage)
      const visible = await page.locator('section.scene .stage svg.viz').evaluateAll((svgs) =>
        svgs.map((svg) => {
          let n = 0;
          for (const el of svg.querySelectorAll<SVGGraphicsElement>('circle,rect,path,line,text,polygon,ellipse,polyline')) {
            let o = 1;
            for (let a: Element | null = el; a && a !== svg; a = a.parentElement) o *= Number(getComputedStyle(a).opacity);
            const bb = el.getBBox();
            if (o > 0.15 && (bb.width > 2 || bb.height > 2)) n++;
          }
          return n;
        }),
      );
      expect(visible).toHaveLength(s.scenes.length);
      for (const n of visible) expect(n).toBeGreaterThan(3);
      // scrub each diagram to its end and back: no crash, step counter updates
      for (const scene of await page.locator('section.scene').all()) {
        const range = scene.locator('input[type=range]');
        await range.evaluate((el: HTMLInputElement) => {
          const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
          set.call(el, el.max);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const [a, b] = (await scene.locator('.stepno').innerText()).split('/').map((x) => Number(x.trim()));
        expect(a).toBe(b);
      }
      await noHorizontalOverflow(page);
      // the "next part" link goes to the next part in lecture order
      const next = SECTIONS[s.seq];
      if (next) await expect(page.locator(`nav[aria-label="Previous and next lecture part"] a[href="#${next.id.toLowerCase()}"]`)).toHaveCount(1);
      expect(errs).toEqual([]);
    });
  }

  test('the outline lists all 29 parts in lecture order', async ({ page }) => {
    await go(page, 's01');
    const rail = page.locator('nav[aria-label="Lecture outline, in lecture order"]').first();
    if (!(await rail.isVisible())) await page.getByRole('button', { name: 'Open lecture outline and tools' }).click();
    const hrefs = await page.locator('nav[aria-label="Lecture outline, in lecture order"] a[href^="#s"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    const unique = [...new Set(hrefs)];
    expect(unique).toEqual(SECTIONS.map((s) => `#${s.id.toLowerCase()}`));
  });
});
