// Builds the cut face ("cap") of a kidney clipped by a coronal plane. The PARENCHYMA OUTLINE is the exact
// intersection of the BodyParts3D kidney surface with the plane. In a mid-coronal cut that outline is
// C-shaped: the renal sinus opens medially at the hilum. The cap covers the outline's convex hull so the
// sinus (fat, calyces, pelvis) can be painted into that notch. The internal pattern (cortex band,
// pyramids, columns, calyces, pelvis) is schematic, fitted to the real outline — the source mesh is a
// surface without internal anatomy.
import * as THREE from 'three';
import { sectionZ, type Part } from './anatomy';

const SIZE = 512;
const PAD = 10;
const CORTEX = 0.0085; // m (≈ 1 cm in an 11 cm kidney)

export interface SectionCap {
  mesh: THREE.Mesh;
  update(z0: number, interior: number): void;
  anchors: { cortex: THREE.Vector3; medulla: THREE.Vector3; pelvis: THREE.Vector3; papilla: THREE.Vector3 };
}

type V2 = THREE.Vector2;

export function pointInPoly(x: number, y: number, poly: V2[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** All distances t > 0 at which the ray p + t·d crosses the polygon boundary, ascending. */
export function rayHits(p: V2, d: V2, poly: V2[]): number[] {
  const out: number[] = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j]!;
    const b = poly[i]!;
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const den = d.x * ey - d.y * ex;
    if (Math.abs(den) < 1e-14) continue;
    const apx = a.x - p.x;
    const apy = a.y - p.y;
    const t = (apx * ey - apy * ex) / den;
    const u = (apx * d.y - apy * d.x) / den;
    if (t > 1e-7 && u >= 0 && u < 1) out.push(t);
  }
  return out.sort((x, y) => x - y);
}

