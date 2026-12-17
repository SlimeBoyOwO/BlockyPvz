import type { Rng } from '../../core/rng';

// First eligible wave for each independently spawning unit. Summons stay out.
const unlocks: Record<string, number>[] = [
  { basic:1, cone:1, bucket:3, pole:4, torch:5 },
  { basic:1, skeleton:1, paper:2, door:4, dog:4, dancer:5, football:6, necro:7 },
  { basic:1, cone:1, bucket:3, pole:4, dog:5, slab:5, necro:6, ra:7, pharaoh:8 },
  { basic:1, cone:1, bucket:3, pole:4, diver:5, football:6, dolphin:7, paper:8, icecar:9, brickhelm:11, dancer:11, giant:13 },
  { basic:1, cone:1, pirate:3, gull:4, pole:4, barrel:5, football:6, impcannon:7, barrelhelm:11, giant:13 },
  { basic:1, cone:1, flock:3, bucket:4, piano:5, pole:6, torch:6, miner:7, football:8, bull:9, revolver:9, carthelm:11, giant:13 },
  { basic:1, cone:1, bucket:3, balloon:4, clown:5, pogo:6, football:7, diver:8, dancer:9, knight:9, dolphin:10, joust:11, giant:13 },
  { basic:1, cone:1, bucket:3, ladder:5, clown:6, gentleman:6, football:7, bungee:8, basketball:10, giant:10, pole:12 },
  { basic:1, cone:1, bucket:3, pole:4, dancer:5, football:7 },
];

export function wavePool(wave: number, level: number): string[] {
  const roster = unlocks[level] ?? unlocks[0];
  return Object.keys(roster).filter(type => roster[type] <= wave);
}

export function zombieTypeForWave(wave: number, level: number, rng: Rng): string {
  const pool = wavePool(wave, level);
  return pool[Math.floor(rng() * pool.length)] ?? 'basic';
}
