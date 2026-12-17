import type { SpecialEventDef } from '../../core/types';
import { LAWN, cellX, cellZ } from '../../core/config';
import { COL } from '../../core/palette';
import { POOL_WATER_ROWS } from '../levels/pool';
import { specialScale } from './common';
import { spawnPoolParty } from './pool-party';

/** First column of the zombie-side half; the party surfaces in columns 9..17. */
const BACK_COL_START = Math.ceil(LAWN.cols / 2);
const BACK_COL_MID = (BACK_COL_START + LAWN.cols - 1) / 2;

/**
 * Pool wave 10 (HARD / LUNATIC): POOL PARTY!
 * Basic zombies rise from the open-water lanes (rows 3-6) and from the land
 * rows: HARD 6 water + 9 land = 15, LUNATIC 12 water + 18 land = 30.
 * spawnPoolParty() owns the spawns, swim rings, rise timers and the single
 * group 'summon' sound; this wrapper adds the shared splash/dust accent.
 */
const poolParty: SpecialEventDef = {
  id: 'pool-party',
  level: 3,
  wave: 10,
  title: 'POOL PARTY!',
  count: d => specialScale(d, 15, 30),
  trigger(ctx, _count) {
    const spawned = spawnPoolParty(ctx, ctx.state.difficulty, false);
    if (!spawned.length) return;

    // Droplets lift off the surface across the right half of the pool.
    for (const row of POOL_WATER_ROWS) {
      const z = cellZ(row);
      for (let i = 0; i < 4; i++) {
        const x = cellX(BACK_COL_START + Math.floor(ctx.rng() * (LAWN.cols - BACK_COL_START)));
        ctx.fx.part(
          x, 0.12, z + (ctx.rng() - 0.5) * 1.5,
          (ctx.rng() - 0.5) * 0.9, 1.5 + ctx.rng() * 1.6, (ctx.rng() - 0.5) * 0.9,
          COL.waterL[0], COL.waterL[1], COL.waterL[2],
          0.07 + ctx.rng() * 0.02, 0.45 + ctx.rng() * 0.2,
          { grav: 6 },
        );
      }
    }

    // Dust kicks up along the land rows where the horde breaks the turf.
    for (let row = 0; row < LAWN.rows; row++) {
      if (POOL_WATER_ROWS.includes(row)) continue;
      ctx.fx.burst(
        cellX(BACK_COL_MID), 0.12, cellZ(row), 3, COL.earth,
        1.1, 0.1, 0.62, { grav: 3.5, drag: 1.1 },
      );
    }
    ctx.fx.shake(0.14);
  },
};

export default poolParty;
