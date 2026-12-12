export interface LawnConfig {
  rows: number;
  cols: number;
  cell: number;
  halfW: number;
  halfD: number;
}

export const LAWN: LawnConfig = { rows: 10, cols: 18, cell: 2, halfW: 18, halfD: 10 };
LAWN.halfW = (LAWN.cols * LAWN.cell) / 2;
LAWN.halfD = (LAWN.rows * LAWN.cell) / 2;

export const cellX = (c: number) => (c - (LAWN.cols - 1) / 2) * LAWN.cell;
export const cellZ = (r: number) => (r - (LAWN.rows - 1) / 2) * LAWN.cell;
export const cellCol = (x: number) => Math.round(x / LAWN.cell + (LAWN.cols - 1) / 2);
export const cellRow = (z: number) => Math.round(z / LAWN.cell + (LAWN.rows - 1) / 2);

export const MAX_WAVE = 10;
export const PEA_CAP = 160;
export const SUN_AUTO = 5;
export const LEVEL_COUNT = 4;
export const nextLevel = (l: number) => ((l | 0) + 1) % LEVEL_COUNT;
export const levelName = (l: number) => ['DAY', 'NIGHT', 'EGYPT', 'POOL'][((l | 0) % LEVEL_COUNT + LEVEL_COUNT) % LEVEL_COUNT];

export const BEST_KEY = (level: number) =>
  level === 1 ? 'lawnwatch.bestNight'
    : level === 2 ? 'lawnwatch.bestEgypt'
      : level === 3 ? 'lawnwatch.bestPool'
        : 'lawnwatch.best';
