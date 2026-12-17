import type { LevelDef } from '../../core/types';
import { zombieTypeForWave } from '../zombies';

/** The four open-water lanes of the backyard pool. */
export const POOL_WATER_ROWS = [3, 4, 5, 6];

const pool: LevelDef = {
  id: 3,
  key: 'pool',
  name: 'POOL',
  title: 'THE BACKYARD POOL',
  win: 'POOL DEFENDED',
  rise: 'THE POOL FILLS',
  next: 'HARBOR',
  theme: 'pool',
  page: 3,
  startSun: 150,
  skyRange: [6.5, 9.5],
  lamp: 7,
  door: 5.5,
  graves: false,
  waterRows: POOL_WATER_ROWS,
  intro(wave) {
    return wave === 2 ? 'cone' : wave === 3 ? 'bucket' : wave === 4 ? 'pole' : wave === 5 ? 'diver' : wave === 6 ? 'football' : wave === 7 ? 'dolphin' : wave === 8 ? 'paper' : wave === 9 ? 'icecar' : wave >= 13 ? 'giant' : wave >= 11 ? 'brickhelm' : null;
  },
  roster(wave, rng) {
    return zombieTypeForWave(wave, 3, rng);
  },
};

export default pool;
