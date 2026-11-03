// Extracts the chapter-relevant meshes from the Human Atlas (BodyParts3D 4.0, CC BY 4.0) into one compact
// binary the app embeds. Geometry is copied, not altered, apart from lossless-for-display quantization:
// positions → uint16 within each part's bounding box (< 0.03 mm error), normals → int8, indices → uint16.
//
// usage: node scripts/extract-anatomy.mjs <path-to/human-atlas-main>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2];
if (!root) throw new Error('usage: node scripts/extract-anatomy.mjs <human-atlas-main>');
const models = join(root, 'public/models');
const atlas = JSON.parse(readFileSync(join(models, 'atlas.json'), 'utf8'));

/** [regex on name, group, optional system filter] — first match wins. */
const RULES = [
  [/^(Left|Right) kidney$/, 'kidney'],
  [/^(Left|Right) ureter$/, 'ureter'],
  [/^Urinary bladder$/, 'bladder'],
  [/^Urethra$/, 'urethra'],
  [/^Prostate$/, 'prostate'],
  [/^(Left|Right) adrenal gland$/, 'adrenal'],
  [/^(Abdominal aorta|Descending thoracic aorta)$/, 'aorta'],
  [/suprarenal (artery|vein)$/, 'suprarenalVessel'],
  [/renal artery$/, 'renalArtery'],
  [/^(Left|Right) renal vein$/, 'renalVein'],
  [/^Inferior vena cava$/, 'ivc'],
  [/^(Left|Right) common iliac artery$/, 'iliacArtery'],
  [/^(Left|Right) common iliac vein$/, 'iliacVein'],
  [/^(Tenth|Eleventh|Twelfth) thoracic vertebra$/, 'vertebra'],
  [/^(First|Second|Third|Fourth|Fifth) lumbar vertebra$/, 'vertebra'],
  [/^Sacrum$/, 'pelvisBone'],
  [/^(Left|Right) hip bone$/, 'pelvisBone'],
  [/^(Left|Right) (eleventh|twelfth) rib$/, 'rib'],
  [/^(Left|Right) psoas major$/, 'psoas'],
  [/^Skin$/, 'skin'],
  [/^Hepatovenous segment/, 'liver'],
  [/^Caudate lobe of liver$/, 'liver'],
  [/^Wall of (ventricle|right atrium|left atrium)$/, 'heart'],
  [/bronch/i, 'bronchi', 'respiratory'],
  [/^White matter of (left|right) cerebral hemisphere$/, 'brain'],
  [/^(Cerebellum|Pons|Corpus callosum|Midbrain)$/, 'brainstem'],
  [/^(Left|Right) thalamus$/, 'brainstem'],
  [/^Hypothalamus$/, 'hypothalamus'],
  [/^Pituitary gland$/, 'pituitary'],
];

// FJ2038–FJ2054 duplicate the later, more complete renal-artery tree (FJ3458–FJ3586) in the same place.
const SKIP = new Set(['FJ2038', 'FJ2042', 'FJ2043', 'FJ2045', 'FJ2046', 'FJ2049', 'FJ2052', 'FJ2053', 'FJ2054']);
function groupFor(p) {
  if (SKIP.has(p.id)) return null;
  for (const [re, g, sys] of RULES) if (re.test(p.name) && (!sys || p.system === sys)) return g;
  return null;
}

const chunkCache = new Map();
function chunk(i) {
  if (!chunkCache.has(i)) {
    const c = atlas.chunks[i];
    const name = c.url.split('/').pop();
    const raw = join(models, name);
    const buf = existsSync(raw) ? readFileSync(raw) : brotliDecompressSync(readFileSync(raw + '.br'));
    if (buf.length !== c.bytes) throw new Error(`size mismatch in ${name}`);
    chunkCache.set(i, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
  return chunkCache.get(i);
}

const out = [];
const meta = [];
let offset = 0;
const pad4 = () => {
  const r = offset % 4;
  if (r) {
    out.push(new Uint8Array(4 - r));
    offset += 4 - r;
  }
};
for (const p of atlas.parts) {
  const group = groupFor(p);
  if (!group) continue;
  const buf = chunk(p.chunk);
  const pos = new Float32Array(buf, p.positions, p.vertexCount * 3);
  const nor = new Int16Array(buf, p.normals, p.vertexCount * 3);
  const idx = new Uint32Array(buf, p.indices, p.indexCount);
  if (p.vertexCount > 65535) throw new Error(`${p.name} too many vertices`);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let v = 0; v < p.vertexCount; v++)
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], pos[v * 3 + k]);
      max[k] = Math.max(max[k], pos[v * 3 + k]);
    }
  const q = new Uint16Array(p.vertexCount * 3);
  for (let v = 0; v < p.vertexCount; v++)
    for (let k = 0; k < 3; k++) {
      const span = max[k] - min[k] || 1;
      q[v * 3 + k] = Math.round(((pos[v * 3 + k] - min[k]) / span) * 65535);
    }
  const n8 = new Int8Array(p.vertexCount * 3);
  for (let i = 0; i < n8.length; i++) n8[i] = Math.max(-127, Math.min(127, Math.round((nor[i] / 32767) * 127)));
  const i16 = Uint16Array.from(idx);
  const entry = { id: p.id, name: p.name, fma: p.conceptId, group, vertexCount: p.vertexCount, indexCount: p.indexCount, min, max };
  pad4();
  entry.pos = offset;
  out.push(new Uint8Array(q.buffer));
  offset += q.byteLength;
  entry.nor = offset;
  out.push(new Uint8Array(n8.buffer));
  offset += n8.byteLength;
  pad4();
  entry.idx = offset;
  out.push(new Uint8Array(i16.buffer));
  offset += i16.byteLength;
  meta.push(entry);
}
pad4();
const bin = Buffer.concat(out.map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)));
const here = dirname(fileURLToPath(import.meta.url));
const dir = resolve(here, '../src/three/data');
writeFileSync(join(dir, 'anatomy.bin.b64.txt'), bin.toString('base64'));
writeFileSync(
  join(dir, 'anatomy-meta.json'),
  JSON.stringify({ source: 'BodyParts3D 4.0 via Human Atlas (CC BY 4.0)', bytes: bin.length, parts: meta }, null, 0),
);
const counts = meta.reduce((m, e) => ((m[e.group] = (m[e.group] || 0) + 1), m), {});
console.log(`extracted ${meta.length} meshes, ${(bin.length / 1e6).toFixed(2)} MB`, counts);
