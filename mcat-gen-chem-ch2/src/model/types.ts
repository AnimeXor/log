export type ElementClass = 'metal' | 'metalloid' | 'nonmetal';
export type Family =
  | 'hydrogen' | 'alkali' | 'alkaline-earth' | 'transition' | 'lanthanide' | 'actinide'
  | 'main' | 'chalcogen' | 'halogen' | 'noble';

export interface ElementRecord {
  readonly z: number;
  readonly symbol: string;
  readonly name: string;
  readonly mass: number | null;
  readonly period: number;
  readonly group: number;
  readonly block: string;
  readonly x: number;
  readonly y: number;
  readonly cls: ElementClass;
  readonly boundary: boolean;
  readonly predicted: boolean;
  readonly family: Family;
  readonly phase: string;
  readonly config: string;
  readonly configShort: string;
  readonly shells: readonly number[];
  readonly en: number | null;
  readonly ea: number | null;
  readonly ie: readonly number[];
  readonly rCalc: number | null;
  readonly rEmp: number | null;
  readonly rCov: number | null;
}

export interface LectureSection {
  readonly index: number;
  readonly part: number;
  readonly start: string;
  readonly startSec: number;
  readonly title: string;
}

export interface LectureBullet {
  readonly id: string;
  readonly part: number;
  readonly section: number;
  readonly start: string;
  readonly end: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly url: string;
  readonly text: string;
}

export interface AccuracyNote {
  readonly id: string;
  readonly title: string;
  readonly body: string;
}
