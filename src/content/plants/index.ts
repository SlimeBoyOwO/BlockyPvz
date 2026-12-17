import type { Plant, PlantDef } from '../../core/types';
import pea from './pea';
import sun from './sun';
import wall from './wall';
import potato from './potato';
import ice from './ice';
import cherry from './cherry';
import repeater from './repeater';
import snowpea from './snowpea';
import chomp from './chomp';
import bonk from './bonk';
import cabbage from './cabbage';
import kernel from './kernel';
import melon from './melon';
import gatling from './gatling';
import sunshroom from './sunshroom';
import puff from './puff';
import fume from './fume';
import scare from './scare';
import sweet from './sweet';
import icebomb from './icebomb';
import doom from './doom';
import hypno from './hypno';
import gravebuster from './gravebuster';
import lily from './lily';
import squash from './squash';
import threepeater from './threepeater';
import tallnut from './tallnut';
import { dragon, coconut, spike, steelspike } from './harbor';
import { kelp, jalapeno, torchwood } from './pool';
import { boomerang, sniper } from './piercing';
import { bean, stack, split, frostmelon, reed, STACK_LIMIT } from './west';
import { seashroom, plantern, cactus, blover, starfruit, pumpkin, magnemush } from './poolnight';
import { umbrella, garlic, flowerpot } from './roof';
import { ROOF_LEVEL } from '../../core/roof';

export function canOccupy(kind: string, water: boolean, cell: Plant | null, level = 0): boolean {
  const top = cell?.rider || cell;
  if (level === ROOF_LEVEL) {
    if (water) return false;
    if (kind === 'flowerpot') return !cell;
    if (kind === 'lily' || kind === 'kelp' || kind === 'seashroom') return false;
    if (kind === 'pumpkin') return !!cell && cell.kind === 'flowerpot' && !!cell.rider && !cell.rider.dead && !cell.rider.shellHp && !cell.shellHp;
    return !!cell && cell.kind === 'flowerpot' && !cell.rider && !cell.dead;
  }
  if (kind === 'flowerpot') return false;
  if (kind === 'stack' && top?.kind === 'stack')
    return !top.dead && (top.stacks ?? 1) < STACK_LIMIT;
  if (kind === 'pumpkin') return !!top && !top.dead && !cell?.shellHp && !top.shellHp;
  if (kind === 'seashroom') return water && !cell;
  if (kind === 'lily' || kind === 'kelp') return water && !cell;
  return water ? cell?.kind === 'lily' && !cell.rider : !cell;
}

export const PLANT: Record<string, PlantDef> = {
  boomerang, sniper, bean, stack, split, frostmelon, reed,
  pea, sun, wall, potato, ice, cherry, repeater, snowpea, chomp,
  sunshroom, puff, fume, scare, sweet, hypno, icebomb, doom, gravebuster,
  dragon, coconut, spike, steelspike, bonk, cabbage, kernel, melon, gatling, lily, squash, threepeater, tallnut, kelp, jalapeno, torchwood,
  seashroom, plantern, cactus, blover, starfruit, pumpkin, magnemush,
  umbrella, garlic, flowerpot,
};

export interface SeedPage {
  label: string;
  kinds: string[];
}

// The level chooses which page opens, but every page is always available.
export const PLANT_PAGES: SeedPage[] = [
  { label: 'DAY', kinds: ['pea', 'sun', 'wall', 'potato', 'ice', 'cherry', 'repeater', 'snowpea', 'chomp'] },
  { label: 'NIGHT', kinds: ['sunshroom', 'puff', 'fume', 'scare', 'sweet', 'hypno', 'icebomb', 'doom', 'gravebuster'] },
  { label: 'EGYPT', kinds: ['sun', 'wall', 'potato', 'ice', 'bonk', 'cabbage', 'kernel', 'melon', 'boomerang'] },
  { label: 'POOL', kinds: ['sun', 'cabbage', 'wall', 'lily', 'potato', 'ice', 'cherry', 'repeater', 'snowpea', 'squash', 'threepeater', 'tallnut', 'kelp', 'jalapeno', 'torchwood', 'gatling'] },
  { label: 'HARBOR', kinds: ['sun', 'wall', 'kernel', 'dragon', 'coconut', 'spike', 'steelspike', 'cherry', 'repeater', 'snowpea', 'squash', 'threepeater', 'chomp', 'ice'] },
  { label: 'WEST', kinds: ['sun', 'bean', 'stack', 'split', 'frostmelon', 'reed', 'tallnut', 'potato',
    'spike', 'sniper', 'kernel', 'melon', 'cherry', 'torchwood', 'squash', 'jalapeno'] },
  { label: 'NIGHT POOL', kinds: ['sunshroom', 'lily', 'puff', 'fume', 'icebomb', 'doom', 'scare', 'seashroom',
    'plantern', 'cactus', 'blover', 'starfruit', 'pumpkin', 'magnemush', 'kelp', 'sweet'] },
  { label: 'ROOF', kinds: ['sun', 'flowerpot', 'cabbage', 'kernel', 'melon', 'frostmelon', 'cherry', 'starfruit',
    'bonk', 'wall', 'jalapeno', 'icebomb', 'magnemush', 'umbrella', 'garlic', 'squash', 'potato'] },
];

// Compatibility alias for the HUD and the older tests.
export const CARD_PAGES = PLANT_PAGES;

export const PLANT_LIST = Object.values(PLANT);

export function pageFor(kind: string): number {
  for (let i = 0; i < PLANT_PAGES.length; i++) if (PLANT_PAGES[i].kinds.includes(kind)) return i;
  return 0;
}
