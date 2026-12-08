import type { ComponentType } from 'react';
import type { SceneId } from '../data/unitTypes';
import { TableScene } from './tableScenes';
import { ShellAtomScene, ZeffScene, ShieldDemoScene, RadiusCompareScene, CarbonScene, CoulombScene } from './atomScenes';
import { IsoelectronicScene, IonVsAtomScene, IonizeScene, IeGraphScene, EaScene, TrendsScene } from './ionScenes';
import { BondScene, DipolesScene, SaltsScene } from './bondScenes';
import { MetalLabScene, OxidationScene } from './metalScenes';
import { SketchScene, FamiliesScene, StaircaseScene } from './sketchScenes';
import { ArsenateScene, OxyanionsScene, RespBurstScene } from './bioScenes';
import { NeonScene, AufbauScene, CrystalFieldScene } from './lightScenes';

/** `animated` says whether a scene (for a given preset) has a timeline: story mode waits for it to end instead of a reading timer. */
export interface SceneReg { C: ComponentType<{ preset?: string }>; animated: boolean | ((preset?: string) => boolean) }
export const isAnimated = (r: SceneReg, preset?: string) => (typeof r.animated === 'function' ? r.animated(preset) : r.animated);

export const SCENES: Record<SceneId, SceneReg> = {
  table: { C: TableScene, animated: (p) => p === 'periods-groups' },
  'shell-atom': { C: ShellAtomScene, animated: true },
  sketch: { C: SketchScene, animated: true },
  families: { C: FamiliesScene, animated: (p) => p === 'examples' || p === 'phases' },
  'metal-lab': { C: MetalLabScene, animated: true },
  oxidation: { C: OxidationScene, animated: false },
  zeff: { C: ZeffScene, animated: (p) => p !== 'shells' },
  'shield-demo': { C: ShieldDemoScene, animated: true },
  trends: { C: TrendsScene, animated: false },
  staircase: { C: StaircaseScene, animated: true },
  arsenate: { C: ArsenateScene, animated: true },
  oxyanions: { C: OxyanionsScene, animated: false },
  carbon: { C: CarbonScene, animated: true },
  coulomb: { C: CoulombScene, animated: false },
  'radius-compare': { C: RadiusCompareScene, animated: true },
  isoelectronic: { C: IsoelectronicScene, animated: (p) => p === 'solution' },
  'ion-vs-atom': { C: IonVsAtomScene, animated: true },
  ionize: { C: IonizeScene, animated: true },
  'ie-graph': { C: IeGraphScene, animated: false },
  ea: { C: EaScene, animated: true },
  bond: { C: BondScene, animated: false },
  dipoles: { C: DipolesScene, animated: true },
  salts: { C: SaltsScene, animated: true },
  'resp-burst': { C: RespBurstScene, animated: true },
  neon: { C: NeonScene, animated: true },
  aufbau: { C: AufbauScene, animated: true },
  'crystal-field': { C: CrystalFieldScene, animated: true },
};
