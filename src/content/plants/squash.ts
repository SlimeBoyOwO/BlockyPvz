import type { PlantDef } from '../../core/types';
import { squash } from './behaviors';

const def: PlantDef = {
  id: 'squash',
  name: 'SQUASH',
  cost: 50,
  cd: 30,
  hp: 300,
  page: 3,
  model: 'squash',
  kind: 'squash',
  dmg: 1800,
  behavior: squash(1.5),
};

export default def;
