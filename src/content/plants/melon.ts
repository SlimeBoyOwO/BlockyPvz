import type { PlantDef } from '../../core/types';
import { lobber } from './behaviors';

const def: PlantDef = {
  id: 'melon',
  name: 'MELON-PULT',
  cost: 300,
  cd: 30,
  hp: 300,
  page: 2,
  model: 'melon',
  kind: 'lob',
  rate: 2.9,
  dmg: 80,
  proj: 'melon',
  splash: 2.4,
  splashDmg: 40,
  behavior: lobber(),
};

export default def;
