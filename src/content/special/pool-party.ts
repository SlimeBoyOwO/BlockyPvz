import type { GameState, SimContext, Zombie } from '../../core/types';
import { LAWN } from '../../core/config';
import { COL } from '../../core/palette';
import { POOL_WATER_ROWS } from '../levels/pool';
import { specialScale, pickCells, cellCenter, type BackCell } from './common';

export interface PoolPartyPlan {
  water: number;
  land: number;
  waterDancers: number;
  landDancers: number;
}

/**
 * Pool Party roster: HARD 6 water + 9 land (15), LUNATIC 12 water + 18 land
 * (30). With dancers, one third of each group is swapped for Dancer zombies
 * (HARD 5, LUNATIC 10 total).
 */
export function poolPartyPlan(difficulty: GameState['difficulty'], withDancers = false): PoolPartyPlan {
  const water = specialScale(difficulty, 6, 12);
  const land = specialScale(difficulty, 9, 18);
  return {
    water,
    land,
    waterDancers: withDancers ? Math.round(water / 3) : 0,
    landDancers: withDancers ? Math.round(land / 3) : 0,
  };
}

/**
 * Spawn pool party zombies rising from the water lanes and from the land rows.
 * Returns the spawned zombies in water-then-land order.
 */
export function spawnPoolParty(
  ctx: SimContext,
  difficulty: GameState['difficulty'],
  withDancers = false,
): Zombie[] {
  const plan = poolPartyPlan(difficulty, withDancers);
  if (!plan.water && !plan.land) return [];
  const landRows = Array.from({ length: LAWN.rows }, (_, i) => i)
    .filter(r => !POOL_WATER_ROWS.includes(r));
  const spawned: Zombie[] = [];

  const spawnGroup = (cells: BackCell[], dancers: number, water: boolean) => {
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const { x, z } = cellCenter(cell);
      const type = i < dancers ? 'dancer' : 'basic';
      const zombie = ctx.spawnZombie(cell.row, { type, x });
      if (!zombie) continue;
      zombie.z = z;
      zombie.eat = 0;
      zombie.riseT = 0.75 + ctx.rng() * 0.3;
      zombie.y = -1.3 * (zombie.riseT / 0.75);
      if (type === 'dancer') {
        ctx.fx.burst(x, 0.22, z, 5, COL.charm, 1.4, 0.07, 0.55, { glow: true, grav: 3 });
      }
      if (water) {
        ctx.fx.burst(x, 0.26, z, 9, COL.waterL, 2.0, 0.085, 0.55, { grav: 5 });
        ctx.fx.burst(x, 0.18, z, 5, COL.foam, 1.4, 0.07, 0.5, { grav: 3 });
      } else {
        ctx.fx.burst(x, 0.16, z, 9, COL.earth, 1.9, 0.095, 0.6, { grav: 7 });
      }
      spawned.push(zombie);
    }
  };

  spawnGroup(pickCells(ctx, plan.water, { rows: POOL_WATER_ROWS }), plan.waterDancers, true);
  spawnGroup(pickCells(ctx, plan.land, { rows: landRows }), plan.landDancers, false);
  if (spawned.length) ctx.sfx('summon');
  return spawned;
}
