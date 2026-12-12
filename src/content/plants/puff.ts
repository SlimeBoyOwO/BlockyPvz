import type { PlantDef } from '../../core/types';
import { shooter } from './behaviors';

const def: PlantDef = {
  id: 'puff',
  name: 'PUFF-SHROOM',
  cost: 0,
  cd: 7.5,
  hp: 300,
  page: 1,
  model: 'puff',
  kind: 'shoot',
  rate: 1.5,
  dmg: 15,
  range: 12,
  spore: true,
  behavior: shooter(),
};

export default def;
