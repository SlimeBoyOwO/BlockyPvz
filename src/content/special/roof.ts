import type { SpecialEventDef } from '../../core/types';
import { LAWN } from '../../core/config';
import { COL } from '../../core/palette';
import { specialScale, pickCells, cellCenter } from './common';

/**
 * Roof wave 10 (HARD / LUNATIC): AIR RAID!
 * Each bungee zombie dives into a random cell in the right half carrying a
 * buckethead zombie, drops the buckethead, then immediately leaves. HARD
 * sends 15 pairs, LUNATIC 30 pairs.
 */
const airRaid: SpecialEventDef = {
  id: 'air-raid',
  level: 7,
  wave: 10,
  title: 'AIR RAID!',
  count: d => specialScale(d, 15, 30),
  trigger(ctx, count) {
    const cells = pickCells(ctx, count, { freeOnly: true });
    let launched = 0;
    for (let i = 0; i < cells.length; i++) {
      const { row } = cells[i];
      const { x, z } = cellCenter(cells[i]);
      const zombie = ctx.spawnZombie(row, { type: 'bungee' });
      if (!zombie) continue;
      launched++;
      zombie.row = -1;
      zombie.x = x;
      zombie.z = z;
      zombie.y = 14;
      zombie.eat = 0;
      zombie.bite = 0;
      zombie.bungee = {
        target: null,
        phase: 'aim',
        // Negative t keeps it hovering briefly; the squad dives in sequence.
        t: -(i * 0.08),
        airdrop: true,
        stole: false,
        dropRow: row,
      };
    }
    if (!launched) return;

    // Sky streaks sweeping diagonally down across the roof as the raid begins.
    const streaks = Math.min(28, 14 + count);
    for (let i = 0; i < streaks; i++) {
      const col = i % 3 === 0 ? COL.stoneL : i % 3 === 1 ? COL.plaster : COL.roofL;
      ctx.fx.part(
        (ctx.rng() * 2 - 1) * (LAWN.halfW + 1),
        8 + ctx.rng() * 5,
        (ctx.rng() * 2 - 1) * (LAWN.halfD + 0.5),
        -(3.5 + ctx.rng() * 3.5),
        -(5 + ctx.rng() * 4),
        (ctx.rng() * 2 - 1) * 0.8,
        col[0], col[1], col[2],
        0.055 + ctx.rng() * 0.045,
        0.55 + ctx.rng() * 0.45,
        { grav: 1.4, drag: 0.15 },
      );
    }
    ctx.sfx('puff');
  },
};

export default airRaid;
