import type { SpecialEventDef } from '../../core/types';
import { LAWN } from '../../core/config';
import { COL } from '../../core/palette';
import { specialCount, pickBackHalfCells, cellCenter, startEntry } from './common';

/**
 * Day wave 8 (HARD / LUNATIC): ZOMBIE SPORTS DAY.
 * A squad of pole vaulters leaps in from the road and lands in random cells
 * across the right half of the lawn.
 */
const sportsDay: SpecialEventDef = {
  id: 'sports-day',
  level: 0,
  wave: 8,
  title: 'ZOMBIE SPORTS DAY!',
  count: specialCount,
  trigger(ctx, count) {
    const cells = pickBackHalfCells(ctx, count);
    let launched = false;
    for (let i = 0; i < cells.length; i++) {
      const { x, z } = cellCenter(cells[i]);
      const zombie = ctx.spawnZombie(cells[i].row, { type: 'pole', x });
      if (!zombie) continue;
      startEntry(zombie, {
        kind: 'jump',
        t: 0,
        dur: 0.9 + ctx.rng() * 0.35 + i * 0.025,
        x0: LAWN.halfW + 2.4 + ctx.rng() * 2.4 + i * 0.22,
        y0: 0.1,
        z0: z,
        x1: x,
        z1: z,
        arc: 4.2 + ctx.rng() * 1.4,
      });
      zombie.z = z;
      launched = true;
    }
    if (launched) ctx.sfx('vault');
    // Dust kicked up along the road edge as the squad takes off.
    ctx.fx.burst(LAWN.halfW + 2.2, 0.18, 0, Math.min(20, 6 + count * 2), COL.earth, 2.2, 0.1, 0.6, { grav: 3.5 });
  },
};

export default sportsDay;
