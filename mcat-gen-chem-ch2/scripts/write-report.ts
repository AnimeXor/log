/**
 * Writes docs/REPORT.md from the same data the app renders on its Sources & audit page,
 * so the written deliverables can never drift from the app.
 * Run: npx vite-node scripts/write-report.ts
 */
import { writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { UNITS, unitCoverage, sectionRange, sectionOf } from '../src/data/units';
import { LECTURE_BULLETS, LECTURE_SECTIONS, ACCURACY_NOTES, NOTES_SHA256 } from '../src/data/lectureRecord.generated';
import { QUIZ } from '../src/data/quiz';
import { SOURCES, ASSUMPTIONS } from '../src/data/sources';
import { QA_DATE, QA_LINES, QA_LIMITS } from '../src/data/qa';
import { SCENES, isAnimated } from '../src/scenes';

const root = resolve(import.meta.dirname ?? '.', '..');
const cell = (s: string | number) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const row = (xs: Array<string | number>) => `| ${xs.map(cell).join(' | ')} |`;
const out: string[] = [];
const p = (...xs: string[]) => out.push(...xs);

const covs = UNITS.map(unitCoverage);
const t = covs.reduce((a, c) => ({
  concept: a.concept + c.bullets.filter((b) => b.status === 'concept').length,
  aside: a.aside + c.bullets.filter((b) => b.status === 'aside').length,
  unmapped: a.unmapped + c.unmapped,
  bad: a.bad + c.badRefs.length,
  concepts: a.concepts + c.unit.concepts.length,
}), { concept: 0, aside: 0, unmapped: 0, bad: 0, concepts: 0 });

p('# MCAT General Chemistry, Chapter 2: The Periodic Table — build report', '',
  'Generated from the app’s own data by `scripts/write-report.ts`. The same numbers appear in the app under **Sources & audit**.', '',
  '## Contents', '',
  '1. [Lecture coverage report](#1-lecture-coverage-report)',
  '2. [Visual coverage matrix](#2-visual-coverage-matrix)',
  '3. [Accuracy notes A1–A14](#3-accuracy-notes-a1a14)',
  '4. [Asset manifest and attribution](#4-asset-manifest-and-attribution)',
  '5. [Model assumptions](#5-model-assumptions)',
  '6. [QA report](#6-qa-report)',
  '7. [Known limitations](#7-known-limitations)',
  '8. [Screenshots](#8-screenshots)', '');

p('## 1. Lecture coverage report', '',
  `Source notes sha256 \`${NOTES_SHA256}\`. Lecture Part 1 and Part 2 are split into ${LECTURE_SECTIONS.length} timestamped sections; each section is one stop in the app, in lecture order.`, '',
  `- **${LECTURE_BULLETS.length}** timestamped lecture lines, reproduced verbatim in the app’s “Original lecture record” panel`,
  `- **${t.concept}** mapped to at least one taught concept`,
  `- **${t.aside}** kept as classroom asides (jokes, logistics, pauses, caption gaps) — still shown verbatim`,
  `- **${t.unmapped}** unmapped · **${t.bad}** broken references`,
  `- **${t.concepts}** concepts across ${UNITS.length} stops`, '',
  row(['#', 'Stop', 'Lecture section', 'Lines', 'Mapped', 'Asides', 'Unmapped', 'Status']),
  row(['---', '---', '---', '---:', '---:', '---:', '---:', '---']));
covs.forEach((c, i) => {
  const s = sectionOf(c.unit); const r = sectionRange(c.unit);
  p(row([i + 1, c.unit.short, `Part ${r.part} · ${s.start} ${s.title}`, c.bullets.length,
    c.bullets.filter((b) => b.status === 'concept').length, c.bullets.filter((b) => b.status === 'aside').length,
    c.unmapped, c.unmapped || c.badRefs.length ? 'CHECK' : 'COVERED']));
});
p('', '### Concepts per stop', '', 'Level: core, detail, high-yield, context or beyond (beyond-lecture material is labeled in the app). “Taught by” lists the scene or card field that carries it.', '');
covs.forEach((c, i) => {
  p(`<details><summary>${i + 1}. ${c.unit.short} — ${c.unit.concepts.length} concepts</summary>`, '',
    row(['Concept', 'Level', 'Lecture times', 'Taught by']), row(['---', '---', '---', '---']),
    ...c.unit.concepts.map((k) => row([k.label, k.level, k.at.join(', '), k.coveredBy.join(', ')])), '', '</details>', '');
});

p('## 2. Visual coverage matrix', '',
  '“Animated” scenes have the full player: play/pause, restart, previous/next step, Show me again, scrubber, speed 0.5–2×, loop, label modes (essentials / all / hide / quiz me) and Simple words. “Interactive” scenes are manipulable tools (tables, selectors, sliders, 3-D rotation).', '',
  row(['#', 'Stop', 'Scenes', 'Clarifications', 'Recall', 'Quiz']), row(['---', '---', '---', '---', '---:', '---:']));
UNITS.forEach((u, i) => p(row([i + 1, u.short,
  u.scenes.map((x) => `${x.name} (${isAnimated(SCENES[x.id], x.preset) ? 'animated' : 'interactive'})`).join(' · '),
  u.corrections.map((c) => c.note).join(', ') || '—', u.recall.length, QUIZ.filter((q) => q.unit === u.id).length])));
p('', `Totals: ${UNITS.reduce((a, u) => a + u.scenes.length, 0)} scene views · ${UNITS.reduce((a, u) => a + u.recall.length, 0)} recall prompts · ${QUIZ.length} quiz questions (original, not AAMC).`, '');

p('## 3. Accuracy notes A1–A14', '', 'Each note from the supplied notes is shown where the instructor said it, as “What was said / Clarification / For the MCAT”.', '',
  row(['Note', 'Title', 'Shown at stop(s)']), row(['---', '---', '---']));
ACCURACY_NOTES.forEach((n) => p(row([n.id, n.title, UNITS.filter((u) => u.corrections.some((c) => c.note === n.id)).map((u) => u.short).join(', ') || 'Sources & audit page only'])));
p('');

p('## 4. Asset manifest and attribution', '', row(['What', 'Source', 'Notes']), row(['---', '---', '---']), ...SOURCES.map((r) => row(r)), '',
  'No image, audio or video files are used. No atlas files were supplied for this chapter, so none were used.', '');

p('## 5. Model assumptions', '', ...ASSUMPTIONS.map((a) => `- ${a}`), '');

p('## 6. QA report', '', `Last verification pass: ${QA_DATE}.`, '', row(['Check', 'How', 'Result']), row(['---', '---', '---']),
  ...QA_LINES.map((q) => row([q.check, q.how, `${q.ok ? 'PASS' : 'ATTENTION'} — ${q.result}`])), '');
const runPath = resolve(root, 'tests/e2e/last-run.json');
if (existsSync(runPath)) {
  const run = JSON.parse(readFileSync(runPath, 'utf8')) as { started: string; finished: string; passed: number; failed: number; sceneVisits: number; screenshots: number; warnings: unknown[] | number; units: number };
  p(`Raw end-to-end record (\`tests/e2e/last-run.json\`): ${run.passed} checks passed, ${run.failed} failed, ${Array.isArray(run.warnings) ? run.warnings.length : run.warnings} warnings, ${run.sceneVisits} scene visits across ${run.units} stops, ${run.screenshots} screenshots, ${run.started} → ${run.finished}.`, '');
}

p('## 7. Known limitations', '', ...QA_LIMITS.map((l) => `- ${l}`), '');

p('## 8. Screenshots', '', 'Captured by the end-to-end run at the stated viewport, animation finished on its last step. Sticky header and bottom bar are hidden in element captures.', '');
const shotDir = resolve(root, 'docs/screenshots');
if (existsSync(shotDir)) {
  for (const d of readdirSync(shotDir).sort()) {
    const files = readdirSync(resolve(shotDir, d)).filter((f) => f.endsWith('.png')).sort();
    if (!files.length) continue;
    p(`### ${d}`, '', ...files.map((f) => `- [${f}](screenshots/${d}/${f})`), '');
  }
}

writeFileSync(resolve(root, 'docs/REPORT.md'), out.join('\n'));
console.log(`docs/REPORT.md written: ${out.length} lines; mapped ${t.concept}, asides ${t.aside}, unmapped ${t.unmapped}, bad refs ${t.bad}`);
