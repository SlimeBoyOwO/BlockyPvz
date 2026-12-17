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

export const maxWaveFor = (level: number) => level === 7 ? 20 : level >= 3 ? 15 : 10;
export const PEA_CAP = 160;
export const SUN_AUTO = 5;
/** Blover clears the night-pool fog for 30s; after that it returns over 4s. */
export const FOG_CLEAR_TIME = 30;
export const FOG_RETURN_TIME = 4;
const LEVEL_NAMES = ['DAY', 'NIGHT', 'EGYPT', 'POOL', 'HARBOR', 'WEST', 'NIGHT POOL', 'ROOF', 'MUSIC CITY'];
export const LEVEL_COUNT = LEVEL_NAMES.length;
export const nextLevel = (l: number) => ((l | 0) + 1) % LEVEL_COUNT;
export const levelName = (l: number) => LEVEL_NAMES[((l | 0) % LEVEL_COUNT + LEVEL_COUNT) % LEVEL_COUNT];

export const BEST_KEY = (level: number) =>
  level === 1 ? 'lawnwatch.bestNight'
    : level === 2 ? 'lawnwatch.bestEgypt'
      : level === 3 ? 'lawnwatch.bestPool'
        : level === 4 ? 'lawnwatch.bestHarbor'
          : level === 5 ? 'lawnwatch.bestWest'
            : level === 6 ? 'lawnwatch.bestPoolNight'
              : level === 7 ? 'lawnwatch.bestRoof'
              : level === 8 ? 'lawnwatch.bestMusic' : 'lawnwatch.best';
