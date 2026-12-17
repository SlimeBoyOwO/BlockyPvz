import type { SpecialEventDef } from '../../core/types';
import { LAWN, cellX } from '../../core/config';
import { COL } from '../../core/palette';
import { specialScale, pickCells, cellCenter, BACK_HALF_COL } from './common';

/**
 * West wave 10 (HARD / LUNATIC): FLOCK FRENZY!
 * A stampede of chicken keepers bursts out of the dusty right half of the
 * lawn (15 on HARD, 30 on LUNATIC), kicking up dust and loose feathers.
 * Cells stay in columns 9..17, clear of the mine-cart tracks (columns 2/6/7).
 */
const flockFrenzy: SpecialEventDef = {
  id: 'flock-frenzy',
  level: 5,
  wave: 10,
  title: 'FLOCK FRENZY!',
  count: d => specialScale(d, 15, 30),
  trigger(ctx, count) {
    const cells = pickCells(ctx, count, { freeOnly: true });
    let started = false;
    for (let i = 0; i < cells.length; i++) {
      const { x, z } = cellCenter(cells[i]);
      const zombie = ctx.spawnZombie(cells[i].row, { type: 'flock', x });
      if (!zombie) continue;
      zombie.z = z;
      zombie.riseT = 0.75 + ctx.rng() * 0.3;
      zombie.y = -1.3 * (zombie.riseT / 0.75);
      zombie.eat = 0;
      const dust = i % 2 === 0 ? COL.sand : COL.earth;
      ctx.fx.burst(x, 0.16, z, 3, dust, 1.8, 0.09, 0.55, { grav: 7 });
      const feather = i % 3 === 0 ? COL.gold : i % 3 === 1 ? COL.white : COL.linen;
      ctx.fx.part(
        x, 0.3, z,
        (ctx.rng() * 2 - 1) * 0.9, 1.5 + ctx.rng() * 1.1, (ctx.rng() * 2 - 1) * 0.9,
        feather[0], feather[1], feather[2],
        0.045 + ctx.rng() * 0.02, 1.1 + ctx.rng() * 0.8,
        { grav: 1.4, drag: 1.6 },
      );
      started = true;
    }
    if (!started) return;

    // Downy feathers and dust drifting over the right half of the lawn.
    const left = cellX(BACK_HALF_COL);
    const right = LAWN.halfW - 1;
    const feathers = 12 + Math.min(20, count);
    for (let i = 0; i < feathers; i++) {
      const fc = i % 4 === 0 ? COL.gold : i % 4 === 1 ? COL.white : i % 4 === 2 ? COL.linen : COL.sandL;
      ctx.fx.part(
        left + ctx.rng() * (right - left), 0.5 + ctx.rng() * 1.6, (ctx.rng() * 2 - 1) * LAWN.halfD,
        -(0.5 + ctx.rng() * 1.2), 0.15 + ctx.rng() * 0.5, (ctx.rng() * 2 - 1) * 0.8,
        fc[0], fc[1], fc[2],
        0.04 + ctx.rng() * 0.025, 1.1 + ctx.rng() * 0.8,
        { grav: 1.4, drag: 1.6 },
      );
    }
    ctx.fx.shake(0.12);
    ctx.sfx('flock');
  },
};

export default flockFrenzy;
