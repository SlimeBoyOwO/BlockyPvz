import type { PlantDef } from '../../core/types';
import { lobber } from './behaviors';

const def: PlantDef = {
  id: 'kernel',
  name: 'KERNEL-PULT',
  cost: 100,
  cd: 7.5,
  hp: 300,
  page: 2,
  model: 'kernel',
  kind: 'lob',
  rate: 2.9,
  dmg: 20,
  proj: 'kernel',
  butter: 0.25,
  butterDmg: 40,
  stun: 4.5,
  behavior: lobber(),
};

export default def;
