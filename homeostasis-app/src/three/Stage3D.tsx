import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useDiagram } from '../components/diagram/Diagram';
import { ease } from '../lib/geometry';

export interface Label3D {
  id: string;
  /** Unique key when several labels share one item id. */
  key?: string;
  text: string;
  pos: THREE.Vector3;
  /** Optional dynamic visibility (e.g. only after a step). */
  show?: (time: number, opts: Record<string, unknown>) => boolean;
}

export interface CameraKey {
  at: number;
  pos: [number, number, number];
  target: [number, number, number];
}

export interface SceneRuntime {
  pickables: THREE.Object3D[];
  labels: Label3D[];
  cameraKeys?: CameraKey[];
  home: { pos: [number, number, number]; target: [number, number, number] };
  update(time: number, opts: Record<string, unknown>): void;
  dispose?(): void;
}

export type SceneFactory = (ctx: { scene: THREE.Scene }) => SceneRuntime;

export function webglAvailable(): boolean {
  if (typeof window === 'undefined' || (typeof WebGLRenderingContext === 'undefined' && typeof WebGL2RenderingContext === 'undefined')) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Camera keyframes: from each key's time the camera glides (2 s, eased) from the previous key to it. */
export function cameraAt(keys: CameraKey[], t: number): { pos: THREE.Vector3; target: THREE.Vector3 } {
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1]!.at) i++;
  const cur = keys[i]!;
  const prev = keys[Math.max(0, i - 1)]!;
  const k = i === 0 ? 1 : ease(Math.min(1, Math.max(0, (t - cur.at) / 2)));
  return {
    pos: new THREE.Vector3(...prev.pos).lerp(new THREE.Vector3(...cur.pos), k),
    target: new THREE.Vector3(...prev.target).lerp(new THREE.Vector3(...cur.target), k),
  };
}

/**
 * Generic WebGL stage used by every 3-D view. Renders on demand (only when time, options, camera or size
 * change), places HTML labels by projecting 3-D anchors, and routes taps to the shared diagram
 * selection / quiz logic so 3-D structures behave like the 2-D hotspots.
 */
