import type { PlantDef } from '../../core/types';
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

export const PLANT: Record<string, PlantDef> = {
  pea, sun, wall, potato, ice, cherry, repeater, snowpea, chomp,
  sunshroom, puff, fume, scare, sweet, hypno, icebomb, doom, gravebuster,
  bonk, cabbage, kernel, melon, gatling, lily,
};

export interface SeedPage {
  label: string;
  kinds: string[];
}

// The level chooses which page opens, but every page is always available.
export const PLANT_PAGES: SeedPage[] = [
  { label: 'DAY', kinds: ['pea', 'sun', 'wall', 'potato', 'ice', 'cherry', 'repeater', 'snowpea', 'chomp'] },
  { label: 'NIGHT', kinds: ['sunshroom', 'puff', 'fume', 'scare', 'sweet', 'hypno', 'icebomb', 'doom', 'gravebuster'] },
  { label: 'EGYPT', kinds: ['sun', 'wall', 'potato', 'ice', 'bonk', 'cabbage', 'kernel', 'melon', 'gatling'] },
  { label: 'POOL', kinds: ['sun', 'pea', 'wall', 'lily', 'potato', 'ice', 'cherry', 'repeater', 'snowpea'] },
];

// Compatibility alias for the HUD and the older tests.
export const CARD_PAGES = PLANT_PAGES;

export const PLANT_LIST = Object.values(PLANT);

export function pageFor(kind: string): number {
  for (let i = 0; i < PLANT_PAGES.length; i++) if (PLANT_PAGES[i].kinds.includes(kind)) return i;
  return 0;
}
