import { protectedPlant } from '../plant-defense';
import { rr } from '../../core/rng';
import type { SimContext, Zombie, Plant } from '../../core/types';
import { LAWN, cellZ, cellCol } from '../../core/config';
import { isOpenSea } from '../../content/levels';
import { swapRemove, damp, easeInOut, lerp, TAU } from '../../core/math';
import { COL, C } from '../../core/palette';
import { formationSpeed } from '../../content/zombies/dance';
import { houseBreached } from '../rules';
import { plantSurfaceY } from '../../core/roof';

export function removeZombie(ctx: SimContext, z: Zombie, i: number): void {
  z.dead = true;
  swapRemove(ctx.state.zombies, i);
}

const greenSpore = [.32, .95, .08];
const paleDust = C(0xfff2cc);

function releaseSpores(ctx: SimContext, source: Zombie, duration: number) {
  const dir = source.reverse ? -1 : 1;
  const reach = Math.max(1, LAWN.halfW - dir * source.x);
  const count = Math.max(28, Math.ceil(reach * 6));
  for (let i = 0; i < count; i++) {
    const u = i / count, spread = .18 + .48 * u;
    ctx.fx.part(source.x + dir * (.2 + reach * u), .79 + rr(-spread, spread), source.z + rr(-spread, spread),
      dir * rr(.6, 2.3), rr(-.08, .14), rr(-.14, .14), rr(.18, .48), rr(.8, 1), rr(.04, .15),
      rr(.14, .26), rr(.5, .85), { glow: true, grav: -.1, drag: .85 });
  }
  for (const z of ctx.state.zombies) {
    if (z.row !== source.row || z.dead || z.dying || z.charmed || (z.x - source.x) * dir <= 0) continue;
    z.stun = Math.max(z.stun, duration);
    z.sporeTime = duration;
    ctx.fx.burst(z.x, 1, z.z, 8, greenSpore, 1.1, .12, .55, { glow: true, grav: -.3 });
  }
  ctx.sfx('puff');
}

