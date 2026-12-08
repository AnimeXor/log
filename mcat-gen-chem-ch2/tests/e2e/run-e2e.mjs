// End-to-end checks in headless Chromium (Playwright).
// Usage: npm run build && npm run e2e            (serves dist/ with `vite preview` on port 4180)
//        E2E_URL=http://localhost:4173 npm run e2e (use a server that is already running)
// Writes tests/e2e/last-run.json and screenshots to tests/e2e/shots/ (git-ignored except docs/screenshots).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const SHOTS = join(here, 'shots');
const FULL = process.env.E2E_FULL === '1'; // screenshot every scene at every width

// Unit ids in lecture order, read from the source so the test cannot drift from the app.
const unitIds = [...readFileSync(join(root, 'src/data/unitsPart1.ts'), 'utf8').matchAll(/^ {4}id: '([a-z0-9-]+)',/gm), ...readFileSync(join(root, 'src/data/unitsPart2.ts'), 'utf8').matchAll(/^ {4}id: '([a-z0-9-]+)',/gm)].map((m) => m[1]);

const VIEWPORTS = [
  { name: 'phone-320', width: 320, height: 640, mobile: true },
  { name: 'phone-375', width: 375, height: 667, mobile: true },
  { name: 'iphone-393x852', width: 393, height: 852, mobile: true },
  { name: 'phone-430', width: 430, height: 932, mobile: true },
  { name: 'ipad-768', width: 768, height: 1024, mobile: true },
  { name: 'ipad-820x1180', width: 820, height: 1180, mobile: true },
  { name: 'ipad-1024x1366', width: 1024, height: 1366, mobile: true },
  { name: 'desktop-1280', width: 1280, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
];
// Sticky header/footer are composited into tall element captures; hide them only while capturing.
const CAPTURE_CSS = '.top, .bottom-bar { visibility: hidden !important; }';
const SHOT_WIDTHS = new Set(['iphone-393x852', 'ipad-820x1180', 'desktop-1440']);

const results = { started: new Date().toISOString(), units: unitIds.length, checks: [], failures: [], warnings: [], sceneVisits: 0, screenshots: 0 };
const ok = (name, detail = '') => results.checks.push({ name, ok: true, detail });
const fail = (name, detail) => { results.checks.push({ name, ok: false, detail }); results.failures.push(`${name}: ${detail}`); };
const check = (cond, name, detail = '') => (cond ? ok(name, detail) : fail(name, detail || 'failed'));

async function startServer() {
  if (process.env.E2E_URL) return { url: process.env.E2E_URL, stop: () => {} };
  const proc = spawn('npx', ['vite', 'preview', '--port', '4180', '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  const url = 'http://localhost:4180/';
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(url); if (r.ok) return { url, stop: () => proc.kill() }; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  proc.kill();
  throw new Error('preview server did not start');
}

/** Elements inside <main> that stick out of the viewport and are not inside a scroll container. */
async function overflowReport(page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const docOverflow = document.documentElement.scrollWidth - vw;
    const bad = [];
    const scrollable = (el) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true; // a real scroll container (e.g. the periodic table on phones)
      }
      return false;
    };
    for (const el of document.querySelectorAll('main *')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if ((r.right > vw + 1 || r.left < -1) && !scrollable(el)) {
        bad.push(`${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(' ')[0]} [${Math.round(r.left)}–${Math.round(r.right)}]`);
        if (bad.length > 4) break;
      }
    }
    return { docOverflow, bad };
  });
}

/** Interactive controls smaller than 44 × 44 CSS px (WCAG 2.5.5 target size), outside inline text. */
async function smallTargets(page) {
  return page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('main button, main select, main summary, main input[type="range"], main [role="button"]')) {
      if (el.closest('.rich, p, li, td, .note-pop, svg')) continue; // inline / in-figure targets exempt (WCAG 2.5.8 inline exception)
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      if (r.height < 43.5 || r.width < 43.5) out.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    return out;
  });
}

/** Click like a user: bring the control to the middle of the screen first (sticky header/footer never cover it). */
async function tap(loc) {
  await loc.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await loc.click();
}

async function finishAnimation(page) {
  const player = page.locator('.stage .player').first();
  if (!(await player.count())) return false;
  const pauseBtn = player.getByRole('button', { name: 'Pause', exact: true });
  if (await pauseBtn.count()) await tap(pauseBtn);
  const dots = player.locator('.stage-dots button');
  const n = await dots.count();
  if (n) await tap(dots.nth(n - 1));
  await page.waitForTimeout(120);
  return true;
}

