import type { SpecialEventDef } from '../../core/types';
import { COL } from '../../core/palette';
import { specialCount, pickBackHalfCells, cellCenter } from './common';

/**
 * Night wave 8 (HARD / LUNATIC): NIGHT DANCER.
 * Dancing zombies claw up out of the ground in random cells across the right
 * half of the lawn.
 */
const nightDancer: SpecialEventDef = {
  id: 'night-dancer',
  level: 1,
  wave: 8,
  title: 'NIGHT DANCER!',
  count: specialCount,
  trigger(ctx, count) {
    const cells = pickBackHalfCells(ctx, count);
    let started = false;
    for (const cell of cells) {
      const { x, z } = cellCenter(cell);
      const zombie = ctx.spawnZombie(cell.row, { type: 'dancer', x });
      if (!zombie) continue;
      zombie.z = z;
      zombie.riseT = 0.75 + ctx.rng() * 0.3;
      zombie.y = -1.3 * (zombie.riseT / 0.75);
      zombie.eat = 0;
      ctx.fx.burst(x, 0.16, z, 10, COL.earth, 1.9, 0.095, 0.62, { grav: 7 });
      ctx.fx.burst(x, 0.2, z, 5, COL.charm, 1.4, 0.07, 0.55, { glow: true, grav: 3 });
      started = true;
    }
    if (started) ctx.sfx('summon');
  },
};

export default nightDancer;
