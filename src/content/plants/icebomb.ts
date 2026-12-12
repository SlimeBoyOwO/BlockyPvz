import type { PlantDef } from '../../core/types';
import { icebomb } from './behaviors';

const def: PlantDef = {
  id: 'icebomb',
  name: 'ICE-SHROOM',
  cost: 75,
  cd: 30,
  hp: 300,
  page: 1,
  model: 'icebomb',
  kind: 'icebomb',
  fuse: 1.1,
  freeze: 8,
  behavior: icebomb(),
};

export default def;
