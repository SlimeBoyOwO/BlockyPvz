import type { SpecialEventDef } from '../../core/types';
import { LAWN } from '../../core/config';
import { COL } from '../../core/palette';
import { specialCount, pickBackHalfCells, cellCenter, startEntry } from './common';

/**
 * Egypt wave 8 (HARD / LUNATIC): SANDSTORM.
 * A gust of desert wind blows a squad of Sun-God (Ra) zombies in from the
 * right edge of the lawn. They tumble across the sand and land in random
 * cells across the right half.
 */
const sandstorm: SpecialEventDef = {
  id: 'sandstorm',
  level: 2,
  wave: 8,
  title: 'SANDSTORM!',
  count: specialCount,
  trigger(ctx, count) {
    const cells = pickBackHalfCells(ctx, count);
    let launched = false;

    for (let i = 0; i < cells.length; i++) {
      const { x, z } = cellCenter(cells[i]);
      const zombie = ctx.spawnZombie(cells[i].row, { type: 'ra', x });
      if (!zombie) continue;
      // Staggered flight times so the squad tumbles in one after another.
      const dur = 1.1 + ctx.rng() * 0.5 + i * 0.07;
      const x0 = LAWN.halfW + 2.6 + ctx.rng() * 3.2 + i * 0.28;
      const z0 = z + (ctx.rng() * 2 - 1) * 1.6;
      startEntry(zombie, {
        kind: 'blow',
        t: 0,
        dur,
        x0,
        y0: 0.15 + ctx.rng() * 0.25,
        z0,
        x1: x,
        z1: z,
        arc: 0.75 + ctx.rng() * 0.85,
      });
      launched = true;
    }

    if (!launched) return;

    // Heavy sand rolling in from the road edge.
    ctx.fx.burst(
      LAWN.halfW + 2.4, 0.9, 0, 28, COL.sand,
      3.4, 0.085, 1.25,
      { grav: 0.35, drag: 0.35 },
    );

    // A lighter gust of sand sweeps left across the lawn behind the squad.
    const streaks = 24 + count * 3;
    for (let i = 0; i < streaks; i++) {
      const row = i % 3 === 0 ? COL.sandL : i % 3 === 1 ? COL.sand : COL.sandD;
      ctx.fx.part(
        LAWN.halfW + 1 + ctx.rng() * 5, 0.08 + ctx.rng() * 1.9, (ctx.rng() * 2 - 1) * (LAWN.halfD + 1),
        -(4 + ctx.rng() * 5), 0.05 + ctx.rng() * 0.45, (ctx.rng() * 2 - 1) * 0.7,
        row[0], row[1], row[2],
        0.035 + ctx.rng() * 0.04, 0.75 + ctx.rng() * 0.8,
        { grav: 0.16, drag: 0.05 },
      );
    }

    ctx.fx.shake(0.16);
    ctx.sfx('puff');
  },
};

export default sandstorm;
