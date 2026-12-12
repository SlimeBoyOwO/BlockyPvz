import type { PlantDef } from '../../core/types';
import { shooter } from './behaviors';

const def: PlantDef = {
  id: 'snowpea',
  name: 'SNOW PEA',
  cost: 175,
  cd: 5,
  hp: 300,
  page: 0,
  model: 'snowpea',
  kind: 'shoot',
  rate: 1.4,
  dmg: 20,
  ice: true,
  behavior: shooter(),
};

export default def;