async function run() {
  const server = await startServer();
  const browser = await chromium.launch();
  mkdirSync(SHOTS, { recursive: true });
  try {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.mobile, hasTouch: !!vp.mobile, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      const dir = join(SHOTS, vp.name);
      mkdirSync(dir, { recursive: true });
      const shoot = SHOT_WIDTHS.has(vp.name) || FULL;
      let overflowFails = 0;
      const smallSeen = new Set();

      await page.goto(server.url + '#home', { waitUntil: 'networkidle' });
      await page.evaluate(() => localStorage.clear());
      for (const view of ['home', 'review', 'recall', 'quiz', 'lab', 'reference']) {
        await page.goto(server.url + '#' + view, { waitUntil: 'networkidle' });
        await page.waitForTimeout(150);
        const h1 = await page.locator('main h1').first().textContent().catch(() => null);
        check(!!h1, `${vp.name} ${view} renders a heading`, h1 ?? 'no h1');
        const o = await overflowReport(page);
        if (o.docOverflow > 0 || o.bad.length) { overflowFails++; fail(`${vp.name} ${view} overflow`, JSON.stringify(o)); }
        if (shoot) { await page.screenshot({ path: join(dir, `view-${view}.png`), fullPage: false }); results.screenshots++; }
      }

      for (const id of unitIds) {
        await page.goto(server.url + '#' + id, { waitUntil: 'networkidle' });
        await page.waitForTimeout(100);
        const tabs = page.locator('.scene-tabs button');
        const nTabs = Math.max(1, await tabs.count());
        for (let k = 0; k < nTabs; k++) {
          if (k > 0) await tap(tabs.nth(k));
          await page.waitForTimeout(250);
          const animated = await finishAnimation(page);
          results.sceneVisits++;
          const o = await overflowReport(page);
          if (o.docOverflow > 0 || o.bad.length) { overflowFails++; fail(`${vp.name} ${id} scene ${k + 1} overflow`, JSON.stringify(o)); }
          const pending = await page.locator('text=Scene in progress').count();
          if (pending) fail(`${vp.name} ${id} scene ${k + 1}`, 'placeholder scene');
          const svgs = await page.locator('.stage svg[role="img"]').count();
          const has3d = await page.locator('.stage .fig-3d, .stage .ptable-wrap, .stage .review-grid, .stage .iso-cards, .stage .q, .stage .iso-problem').count();
          if (!svgs && !has3d) results.warnings.push(`${vp.name} ${id} scene ${k + 1}: no figure found`);
          if (shoot) { await page.locator('.stage').first().screenshot({ style: CAPTURE_CSS, path: join(dir, `${String(unitIds.indexOf(id) + 1).padStart(2, '0')}-${id}-s${k + 1}${animated ? '-end' : ''}.png`) }); results.screenshots++; }
        }
        for (const t of await smallTargets(page)) smallSeen.add(t);
      }
      check(overflowFails === 0, `${vp.name}: no horizontal overflow on any view, unit or scene`, overflowFails ? `${overflowFails} pages overflowed` : `${unitIds.length} units + 6 views`);
      if (smallSeen.size) results.warnings.push(`${vp.name}: ${smallSeen.size} controls under 44 px: ${[...smallSeen].slice(0, 6).join('; ')}`);
      check(errors.length === 0, `${vp.name}: no console errors`, errors.slice(0, 5).join(' | '));
      await ctx.close();
    }

    // ---------- functional checks at iPhone size ----------
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(server.url + '#home', { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());

    // drawer navigation
    await page.goto(server.url + '#p1-welcome', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Open the lecture path' }).click();
    await page.waitForTimeout(250);
    check(await page.locator('#rail.open').count() === 1, 'phone: lecture-path drawer opens');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    check(await page.locator('#rail.open').count() === 0, 'phone: Escape closes the drawer');

    // lecture order: next/prev pager follows the source order
    const nextHref = await page.locator('.pager a.next').getAttribute('href');
    check(nextHref === '#' + unitIds[1], 'pager points to the next lecture stop in lecture order', nextHref ?? '');
    const pos = await page.locator('.bottom-bar .pos').textContent();
    check(pos === `1 / ${unitIds.length}`, 'phone bottom bar shows stop position', pos ?? '');

    // player controls
    await page.goto(server.url + '#p1-sketch', { waitUntil: 'networkidle' });
    const player = page.locator('.player').first();
    await player.getByRole('button', { name: 'Play', exact: true }).click().catch(() => {});
    await page.waitForTimeout(600);
    const t1 = await player.locator('.time').textContent();
    check(await player.getByRole('button', { name: 'Pause', exact: true }).count() === 1, 'player: Play starts playback');
    await player.getByRole('button', { name: 'Pause', exact: true }).click();
    const tA = await player.locator('.time').textContent();
    await page.waitForTimeout(500);
    const tB = await player.locator('.time').textContent();
    check(tA === tB, 'player: Pause freezes the clock', `${tA} vs ${tB}`);
    await player.getByRole('button', { name: 'Next step' }).click();
    await page.waitForTimeout(100);
    const cur = await player.locator('.stage-dots [aria-current="step"]').textContent();
    check(/^2\./.test(cur ?? ''), 'player: Next step moves to step 2', cur ?? '');
    await player.getByRole('button', { name: 'Restart' }).click();
    await page.waitForTimeout(100);
    check((await player.locator('.time').textContent())?.startsWith('0:00'), 'player: Restart returns to 0:00', t1 ?? '');
    await player.locator('select[aria-label="Playback speed"]').selectOption('2');
    check(await player.locator('select[aria-label="Playback speed"]').inputValue() === '2', 'player: speed can be set to 2×');
    const range = player.locator('input[type="range"]');
    await range.fill('10');
    await page.waitForTimeout(100);
    check((await player.locator('.time').textContent())?.startsWith('0:10'), 'player: scrubber seeks', await player.locator('.time').textContent());
    await player.getByRole('button', { name: /Show me again/ }).click();
    await page.waitForTimeout(150);
    check(await player.getByRole('button', { name: 'Pause', exact: true }).count() === 1, 'player: Show me again replays the step');
    await player.locator('select[aria-label="Playback speed"]').selectOption('1');

    // label modes
    await page.goto(server.url + '#p2-ion-vs-atom', { waitUntil: 'networkidle' });
    await finishAnimation(page);
    const countText = () => page.locator('.stage svg .svg-txt').count();
    await page.locator('#labels-sel').selectOption('all');
    const nAll = await countText();
    await page.locator('#labels-sel').selectOption('hide');
    const nHide = await countText();
    check(nHide < nAll, 'labels: Hidden removes diagram labels', `${nAll} → ${nHide}`);
    await page.locator('#labels-sel').selectOption('quiz');
    const nQuiz = await page.locator('.stage .lbl-quiz').count();
    check(nQuiz > 0, 'labels: Quiz me hides labels behind tap targets', `${nQuiz} hidden`);
    if (nQuiz) { await page.locator('.stage .lbl-quiz').first().click(); check(await page.locator('.stage .lbl-quiz').count() === nQuiz - 1, 'labels: tapping a quiz label reveals it'); }
    await page.locator('#labels-sel').selectOption('essentials');

    // simple words + lens
    await page.goto(server.url + '#p2-successive', { waitUntil: 'networkidle' });
    await finishAnimation(page);
    const capBefore = await page.locator('.caption').first().textContent();
    await page.getByLabel('Simple words').check();
    await page.waitForTimeout(100);
    const capAfter = await page.locator('.caption').first().textContent();
    check(capBefore !== capAfter, 'Simple words changes the caption', `${capBefore?.slice(0, 40)} → ${capAfter?.slice(0, 40)}`);
    await page.getByLabel('Simple words').uncheck();
    await page.getByRole('button', { name: 'MCAT', exact: true }).click();
    await page.waitForTimeout(100);
    check(await page.getByRole('button', { name: 'MCAT', exact: true }).getAttribute('aria-pressed') === 'true', 'MCAT mode can be selected');
    await page.getByRole('button', { name: 'Lecture', exact: true }).click();

    // story mode
    await page.goto(server.url + '#p2-isoelectronic', { waitUntil: 'networkidle' });
    await page.getByLabel('Story mode').check();
    await page.waitForTimeout(400);
    check(await page.locator('.story-bar').count() === 1, 'Story mode shows its progress bar');
    await page.getByLabel('Story mode').uncheck();

    // quiz: answer one question twice (wrong/right path) and check the score
    await page.goto(server.url + '#quiz', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Reset quiz' }).click();
    const opts = page.locator('.q-opt');
    const nOpts = await opts.count();
    check(nOpts >= 3, 'quiz: question 1 shows answer choices', String(nOpts));
    await opts.first().click();
    await page.waitForTimeout(100);
    const whys = await page.locator('.q-opt .why').allTextContents();
    const correctIdx = whys.findIndex((w) => w.startsWith('Correct'));
    check(correctIdx >= 0, 'quiz: feedback names the correct choice');
    check(/Answered 1/.test(await page.locator('.score').textContent() ?? ''), 'quiz: answered count updates');
    await page.getByRole('button', { name: 'Reset quiz' }).click();
    await page.locator('.q-opt').nth(correctIdx).click();
    await page.waitForTimeout(100);
    check(/Correct 1/.test(await page.locator('.score').textContent() ?? ''), 'quiz: choosing the correct answer scores it');
    await page.reload({ waitUntil: 'networkidle' });
    check(/Answered 1/.test(await page.locator('.score').textContent() ?? ''), 'quiz: progress persists after reload');

    // recall
    await page.goto(server.url + '#recall', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Show answer/ }).click();
    check(await page.getByRole('button', { name: 'Knew it' }).count() === 1, 'recall: answer reveal offers self-marking');

    // reference / coverage
    await page.goto(server.url + '#reference', { waitUntil: 'networkidle' });
    const refText = await page.locator('main').textContent();
    check(/484/.test(refText ?? '') && /COVERED/.test(refText ?? ''), 'reference: coverage audit lists the 484 lecture lines');

    // unknown route
    await page.goto(server.url + '#nope', { waitUntil: 'networkidle' });
    check(await page.locator('text=/no page called/').count() > 0, 'unknown hash shows a notice');

    // keyboard: Space toggles the player when it has focus
    await page.goto(server.url + '#p2-carbon', { waitUntil: 'networkidle' });
    await page.locator('.player button').first().focus();
    const before = await page.locator('.player .btn.primary').first().getAttribute('aria-label');
    await page.keyboard.press('k');
    await page.waitForTimeout(100);
    const after = await page.locator('.player .btn.primary').first().getAttribute('aria-label');
    check(before !== after, 'keyboard: k toggles play/pause', `${before} → ${after}`);
    check(errs.length === 0, 'functional run: no page errors', errs.join(' | '));
    await ctx.close();

    // ---------- reduced motion ----------
    const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const rp = await rctx.newPage();
    await rp.goto(server.url + '#p2-isoelectronic', { waitUntil: 'networkidle' });
    await rp.waitForTimeout(300);
    const rt = await rp.locator('.player .time').first().textContent();
    const playLbl = await rp.locator('.player .btn.primary').first().getAttribute('aria-label');
    const [a, b] = (rt ?? '').split(' / ');
    check(a === b && playLbl === 'Play', 'reduced motion: scene opens on its final frame, paused', rt ?? '');
    await rctx.close();

    // ---------- dark mode screenshots ----------
    for (const [w, h, name] of [[393, 852, 'iphone-393x852'], [1440, 900, 'desktop-1440']]) {
      const dctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', isMobile: w < 500, hasTouch: w < 500 });
      const dp = await dctx.newPage();
      const derr = [];
      dp.on('pageerror', (e) => derr.push(e.message));
      const ddir = join(SHOTS, `${name}-dark`);
      mkdirSync(ddir, { recursive: true });
      for (const id of ['home', 'p1-sketch', 'p2-isoelectronic', 'p2-crystal-field', 'lab']) {
        await dp.goto(server.url + '#' + id, { waitUntil: 'networkidle' });
        await dp.waitForTimeout(200);
        await finishAnimation(dp);
        await dp.screenshot({ path: join(ddir, `${id}.png`) });
        results.screenshots++;
      }
      const o = await overflowReport(dp);
      check(o.docOverflow <= 0 && !derr.length, `${name} dark mode renders without overflow or errors`, JSON.stringify(o));
      await dctx.close();
    }
  } finally {
    await browser.close();
    server.stop();
  }
  results.finished = new Date().toISOString();
  results.passed = results.checks.filter((c) => c.ok).length;
  results.failed = results.failures.length;
  writeFileSync(join(here, 'last-run.json'), JSON.stringify(results, null, 2));
  console.log(`checks: ${results.passed} passed, ${results.failed} failed · scene visits ${results.sceneVisits} · screenshots ${results.screenshots}`);
  for (const f of results.failures) console.log('FAIL', f);
  for (const w of results.warnings) console.log('WARN', w);
  process.exit(results.failed ? 1 : 0);
}

run().catch((e) => { console.error(e); process.exit(2); });
