import type { PlantDef } from '../../core/types';
import { shooter } from './behaviors';

const def: PlantDef = {
  id: 'pea',
  name: 'PEASHOOTER',
  cost: 100,
  cd: 5,
  hp: 300,
  page: 0,
  model: 'pea',
  kind: 'shoot',
  rate: 1.45,
  dmg: 20,
  shots: 1,
  behavior: shooter(),
};

export default def;
