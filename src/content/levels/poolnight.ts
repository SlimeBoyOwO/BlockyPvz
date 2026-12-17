import type { LevelDef } from '../../core/types';
import { zombieTypeForWave } from '../zombies';
import { POOL_WATER_ROWS } from './pool';

/** The same backyard basin, now under a moonless sky. */
const poolnight: LevelDef = {
  id: 6,
  key: 'poolnight',
  name: 'NIGHT POOL',
  title: 'THE MOONLIT POOL',
  win: 'NIGHT POOL DEFENDED',
  rise: 'MOONLIGHT ON WATER',
  next: 'DAY',
  theme: 'poolnight',
  page: 6,
  startSun: 150,
  skyRange: [17, 25],
  lamp: 0,
  door: 3,
  graves: false,
  waterRows: POOL_WATER_ROWS,
  intro(wave) {
    return wave === 2 ? 'cone'
      : wave === 3 ? 'bucket'
      : wave === 4 ? 'balloon'
        : wave === 5 ? 'clown'
          : wave === 6 ? 'pogo'
            : wave === 9 ? 'knight'
              : wave === 11 ? 'joust'
                : wave >= 13 ? 'giant' : null;
  },
  roster(wave, rng) {
    return zombieTypeForWave(wave, 6, rng);
  },
};

export default poolnight;
