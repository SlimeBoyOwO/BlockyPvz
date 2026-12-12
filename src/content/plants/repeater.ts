import type { PlantDef } from '../../core/types';
import { shooter } from './behaviors';

const def: PlantDef = {
  id: 'repeater',
  name: 'REPEATER',
  cost: 200,
  cd: 5,
  hp: 300,
  page: 0,
  model: 'repeater',
  kind: 'shoot',
  rate: 1.45,
  dmg: 20,
  shots: 2,
  burstGap: 0.12,
  behavior: shooter(),
};

export default def;
