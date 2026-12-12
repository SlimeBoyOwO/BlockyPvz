import type { SimContext, Zombie, Plant } from '../../core/types';
import { LAWN, cellZ } from '../../core/config';
import { swapRemove, easeOut, damp } from '../../core/math';
import { COL } from '../../core/palette';
import { houseBreached } from '../rules';

export function removeZombie(ctx: SimContext, z: Zombie, i: number): void {
  z.dead = true;
  swapRemove(ctx.state.zombies, i);
}

export function updateZombies(ctx: SimContext, dt: number): void {
  for (let i = ctx.state.zombies.length - 1; i >= 0; i--) {
    const z = ctx.state.zombies[i];
    z.t += dt;
    z.flash = Math.max(0, z.flash - dt * 4);
    if (z.dying) {
      z.dieT += dt;
      z.fall = easeOut(Math.min(1, z.dieT / 0.8));
      if (z.dieT > 1.9) removeZombie(ctx, z, i);
      continue;
    }
    if (z.freeze > 0) z.freeze = Math.max(0, z.freeze - dt);
    if (z.stun > 0) z.stun = Math.max(0, z.stun - dt);
    if (z.slow > 0) z.slow = Math.max(0, z.slow - dt);
    const frozen = z.freeze > 0 || z.stun > 0;
    z.tint = z.charmed
      ? frozen ? [0.9, 0.78, 1.3] : [1.5, 0.68, 1.55]
      : z.freeze > 0 ? [0.55, 0.84, 1.38]
        : z.stun > 0 ? [1.25, 1.12, 0.62]
          : z.slow > 0 ? [0.72, 0.96, 1.25]
            : z.tint0;

    // Summoned undead claw their way up out of the grave.
    if (z.riseT > 0) {
      z.riseT = Math.max(0, z.riseT - dt);
      z.y = -1.3 * (z.riseT / 0.75);
      z.eat = 0;
      if (z.riseT > 0) continue;
      z.y = 0;
    }

    // A sweet potato pulls adjacent-lane walkers into its own row.
    if (z.lure && !frozen) {
      if (z.lure.dead) {
        z.lure = null;
        z.z = cellZ(z.row);
      } else {
        z.row = z.lure.row;
        const tz = cellZ(z.row);
        z.z = damp(z.z, tz, 4.2, dt);
        if (Math.abs(z.z - tz) < 0.06) { z.z = tz; z.lure = null; }
      }
    }

    // Charmed zombies walk toward the road and fight the horde.
    if (z.charmed) {
      if (frozen) {
        z.eat = Math.max(0, z.eat - dt * 5);
      } else {
        z.charmT -= dt;
        if (z.charmT <= 0) {
          z.charmT = ctx.rng.range(0.18, 0.34);
          ctx.fx.part(z.x + ctx.rng.range(-0.25, 0.25), ctx.rng.range(0.7, 1.3), z.z + ctx.rng.range(-0.2, 0.2),
            0, ctx.rng.range(0.1, 0.3), 0, COL.charm[0], COL.charm[1], COL.charm[2],
            ctx.rng.range(0.04, 0.07), ctx.rng.range(0.3, 0.55), { glow: true, grav: -0.5 });
        }
        let foe: Zombie | null = null;
        let fd = 1e9;
        for (const o of ctx.state.zombies) {
          if (o === z || o.dead || o.dying || o.charmed || o.row !== z.row) continue;
          const d = Math.abs(o.x - z.x);
          if (d < 0.82 && d < fd) { fd = d; foe = o; }
        }
        if (foe) {
          z.eat = Math.min(1, z.eat + dt * 5);
          z.bite -= dt;
          if (z.bite <= 0) {
            z.bite = 0.55;
            ctx.hitZombie(foe, 45, true);
            ctx.fx.burst(foe.x, 1.0, foe.z, 4, COL.charm, 1.4, 0.06, 0.4, { glow: true, grav: 4 });
            ctx.sfx('chomp');
          }
        } else {
          z.eat = Math.max(0, z.eat - dt * 5);
          z.x += z.spd * (z.slow > 0 ? 0.6 : 0.9) * dt;
          z.ph += dt * (1.6 + z.spd * 1.7) * (z.slow > 0 ? 0.65 : 1);
        }
        if (z.x > LAWN.halfW + 2.6) ctx.startZombieDeath(z);
      }
      continue;
    }

    // Type-specific hooks (vault, bone, summons).
    if (!frozen && z.def.behavior?.updateBefore?.(ctx, z, dt)) continue;

    z.groan -= dt;
    if (z.groan <= 0) {
      z.groan = ctx.rng.range(5, 12);
      if (ctx.state.state === 'play' && !frozen) ctx.sfx('groan');
    }
    if (frozen) {
      z.eat = Math.max(0, z.eat - dt * 5);
      continue;
    }

    let target: Plant | Zombie | null = null;
    let bx = -1e9;
    for (const o of ctx.state.zombies) {
      if (o === z || o.dead || o.dying || !o.charmed || o.row !== z.row) continue;
      if (Math.abs(o.x - z.x) < 0.8) { target = o; break; }
    }
    if (!target) {
      for (const p of ctx.state.plants) {
        if (p.dead || p.row !== z.row || p.rider) continue;
        const d = z.x - p.x;
        if (d >= -0.08 && d < 0.6 && p.x > bx) { bx = p.x; target = p; }
      }
    }
    if (target) {
      z.eat = Math.min(1, z.eat + dt * 5);
      z.bite -= dt;
      if (z.bite <= 0) {
        if ('charmed' in target) {
          z.bite = 0.5;
          ctx.hitZombie(target as Zombie, 40, true);
          ctx.fx.burst(target.x, 1.0, target.z, 4, COL.charm, 1.4, 0.06, 0.45, { glow: true, grav: 4 });
          ctx.sfx('chomp');
        } else if (z.def.behavior?.onBite) {
          z.def.behavior.onBite(ctx, z, target as Plant);
        } else {
          z.bite = 0.5;
          ctx.hurtPlant(target as Plant, 30, z);
          ctx.sfx('chomp');
          ctx.fx.burst(target.x, 0.55, target.z, 3, COL.leaf, 1.1, 0.06, 0.4, { grav: 5 });
        }
      }
    } else {
      z.eat = Math.max(0, z.eat - dt * 5);
      z.x -= z.spd * (z.slow > 0 ? 0.55 : 1) * dt;
      z.ph += dt * (1.6 + z.spd * 1.7) * (z.slow > 0 ? 0.6 : 1);
      if (z.x < -LAWN.halfW - 0.55) houseBreached(ctx);
    }
  }
}

