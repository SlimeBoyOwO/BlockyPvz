import type { LevelDef } from '../../core/types';
import { zombieTypeForWave } from '../zombies';

const day: LevelDef = {
  id: 0,
  key: 'day',
  name: 'DAY',
  title: 'THE LAWN AWAITS',
  win: 'LAWN DEFENDED',
  rise: 'DAWN',
  next: 'NIGHT',
  theme: 'day',
  page: 0,
  startSun: 150,
  skyRange: [6.5, 9.5],
  lamp: 7,
  door: 5.5,
  graves: false,
  intro(wave) {
    return wave === 2 ? 'cone' : wave === 3 ? 'bucket' : wave === 4 ? 'pole' : wave === 5 ? 'torch' : wave === 6 ? 'football' : null;
  },
  roster(wave, rng) {
    return zombieTypeForWave(wave, 0, rng);
  },
};

export default day;
