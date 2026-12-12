import type { PlantDef } from '../../core/types';
import { wall } from './behaviors';

const def: PlantDef = {
  id: 'lily',
  name: 'LILY PAD',
  cost: 25,
  cd: 5,
  hp: 300,
  page: 3,
  model: 'lily',
  kind: 'lily',
  behavior: wall(),
};

export default def;
