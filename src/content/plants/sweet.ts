import type { PlantDef } from '../../core/types';
import { lure } from './behaviors';

const def: PlantDef = {
  id: 'sweet',
  name: 'SWEET POTATO',
  cost: 75,
  cd: 20,
  hp: 4000,
  page: 1,
  model: 'sweet',
  kind: 'lure',
  lure: 4.2,
  behavior: lure(),
};

export default def;
