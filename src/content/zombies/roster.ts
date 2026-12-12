import type { Rng } from '../../core/rng';

/** Wave composition for the four lawns. */
export function zombieTypeForWave(wave: number, level: number, rng: Rng): string {
  const r = rng();
  let p = 0;
  if (level === 3) {
    if (wave >= 6) { p += Math.min(0.20, 0.05 * (wave - 5)); if (r < p) return 'football'; }
    if (wave >= 4) { p += Math.min(0.18, 0.045 * (wave - 3)); if (r < p) return 'pole'; }
    if (wave >= 3) { p += Math.min(0.24, 0.06 * (wave - 2)); if (r < p) return 'bucket'; }
    if (wave >= 1) { p += Math.min(0.45, 0.15 + 0.03 * wave); if (r < p) return 'cone'; }
    return 'basic';
  }
  if (level === 2) {
    if (wave >= 6) { p += Math.min(0.14, 0.035 * (wave - 5)); if (r < p) return 'necro'; }
    if (wave >= 4) { p += Math.min(0.18, 0.04 * (wave - 3)); if (r < p) return 'dog'; }
    if (wave >= 3) { p += Math.min(0.18, 0.04 * (wave - 2)); if (r < p) return 'pole'; }
    if (wave >= 2) { p += Math.min(0.30, 0.08 * (wave - 1)); if (r < p) return 'bucket'; }
    if (wave >= 2) { p += Math.min(0.34, 0.12 * (wave - 1)); if (r < p) return 'cone'; }
    return 'basic';
  }
  if (level === 1) {
    if (wave >= 7) { p += Math.min(0.13, 0.035 * (wave - 6)); if (r < p) return 'necro'; }
    if (wave >= 6) { p += Math.min(0.18, 0.045 * (wave - 5)); if (r < p) return 'football'; }
    if (wave >= 4) { p += Math.min(0.16, 0.04 * (wave - 3)); if (r < p) return 'dog'; }
    if (wave >= 3) { p += Math.min(0.20, 0.05 * (wave - 2)); if (r < p) return 'door'; }
    if (wave >= 2) { p += Math.min(0.18, 0.055 * (wave - 1)); if (r < p) return 'skeleton'; }
    if (wave >= 2) { p += Math.min(0.30, 0.09 * (wave - 1)); if (r < p) return 'paper'; }
    return 'basic';
  }
  if (wave >= 9) { p += Math.min(0.09, 0.03 * (wave - 8)); if (r < p) return 'necro'; }
  if (wave >= 6) { p += Math.min(0.20, 0.05 * (wave - 5)); if (r < p) return 'football'; }
  if (wave >= 5) { p += Math.min(0.14, 0.035 * (wave - 4)); if (r < p) return 'dog'; }
  if (wave >= 3) { p += Math.min(0.16, 0.04 * (wave - 2)); if (r < p) return 'skeleton'; }
  if (wave >= 3) { p += Math.min(0.20, 0.04 * (wave - 2)); if (r < p) return 'pole'; }
  if (wave >= 3) { p += Math.min(0.16, 0.05 * (wave - 2)); if (r < p) return 'torch'; }
  if (wave >= 2) { p += Math.min(0.30, 0.08 * (wave - 1)); if (r < p) return 'bucket'; }
  if (wave >= 1) { p += Math.min(0.45, 0.15 + 0.03 * wave); if (r < p) return 'cone'; }
  return 'basic';
}