export function updateZombies(ctx: SimContext, dt: number): void {
  const players = ctx.state.level === 5 ? ctx.state.zombies.filter(z => z.type === 'piano' && !z.dead && !z.dying && !z.charmed && z.freeze <= 0 && z.stun <= 0) : [];
  for (let i = ctx.state.zombies.length - 1; i >= 0; i--) {
    const z = ctx.state.zombies[i];
    z.t += dt;
    z.flash = Math.max(0, z.flash - dt * 4);
    if (z.bean && (z.bean.delay -= dt) <= 1e-8) {
      const { damage, duration } = z.bean;
      z.bean = undefined;
      releaseSpores(ctx, z, duration);
      if (!z.dying) ctx.hitZombie(z, damage, true);
    }
    if (z.sporeTime && !z.dying) {
      const left = Math.max(0, z.sporeTime - dt);
      if (Math.floor(left * 6) < Math.floor(z.sporeTime * 6)) {
        ctx.fx.burst(z.x + rr(-.26, .26), z.y + z.scale * rr(.6, 1.5), z.z + rr(-.3, .3),
          3, greenSpore, .65, .1, .52, { glow: true, grav: -.6 });
      }
      z.sporeTime = left;
    }
    if (z.dying) {
      z.dieT += dt;
      if (z.dieT > 1.9) removeZombie(ctx, z, i);
      continue;
    }
    if (z.type === 'diver' && !z.revealed) z.submerged = !z.charmed;
    if (z.freeze > 0) {
      z.freeze = Math.max(0, z.freeze - dt);
      if (z.freeze <= 0 && z.thawSlow) {
        z.slow = Math.max(z.slow, z.thawSlow);
        z.thawSlow = 0;
      }
    }
    if (z.stun > 0) z.stun = Math.max(0, z.stun - dt);
    if (z.butterT && z.butterT > 0) z.butterT = Math.max(0, z.butterT - dt);
    if (z.slow > 0) z.slow = Math.max(0, z.slow - dt);
    const frozen = z.freeze > 0 || z.stun > 0;
    const radius = 6 * LAWN.cell;
    if (!z.charmed && !z.burrowing && !z.flight && !z.vaultT && !z.lure && !z.slam && z.type !== 'piano' &&
        players.some(p => Math.abs(p.x - z.x) <= radius && Math.abs(p.z - z.z) <= radius)) {
      if (!frozen) {
        z.danceTime = (z.danceTime ?? 0) + dt;
        if (z.danceTime >= 6 - 1e-8) {
          z.danceTime = Math.max(0, z.danceTime - 6);
          z.row += z.row === 0 ? 1 : z.row === LAWN.rows - 1 ? -1 : ctx.rng() < .5 ? -1 : 1;
          z.eat = 0;
        }
      }
    } else z.danceTime = undefined;
    if (!z.lure && !z.flight && !frozen) z.z = damp(z.z, cellZ(z.row), 5, dt);
    z.tint = z.charmed
      ? frozen ? [0.55, 0.7, 1.6] : [1.5, 0.68, 1.55]
      : z.freeze > 0 ? [0.3, 0.62, 1.9]
        : z.stun > 0 ? [1.25, 1.12, 0.62]
          : z.slow > 0 ? [0.4, 0.72, 1.7]
            : z.tint0;

    // Scripted special-event entrance (leap in or blown across the lawn).
    if (z.entry) {
      const e = z.entry;
      e.t = Math.min(e.dur, e.t + dt);
      const u = e.dur > 0 ? e.t / e.dur : 1;
      const k = e.kind === 'jump' ? easeInOut(u) : u;
      z.x = lerp(e.x0, e.x1, k);
      z.z = lerp(e.z0, e.z1, k);
      z.y = e.kind === 'jump'
        ? lerp(e.y0, 0, u) + Math.sin(u * Math.PI) * e.arc
        : Math.abs(Math.sin(u * Math.PI * 2)) * e.arc;
      z.eat = 0;
      z.ph += dt * 7;
      if (u < 1) {
        if (e.kind === 'blow') {
          // A small sandstorm cloud curls around the zombie while the wind
          // carries it in; particles inherit most of the gust so they travel
          // with the body instead of being left behind.
          e.fxT = (e.fxT ?? 0) - dt;
          if (e.fxT <= 0) {
            e.fxT = 0.03;
            const dx = (e.x1 - e.x0) / Math.max(0.05, e.dur);
            for (let n = 0; n < 3; n++) {
              const a = ctx.rng() * TAU;
              const rad = 0.4 + ctx.rng() * 0.65;
              const swirl = (ctx.rng() < 0.5 ? 1 : -1) * (3.0 + ctx.rng() * 3.0);
              const pick = ctx.rng();
              const col = pick < 0.3 ? paleDust : pick < 0.68 ? COL.sandL : COL.sand;
              ctx.fx.part(
                z.x + Math.cos(a) * rad, z.y * 0.45 + 0.12 + ctx.rng() * 1.7, z.z + Math.sin(a) * rad,
                dx * 0.88 - Math.sin(a) * swirl - 0.7, 0.15 + ctx.rng() * 1.1,
                Math.cos(a) * swirl + (ctx.rng() - 0.5) * 0.9,
                col[0], col[1], col[2],
                0.1 + ctx.rng() * 0.11, 0.36 + ctx.rng() * 0.3,
                { grav: 0.5, drag: 0.95 },
              );
            }
            if (ctx.rng() < 0.85) {
              const col = ctx.rng() < 0.55 ? paleDust : COL.sandL;
              ctx.fx.part(
                z.x + (ctx.rng() - 0.5) * 0.7, z.y * 0.4 + 0.28 + ctx.rng() * 1.35,
                z.z + (ctx.rng() - 0.5) * 0.7,
                dx * 0.86 - 0.5, 0.08 + ctx.rng() * 0.4, (ctx.rng() - 0.5) * 0.5,
                col[0], col[1], col[2],
                0.4 + ctx.rng() * 0.34, 0.38 + ctx.rng() * 0.28,
                { grav: 0.1, drag: 1.5 },
              );
            }
          }
        }
        continue;
      }
      z.x = e.x1;
      z.y = 0;
      z.z = e.z1;
      z.entry = undefined;
      ctx.fx.burst(z.x, 0.16, z.z, e.kind === 'jump' ? 9 : 18,
        e.kind === 'jump' ? COL.earth : COL.sand, e.kind === 'jump' ? 1.7 : 2.4,
        e.kind === 'jump' ? 0.085 : 0.13, e.kind === 'jump' ? 0.55 : 0.65,
        { grav: e.kind === 'jump' ? 7 : 1.5, drag: e.kind === 'jump' ? 1.2 : 2.2 });
      continue;
    }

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
        if (z.x > LAWN.halfW + 2.6 || isOpenSea(ctx.state.level, z.row, cellCol(z.x))) ctx.startZombieDeath(z);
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

    const pushing = z.type === 'piano' || (z.type === 'barrel' && ctx.state.barrels.some(b => b.owner === z));
    let target: Plant | Zombie | null = null;
    let bx = -1e9;
    for (const o of ctx.state.zombies) {
      if (o === z || o.dead || o.dying || !o.charmed || o.row !== z.row) continue;
      if (Math.abs(o.x - z.x) < 0.8) { target = o; break; }
    }
    if (!target) {
      for (const p of ctx.state.plants) {
        if (z.type === 'giant' || p.dead || p.row !== z.row || p.rider || p.charges || protectedPlant(p) || p.ladder) continue;
        const d = (z.x - p.x) * (z.reverse ? -1 : 1);
        if (d >= -0.08 && d < (pushing ? 1.52 : .6) && -d > bx) { bx = -d; target = p; }
      }
    }
    if (target) {
      if (z.type === 'diver') z.submerged = false;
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
          const plant = target as Plant;
          ctx.hurtPlant(plant, pushing ? 150 : 30, z);
          if (plant.kind === 'garlic' && !z.dying) {
            const rows = [z.row - 1, z.row + 1].filter(r => r >= 0 && r < LAWN.rows);
            if (rows.length) {
              z.row = rows[Math.floor(ctx.rng() * rows.length)];
              z.eat = 0;
              z.bite = 0.35;
              const py = plantSurfaceY(ctx.state.level, plant.col, plant.pad?.kind) + 0.6;
              ctx.fx.burst(plant.x, py, plant.z, 9, COL.white, 2.1, 0.08, 0.48, { grav: 4 });
              ctx.sfx('puff');
            }
          }
          if (z.type === 'piano') ctx.sfx('piano');
          ctx.sfx('chomp');
          ctx.fx.burst(target.x, plantSurfaceY(ctx.state.level, (target as Plant).col) + 0.55, target.z, 3, COL.leaf, 1.1, 0.06, 0.4, { grav: 5 });
        }
      }
    } else {
      z.eat = Math.max(0, z.eat - dt * 5);
      const speed = z.spd * (z.slow > 0 ? .55 : 1);
      if (z.formation) {
        z.x -= formationSpeed(z, speed) * dt;

      } else if (z.reverse) {
        z.x += speed * dt;
        if (z.x > LAWN.halfW + 1) ctx.startZombieDeath(z);
      } else z.x -= speed * dt;
      z.ph += dt * (1.6 + z.spd * 1.7) * (z.slow > 0 ? 0.6 : 1);
      if (z.x < -LAWN.halfW - 0.55) houseBreached(ctx);
    }
  }
}

