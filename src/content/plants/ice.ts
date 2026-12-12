import type { PlantDef } from '../../core/types';
import { freeze } from './behaviors';

const def: PlantDef = {
  id: 'ice',
  name: 'ICEBERG LETTUCE',
  cost: 0,
  cd: 25,
  hp: 300,
  page: 0,
  model: 'ice',
  kind: 'freeze',
  freeze: 10,
  behavior: freeze(),
};

export default def;
