import type { PlantDef } from '../../core/types';
import { gravebuster } from './behaviors';

const def: PlantDef = {
  id: 'gravebuster',
  name: 'GRAVE BUSTER',
  cost: 25,
  cd: 20,
  hp: 300,
  page: 1,
  model: 'gravebuster',
  kind: 'gravebuster',
  time: 1.1,
  behavior: gravebuster(),
};

export default def;
