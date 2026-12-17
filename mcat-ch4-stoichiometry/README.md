# MCAT General Chemistry, Chapter 4: Compounds & Stoichiometry

An interactive study app built from the lecture *“2025-2026 MCAT General Chemistry, Chapter 4 –
Compounds and Stoichiometry”* by Yusuf A. Hasan (1:07:54,
[YouTube](https://www.youtube.com/watch?v=z3VSu2SjuMU)) and the 74-page study guide made from it.

All 29 lecture parts appear in the exact order they were taught. Each part has animated diagrams,
a learning card, and corrections where the lecture or its captions got something wrong (shown as
*What my instructor said · Scientific clarification · What I should know for the MCAT*). Each part
also has recall prompts and the timestamped caption record.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static files in dist/ (relative paths, works from any folder)
npm run preview    # serve the build on http://localhost:4173
```

## Checks

```bash
npm run typecheck  # TypeScript strict
npm run lint       # ESLint (typescript-eslint + react-hooks)
npm test           # Vitest: chemistry maths, data integrity, lecture order, scene registry
npm run e2e        # Playwright on desktop, iPad (portrait + landscape), iPhone 14 and a 360 px phone
```

The end-to-end suite opens every part on every device profile and requires each one to:
- render every diagram with visible content before Play is pressed
- scrub each diagram to its end
- show no console errors and no sideways scrolling

It also drives the playback controls, keyboard shortcuts, reduced motion, full screen, 3D, every
study mode and saved progress. An axe-core scan checks 15 pages in light mode and 7 in dark mode
for serious or critical WCAG 2.1 AA violations.

## Where things live

| Path | What |
| --- | --- |
| `src/data/sections.ts` | The 29 parts in lecture order: timestamps, learning cards, corrections, recall, review lines |
| `src/data/lectureCues.json` | The study guide’s cleaned caption record, part by part |
| `src/data/quiz.ts`, `ions.ts`, `lewis.ts`, `glossary.ts`, `labBank.ts` | Quiz bank, ions, Lewis structures, glossary, balancing lab |
| `src/data/coverage.ts` | Lecture coverage map, counted from the content itself |
| `src/data/molecules3d.json` | 3D coordinates: RDKit (ETKDGv3 + MMFF94, lowest-energy of 30 conformers) or ideal VSEPR geometry for ions RDKit cannot embed sensibly |
| `src/science/` | Formula parsing, molar mass, equation ledger, formal charge, unit conversion, fractions |
| `src/anim/timeline.ts` | Deterministic timeline: every frame is a pure function of time |
| `src/scenes/` | One file per topic group; each scene has steps, a `Draw` function and optional “Try it” tool |
| `src/views/` | Lesson page, Story, Quick review, Recall, Quiz, Ions, Formula sheet, Glossary, Lab, Coverage, Sources |

## Sources and limits

- **Lecture vs. app:** Lecture content comes from the supplied study guide. Anything this app adds
  (practice items, a few examples where the board wasn’t captured, reference values) is labelled
  “Added by this app” where it appears.
- **Reference values:** IUPAC standard atomic weights and the exact SI value of Avogadro’s constant.
  They were not re-checked against live web sources while building, so verify against a current
  reference if a number matters for your work.
- **Unrecoverable board work:** a few details existed only on the board, such as the homework
  substitution in Part 28. These are listed on the in-app Coverage page.
