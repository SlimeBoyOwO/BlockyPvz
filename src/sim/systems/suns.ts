import type { SimContext } from '../../core/types';
import { LAWN, SUN_AUTO } from '../../core/config';
import { swapRemove } from '../../core/math';
import { LEVELS } from '../../content/levels';
import { collectSun, removeSun } from '../spawn';

export function updateSuns(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  for (let i = state.suns.length - 1; i >= 0; i--) {
    const s = state.suns[i];
    s.t += dt;
    if (!s.landed) {
      s.vy -= (s.sky ? 3.2 : 6.2) * dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.y += s.vy * dt;
      if (s.y <= 0.53) {
        s.y = 0.53;
        s.landed = true;
        s.vy = 0;
      }
    } else {
      s.life -= dt;
      s.auto += dt;
      s.y = 0.53 + Math.sin(s.t * 2.1) * 0.035;
    }
    if (s.auto >= SUN_AUTO) {
      collectSun(ctx, s);
      continue;
    }
    if (s.life <= 0) {
      removeSun(ctx, s);
      swapRemove(state.suns, i);
    }
  }
}

export function spawnSkySun(ctx: SimContext): void {
  const level = LEVELS[ctx.state.level] || LEVELS[0];
  const ix = LAWN.cell * 1.4, iz = LAWN.cell * 1.1;
  ctx.spawnSun(
    -LAWN.halfW + ix + ctx.rng() * (LAWN.halfW * 2 - ix * 2),
    6.2,
    -LAWN.halfD + iz + ctx.rng() * (LAWN.halfD * 2 - iz * 2),
    true,
    25,
  );
}

export function nextSkyDelay(ctx: SimContext): number {
  const level = LEVELS[ctx.state.level] || LEVELS[0];
  return ctx.rng.range(level.skyRange[0], level.skyRange[1]);
}
