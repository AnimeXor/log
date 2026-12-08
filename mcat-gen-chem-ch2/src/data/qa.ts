/**
 * Verification record shown on the Sources & audit page. Every line states what was actually run.
 * Updated after each verification pass; nothing here is claimed without a test run behind it.
 */
export interface QaLine { check: string; how: string; result: string; ok: boolean }
export const QA_DATE = '2026-12-08';
export const QA_LINES: QaLine[] = [
  { check: 'Type check', how: 'TypeScript strict mode, tsc -b over the whole app', result: '0 errors', ok: true },
  { check: 'Unit tests', how: 'Vitest, 52 tests: element data, configurations and ions, Zeff and Slater’s rules, E = hc/λ, Coulomb’s law, bond classes, radius orders, timeline math, the lecture record, the coverage audit and every quiz answer that rests on a number', result: '52 passed, 0 failed', ok: true },
  { check: 'Lecture coverage audit', how: 'Computed from the app’s data (unit test and this page)', result: '484 lecture lines: 403 mapped to concepts, 81 kept as asides, 0 unmapped, 0 broken references', ok: true },
  { check: 'Production build', how: 'vite build (multi-file) and vite-plugin-singlefile build (one HTML file)', result: 'both built', ok: true },
  { check: 'Every stop at 10 screen sizes', how: 'Playwright + Chromium at 320×640, 375×667, 393×852 (iPhone size), 430×932, 768×1024, 820×1180 (iPad size), 1024×1366, 1280×800, 1440×900, 1920×1080. Each of the 27 stops and every scene tab opened and played to its last step', result: '450 scene visits; no page-level horizontal overflow, nothing outside the viewport except inside scroll areas, no control smaller than 44 px, no console errors', ok: true },
  { check: 'Controls actually work', how: 'Scripted at 393×852: lecture-path drawer and Escape, previous/next pager, play/pause, next step, restart, speed, scrubber, Show me again, label modes (all, hide, quiz me with tap-to-reveal), Simple words, MCAT lens, Story mode, quiz answer and saved progress, recall reveal, the audit page, an unknown address, a keyboard shortcut', result: 'all passed (part of 110 checks, 0 failed)', ok: true },
  { check: 'Reduced motion', how: 'Browser set to prefers-reduced-motion', result: 'scenes open paused on their final frame', ok: true },
  { check: 'Visual review', how: '163 screenshots (phone, tablet, desktop, dark mode) inspected by eye; label collisions, clipped text and overlapping marks found this way were fixed and re-checked', result: 'no known layout glitches remaining', ok: true },
];
export const QA_LIMITS: string[] = [
  'Tested with Chromium and device-size emulation only. It has not been run on a physical iPhone or iPad, or in Safari’s WebKit engine, which is not installed in the build environment.',
  'No screen-reader session (VoiceOver, NVDA) was run. Keyboard use, focus order, labels and roles were checked in code and by the scripted keyboard checks only.',
  'The NIST and PubChem websites could not be reached from the build environment, so element data come from Periodic-Table-JSON (compiled from Wikipedia, which cites NIST/CRC). Neon levels and line wavelengths were typed in from standard tables and rounded.',
  'Fonts load from Google Fonts; without a connection the app falls back to system fonts.',
  'Progress, quiz answers and recall marks are kept only in this browser (local storage). Clearing site data resets them.',
  'Animations are schematic teaching models. Only the items marked “to scale” (radii, bond lengths, energy bars, the neon energy axis, the spectrum) are drawn to scale.',
];
