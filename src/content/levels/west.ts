import { zombieTypeForWave } from '../zombies/roster';
import type { LevelDef } from '../../core/types';

const west: LevelDef = {
  id: 5, key: 'west', name: 'WEST', title: 'DUSTY FRONTIER',
  win: 'TOWN SAVED', rise: 'HIGH NOON', next: 'DAY', theme: 'west', page: 5,
  startSun: 150, skyRange: [6.5, 9.5], lamp: 0, door: 0, graves: false,
  intro(wave) {
    if (wave >= 13) return 'giant';
    if (wave === 9) return 'bull';
    return [null, null, 'cone', 'flock', 'bucket', 'piano', 'pole', 'miner', 'football', null, 'flock', 'miner', 'bull'][wave];
  },
  roster(wave, rng) {
    return zombieTypeForWave(wave, 5, rng);
  },
};
export default west;
