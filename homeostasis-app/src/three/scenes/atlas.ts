import * as THREE from 'three';
import { loadAnatomy } from '../anatomy';
import { addPart, COL, v3 } from '../kit';
import type { SceneFactory, Label3D } from '../Stage3D';

export const ATLAS_GROUPS: { key: string; label: string; def: boolean; groups: string[]; color: number; opacity?: number }[] = [
  { key: 'urinary', label: 'Urinary', def: true, groups: ['kidney', 'ureter', 'bladder', 'urethra'], color: COL.kidney },
  { key: 'endocrine', label: 'Endocrine', def: true, groups: ['adrenal', 'pituitary', 'hypothalamus'], color: COL.adrenal },
  { key: 'arteries', label: 'Arteries', def: true, groups: ['aorta', 'renalArtery', 'iliacArtery'], color: COL.artery },
  { key: 'veins', label: 'Veins', def: true, groups: ['ivc', 'renalVein', 'iliacVein', 'suprarenalVessel'], color: COL.vein },
  { key: 'liver', label: 'Liver', def: true, groups: ['liver'], color: COL.liver, opacity: 0.85 },
  { key: 'thorax', label: 'Heart & airways', def: true, groups: ['heart', 'bronchi'], color: COL.heart, opacity: 0.8 },
  { key: 'brain', label: 'Brain', def: true, groups: ['brain', 'brainstem'], color: COL.brain, opacity: 0.5 },
  { key: 'bones', label: 'Skeleton landmarks', def: true, groups: ['vertebra', 'pelvisBone', 'rib'], color: COL.bone },
  { key: 'muscle', label: 'Psoas', def: false, groups: ['psoas'], color: COL.muscle },
  { key: 'other', label: 'Prostate', def: true, groups: ['prostate'], color: COL.prostate },
  { key: 'skin', label: 'Skin (outline)', def: true, groups: ['skin'], color: COL.skin, opacity: 0.1 },
];

export const createAtlasScene: SceneFactory = ({ scene }) => {
  const root = new THREE.Group();
  scene.add(root);
  const byKey = new Map<string, THREE.Mesh[]>();
  const colorFor: Record<string, number> = {
    ureter: COL.ureter,
    bladder: COL.bladder,
    urethra: COL.urethra,
    pituitary: COL.pituitary,
    hypothalamus: COL.hypothalamus,
    bronchi: COL.bronchi,
    brainstem: COL.brainstem,
  };
  for (const part of loadAnatomy().values()) {
    const cat = ATLAS_GROUPS.find((g) => g.groups.includes(part.meta.group));
    if (!cat) continue;
    const m = addPart(root, part, {
      color: colorFor[part.meta.group] ?? cat.color,
      opacity: cat.opacity,
      itemId: cat.key,
      ghost: cat.key === 'skin',
    });
    m.userData.partName = `${part.meta.name} (${part.meta.id}, ${part.meta.fma})`;
    if (!byKey.has(cat.key)) byKey.set(cat.key, []);
    byKey.get(cat.key)!.push(m);
  }
  const labels: Label3D[] = [
    { id: 'urinary', text: 'Kidneys', pos: v3(0.0, 1.16, 0.0) },
    { id: 'liver', text: 'Liver', pos: v3(-0.06, 1.26, 0.08) },
    { id: 'thorax', text: 'Heart & airways', pos: v3(0.02, 1.36, 0.07) },
    { id: 'brain', text: 'Brain', pos: v3(0, 1.71, 0.02) },
    { id: 'endocrine', text: 'Pituitary & hypothalamus', pos: v3(0, 1.6, 0.03) },
  ];
  return {
    pickables: root.children.filter((o) => o.userData.itemId),
    labels,
    home: { pos: [0.0, 1.25, 1.9], target: [0, 1.22, 0] },
    update(_t, opts) {
      for (const [k, list] of byKey) for (const m of list) m.visible = opts[k] !== false;
    },
  };
};

export const ATLAS_ITEMS = ATLAS_GROUPS.filter((g) => g.key !== 'skin').map((g) => ({
  id: g.key,
  name: g.label,
  essential: ['urinary', 'liver', 'thorax', 'brain', 'endocrine'].includes(g.key),
  what: `BodyParts3D meshes in this group: ${g.groups.join(', ')}. Tap a part — its exact mesh name, BodyParts3D id and FMA concept appear at the top left of the view.`,
}));
