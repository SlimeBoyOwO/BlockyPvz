import type { LevelDef } from '../../core/types';
import { zombieTypeForWave } from '../zombies';
import day from './day';

const music: LevelDef = {
  ...day,
  id: 8, key: 'music', theme: 'music', name: 'MUSIC CITY',
  title: 'MIDNIGHT SOUND CHECK', rise: 'LIGHTS UP', win: 'ENCORE!', next: 'DAY',
  lamp: 0, door: 0,
  intro(wave) {
    return wave === 3 ? 'bucket' : wave === 4 ? 'pole' : wave === 5 ? 'dancer' : wave === 7 ? 'football' : null;
  },
  roster(wave, rng) { return zombieTypeForWave(wave, 8, rng); },
};
export default music;
