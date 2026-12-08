/** Physical constants (CODATA 2018 exact SI values where defined). */
export const H_PLANCK = 6.62607015e-34; // J·s
export const C_LIGHT = 2.99792458e8; // m/s
export const E_CHARGE = 1.602176634e-19; // C
export const N_A = 6.02214076e23; // 1/mol
export const K_COULOMB = 8.9875517923e9; // N·m²/C²

export interface PhotonInfo { lambdaNm: number; freqHz: number; energyJ: number; energyEv: number; energyKjMol: number }

/** E = hν = hc/λ. */
export function photonFromWavelength(lambdaNm: number): PhotonInfo {
  if (!(lambdaNm > 0) || !Number.isFinite(lambdaNm)) throw new Error('wavelength must be positive');
  const lambdaM = lambdaNm * 1e-9;
  const freqHz = C_LIGHT / lambdaM;
  const energyJ = H_PLANCK * freqHz;
  return { lambdaNm, freqHz, energyJ, energyEv: energyJ / E_CHARGE, energyKjMol: (energyJ * N_A) / 1000 };
}
export function wavelengthFromEnergyEv(ev: number): number {
  if (!(ev > 0)) throw new Error('energy must be positive');
  return (H_PLANCK * C_LIGHT) / (ev * E_CHARGE) * 1e9;
}

/** Coulomb's law magnitude F = k|q1 q2|/r² (charges in elementary charges, r in picometers). */
export function coulombForceN(q1e: number, q2e: number, rPm: number): number {
  if (!(rPm > 0)) throw new Error('distance must be positive');
  const r = rPm * 1e-12;
  return (K_COULOMB * Math.abs(q1e * E_CHARGE * q2e * E_CHARGE)) / (r * r);
}

export type SpectrumRegion = 'ultraviolet' | 'visible' | 'infrared';
export function region(lambdaNm: number): SpectrumRegion {
  if (lambdaNm < 380) return 'ultraviolet';
  if (lambdaNm > 750) return 'infrared';
  return 'visible';
}

/**
 * Approximate display color for a visible wavelength (Dan Bruton's piecewise approximation).
 * A display cannot reproduce spectral colors exactly — this is a visual aid.
 */
export function wavelengthToRgb(lambdaNm: number): string {
  const w = lambdaNm;
  let r = 0, g = 0, b = 0;
  if (w >= 380 && w < 440) { r = -(w - 440) / 60; b = 1; }
  else if (w >= 440 && w < 490) { g = (w - 440) / 50; b = 1; }
  else if (w >= 490 && w < 510) { g = 1; b = -(w - 510) / 20; }
  else if (w >= 510 && w < 580) { r = (w - 510) / 70; g = 1; }
  else if (w >= 580 && w < 645) { r = 1; g = -(w - 645) / 65; }
  else if (w >= 645 && w <= 750) { r = 1; }
  let f = 0;
  if (w >= 380 && w < 420) f = 0.3 + (0.7 * (w - 380)) / 40;
  else if (w >= 420 && w <= 700) f = 1;
  else if (w > 700 && w <= 750) f = 0.3 + (0.7 * (750 - w)) / 50;
  const c = (x: number) => Math.round(255 * Math.pow(x * f, 0.8));
  return `rgb(${c(r)}, ${c(g)}, ${c(b)})`;
}

/** Complementary hue family used for the absorbed → perceived color explanation (color-wheel rule of thumb). */
export function complementaryName(lambdaNm: number): string {
  if (lambdaNm < 435) return 'yellow-green';
  if (lambdaNm < 480) return 'yellow';
  if (lambdaNm < 490) return 'orange';
  if (lambdaNm < 500) return 'red';
  if (lambdaNm < 560) return 'purple';
  if (lambdaNm < 580) return 'violet';
  if (lambdaNm < 595) return 'blue';
  if (lambdaNm < 605) return 'blue-green (cyan)';
  return 'blue-green / blue';
}
