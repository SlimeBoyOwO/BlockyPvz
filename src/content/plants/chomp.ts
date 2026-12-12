import type { PlantDef } from '../../core/types';
import { chomp } from './behaviors';

const def: PlantDef = {
  id: 'chomp',
  name: 'CHOMPER',
  cost: 150,
  cd: 8,
  hp: 300,
  page: 0,
  model: 'chomp',
  kind: 'chomp',
  chew: 18,
  reach: 4.56,
  behavior: chomp(),
};

export default def;
