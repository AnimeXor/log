// ---------- Source-derived lecture record (generated) ----------
export type EntryKind = 'teaching' | 'aside' | 'gap';

export interface LectureEntry {
  id: string;
  start: number;
  end: number;
  startLabel: string;
  endLabel: string;
  url: string;
  /** Text exactly as written in the supplied notes (markdown bold preserved). */
  text: string;
  accuracyIds: string[];
  kind: EntryKind;
  flagged: boolean;
}

export interface LectureSection {
  id: string;
  part: 1 | 2 | number;
  /** Original lecture sequence index (1-based, across both parts). */
  order: number;
  start: number;
  end: number;
  startLabel: string;
  endLabel: string;
  title: string;
  entries: LectureEntry[];
}

export interface AccuracyNote {
  id: string;
  location: string;
  /** Markdown with links. */
  statement: string;
}

// ---------- Teaching layer (hand-authored, mapped to section ids) ----------
export type Yield = 'core' | 'high' | 'detail' | 'context' | 'beyond';

export interface Correction {
  /** Accuracy-note ID from the supplied notes (A1–A29). */
  id: string;
  said: string;
  clarified: string;
  mcat: string;
}

export interface LearningCard {
  plain: string;
  simple: string;
  technical: string;
  why?: string;
  whatChanged?: string;
  professorEmphasized?: string[];
  mcat: string[];
  dontOverthink?: string;
  commonMistake?: string;
  correctPicture?: string;
  learnMore?: string[];
}

export interface RecallPrompt {
  q: string;
  a: string;
  why: string;
}

export type VisualId =
  | 'kidneyOverview'
  | 'nephronJob'
  | 'compartment'
  | 'kidneySection'
  | 'sphincters'
  | 'osmoregulation'
  | 'corpuscle'
  | 'gfr'
  | 'directions'
  | 'nephronRoute'
  | 'nephronGradient'
  | 'countercurrent'
  | 'pctCell'
  | 'loop'
  | 'distalHormones'
  | 'raas'
  | 'principalCell'
  | 'mapEquation'
  | 'drugs'
  | 'jga'
  | 'urea'
  | 'ammonia'
  | 'conjugate'
  | 'adh'
  | 'aquaporin'
  | 'vasopressin'
  | 'skin'
  | 'keratinocyte'
  | 'epidermalCells'
  | 'dermis'
  | 'receptors'
  | 'thermo'
  | 'urinary3d'
  | 'kidneyCut3d'
  | 'raas3d'
  | 'adh3d'
  | 'skin3d'
  | 'dermis3d';

export interface TeachingUnit {
  /** Matches LectureSection.id — lecture order comes from the generated record, never from this list. */
  sectionId: string;
  shortTitle: string;
  yield: Yield;
  visuals?: VisualId[];
  prerequisites?: string[];
  lookingAt: string;
  card: LearningCard;
  corrections?: Correction[];
  recall?: RecallPrompt[];
  /** Material added for accuracy/MCAT context that the lecturer did NOT say (clearly labelled in the UI). */
  added?: string[];
  review: { sentence: string; relationship: string; fact: string };
  /** Concept inventory ids covered here (see coverage.ts). */
  concepts: string[];
}
