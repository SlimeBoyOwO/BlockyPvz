import type { SpecialEventDef } from '../../core/types';
import { COL } from '../../core/palette';
import { POOL_WATER_ROWS } from '../levels/pool';
import { specialScale } from './common';
import { spawnPoolParty } from './pool-party';

/**
 * Night pool wave 10 (HARD / LUNATIC): POOL DANCE PARTY.
 * Pool Party's rising horde (15 / 30, from water rows 3-6 and the land rows),
 * with a third of each group replaced by Dancer zombies (5 / 10 in total).
 */
const poolDanceParty: SpecialEventDef = {
  id: 'pool-dance-party',
  level: 6,
  wave: 10,
  title: 'POOL DANCE PARTY!',
  count: d => specialScale(d, 15, 30),
  trigger(ctx, _count) {
    const spawned = spawnPoolParty(ctx, ctx.state.difficulty, true);
    if (!spawned.length) return;

    let dancers = 0;
    for (const z of spawned) {
      if (z.type === 'dancer') {
        dancers++;
        // Violet disco halo and rising pink sparkles around each dancer.
        ctx.fx.burst(z.x, 0.34, z.z, 8, COL.doom, 1.8, 0.075, 0.85, {
          glow: true, grav: 0.9, drag: 0.45,
        });
        ctx.fx.burst(z.x, 0.66, z.z, 4, COL.charm, 1.3, 0.055, 0.8, {
          glow: true, grav: -0.55, drag: 0.35,
        });
      } else {
        // A single moonlit lavender mote so the plain zombies read at night.
        ctx.fx.part(
          z.x, 0.42, z.z,
          (ctx.rng() - 0.5) * 0.4, 0.7 + ctx.rng() * 0.5, (ctx.rng() - 0.5) * 0.4,
          COL.spore[0], COL.spore[1], COL.spore[2],
          0.05, 0.7,
          { glow: true, grav: -0.4 },
        );
      }
      if (POOL_WATER_ROWS.includes(z.row)) {
        // Moonlight glints off the pool surface where the zombie breaks through.
        ctx.fx.part(
          z.x + (ctx.rng() - 0.5) * 0.6, 0.08, z.z + (ctx.rng() - 0.5) * 0.6,
          (ctx.rng() - 0.5) * 0.3, 0.9 + ctx.rng() * 0.6, (ctx.rng() - 0.5) * 0.3,
          COL.spore[0], COL.spore[1], COL.spore[2],
          0.06, 0.8,
          { glow: true, grav: -0.3, drag: 0.35 },
        );
      }
    }

    if (dancers) ctx.fx.shake(0.1);
  },
};

export default poolDanceParty;
