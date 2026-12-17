import CUES from './lectureCues.json';
import { QUIZ } from './quiz';
import { SECTIONS } from './sections';
import { IONS } from './ions';

/**
 * Lecture coverage audit. Per-part numbers are computed from the data the app actually renders
 * (scenes, learning cards, corrections, recall prompts, quiz questions, caption cues), so this
 * report cannot drift from the content. The hand-written lists below record what the lecture
 * itself leaves unresolved and what was deliberately left out.
 */
export type CoverageStatus = 'COVERED' | 'PARTIAL' | 'UNRESOLVED' | 'EXCLUDED';

export interface CoverageNote {
  section: string;
  status: CoverageStatus;
  what: string;
  handling: string;
}

export const NOTES: CoverageNote[] = [
  { section: 'S02', status: 'UNRESOLVED', what: 'The “familiar 144 molecule” the instructor was thinking of is never named.', handling: 'Shown as the wrong guess it was (144/140 vs 180); no molecule is invented for it.' },
  { section: 'S10', status: 'UNRESOLVED', what: 'Logarithms by hand are previewed, but no worked logarithm lesson follows in this lecture.', handling: 'Noted in the learning card’s “learn more”; nothing fabricated.' },
  { section: 'S13', status: 'PARTIAL', what: 'A 10 L molarity question is mentioned without its starting amount.', handling: 'Reconstructed from the stated answer (2 M in 10 L of final solution needs 20 mol of solute) and labelled as a reconstruction.' },
  { section: 'S19', status: 'PARTIAL', what: 'The first board equation is not read out in full.', handling: 'Reconstructed as 2H₂ + O₂ → 2H₂O (consistent with the spoken counts) and labelled as a reconstruction.' },
  { section: 'S20', status: 'PARTIAL', what: 'The combustion fuel is not named while it is balanced.', handling: 'Methane (CH₄ + 2O₂ → CO₂ + 2H₂O) is used because it matches the spoken product-side counts (1 C, 4 H, 4 O); labelled as a reconstruction.' },
  { section: 'S21', status: 'PARTIAL', what: 'The caption refers to the replacement product only as “that”.', handling: 'Completed as Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag from the spoken reactants; labelled.' },
  { section: 'S28', status: 'UNRESOLVED', what: 'A third O → S substitution is pointed at on the board and left as homework.', handling: 'Not recoverable from the captions; stated as such. The thiol, thioester and SCN⁻ examples are fully covered.' },
  { section: 'S03', status: 'EXCLUDED', what: 'Personal, non-chemistry remarks in the aside.', handling: 'Summarized neutrally so the lecture order stays complete; not reproduced in detail.' },
  { section: 'S12', status: 'EXCLUDED', what: 'Stenographer anecdote (non-chemistry).', handling: 'Summarized; the normality content that follows is taught in Part 13.' },
  { section: 'S24', status: 'EXCLUDED', what: 'Detour on asking better questions (non-chemistry).', handling: 'Summarized, including its one chemistry recap (“even” = equal on both sides).' },
];

interface CueRow {
  kind: 'lecture' | 'correction' | 'gap';
}
interface CueSec {
  id: string;
  cues: CueRow[];
}
const CUE_SECS = CUES as unknown as CueSec[];

export interface CoverageRow {
  id: string;
  seq: number;
  title: string;
  start: string;
  end: string;
  kind: string;
  status: CoverageStatus;
  scenes: number;
  card: boolean;
  corrections: number;
  recall: number;
  quiz: number;
  ions: number;
  cues: number;
  gaps: number;
}

export const COVERAGE: CoverageRow[] = SECTIONS.map((s) => {
  const cues = CUE_SECS.find((c) => c.id === s.id)?.cues ?? [];
  const notes = NOTES.filter((n) => n.section === s.id);
  const status: CoverageStatus = notes.some((n) => n.status === 'UNRESOLVED' || n.status === 'PARTIAL') ? 'PARTIAL' : 'COVERED';
  return {
    id: s.id,
    seq: s.seq,
    title: s.title,
    start: s.start,
    end: s.end,
    kind: s.kind,
    status,
    scenes: s.scenes.length,
    card: !!s.card,
    corrections: s.corrections?.length ?? 0,
    recall: s.recall?.length ?? 0,
    quiz: QUIZ.filter((q) => q.section === s.id).length,
    ions: IONS.filter((i) => i.section === s.id).length,
    cues: cues.length,
    gaps: cues.filter((c) => c.kind === 'gap').length,
  };
});

export const TOTALS = {
  parts: COVERAGE.length,
  covered: COVERAGE.filter((r) => r.status === 'COVERED').length,
  partial: COVERAGE.filter((r) => r.status === 'PARTIAL').length,
  scenes: COVERAGE.reduce((a, r) => a + r.scenes, 0),
  corrections: COVERAGE.reduce((a, r) => a + r.corrections, 0),
  recall: COVERAGE.reduce((a, r) => a + r.recall, 0),
  quiz: QUIZ.length,
  cues: COVERAGE.reduce((a, r) => a + r.cues, 0),
  gaps: COVERAGE.reduce((a, r) => a + r.gaps, 0),
  ions: IONS.length,
};
