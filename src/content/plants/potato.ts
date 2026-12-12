import type { PlantDef } from '../../core/types';
import { mine } from './behaviors';

const def: PlantDef = {
  id: 'potato',
  name: 'POTATO MINE',
  cost: 25,
  cd: 25,
  hp: 300,
  page: 0,
  model: 'potato',
  kind: 'mine',
  dmg: 1800,
  arm: 12,
  radius: 4.2,
  behavior: mine(),
};

export default def;
