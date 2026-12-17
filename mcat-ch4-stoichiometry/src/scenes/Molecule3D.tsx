import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import MOLS from '../data/molecules3d.json';
import { elementColor } from '../science/elements';
import { useStore } from '../shell/store';

interface Atom3 {
  el: string;
  x: number;
  y: number;
  z: number;
  charge?: number;
  label?: string;
}
interface Mol3 {
  name: string;
  atoms: Atom3[];
  bonds: number[][];
  method: string;
}

const DB = MOLS as unknown as Record<string, Mol3>;

/** Ionic radii (pm) for the rock-salt lattice; Na⁺ 102 pm, Cl⁻ 181 pm (Shannon, 6-coordinate). */
function naclLattice(): Mol3 {
  const half = 2.82; // Å, a = 5.64 Å
  const atoms: Atom3[] = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const na = (i + j + k) % 2 === 0;
        atoms.push({ el: na ? 'Na' : 'Cl', x: i * half, y: j * half, z: k * half, charge: na ? 1 : -1 });
      }
  return { name: 'Sodium chloride (rock-salt lattice), 3 × 3 × 3 ions', atoms, bonds: [], method: 'Ideal rock-salt geometry, a = 5.64 Å' };
}

export function getModel(key: string): Mol3 | undefined {
  if (key === 'nacl-lattice') return naclLattice();
  return DB[key];
}

const BALL: Record<string, number> = { H: 0.25, C: 0.38, N: 0.37, O: 0.36, S: 0.5, P: 0.5, Cl: 0.5, Mn: 0.55, Cr: 0.55, Na: 0.5 };
const IONIC: Record<string, number> = { Na: 1.02, Cl: 1.81 };

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Rotatable 3D model. Organic coordinates come from RDKit (ETKDGv3 + MMFF94);
 * inorganic ions use ideal VSEPR geometry with typical bond lengths.
 */
