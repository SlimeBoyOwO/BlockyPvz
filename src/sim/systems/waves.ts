import { wavePool } from '../../content/zombies/roster';
import type { SimContext } from '../../core/types';
import { LAWN, maxWaveFor } from '../../core/config';
import { LEVELS } from '../../content/levels';
import { ZOMBIE_TYPES } from '../../content/zombies';
import { saveBest } from '../../core/storage';
import { specialEventFor, startSpecialEvent } from './special';

// Cost includes the threat of armor, summons and bypassing defenses.
export const threat: Record<string, number> = {
  basic: 1, cone: 2, bucket: 4, pole: 3, torch: 3, paper: 2, door: 4, football: 5,
  skeleton: 1, dog: 3, necro: 5, dancer: 5, backup: 1, ra: 3, pharaoh: 6, slab: 2,
  dolphin: 3, diver: 2, icecar: 5, pirate: 3, gull: 3, impcannon: 6, barrel: 4,
  revolver: 5, carthelm: 6, piano: 5, flock: 4, chick: 1, miner: 4, bull: 5,
  imp: 1, barrelhelm: 6, giant: 8, brickhelm: 6,
  balloon: 3, clown: 5, pogo: 4, knight: 7, joust: 9,
  ladder: 5, bungee: 6, basketball: 6, gentleman: 5,
};
// Hard targets approximate the old expected cost, including guaranteed spawns.
const hardBudget = [
  [4,6,12,15,19,23,27,30,33,36],
  [3,5,7,12,17,23,27,33,39,43],
  [3,6,11,15,19,26,28,37,41,46],
  [4,6,10,12,15,23,27,31,41,43,53,57,63,67,71],
  [4,6,10,14,21,26,36,39,43,47,55,59,65,70,74],
  [4,7,11,15,20,25,30,35,41,50,52,57,64,70,77],
  [4,7,12,17,23,29,35,41,48,54,60,66,72,78,84],
  [4,7,12,17,23,29,35,41,48,54,60,66,72,78,84,90,96,102,108,114],
  [4,6,10,12,15,23,27,31,41,43,53,57,63,67,71],
];
const multiplier = { easy: 1, normal: 1.5, hard: 2, lunatic: 2.5 };

export function startWave(ctx: SimContext): void {
  const state = ctx.state;
  if (state.wave >= maxWaveFor(state.level)) return;
  state.wave++;
  if (state.wave > state.best) { state.best = state.wave; saveBest(state.level, state.best); }
  const level = LEVELS[state.level] || LEVELS[0];
  const n = state.wave;
  // Original table is calibrated at x1.2. Keep that reference fixed.
  state.waveBudget = Math.round(hardBudget[state.level][n - 1] * multiplier[state.difficulty] / 1.2);
  const pool = wavePool(n, state.level);
  // Charge each segment separately but schedule the wall as one spawn event.
  const lineup = [...pool];
  const singletons = pool.filter(t => t !== 'slab');
  const minimum = pool.reduce((sum, type) => sum + threat[type], 0);
  const wall = pool.includes('slab');
  state.waveBudget = Math.max(minimum + (wall ? 2 * threat.slab : 0), state.waveBudget);
  const maxWall = Math.min(LAWN.rows, 1 + Math.floor((state.waveBudget - minimum) / threat.slab));
  const size = wall ? 3 + Math.floor(ctx.rng() * (maxWall - 2)) : 1;
  let remaining = state.waveBudget - minimum - (size - 1) * threat.slab;
  // Spend the balance in random rounds without replacement.
  while (remaining > 0) {
    const bag = singletons.filter(type => threat[type] <= remaining);
    if (!bag.length) break;
    while (bag.length) {
      const [pick] = bag.splice(Math.floor(ctx.rng() * bag.length), 1);
      if (threat[pick] > remaining) continue;
      lineup.push(pick);
      remaining -= threat[pick];
    }
  }
  // Shuffle spawn order independently from budget allocation.
  for (let i = lineup.length - 1; i > 0; i--) {
    const j = Math.floor(ctx.rng() * (i + 1));
    [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
  }
  const count = lineup.length;
  const land = level.waterRows && Array.from({ length: LAWN.rows }, (_, i) => i)
    .filter(r => !level.waterRows!.includes(r));
  for (let i = 0; i < count; i++) {
    const roll = ctx.rng();
    const type = lineup[i];
    if (type === 'slab') {
      state.queue.push({at: state.t + 1 + i * 2, type, formationSize: size,
        row: Math.floor(roll * (LAWN.rows - size + 1))});
      continue;
    }
    const lane = (state.level === 3 || state.level === 6) && type === 'giant' ? 'land' : ZOMBIE_TYPES[type].lane;
    let boarding = level.boarding?.rows;
    if (boarding && (type === 'gull' || type === 'pirate' || type === 'impcannon')) {
      const bridges = boarding;
      boarding = type === 'gull' ? undefined : type === 'pirate' || ctx.rng() < .8
        ? Array.from({ length: LAWN.rows }, (_, r) => r).filter(r => !bridges.includes(r)) : bridges;
    }
    const lanes = lane === 'water' ? level.waterRows : lane === 'land' ? land : boarding;
    state.queue.push({
      at: state.t + 1 + i * 2.0,
      row: lanes ? lanes[Math.floor(roll * lanes.length)] : Math.floor(roll * LAWN.rows),
      type,
    });
  }
  // Early waves overlap. Keep the next due spawn at the front of the queue.
  state.queue.sort((a, b) => a.at - b.at);
  state.waveTotal = count + size - 1;
  state.waveKilled = 0;
  state.waveNext = Math.max(15, 28 - n * 0.55);
  const special = specialEventFor(state.level, n, state.difficulty);
  ctx.sfx(special || n % 5 === 0 || n === maxWaveFor(state.level) ? 'alarm' : 'horn');
  ctx.emit({ type: 'wave:start', wave: n });
  if (special) startSpecialEvent(ctx);
}

