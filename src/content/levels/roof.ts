import type { LevelDef } from '../../core/types';
import { zombieTypeForWave } from '../zombies/roster';

const roof: LevelDef = {
  id: 7,
  key: 'roof',
  name: 'ROOF',
  title: 'THE TILED ROOFTOP',
  win: 'ROOF DEFENDED',
  rise: 'UP ON THE ROOF',
  next: 'MUSIC CITY',
  theme: 'roof',
  page: 7,
  startSun: 150,
  skyRange: [6.5, 9.5],
  lamp: 0,
  door: 0,
  graves: false,
  intro(wave) {
    return wave === 2 ? 'cone'
      : wave === 3 ? 'bucket'
        : wave === 5 ? 'ladder'
          : wave === 7 ? 'football'
            : wave === 8 ? 'bungee'
              : wave === 10 ? 'basketball'
                : wave === 12 ? 'pole'
                  : wave >= 16 ? 'basketball' : null;
  },
  roster(wave, rng) {
    return zombieTypeForWave(wave, 7, rng);
  },
};

export default roof;
