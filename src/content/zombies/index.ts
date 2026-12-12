import type { ZombieDef } from '../../core/types';
import basic from './basic';
import cone from './cone';
import bucket from './bucket';
import pole from './pole';
import torch from './torch';
import paper from './paper';
import door from './door';
import football from './football';
import skeleton from './skeleton';
import dog from './dog';
import necro from './necro';

export const ZOMBIE_TYPES: Record<string, ZombieDef> = {
  basic, cone, bucket, pole, torch, paper, door, football, skeleton, dog, necro,
};

export const ZOMBIE_LIST = Object.values(ZOMBIE_TYPES);

export { zombieTypeForWave } from './roster';
