# MCAT General Chemistry, Chapter 2: The Periodic Table

An interactive study companion for the two-part Chapter 2 lecture. It goes through the lecture in order: 27 stops, one for each timestamped section of the notes. Each stop has animated, scientifically checked visuals, a learning card, what the instructor said next to the correct science, and the full verbatim lecture record.

One responsive app covers phones, tablets and desktops. Below 1100 px the lecture path becomes a drawer. Below 720 px a sticky previous/next bar appears and wide figures switch to stacked layouts.

## Run it

```bash
npm install
npm run dev            # development server
npm run build          # type check + production build → dist/
npm run build:single   # everything in one HTML file → dist-single/index.html
npm test               # unit tests (Vitest)
npm run e2e            # Playwright end-to-end run at 10 screen sizes (uses the installed Chromium)
npx vite-node scripts/write-report.ts   # regenerate docs/REPORT.md from the app's data
```

## What is where

| Path | What it holds |
| --- | --- |
| `sources/lecture-notes-ch2.md` | The supplied lecture notes (source of truth) |
| `scripts/build-lecture-record.mjs` | Turns the notes into `src/data/lectureRecord.generated.ts` (sections, 484 verbatim lines, accuracy notes A1–A14) |
| `scripts/build-element-data.mjs` | Turns Periodic-Table-JSON into `src/data/elements.generated.ts` |
| `src/data/unitsPart1.ts`, `unitsPart2.ts` | The 27 stops: concepts mapped to lecture times, learning cards, clarifications, recall prompts |
| `src/data/quiz.ts` | 39 original MCAT-style questions with explanations for every option |
| `src/model/` | Science code: configurations and ions, Zeff and Slater's rules, physics constants, bond classes, timeline |
| `src/scenes/` | Every animated or interactive figure (SVG drawn in code) |
| `src/views/` | Lecture path, Quick review, Recall, Quiz, Trend lab, Sources & audit |
| `tests/e2e/run-e2e.mjs` | End-to-end script; writes `tests/e2e/last-run.json` |
| `docs/REPORT.md` | Coverage report, visual coverage matrix, accuracy notes, asset manifest, assumptions, QA report, limitations, screenshots |

Primary navigation always follows the lecture order. Quick review, Recall, Quiz and Trend lab are labeled as alternative views.
