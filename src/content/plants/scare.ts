import type { PlantDef } from '../../core/types';
import { scare } from './behaviors';

const def: PlantDef = {
  id: 'scare',
  name: 'SCAREDY-SHROOM',
  cost: 25,
  cd: 7.5,
  hp: 300,
  page: 1,
  model: 'scare',
  kind: 'scare',
  rate: 1.5,
  dmg: 20,
  spore: true,
  shy: 2.2,
  behavior: scare(),
};

export default def;
