import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { DiagramShell, type DiagramItem, type LegendEntry } from '../components/diagram/Diagram';
import { useTimeline, type TimelineStep } from '../lib/useTimeline';
import { Toggle, Segmented } from '../components/ui';
import { Stage3D, type SceneFactory } from '../three/Stage3D';
import { createUrinaryScene, URINARY_ITEMS, URINARY_SIMPLE, URINARY_STEPS } from '../three/scenes/urinary';
import { createRaasScene, RAAS3D_ITEMS, RAAS3D_SIMPLE, RAAS3D_STEPS } from '../three/scenes/raas';
import { createAdhScene, ADH3D_ITEMS, ADH3D_SIMPLE, ADH3D_STEPS } from '../three/scenes/adh';
import { createSkinScene, SKIN3D_ITEMS, SKIN3D_STEPS } from '../three/scenes/skin';
import { createAtlasScene, ATLAS_ITEMS, ATLAS_GROUPS } from '../three/scenes/atlas';
import { C } from '../lib/palette';

const CREDIT = 'Anatomy: BodyParts3D 4.0 © Database Center for Life Science, CC BY 4.0, via the Human Atlas app (MIT). Adult male reference; meshes simplified (≤0.2% error) by the atlas.';

interface Toggle3D {
  key: string;
  label: string;
  def: boolean;
}

