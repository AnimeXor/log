import type { ComponentType } from 'react';
import type { VisualId } from '../data/types';
import { KidneyOverview } from './KidneyOverview';
import { KidneySection, Sphincters } from './KidneySection';
import { Compartment } from './Compartment';
import { Osmoregulation } from './Osmoregulation';
import { Corpuscle } from './Corpuscle';
import { Gfr } from './Gfr';
import { Directions } from './Directions';
import { NephronRoute } from './NephronRoute';
import { PctCell } from './PctCell';
import { Countercurrent } from './Countercurrent';
import { Raas, MapEquation } from './Raas';
import { PrincipalCell } from './PrincipalCell';
import { Jga } from './Jga';
import { Urea, Ammonia, Conjugate } from './Chemistry';
import { AdhPathway, Vasopressin } from './Adh';
import { Skin } from './Skin';
import { Receptors } from './Receptors';
import { Thermo } from './Thermo';

/** Every VisualId used by the teaching data must resolve here (enforced by tests). */
export const VISUALS: Record<VisualId, ComponentType> = {
  kidneyOverview: KidneyOverview,
  nephronJob: () => <KidneyOverview startStep={3} />,
  compartment: Compartment,
  kidneySection: KidneySection,
  sphincters: Sphincters,
  osmoregulation: Osmoregulation,
  corpuscle: Corpuscle,
  gfr: Gfr,
  directions: Directions,
  nephronRoute: () => <NephronRoute preset="build" />,
  nephronGradient: () => <NephronRoute preset="gradient" />,
  countercurrent: Countercurrent,
  pctCell: PctCell,
  loop: () => <NephronRoute preset="loop" />,
  distalHormones: () => <NephronRoute preset="hormones" />,
  raas: () => <Raas preset="pathway" />,
  principalCell: () => <PrincipalCell mode="aldosterone" />,
  mapEquation: MapEquation,
  drugs: () => <Raas preset="drugs" />,
  jga: Jga,
  urea: Urea,
  ammonia: Ammonia,
  conjugate: Conjugate,
  adh: AdhPathway,
  aquaporin: () => <PrincipalCell mode="adh" />,
  vasopressin: Vasopressin,
  skin: () => <Skin preset="epidermis" />,
  keratinocyte: () => <Skin preset="keratinocyte" />,
  epidermalCells: () => <Skin preset="cells" />,
  dermis: () => <Skin preset="dermis" />,
  receptors: Receptors,
  thermo: Thermo,
};

export function Visual({ id }: { id: VisualId }) {
  const C = VISUALS[id];
  if (!C) return <div className="error-box">Diagram “{id}” is unavailable.</div>;
  return <C />;
}
