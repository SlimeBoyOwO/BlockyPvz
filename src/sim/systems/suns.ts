import type { SimContext } from '../../core/types';
import { LAWN, SUN_AUTO } from '../../core/config';
import { COL } from '../../core/palette';
import { LEVELS } from '../../content/levels';
import { collectSun, removeSun } from '../spawn';
import { roofHeightAt } from '../../core/roof';

export function updateSuns(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  for (let i = state.suns.length - 1; i >= 0; i--) {
    const s = state.suns[i];
    s.t += dt;
    const ra = s.pulledBy;
    if (ra) {
      if (ra.dead || ra.dying || ra.charmed || ra.freeze > 0 || ra.stun > 0) {
        s.pulledBy = undefined;
        s.landed = false;
        s.vx = s.vy = s.vz = 0;
      } else {
        // The player can still collect a sun during its trip to the staff.
        const scale = ra.scale || 1;
        const dx = ra.x - .46 * scale - s.x, dy = ra.y + 1.86 * scale - s.y;
        const dz = ra.z + .39 * scale - s.z;
        const d = Math.hypot(dx, dy, dz), step = 5 * dt;
        if (d <= step) {
          ra.stolenSun = (ra.stolenSun || 0) + s.val;
          ra.sumCd = 1.5;
          ctx.fx.burst(s.x, s.y, s.z, 8, COL.sunHot, 1.4, .06, .4, { glow: true, grav: 1 });
          removeSun(ctx, s);
        } else {
          s.x += dx * step / d;
          s.y += dy * step / d;
          s.z += dz * step / d;
        }
        continue;
      }
    }
    if (!s.landed) {
      s.vy -= (s.sky ? 3.2 : 6.2) * dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.y += s.vy * dt;
      const floor = 0.53 + roofHeightAt(state.level, s.x);
      if (s.y <= floor) {
        s.y = floor;
        s.landed = true;
        s.vy = 0;
      }
    } else {
      s.life -= dt;
      s.auto += dt;
      s.y = 0.53 + roofHeightAt(state.level, s.x) + Math.sin(s.t * 2.1) * 0.035;
    }
    if (s.auto >= SUN_AUTO) {
      collectSun(ctx, s);
      continue;
    }
    if (s.life <= 0) {
      removeSun(ctx, s);
    }
  }
}

export function spawnSkySun(ctx: SimContext): void {
  const level = LEVELS[ctx.state.level] || LEVELS[0];
  const ix = LAWN.cell * 1.4, iz = LAWN.cell * 1.1;
  const x = -LAWN.halfW + ix + ctx.rng() * (LAWN.halfW * 2 - ix * 2);
  const z = -LAWN.halfD + iz + ctx.rng() * (LAWN.halfD * 2 - iz * 2);
  ctx.spawnSun(x, 6.2 + roofHeightAt(ctx.state.level, x), z, true, 25);
}

export function nextSkyDelay(ctx: SimContext): number {
  const level = LEVELS[ctx.state.level] || LEVELS[0];
  return ctx.rng.range(level.skyRange[0], level.skyRange[1]);
}
