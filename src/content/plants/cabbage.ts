import type { PlantDef } from '../../core/types';
import { lobber } from './behaviors';

const def: PlantDef = {
  id: 'cabbage',
  name: 'CABBAGE-PULT',
  cost: 100,
  cd: 7.5,
  hp: 300,
  page: 2,
  model: 'cabbage',
  kind: 'lob',
  rate: 2.9,
  dmg: 40,
  proj: 'cabbage',
  behavior: lobber(),
};

export default def;
