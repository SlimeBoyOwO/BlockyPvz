import type { PlantDef } from '../../core/types';
import { hypno } from './behaviors';

const def: PlantDef = {
  id: 'hypno',
  name: 'HYPNO-SHROOM',
  cost: 75,
  cd: 30,
  hp: 60,
  page: 1,
  model: 'hypno',
  kind: 'hypno',
  behavior: hypno(),
};

export default def;