function Scene3D(props: {
  title: string;
  viewing: string;
  factory: SceneFactory;
  steps?: TimelineStep[];
  duration?: number;
  simple?: string[];
  items: DiagramItem[];
  toggles: Toggle3D[];
  legend?: LegendEntry[];
  note?: string;
  extra?: (opts: Record<string, unknown>, set: (k: string, v: unknown) => void) => ReactNode;
  extraDefaults?: Record<string, unknown>;
  startStep?: number;
}) {
  const tl = useTimeline({ duration: props.duration ?? 1, steps: props.steps ?? [] });
  useEffect(() => {
    const at = props.steps?.[props.startStep ?? 0]?.at;
    if (at) tl.seek(at + 0.01);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [guided, setGuided] = useState(true);
  const [reset, setReset] = useState(0);
  const [raw, setRaw] = useState<Record<string, unknown>>(() => ({
    ...Object.fromEntries(props.toggles.map((t) => [t.key, t.def])),
    ...(props.extraDefaults ?? {}),
  }));
  const opts = useMemo(() => raw, [raw]);
  const set = (k: string, v: unknown) => setRaw((o) => ({ ...o, [k]: v }));
  const hasTimeline = !!props.steps?.length;
  return (
    <DiagramShell
      title={props.title}
      viewing={props.viewing}
      items={props.items}
      timeline={hasTimeline ? tl : undefined}
      simpleCaptions={props.simple}
      viewBoxWidth={900}
      stage3d
      legend={props.legend}
      note={[props.note, CREDIT].filter(Boolean).join(' ')}
      controls={
        <>
          {hasTimeline ? (
            <Toggle
              label="Guided camera"
              checked={guided}
              onChange={(v) => setGuided(v)}
              hint="The camera follows each step. Dragging the model switches to free orbit."
            />
          ) : null}
          <button type="button" className="btn btn--sm" onClick={() => { setGuided(false); setReset((r) => r + 1); }}>
            Reset view
          </button>
          {props.toggles.map((t) => (
            <Toggle key={t.key} label={t.label} checked={!!raw[t.key]} onChange={(v) => set(t.key, v)} />
          ))}
          {props.extra?.(raw, set)}
        </>
      }
    >
      <Stage3D factory={props.factory} time={tl.time} opts={opts} guided={guided && hasTimeline} onUserMove={() => setGuided(false)} resetSignal={reset} ariaLabel={props.title} />
    </DiagramShell>
  );
}

export function Urinary3D({ startStep = 0 }: { startStep?: number }) {
  return (
    <Scene3D
      startStep={startStep}
      title="3-D: kidneys, renal vessels & urinary tract (real anatomy)"
      viewing="Real 3-D meshes from BodyParts3D (adult male). Default view is ANTERIOR (you face the person: their right is on your left). Drag to orbit, pinch/scroll to zoom, right-drag or two-finger drag to pan. Tap any structure for details."
      factory={createUrinaryScene}
      steps={URINARY_STEPS}
      duration={36}
      simple={URINARY_SIMPLE}
      items={URINARY_ITEMS}
      toggles={[
        { key: 'skin', label: 'Body outline', def: true },
        { key: 'bones', label: 'Skeleton landmarks', def: true },
        { key: 'psoas', label: 'Psoas muscles', def: false },
        { key: 'keepCut', label: 'Keep kidneys cut open', def: startStep >= 6 },
      ]}
      legend={[
        { color: C.artery, label: 'Arterial blood' },
        { color: C.vein, label: 'Venous blood' },
        { color: C.urine, label: 'Urine' },
      ]}
      note="Flow particles follow centrelines computed from the real vessel meshes; speeds are slowed for viewing. Sphincters are schematic rings placed on the real urethra (the source has no sphincter meshes). Kidney cut: outline exact, internal pattern schematic."
    />
  );
}

export function Raas3D() {
  return (
    <Scene3D
      title="3-D: RAAS through the real organs"
      viewing="Real organ meshes (BodyParts3D): liver, kidneys, adrenal glands, heart, bronchial tree (marks the lungs — the source has no lung surface), aorta and IVC. The blood route is drawn through the real vessels and organs but shortened inside the heart and lungs. Anterior view by default."
      factory={createRaasScene}
      steps={RAAS3D_STEPS}
      duration={34}
      simple={RAAS3D_SIMPLE}
      items={RAAS3D_ITEMS}
      toggles={[{ key: 'skin', label: 'Body outline', def: true }]}
      extraDefaults={{ drug: 'none' }}
      extra={(o, set) => (
        <Segmented
          small
          label="Drug"
          value={String(o.drug)}
          onChange={(v) => set('drug', v)}
          options={[
            { value: 'none', label: 'No drug' },
            { value: 'acei', label: 'ACE inhibitor' },
            { value: 'arb', label: 'ARB' },
          ]}
        />
      )}
      legend={[
        { color: C.renin, label: 'Renin' },
        { color: C.angiogen, label: 'Angiotensinogen' },
        { color: C.ang1, label: 'Angiotensin I' },
        { color: C.ang2, label: 'Angiotensin II' },
        { color: C.aldo, label: 'Aldosterone' },
      ]}
      note="Molecule sizes hugely exaggerated. Route lengths and timing are schematic."
    />
  );
}

export function Adh3D() {
  return (
    <Scene3D
      title="3-D: ADH from hypothalamus to kidney (real anatomy)"
      viewing="Real meshes (BodyParts3D): brain (white matter, brainstem, cerebellum), hypothalamus and pituitary gland, then the kidneys. The pituitary mesh is a single gland; its posterior lobe is shown by colouring the back part (approximate boundary). Default view: from the patient’s left side for the head, then anterior."
      factory={createAdhScene}
      steps={ADH3D_STEPS}
      duration={30}
      simple={ADH3D_SIMPLE}
      items={ADH3D_ITEMS}
      toggles={[{ key: 'skin', label: 'Body outline', def: true }]}
      legend={[
        { color: C.signal, label: 'Action potentials' },
        { color: C.adh, label: 'ADH' },
        { color: C.water, label: 'Water returned' },
      ]}
      note="The ADH route from pituitary to kidney is drawn through the real heart, aorta and renal arteries but shortened; the axon tract is drawn as a schematic line through the pituitary stalk."
    />
  );
}

export function Skin3D({ startStep = 0 }: { startStep?: number }) {
  return (
    <Scene3D
      startStep={startStep}
      title="3-D: a block of skin (cut-away)"
      viewing="A procedurally modelled 3-D block of thin (hairy) skin, about 3 mm wide in reality, with the front face cut away so the layers show. Layer thicknesses are exaggerated in the epidermis so the strata are visible. This is a model, not a scan."
      factory={createSkinScene}
      steps={SKIN3D_STEPS}
      duration={20}
      items={SKIN3D_ITEMS}
      toggles={[
        { key: 'thick', label: 'Thick skin (palm/sole)', def: false },
        { key: 'sweat', label: 'Sweating', def: true },
      ]}
      note="Procedural model built for this app (not BodyParts3D, which does not contain microscopic skin layers)."
    />
  );
}

export function Atlas3D() {
  return (
    <Scene3D
      title="3-D atlas: every structure used in this chapter"
      viewing="All 195 BodyParts3D meshes extracted for this chapter. Toggle systems, tap any part to identify it, orbit and zoom freely. Anterior view to start."
      factory={createAtlasScene}
      items={ATLAS_ITEMS}
      toggles={ATLAS_GROUPS.map((g) => ({ key: g.key, label: g.label, def: g.def }))}
    />
  );
}

