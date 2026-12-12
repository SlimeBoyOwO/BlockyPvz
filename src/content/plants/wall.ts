import type { PlantDef } from '../../core/types';
import { wall } from './behaviors';

const def: PlantDef = {
  id: 'wall',
  name: 'WALL-NUT',
  cost: 50,
  cd: 25,
  hp: 4000,
  page: 0,
  model: 'wall',
  kind: 'wall',
  behavior: wall(),
};

export default def;
