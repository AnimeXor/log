// Parses the supplied timestamped lecture notes into a typed, ordered data module.
// The generated file is the app's single source of truth for "what the lecture said",
// so no timestamped entry can be silently dropped by hand-copying.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(here, '../source/Yusuf_Chapter_10_Homeostasis_Notes.md');
const OUT = resolve(here, '../src/data/generated/lectureRecord.ts');

const md = readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');
const lines = md.split('\n');

/** Convert "mm:ss" or "mm:ss.fff" into seconds. */
function toSec(t) {
  const [m, s] = t.split(':');
  return Number(m) * 60 + Number(s);
}

// Entries whose automatic classification needs a human override (keyed by part + start).
// 'aside' = classroom banter / anecdote kept for completeness; 'gap' = caption gap / no verified teaching.
const KIND_OVERRIDES = {
  '1@0': 'teaching',
  '1@5': 'aside',
  '1@20': 'aside',
  '1@70': 'aside',
  '1@325': 'teaching',
  '1@410': 'teaching',
  '1@895': 'teaching',
  '1@550': 'aside',
  '1@565': 'teaching',
  '1@580': 'teaching',
  '1@1050': 'aside',
  '1@1065': 'teaching',
  '1@1380': 'teaching',
  '1@1455': 'teaching',
  '1@1990': 'aside',
  '1@2050': 'teaching',
  '1@2335': 'teaching',
  '1@2405': 'teaching',
  '2@105': 'teaching',
  '2@135': 'teaching',
  '2@150': 'teaching',
  '2@300': 'aside',
  '2@715': 'aside',
  '2@745': 'teaching',
  '2@870': 'teaching',
  '2@1245': 'aside',
  '2@1290': 'aside',
  '2@1075': 'teaching',
  '2@1500': 'teaching',
  '2@1695': 'teaching',
  '2@1515': 'teaching',
  '2@1540': 'teaching',
  '2@1710': 'aside',
  '2@1830': 'aside',
  '2@1915': 'aside',
  '2@1930': 'aside',
  '2@1940': 'teaching',
  '2@1950': 'aside',
  '2@1990': 'aside',
  '2@2125': 'aside',
  '2@2305': 'teaching',
  '2@2400': 'teaching',
};

function classify(part, start, text) {
  const key = `${part}@${start}`;
  if (KIND_OVERRIDES[key]) return KIND_OVERRIDES[key];
  const t = text.toLowerCase();
  if (/caption gap|caption pause|no additional teaching|no additional speech|no new (renal )?mechanism|do not support an additional/.test(t)) return 'gap';
  if (/riff|joke|banter|announcement|anecdote|aside|interruption|thanks|sign-off|laugh/.test(t)) return 'aside';
  return 'teaching';
}

const sections = [];
const accuracy = [];
let part = 0;
let current = null;
let inAccuracy = false;

for (const raw of lines) {
  const line = raw.trim();
  const partMatch = /^# Part (\d) · (.+)$/.exec(line);
  if (partMatch) {
    part = Number(partMatch[1]);
    inAccuracy = false;
    continue;
  }
  if (/^# Accuracy notes/.test(line)) {
    inAccuracy = true;
    current = null;
    continue;
  }
  const secMatch = /^## (\d+:\d+)–([\d:.]+) · (.+)$/.exec(line);
  if (secMatch && part > 0 && !inAccuracy) {
    const idx = sections.filter((s) => s.part === part).length + 1;
    current = {
      id: `p${part}s${String(idx).padStart(2, '0')}`,
      part,
      order: sections.length + 1,
      start: toSec(secMatch[1]),
      end: toSec(secMatch[2]),
      startLabel: secMatch[1],
      endLabel: secMatch[2],
      title: secMatch[3],
      entries: [],
    };
    sections.push(current);
    continue;
  }
  const entryMatch = /^\*\*\[([\d:.]+)–([\d:.]+)\]\((https:[^)]+)\)\*\* (.+)$/.exec(line);
  if (entryMatch && current) {
    const text = entryMatch[4];
    const ids = [...new Set([...text.matchAll(/\[(A\d+)\]/g)].map((m) => m[1]))];
    const start = toSec(entryMatch[1]);
    current.entries.push({
      id: `${current.id}e${String(current.entries.length + 1).padStart(2, '0')}`,
      start,
      end: toSec(entryMatch[2]),
      startLabel: entryMatch[1],
      endLabel: entryMatch[2],
      url: entryMatch[3],
      text,
      accuracyIds: ids,
      kind: classify(part, start, text),
      flagged: /\*\*(Correction|Lecture error|Explicitly false|MCAT-safe|Keep the|Terminology caution|Caption caution|Correction to Part 1|Explicit correction)/.test(text) || ids.length > 0,
    });
    continue;
  }
  const accMatch = /^\| (A\d+) \| (.+?) \| (.+) \|$/.exec(line);
  if (accMatch && inAccuracy) {
    accuracy.push({ id: accMatch[1], location: accMatch[2], statement: accMatch[3] });
  }
}

// Integrity checks: every "**[" entry line in the source must be captured.
const expected = lines.filter((l) => /^\*\*\[\d/.test(l.trim())).length;
const got = sections.reduce((n, s) => n + s.entries.length, 0);
if (expected !== got) {
  console.error(`Entry count mismatch: source has ${expected}, parsed ${got}`);
  process.exit(1);
}
// Ranges must be contiguous inside each part.
for (const p of [1, 2]) {
  const es = sections.filter((s) => s.part === p).flatMap((s) => s.entries);
  for (let i = 1; i < es.length; i++) {
    if (Math.abs(es[i].start - es[i - 1].end) > 0.001) {
      console.error(`Non-contiguous range in part ${p} near ${es[i].startLabel}`);
      process.exit(1);
    }
  }
}

const header = `// AUTO-GENERATED by scripts/parse-notes.mjs from source/Yusuf_Chapter_10_Homeostasis_Notes.md.
// Do not edit by hand. Run \`npm run parse\` to regenerate.
import type { LectureSection, AccuracyNote } from '../types';
`;
const body = `
export const VIDEO_URLS = {
  1: 'https://www.youtube.com/watch?v=IcfOsOCLQS4',
  2: 'https://www.youtube.com/watch?v=Q0Okom6upwY',
} as const;

export const SOURCE_ENTRY_COUNT = ${got};

export const LECTURE_SECTIONS: LectureSection[] = ${JSON.stringify(sections, null, 2)};

export const ACCURACY_NOTES: AccuracyNote[] = ${JSON.stringify(accuracy, null, 2)};
`;
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, header + body);
const kinds = sections.flatMap((s) => s.entries).reduce((m, e) => ((m[e.kind] = (m[e.kind] || 0) + 1), m), {});
console.log(`Parsed ${sections.length} sections, ${got} entries, ${accuracy.length} accuracy notes`, kinds);
