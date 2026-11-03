# Homeostasis · MCAT Gen Bio Ch. 10 (Yusuf A. Hasan): interactive study app

A study companion for Yusuf's two-part Chapter 10 lecture. It follows the lecture's own order and is built from `source/Yusuf_Chapter_10_Homeostasis_Notes.md`.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # 129 tests: data integrity, lecture order, coverage audit, models, rendering, interactions
npm run build        # dist/ (static site)
npm run build:single # dist-single/index.html — one self-contained file (open on any device, works offline)
```

## What's inside

- **Lecture pathway (primary).** It has 31 sections, the same ones in the notes and in the same order. Each section has:
  - a "you are here" box
  - interactive diagram(s)
  - a learning card (plain English, technical terms, why, MCAT takeaway, common mistake)
  - "What Yusuf said / Scientific clarification / MCAT" panels for accuracy notes A1–A29
  - recall prompts
  - the full verbatim timestamped record, with video links
- **Modes:**
  - Lecture or MCAT emphasis
  - Technical or "Explain like I'm 6" language
  - Story (guided)
  - Quick Review
  - Active Recall (self-graded)
  - Quiz (56 original questions: multiple choice, ordering, numeric)
  - Glossary (alphabetical, labelled as an alternative view)
  - Sources & Coverage (audit)
- **Diagrams.** 22 scientific SVG components. They support:
  - scrubbable, reversible animation timelines (play/pause, step, replay step, speed 0.5–2×, "Show me again")
  - label modes: Essentials / All / Hide / Quiz me
  - click-for-details panels
  - "How am I viewing this?" orientation notes
  - full-screen pinch/scroll zoom
  - particle and cell tracking (glomerular filtration, filtrate parcel, keratinocyte)
  - what-if controls (ADH, aldosterone, drugs, humidity, pressure)

## 3-D anatomy (from the Human Atlas archive)

- **Source and licence.** `scripts/extract-anatomy.mjs` pulls 195 meshes from the Human Atlas package. The meshes are BodyParts3D 4.0, © DBCLS, CC BY 4.0; see `src/three/data/ATTRIBUTION-BodyParts3D.md`.
- **Embedded file.** The meshes are stored in `src/three/data/anatomy.bin.b64.txt` (2.8 MB, quantized to under 0.03 mm).
- **Engine.** Three.js. `src/three/Stage3D.tsx` handles render-on-demand, orbit, tap-to-identify, projected labels and the guided camera.
- **Scenes.** All are in `src/three/scenes/` and all animations are scrubbable:
  - *Urinary:* blood and urine flow along real vessel centrelines, bladder filling, sphincters, and a coronal kidney cut with an exact outline and a schematic interior.
  - *RAAS:* the cascade traveling through the real liver, kidneys, lungs, heart and adrenal glands.
  - *ADH:* hypothalamus → posterior pituitary → kidney.
  - *Skin:* a procedural tissue block.
  - *Atlas:* free exploration.

Regenerate the mesh data with:

```bash
node scripts/extract-anatomy.mjs path/to/human-atlas-main
```

## Architecture

| Layer | Path |
| --- | --- |
| Source notes (verbatim) | `source/` |
| Parser → generated lecture record (fails the build if an entry is missed or ranges aren't contiguous) | `scripts/parse-notes.mjs` → `src/data/generated/lectureRecord.ts` |
| Teaching layer (cards, corrections, recall), concept inventory, quiz, glossary | `src/data/` |
| Lecture order | derived from the generated record (`src/data/index.ts`), never from teaching data |
| Scientific models / geometry / animation clock | `src/lib/geometry.ts`, `src/lib/useTimeline.ts`, model functions exported from visuals |
| Visualizations | `src/visuals/` (+ `registry.tsx`) |
| Diagram framework (labels, quiz-me, zoom, playback) | `src/components/diagram/` |
| Views | `src/views/` |
| Tests | `tests/` |

## Limitations

- **3-D limits.** Structures that BodyParts3D does not contain are drawn schematically and labelled: the kidney interior, the sphincters, the lung surfaces, the pituitary lobe boundary, and the skin layers.
- The added textbook values were not re-fetched live during the build.
- The notes come from captions, not the audio.
- Story mode uses captions; there is no recorded narration.

The full list is on the in-app **Sources & Coverage** page.
