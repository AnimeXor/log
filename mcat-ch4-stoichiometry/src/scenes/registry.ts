import type { SceneId } from '../data/types';
import type { SceneDef } from './kit';
import { isotopeAverage, moleculeVsLattice } from './s01';
import { molarMassBuilder, percentComposition, threeColumns } from './mass';
import { conversionMap, moleBalance, moleMagnitude, scaleBridge } from './mole';
import { estimateBounds, flipAndCancel, multiplyByOne } from './fractions';
import { equivalents, normalityBeakers } from './acid';
import { anomers, formulaLevels, glucoseRing, twoScales } from './glucose';
import { atpEnergy, combination, combustion, decomposition, explainItBack, neutralization, replacementDance } from './reactions';
import { balanceLab, c9h20Balance, reviewMethod } from './balance';
import { chlorineLadder, finalIons, formalChargeLab, ions27, thioSwap } from './ions';

/** Every scene id maps to a fully built scene; the type makes a missing one a compile error. */
const BUILT: Record<SceneId, SceneDef> = {
  'molecule-vs-lattice': moleculeVsLattice,
  'isotope-average': isotopeAverage,
  'molar-mass-builder': molarMassBuilder,
  'three-columns': threeColumns,
  'percent-composition': percentComposition,
  'mole-balance': moleBalance,
  'mole-magnitude': moleMagnitude,
  'scale-bridge': scaleBridge,
  'conversion-map': conversionMap,
  'multiply-by-one': multiplyByOne,
  'flip-and-cancel': flipAndCancel,
  'estimate-bounds': estimateBounds,
  equivalents,
  'normality-beakers': normalityBeakers,
  'two-scales': twoScales,
  'glucose-ring': glucoseRing,
  anomers,
  'formula-levels': formulaLevels,
  'explain-it-back': explainItBack,
  combination,
  decomposition,
  combustion,
  'atp-energy': atpEnergy,
  'replacement-dance': replacementDance,
  neutralization,
  'c9h20-balance': c9h20Balance,
  'balance-lab': balanceLab,
  'review-method': reviewMethod,
  'chlorine-ladder': chlorineLadder,
  'formal-charge-lab': formalChargeLab,
  'ions-27': ions27,
  'thio-swap': thioSwap,
  'final-ions': finalIons,
};

const ALL_IDS: SceneId[] = [
  'molecule-vs-lattice', 'isotope-average', 'molar-mass-builder', 'mole-balance', 'mole-magnitude', 'scale-bridge',
  'conversion-map', 'three-columns', 'multiply-by-one', 'flip-and-cancel', 'estimate-bounds', 'equivalents',
  'normality-beakers', 'two-scales', 'glucose-ring', 'anomers', 'formula-levels', 'percent-composition',
  'explain-it-back', 'combination', 'decomposition', 'combustion', 'atp-energy', 'replacement-dance',
  'neutralization', 'c9h20-balance', 'balance-lab', 'review-method', 'chlorine-ladder', 'formal-charge-lab',
  'ions-27', 'thio-swap', 'final-ions',
];

export const SCENES: Record<SceneId, SceneDef> = BUILT;
export const SCENE_IDS = ALL_IDS;
