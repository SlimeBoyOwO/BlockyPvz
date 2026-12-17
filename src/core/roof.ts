import { LAWN, cellCol } from './config';

/** The roof level id and terrain shape shared by simulation and rendering. */
export const ROOF_LEVEL = 7;

/**
 * The planting grid keeps its original roof shape: columns 0..8 are the
 * rising house-side terraces, and columns 9 onward are the flat top.
 * Past the right edge of the grid the roof slopes down toward the zombie
 * entrance (and its height is used as zombies walk up onto the roof).
 */
export const ROOF_STEP_COLS = 10;
export const ROOF_STEP_RISE = 0.24;
export const ROOF_POT_RIDER_Y = 0.5;
export const ROOF_RAMP_WIDTH = 4;

/** Top surface height of a roof column. */
export function roofColY(col: number): number {
  const n = Math.max(0, Math.min(ROOF_STEP_COLS, (col | 0) + 1));
  return n * ROOF_STEP_RISE;
}

export function roofColHeight(level: number, col: number): number {
  return level === ROOF_LEVEL ? roofColY(col) : 0;
}

/** Surface height at a world X (non-roof worlds are flat at y = 0). */
export function roofHeightAt(level: number, x: number): number {
  if (level !== ROOF_LEVEL) return 0;
  if (x > LAWN.halfW) {
    const top = roofColY(LAWN.cols - 1), bottom = roofColY(0);
    const u = Math.max(0, Math.min(1, (x - LAWN.halfW) / ROOF_RAMP_WIDTH));
    return top + (bottom - top) * u;
  }
  const col = Math.max(0, Math.min(LAWN.cols - 1, cellCol(x)));
  return roofColY(col);
}

/** Height of the surface a plant stands on, including a flower pot under it. */
export function plantSurfaceY(level: number, col: number, padKind?: string): number {
  return roofColHeight(level, col) + (padKind === 'flowerpot' ? ROOF_POT_RIDER_Y : 0);
}

/** True for the rising house-side terraces that block flat shots. */
export function isRoofSlopeCol(col: number): boolean {
  // Column 9 already reaches the top deck height (same as 10+), so it is flat.
  return col >= 0 && col < ROOF_STEP_COLS - 1;
}
