export type SceneId =
  | 'table' | 'shell-atom' | 'sketch' | 'families' | 'metal-lab' | 'oxidation' | 'zeff' | 'shield-demo'
  | 'trends' | 'staircase' | 'arsenate' | 'oxyanions' | 'carbon' | 'coulomb' | 'radius-compare'
  | 'isoelectronic' | 'ion-vs-atom' | 'ionize' | 'ie-graph' | 'ea' | 'bond' | 'dipoles' | 'salts'
  | 'resp-burst' | 'neon' | 'aufbau' | 'crystal-field';

export interface SceneRef {
  id: SceneId;
  preset?: string;
  /** Short name shown on the view switcher. */
  name: string;
}

export interface Correction {
  /** What the instructor said (paraphrased from the verbatim record). */
  said: string;
  /** Scientific clarification. */
  clarified: string;
  /** What to know for the MCAT. */
  mcat: string;
  /** Accuracy-note id from the supplied notes (A1–A14). */
  note: string;
}

export interface Concept {
  id: string;
  label: string;
  /** Start times (mm:ss, within this unit's lecture part) of the verbatim bullets this concept covers. */
  at: string[];
  /** Where the app teaches it: scene ids and/or card fields. */
  coveredBy: string[];
  /** Visibility level (master prompt §2). */
  level: 'core' | 'detail' | 'high-yield' | 'context' | 'beyond';
}

export interface RecallPrompt { q: string; a: string }

export interface Unit {
  id: string;
  /** Index into LECTURE_SECTIONS — this is the lecture order and never changes. */
  section: number;
  short: string;
  scenes: SceneRef[];
  yieldLevel: 'high' | 'medium' | 'context';
  card: {
    lookingAt: string;
    plain: string;
    simple: string;
    technical: string;
    why: string;
    changed?: string;
    next: string;
    prereq: string[];
    emphasized: string[];
    takeaway: string;
    dontOverthink?: string;
    mistake: string;
    correct: string;
    analogy?: string;
    memory?: string;
    learnMore?: string[];
    beyond?: string[];
  };
  corrections: Correction[];
  concepts: Concept[];
  /** Start times of classroom asides, jokes, procedural pauses and caption gaps (kept verbatim in the record). */
  asides: string[];
  recall: RecallPrompt[];
}
