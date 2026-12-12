import type { PlantDef } from '../../core/types';
import { fume } from './behaviors';

const def: PlantDef = {
  id: 'fume',
  name: 'FUME-SHROOM',
  cost: 75,
  cd: 7.5,
  hp: 300,
  page: 1,
  model: 'fume',
  kind: 'fume',
  rate: 1.45,
  dmg: 20,
  range: 24,
  behavior: fume(),
};

export default def;
