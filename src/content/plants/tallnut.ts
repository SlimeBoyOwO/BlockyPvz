import type { PlantDef } from '../../core/types';
import { wall } from './behaviors';

const def: PlantDef = {
  id: 'tallnut',
  name: 'TALL-NUT',
  cost: 125,
  cd: 30,
  hp: 8000,
  page: 3,
  model: 'tallnut',
  kind: 'wall',
  behavior: wall(),
};

export default def;