export function convexHull(pts: V2[]): V2[] {
  const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: V2, a: V2, b: V2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: V2[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: V2[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]!;
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

export function createSectionCap(kidney: Part, hilumHint: THREE.Vector3): SectionCap {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  mesh.visible = false;
  mesh.renderOrder = 2;
  mesh.name = 'Coronal cut surface (outline exact; interior schematic)';
  const anchors = { cortex: new THREE.Vector3(), medulla: new THREE.Vector3(), pelvis: new THREE.Vector3(), papilla: new THREE.Vector3() };
  let lastKey = '';

  const update = (z0: number, interior: number) => {
    const key = `${z0.toFixed(5)}|${interior.toFixed(2)}`;
    if (key === lastKey) return;
    lastKey = key;
    const loop = sectionZ(kidney, z0);
    if (loop.length < 6) {
      mesh.visible = false;
      return;
    }
    const hull = convexHull(loop);
    let minx = Infinity;
    let miny = Infinity;
    let maxx = -Infinity;
    let maxy = -Infinity;
    for (const p of hull) {
      minx = Math.min(minx, p.x);
      miny = Math.min(miny, p.y);
      maxx = Math.max(maxx, p.x);
      maxy = Math.max(maxy, p.y);
    }
    const span = Math.max(maxx - minx, maxy - miny) || 1;
    const sc = (SIZE - 2 * PAD) / span;
    const cx = (x: number) => PAD + (x - minx) * sc;
    const cy = (y: number) => PAD + (maxy - y) * sc;

    // cap geometry = convex hull (parenchyma + the sinus notch); unpainted texels are discarded
    const geo = new THREE.ShapeGeometry(new THREE.Shape(hull.map((p) => new THREE.Vector2(p.x, p.y))));
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = cx(pos.getX(i)) / SIZE;
      uv[i * 2 + 1] = 1 - cy(pos.getY(i)) / SIZE;
      pos.setZ(i, z0);
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    mesh.geometry.dispose();
    mesh.geometry = geo;
    mesh.visible = true;

    // ---- frame of reference: long axis and lateral direction ----
    const hint = new THREE.Vector2(hilumHint.x, hilumHint.y);
    const cen = loop.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(loop.length);
    let farthest = loop[0]!;
    for (const p of loop) if (p.distanceTo(hint) > farthest.distanceTo(hint)) farthest = p;
    const lateral = farthest.clone().sub(hint).normalize();
    const along = new THREE.Vector2(-lateral.y, lateral.x);
    const projL = (p: V2) => p.clone().sub(cen).dot(lateral);
    const projA = (p: V2) => p.clone().sub(cen).dot(along);
    const lenA = Math.max(...loop.map(projA)) - Math.min(...loop.map(projA));
    const meanL = loop.reduce((s, p) => s + projL(p), 0) / loop.length;
    const hintA = projA(hint);
    // notch bottom: most-lateral point of the MEDIAL boundary near the hilum level
    let notch = loop[0]!;
    let best = -Infinity;
    for (const p of loop) {
      if (projL(p) > meanL) continue;
      if (Math.abs(projA(p) - hintA) > lenA * 0.22) continue;
      if (projL(p) > best) {
        best = projL(p);
        notch = p;
      }
    }
    const C = notch.clone().addScaledVector(lateral, -0.004);
    // hilum opening point on the hull
    let hilum = hull[0]!;
    for (const p of hull) if (p.distanceTo(hint) < hilum.distanceTo(hint)) hilum = p;

    const g = canvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, SIZE, SIZE);
    const parenchyma = new Path2D();
    loop.forEach((p, i) => (i ? parenchyma.lineTo(cx(p.x), cy(p.y)) : parenchyma.moveTo(cx(p.x), cy(p.y))));
    parenchyma.closePath();
    const hullPath = new Path2D();
    hull.forEach((p, i) => (i ? hullPath.lineTo(cx(p.x), cy(p.y)) : hullPath.moveTo(cx(p.x), cy(p.y))));
    hullPath.closePath();

    // 1) renal sinus fat filling the notch (only near the hilum)
    if (interior > 0.5) {
      g.save();
      g.clip(hullPath);
      g.fillStyle = '#f0dca4';
      g.beginPath();
      const fc = C.clone().addScaledVector(lateral, -0.008);
      g.ellipse(cx(fc.x), cy(fc.y), 0.034 * sc, lenA * 0.42 * sc, -Math.atan2(along.y, along.x), 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    // 2) parenchyma: cortex colour, then pyramids, then restore the cortex band along the real outline
    g.fillStyle = '#d89a84';
    g.fill(parenchyma);
    const apices: V2[] = [];
    if (interior > 0.01) {
      g.save();
      g.clip(parenchyma);
      g.globalAlpha = interior;
      const angles = [-128, -102, -76, -50, -25, 0, 25, 50, 76, 102, 128];
      const half = (10 * Math.PI) / 180;
      const inside = pointInPoly(C.x, C.y, loop);
      // longest parenchyma segment along a ray (enter → exit pairs), so thin lips around the notch are skipped
      const span2 = (d: V2) => {
        const h = rayHits(C, d, loop);
        const segs: { a: number; b: number }[] = [];
        if (inside) {
          if (h.length) segs.push({ a: 0.003, b: h[0]! });
          for (let k = 1; k + 1 < h.length; k += 2) segs.push({ a: h[k]!, b: h[k + 1]! });
        } else for (let k = 0; k + 1 < h.length; k += 2) segs.push({ a: h[k]!, b: h[k + 1]! });
        return segs.sort((x, y) => y.b - y.a - (x.b - x.a))[0] ?? null;
      };
      angles.forEach((deg, i) => {
        const th = (deg * Math.PI) / 180;
        const dir = lateral.clone().rotateAround(new THREE.Vector2(), th);
        const s0 = span2(dir);
        const s1 = span2(lateral.clone().rotateAround(new THREE.Vector2(), th - half));
        const s2 = span2(lateral.clone().rotateAround(new THREE.Vector2(), th + half));
        if (!s0 || !s1 || !s2 || s0.b - s0.a < CORTEX + 0.006) return;
        const apex = C.clone().addScaledVector(dir, s0.a + 0.0015);
        const d1 = lateral.clone().rotateAround(new THREE.Vector2(), th - half);
        const d2 = lateral.clone().rotateAround(new THREE.Vector2(), th + half);
        const b1 = C.clone().addScaledVector(d1, Math.max(s1.a + 0.004, s1.b - CORTEX));
        const b2 = C.clone().addScaledVector(d2, Math.max(s2.a + 0.004, s2.b - CORTEX));
        const bm = C.clone().addScaledVector(dir, Math.max(s0.a + 0.004, s0.b - CORTEX + 0.0015));
        const grad = g.createLinearGradient(cx(apex.x), cy(apex.y), cx(bm.x), cy(bm.y));
        grad.addColorStop(0, '#7a3030');
        grad.addColorStop(1, '#b45c55');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(cx(apex.x), cy(apex.y));
        g.lineTo(cx(b1.x), cy(b1.y));
        g.quadraticCurveTo(cx(bm.x), cy(bm.y), cx(b2.x), cy(b2.y));
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(60,15,15,0.35)';
        g.lineWidth = 1;
        for (let k = -3; k <= 3; k++) {
          const dk = lateral.clone().rotateAround(new THREE.Vector2(), th + (k * half) / 4);
          const sk = span2(dk);
          if (!sk) continue;
          const e = C.clone().addScaledVector(dk, Math.max(sk.a + 0.004, sk.b - CORTEX - 0.001));
          g.beginPath();
          g.moveTo(cx(apex.x), cy(apex.y));
          g.lineTo(cx(e.x), cy(e.y));
          g.stroke();
        }
        apices.push(apex);
        if (i === 6) anchors.medulla.set((apex.x * 0.4 + bm.x * 0.6), (apex.y * 0.4 + bm.y * 0.6), z0);
        if (i === 5) anchors.papilla.set(apex.x, apex.y, z0);
      });
      g.globalAlpha = 1;
      g.strokeStyle = '#d89a84';
      g.lineWidth = CORTEX * 2 * sc;
      g.stroke(parenchyma);
      g.restore();
    }
    // 3) calyces and pelvis in the sinus
    if (interior > 0.5 && apices.length) {
      g.save();
      g.clip(hullPath);
      const pel = C.clone().lerp(hilum, 0.55);
      g.strokeStyle = '#d6ad5c';
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const a of apices) {
        const mid = a.clone().lerp(pel, 0.5);
        g.lineWidth = 0.0042 * sc;
        g.beginPath();
        g.moveTo(cx(a.x), cy(a.y));
        g.quadraticCurveTo(cx(mid.x), cy(mid.y), cx(pel.x), cy(pel.y));
        g.stroke();
        // minor-calyx cup around the papilla
        g.beginPath();
        g.arc(cx(a.x), cy(a.y), 0.0032 * sc, 0, Math.PI * 2);
        g.fillStyle = '#e8c06a';
        g.fill();
      }
      g.fillStyle = '#e3b85e';
      g.beginPath();
      g.ellipse(cx(pel.x), cy(pel.y), 0.007 * sc, 0.012 * sc, -Math.atan2(along.y, along.x), 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 0.008 * sc;
      g.strokeStyle = '#e3b85e';
      g.beginPath();
      g.moveTo(cx(pel.x), cy(pel.y));
      g.lineTo(cx(hilum.x), cy(hilum.y));
      g.stroke();
      g.restore();
      anchors.pelvis.set(pel.x, pel.y, z0);
    } else anchors.pelvis.set(C.x, C.y, z0);
    // 4) capsule line
    g.strokeStyle = '#6e2a24';
    g.lineWidth = 2;
    g.stroke(parenchyma);
    const latHits = rayHits(C, lateral, loop);
    const latR = latHits.length ? latHits[latHits.length - 1]! : 0.02;
    const cpt = C.clone().addScaledVector(lateral, Math.max(0, latR - CORTEX / 2));
    anchors.cortex.set(cpt.x, cpt.y, z0);
    if (!pointInPoly(anchors.medulla.x, anchors.medulla.y, loop)) anchors.medulla.set(cen.x, cen.y, z0);
    tex.needsUpdate = true;
  };
  return { mesh, update, anchors };
}
