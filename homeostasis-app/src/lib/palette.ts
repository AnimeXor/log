// One visual language for the whole chapter. The same substance keeps the same colour
// (and, where it matters, the same shape) in every diagram.
export const C = {
  artery: '#d23f4c',
  arteryDeep: '#9f2532',
  vein: '#3d62c6',
  veinDeep: '#283f8a',
  capillary: '#b8456b',
  filtrate: '#e5b13a',
  filtrateDeep: '#b9861a',
  urine: '#e8c24a',
  water: '#2b9fd8',
  na: '#ef7c1c',
  k: '#8754d6',
  cl: '#5aa64a',
  glucose: '#2f9e57',
  aa: '#14998a',
  protein: '#8f4a96',
  rbc: '#c7313e',
  wbc: '#e9e4f2',
  h: '#e04f8e',
  hco3: '#4f86d6',
  urea: '#7c6a2a',
  nh3: '#6d5bd0',
  drug: '#5f6b7a',
  adh: '#0b98a5',
  aldo: '#b3640f',
  angiogen: '#a7542e',
  ang1: '#c97843',
  ang2: '#d2452a',
  renin: '#5e8a1c',
  ace: '#6a53e0',
  bradykinin: '#c0368b',
  cortex: '#d99883',
  cortexDeep: '#b8705c',
  medulla: '#a9504c',
  medullaDeep: '#7d3434',
  pelvis: '#f0d49c',
  fat: '#f3dc9a',
  fascia: '#d6d0c3',
  muscle: '#c4544f',
  nerve: '#e3b23c',
  bone: '#e8e1d2',
  bladder: '#e9b6a9',
  smooth: '#c98b8b',
  skeletal: '#b2443f',
  heat: '#e4572e',
  cold: '#3a86c8',
  signal: '#f2c14e',
} as const;

/** Medullary interstitial osmolarity colour scale: 300 (pale) → 1200 mOsm (deep). */
export function osmColor(mOsm: number): string {
  const t = Math.min(Math.max((mOsm - 100) / 1100, 0), 1);
  // pale sand → amber → deep rust
  const stops: [number, [number, number, number]][] = [
    [0, [236, 244, 250]],
    [0.18, [246, 239, 222]],
    [0.5, [240, 200, 140]],
    [0.8, [214, 132, 82]],
    [1, [168, 74, 52]],
  ];
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1]![0]) i++;
  const [t0, c0] = stops[i]!;
  const [t1, c1] = stops[i + 1]!;
  const k = (t - t0) / (t1 - t0 || 1);
  const c = c0.map((v, j) => Math.round(v + (c1[j]! - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
