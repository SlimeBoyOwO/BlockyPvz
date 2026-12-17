import type { PlantDef } from '../../core/types';
import { shooter } from './behaviors';

const def: PlantDef = {
  id: 'gatling',
  name: 'GATLING PEA',
  cost: 450,
  cd: 7.5,
  hp: 300,
  page: 3,
  model: 'gatling',
  kind: 'shoot',
  rate: 1.45,
  dmg: 20,
  shots: 4,
  burstGap: 0.12,
  behavior: shooter(),
};

export default def;
