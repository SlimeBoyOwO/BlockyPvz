import type { PlantDef } from '../../core/types';
import { threepeater } from './behaviors';

const def: PlantDef = {
  id: 'threepeater',
  name: 'THREE-PEATER',
  cost: 325,
  cd: 7.5,
  hp: 300,
  page: 3,
  model: 'threepeater',
  kind: 'shoot',
  rate: 1.5,
  mouthX: .42,
  mouthY: .99,
  dmg: 20,
  behavior: threepeater(),
};

export default def;
