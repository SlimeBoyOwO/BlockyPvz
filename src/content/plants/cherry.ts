import type { PlantDef } from '../../core/types';
import { bomb } from './behaviors';

const def: PlantDef = {
  id: 'cherry',
  name: 'CHERRY BOMB',
  cost: 150,
  cd: 45,
  hp: 300,
  page: 0,
  model: 'cherry',
  kind: 'bomb',
  dmg: 1800,
  radius: 7.35,
  fuse: 1.1,
  behavior: bomb(),
};

export default def;
