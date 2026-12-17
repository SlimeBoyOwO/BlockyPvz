import type { LevelDef } from '../../core/types';
import { zombieTypeForWave } from '../zombies';

// Zero-based. The same layout drives the woodwork, picking and wave entrances.
export const HARBOR = { homeCols: 10, rows: [2, 3, 4, 6, 7, 8] };

const harbor: LevelDef = {
  id: 4,
  key: 'harbor',
  name: 'HARBOR',
  title: 'PIRATE HARBOR',
  win: 'HARBOR DEFENDED',
  rise: 'ALL HANDS ON DECK',
  next: 'WEST',
  theme: 'harbor',
  page: 4,
  startSun: 150,
  skyRange: [6.5, 9.5],
  lamp: 0,
  door: 0,
  graves: false,
  boarding: HARBOR,
  intro(wave) {
    if (wave >= 13) return 'giant';
    if (wave >= 11) return 'barrelhelm';
    return wave === 2 ? 'cone' : wave === 3 ? 'pirate' : wave === 4 ? 'gull' : wave === 5 ? 'barrel' : wave === 7 ? 'impcannon' : null;
  },
  roster(wave, rng) {
    return zombieTypeForWave(wave, 4, rng);
  },
};

export default harbor;
