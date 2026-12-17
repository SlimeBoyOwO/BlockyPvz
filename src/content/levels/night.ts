import type { LevelDef } from '../../core/types';
import { zombieTypeForWave } from '../zombies';

const night: LevelDef = {
  id: 1,
  key: 'night',
  name: 'NIGHT',
  title: 'THE NIGHT LAWN',
  win: 'NIGHT DEFENDED',
  rise: 'NIGHTFALL',
  next: 'EGYPT',
  theme: 'night',
  page: 1,
  startSun: 150,
  skyRange: [18, 27],
  lamp: 9,
  door: 7,
  graves: true,
  intro(wave) {
    return wave === 2 ? 'paper' : wave === 3 ? 'paper' : wave === 4 ? 'door' : wave === 5 ? 'dancer' : wave === 6 ? 'football' : null;
  },
  roster(wave, rng) {
    return zombieTypeForWave(wave, 1, rng);
  },
};

export default night;
