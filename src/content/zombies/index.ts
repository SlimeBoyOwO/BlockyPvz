import type { ZombieDef } from '../../core/types';
import { piano, flock, chick, miner, bull } from './west';
import { revolver, carthelm } from './west-extra';
import { pirate, gull, impcannon, barrel, imp, barrelhelm, giant } from './harbor';
import { dolphin, diver, brickhelm, icecar } from './pool';
import { slab } from './slab';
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
import { dancer, backup } from './dance';
import { ra, pharaoh } from './royals';
import { balloon, clown, pogo, knight, joust } from './poolnight';
import { ladder, bungee, basketball, gentleman } from './roof';

export const ZOMBIE_TYPES: Record<string, ZombieDef> = {
  slab, piano, flock, chick, miner, bull, revolver, carthelm, pirate, gull, impcannon, barrel, imp, barrelhelm, giant, dolphin, diver, brickhelm, icecar, basic, cone, bucket, pole, torch, paper, door, football, skeleton, dog, necro, dancer, backup, ra, pharaoh,
  balloon, clown, pogo, knight, joust,
  ladder, bungee, basketball, gentleman,
};

export const ZOMBIE_LIST = Object.values(ZOMBIE_TYPES);

export { zombieTypeForWave } from './roster';
export { GENTLEMAN_UMBRELLA_BLOCKS, blockGentlemanLob, gentlemanUmbrellaAt } from './roof';
