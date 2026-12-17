import type { LevelDef } from '../../core/types';
import { zombieTypeForWave } from '../zombies';

const egypt: LevelDef = {
  id: 2,
  key: 'egypt',
  name: 'EGYPT',
  title: 'THE DESERT LAWN',
  win: 'EGYPT DEFENDED',
  rise: 'THE SANDS RISE',
  next: 'DAY',
  theme: 'egypt',
  page: 2,
  startSun: 150,
  skyRange: [6.5, 9.5],
  lamp: 0,
  door: 4,
  graves: true,
  intro(wave) {
    return wave === 2 ? 'cone' : wave === 3 ? 'bucket' : wave === 4 ? 'pole' : wave === 5 ? 'dog' : wave === 6 ? 'necro' : wave === 7 ? 'ra' : wave === 8 ? 'pharaoh' : null;
  },
  roster(wave, rng) {
    return zombieTypeForWave(wave, 2, rng);
  },
};

export default egypt;