export function Stage3D(props: {
  factory: SceneFactory;
  time: number;
  opts: Record<string, unknown>;
  guided: boolean;
  onUserMove: () => void;
  resetSignal: number;
  ariaLabel: string;
}) {
  const d = useDiagram();
  const wrap = useRef<HTMLDivElement>(null);
  const labelRefs = useRef(new Map<string, HTMLDivElement>());
  const st = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    runtime: SceneRuntime;
    render: () => void;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [labels, setLabels] = useState<Label3D[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [interact, setInteract] = useState(() => {
    try {
      return !window.matchMedia('(pointer: coarse)').matches;
    } catch {
      return true;
    }
  });
  const latest = useRef({ time: props.time, opts: props.opts, d });
  latest.current = { time: props.time, opts: props.opts, d };
  const onUserMove = useRef(props.onUserMove);
  onUserMove.current = props.onUserMove;

  // ---- mount ----
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    if (!webglAvailable()) {
      setError('This device or browser has WebGL turned off, so the 3-D view cannot run. The 2-D diagrams above show the same anatomy.');
      return;
    }
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setError('Could not start WebGL for the 3-D view. The 2-D diagrams show the same anatomy.');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.localClippingEnabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.prepend(renderer.domElement);
    renderer.domElement.className = 'stage3d__canvas';

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff8f0, 0x6b5a50, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(0.6, 1.8, 1.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xdfe8ff, 0.9);
    rim.position.set(-0.8, 1.2, -1.0);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.005, 20);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.minDistance = 0.04;
    controls.maxDistance = 3;
    controls.zoomSpeed = 0.8;

    const runtime = props.factory({ scene });
    camera.position.set(...runtime.home.pos);
    controls.target.set(...runtime.home.target);
    controls.update();

    const tmp = new THREE.Vector3();
    const render = () => {
      renderer.render(scene, camera);
      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      const { time, opts } = latest.current;
      for (const lb of runtime.labels) {
        const div = labelRefs.current.get(lb.key ?? lb.id);
        if (!div) continue;
        tmp.copy(lb.pos).project(camera);
        const visible = tmp.z < 1 && tmp.z > -1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05 && (!lb.show || lb.show(time, opts));
        div.style.display = visible ? '' : 'none';
        if (visible) div.style.transform = `translate(${((tmp.x + 1) / 2) * w}px, ${((1 - tmp.y) / 2) * h}px) translate(-50%, -120%)`;
      }
    };
    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        render();
      });
    };
    controls.addEventListener('change', schedule);
    controls.addEventListener('start', () => onUserMove.current());

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      schedule();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);
    resize();

    // tap-to-select (ignores drags)
    const ray = new THREE.Raycaster();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const r = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(runtime.pickables.filter((o) => o.visible), false);
      const hit = hits.find((h) => {
        const m = (h.object as THREE.Mesh).material as THREE.Material;
        const planes = m.clippingPlanes;
        return !planes?.length || planes.every((p) => p.distanceToPoint(h.point) >= -1e-5);
      });
      const id = hit?.object.userData.itemId as string | undefined;
      setPicked(hit ? (hit.object.userData.partName as string | undefined) ?? hit.object.name ?? null : null);
      const dd = latest.current.d;
      if (dd.labelMode === 'quiz') {
        if (id) dd.quizAnswer(id);
      } else dd.select(id ?? null);
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    st.current = { renderer, scene, camera, controls, runtime, render: schedule };
    if (import.meta.env.DEV) (window as unknown as { __stage3d?: unknown }).__stage3d = st.current;
    setLabels(runtime.labels);
    runtime.update(latest.current.time, latest.current.opts);
    schedule();

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      runtime.dispose?.();
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
      st.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.factory]);

  // ---- time / options / guided camera ----
  useEffect(() => {
    const s = st.current;
    if (!s) return;
    s.runtime.update(props.time, props.opts);
    if (props.guided && s.runtime.cameraKeys?.length) {
      const c = cameraAt(s.runtime.cameraKeys, props.time);
      s.camera.position.copy(c.pos);
      s.controls.target.copy(c.target);
      s.camera.lookAt(c.target);
    }
    s.render();
  }, [props.time, props.opts, props.guided]);

  useEffect(() => {
    const s = st.current;
    if (!s || !props.resetSignal) return;
    s.camera.position.set(...s.runtime.home.pos);
    s.controls.target.set(...s.runtime.home.target);
    s.controls.update();
    s.render();
  }, [props.resetSignal]);

  // ---- selection highlight ----
  useEffect(() => {
    const s = st.current;
    if (!s) return;
    for (const o of s.runtime.pickables) {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (!m || !('emissive' in m)) continue;
      const on = d.labelMode !== 'quiz' && d.selected != null && o.userData.itemId === d.selected;
      m.emissive.setHex(on ? 0x6a4a00 : 0x000000);
    }
    s.render();
  }, [d.selected, d.labelMode]);

  useEffect(() => {
    const s = st.current;
    if (s) s.controls.enabled = interact;
  }, [interact, labels]);

  useEffect(() => {
    st.current?.render();
  }, [d.labelMode, labels]);

  if (error) return <div className="stage3d stage3d--error" role="note">{error}</div>;

  const shown = labels.filter((l) => {
    if (d.labelMode === 'quiz') return false;
    if (d.labelMode === 'hide') return d.selected === l.id;
    if (d.labelMode === 'essentials') return d.isEssential(l.id) || d.selected === l.id;
    return true;
  });

  return (
    <div className="stage3d" ref={wrap} role="img" aria-label={props.ariaLabel}>
      <div className="stage3d__labels" aria-hidden="true">
        {shown.map((l) => (
          <div
            key={l.key ?? l.id}
            className={`lbl3d${d.selected === l.id ? ' lbl3d--sel' : ''}`}
            ref={(el) => {
              if (el) labelRefs.current.set(l.key ?? l.id, el);
              else labelRefs.current.delete(l.key ?? l.id);
              st.current?.render();
            }}
          >
            {l.text}
          </div>
        ))}
      </div>
      {picked && d.labelMode !== 'quiz' ? <div className="stage3d__picked">Mesh: {picked}</div> : null}
      <button type="button" className={`stage3d__interact btn btn--sm${interact ? ' btn--primary' : ''}`} onClick={() => setInteract((v) => !v)} aria-pressed={interact}>
        {interact ? 'Rotate/zoom: on' : 'Tap to rotate/zoom'}
      </button>
    </div>
  );
}
