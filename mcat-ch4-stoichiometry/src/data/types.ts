export type SectionKind = 'core' | 'aside' | 'strategy' | 'mixed';

/** Text in two registers: formal (technical) and plain-language (Explain-Like-I'm-Six). */
export interface TS {
  tech: string;
  simple: string;
}

export type SceneId =
  | 'molecule-vs-lattice'
  | 'isotope-average'
  | 'molar-mass-builder'
  | 'mole-balance'
  | 'mole-magnitude'
  | 'scale-bridge'
  | 'conversion-map'
  | 'three-columns'
  | 'multiply-by-one'
  | 'flip-and-cancel'
  | 'estimate-bounds'
  | 'equivalents'
  | 'normality-beakers'
  | 'two-scales'
  | 'glucose-ring'
  | 'anomers'
  | 'formula-levels'
  | 'percent-composition'
  | 'explain-it-back'
  | 'combination'
  | 'decomposition'
  | 'combustion'
  | 'atp-energy'
  | 'replacement-dance'
  | 'neutralization'
  | 'c9h20-balance'
  | 'balance-lab'
  | 'review-method'
  | 'chlorine-ladder'
  | 'formal-charge-lab'
  | 'ions-27'
  | 'thio-swap'
  | 'final-ions';

export interface LearnMoreItem {
  text: string;
  /** app = added by this app (not in lecture); study = study-guide note; beyond = beyond MCAT scope */
  kind: 'app' | 'study' | 'beyond';
}

export interface LearningCard {
  plain: TS;
  looking: string;
  happening: TS;
  why: TS;
  changed?: string;
  terms: string[];
  emphasized: string[];
  mcat: string[];
  dontOverthink?: string;
  mistake?: string;
  picture?: string;
  learnMore?: LearnMoreItem[];
  prereqs?: string[];
}

export type CorrectionKind = 'caption' | 'spoken' | 'oversimplification' | 'reconstruction';

export interface Correction {
  at: string;
  said: string;
  clarification: string;
  mcat: string;
  kind: CorrectionKind;
}

export interface RecallItem {
  id: string;
  prompt: string;
  answer: string;
  why: string;
  /** true when the exercise was written by this app rather than taken from the lecture */
  app?: boolean;
}

export interface Mnemonic {
  text: string;
  caution?: string;
  source: 'lecture' | 'app';
}

export interface ReviewLine {
  relation: string;
  consequence: string;
  fact: string;
}

export interface SectionMeta {
  id: string;
  seq: number;
  title: string;
  short: string;
  start: string;
  end: string;
  t0: number;
  t1: number;
  kind: SectionKind;
  summary: TS;
  transition: string;
  scenes: SceneId[];
  card?: LearningCard;
  asideSummary?: string;
  corrections?: Correction[];
  recall?: RecallItem[];
  mnemonic?: Mnemonic;
  review: ReviewLine;
}

export interface Cue {
  id: string;
  t0: number;
  t1: number;
  start: string;
  end: string;
  text: string;
  kind: 'lecture' | 'correction' | 'gap';
}

export interface CueSection {
  id: string;
  seq: number;
  title: string;
  start: string;
  cues: Cue[];
}