export default function Molecule3D({ keys, caption }: { keys: string[]; caption: string }) {
  const { reducedMotion } = useStore();
  const [idx, setIdx] = useState(0);
  const [labels, setLabels] = useState(true);
  const [spin, setSpin] = useState(!reducedMotion);
  const [trueSize, setTrueSize] = useState(false);
  const key = keys[idx] ?? keys[0]!;
  const mol = useMemo(() => getModel(key), [key]);
  const mountRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<() => void>(() => {});
  const spinRef = useRef(spin);
  spinRef.current = spin;
  const [gl] = useState(hasWebGL);
  const [failed, setFailed] = useState(false);
  const isLattice = key === 'nacl-lattice';

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !mol || !gl) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    mount.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dl = new THREE.DirectionalLight(0xffffff, 1.6);
    dl.position.set(4, 6, 8);
    scene.add(dl);
    const dl2 = new THREE.DirectionalLight(0xffffff, 0.5);
    dl2.position.set(-6, -3, -4);
    scene.add(dl2);

    const group = new THREE.Group();
    scene.add(group);
    // centre the molecule
    const c = mol.atoms.reduce((a, at) => ({ x: a.x + at.x / mol.atoms.length, y: a.y + at.y / mol.atoms.length, z: a.z + at.z / mol.atoms.length }), { x: 0, y: 0, z: 0 });
    const pos = mol.atoms.map((a) => new THREE.Vector3(a.x - c.x, a.y - c.y, a.z - c.z));
    const disposables: { dispose: () => void }[] = [];
    const sphere = new THREE.SphereGeometry(1, 40, 28);
    disposables.push(sphere);
    mol.atoms.forEach((a, i) => {
      const r = isLattice ? (IONIC[a.el] ?? 1) * (trueSize ? 1 : 0.42) : BALL[a.el] ?? 0.4;
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(elementColor(a.el)), roughness: 0.45, metalness: 0.05 });
      disposables.push(mat);
      const m = new THREE.Mesh(sphere, mat);
      m.scale.setScalar(r);
      m.position.copy(pos[i]!);
      group.add(m);
    });
    const cyl = new THREE.CylinderGeometry(0.075, 0.075, 1, 16);
    disposables.push(cyl);
    const bondMat = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.5 });
    disposables.push(bondMat);
    const organic = mol.method.startsWith('RDKit');
    for (const [i, j, order] of mol.bonds as [number, number, number][]) {
      const a = pos[i]!;
      const b = pos[j]!;
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const n = organic ? order : 1;
      // offset direction perpendicular to the bond for double/triple bonds
      const perp = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1));
      if (perp.lengthSq() < 1e-6) perp.set(1, 0, 0);
      perp.normalize().multiplyScalar(0.12);
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(cyl, bondMat);
        m.scale.set(1, len, 1);
        m.position.copy(mid).addScaledVector(perp, n === 1 ? 0 : k - (n - 1) / 2);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        group.add(m);
      }
    }
    // labels as sprites
    const sprites: THREE.Sprite[] = [];
    if (labels) {
      mol.atoms.forEach((a, i) => {
        const text = a.label ?? (a.el === 'H' && !isLattice ? '' : isLattice ? `${a.el}${a.charge && a.charge > 0 ? '⁺' : '⁻'}` : a.el);
        if (!text) return;
        const cv = document.createElement('canvas');
        cv.width = 128;
        cv.height = 64;
        const ctx = cv.getContext('2d');
        if (!ctx) return;
        ctx.font = '700 34px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 7;
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.strokeText(text, 64, 32);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, 64, 32);
        const tex = new THREE.CanvasTexture(cv);
        disposables.push(tex);
        const sm = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
        disposables.push(sm);
        const s = new THREE.Sprite(sm);
        s.scale.set(0.9, 0.45, 1);
        s.position.copy(pos[i]!).add(new THREE.Vector3(0, 0, 0));
        s.renderOrder = 10;
        group.add(s);
        sprites.push(s);
      });
    }
    const radius = Math.max(2, ...pos.map((p) => p.length())) + (isLattice ? 2 : 1.2);
    const dist = radius / Math.tan((camera.fov * Math.PI) / 360);
    const home = new THREE.Vector3(dist * 0.35, dist * 0.25, dist * 0.9).normalize().multiplyScalar(dist);
    camera.position.copy(home);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = dist * 0.4;
    controls.maxDistance = dist * 2.5;
    resetRef.current = () => {
      camera.position.copy(home);
      controls.target.set(0, 0, 0);
      group.rotation.set(0, 0, 0);
      controls.update();
    };

    const resize = () => {
      const w = mount.clientWidth || 300;
      const h = Math.max(240, Math.min(420, w * 0.7));
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(mount);
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (spinRef.current) group.rotation.y += dt * 0.5;
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [mol, labels, gl, isLattice, trueSize]);

  if (!mol) return <p className="err">3D model “{key}” is unavailable.</p>;

  return (
    <div className="viewer3d">
      {keys.length > 1 ? (
        <div className="chips" role="group" aria-label="Choose a model">
          {keys.map((k, i) => (
            <button key={k} type="button" className="chip-btn" aria-pressed={i === idx} onClick={() => setIdx(i)}>
              {getModel(k)?.name.split(',')[0] ?? k}
            </button>
          ))}
        </div>
      ) : null}
      {gl && !failed ? (
        <div ref={mountRef} className="viewer3d-canvas" role="img" aria-label={`3D model of ${mol.name}. Drag to rotate, pinch or scroll to zoom.`} />
      ) : (
        <Fallback2D mol={mol} />
      )}
      <div className="row viewer3d-tools">
        <button type="button" className="btn small" onClick={() => resetRef.current()} disabled={!gl || failed}>
          Reset view
        </button>
        <label className="switch">
          <input type="checkbox" checked={spin} onChange={(e) => setSpin(e.target.checked)} disabled={!gl || failed} /> Auto-rotate
        </label>
        <label className="switch">
          <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> Labels
        </label>
        {isLattice ? (
          <label className="switch">
            <input type="checkbox" checked={trueSize} onChange={(e) => setTrueSize(e.target.checked)} /> True ion size
          </label>
        ) : null}
      </div>
      <p className="small muted">
        <strong>{mol.name}.</strong> {caption} Geometry: {mol.method}.{' '}
        {isLattice ? (trueSize ? 'Ions at their true ionic radii (Na⁺ 102 pm, Cl⁻ 181 pm) — they touch, so you cannot see inside.' : 'Ions shrunk to 42% of their ionic radii so you can see the inner ions.') : mol.method.startsWith('RDKit') ? 'Atoms drawn smaller than their true size (ball-and-stick).' : 'Sticks show connections only; bond orders and resonance aren’t shown.'}
        {gl && !failed ? ' Drag to rotate; scroll or pinch to zoom.' : ''}
      </p>
    </div>
  );
}

/** Static orthographic projection used when WebGL is unavailable. */
function Fallback2D({ mol }: { mol: Mol3 }) {
  const xs = mol.atoms.map((a) => a.x + a.z * 0.35);
  const ys = mol.atoms.map((a) => -a.y + a.z * 0.2);
  const minX = Math.min(...xs) - 1;
  const maxX = Math.max(...xs) + 1;
  const minY = Math.min(...ys) - 1;
  const maxY = Math.max(...ys) + 1;
  const order = mol.atoms.map((_, i) => i).sort((a, b) => mol.atoms[a]!.z - mol.atoms[b]!.z);
  return (
    <div>
      <p className="small muted">3D graphics aren’t available in this browser, so here is a fixed 2D projection of the same coordinates.</p>
      <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className="fallback2d" role="img" aria-label={`${mol.name} (2D projection)`}>
        {(mol.bonds as [number, number, number][]).map(([i, j], k) => (
          <line key={k} x1={xs[i]} y1={ys[i]} x2={xs[j]} y2={ys[j]} stroke="#9aa3b2" strokeWidth={0.12} />
        ))}
        {order.map((i) => (
          <g key={i}>
            <circle cx={xs[i]} cy={ys[i]} r={(BALL[mol.atoms[i]!.el] ?? 0.4) * 0.9} fill={elementColor(mol.atoms[i]!.el)} stroke="rgba(0,0,0,.4)" strokeWidth={0.04} />
          </g>
        ))}
      </svg>
    </div>
  );
}
