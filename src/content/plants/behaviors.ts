import type { PlantBehavior, Plant, SimContext, Zombie } from '../../core/types';
import { COL } from '../../core/palette';
import { TAU, clamp, easeOut } from '../../core/math';
import { rr } from '../../core/rng';
import { LAWN, cellCol } from '../../core/config';
import { isOpenSea } from '../levels';
import { zombieInCell } from '../../sim/targeting';
import { plantSurfaceY, roofHeightAt } from '../../core/roof';

const anyAhead = (ctx: SimContext, p: Plant, range = 1e9) => ctx.anyZombieAhead(p.row, p.x, range);

function muzzle(p: Plant) {
  return { x: p.x + (p.mouthX || 0.48), y: p.mouthY || 0.92 };
}

function shooterFx(ctx: SimContext, p: Plant, ice: boolean, spore: boolean) {
  const m = muzzle(p);
  const col = spore ? COL.spore : ice ? COL.ice : COL.pea;
  ctx.fx.part(m.x, m.y, p.z, 0.3, 0.2, rr(-0.2, 0.2), col[0], col[1], col[2], 0.055, 0.22, { glow: true, grav: 1 });
}

export function shooter(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.kind === 'sniper') {
        if (p.aim && p.aim > 0) {
          p.aim -= dt;
          if (p.aim > 0) return;
          p.aim = 0;
          p.recoil = 1;
          ctx.firePea(p, 0, false, false);
          ctx.sfx('sniper');
          shooterFx(ctx, p, false, false);
          return;
        }
        if (p.fire <= 0 && anyAhead(ctx, p, p.def.range)) {
          p.fire = p.def.rate! * rr(0.92, 1.08);
          p.aimDur = 0.35;
          p.aim = p.aimDur;
        }
        return;
      }
      if (p.burst > 0) {
        p.burstT -= dt;
        if (p.burstT <= 0) {
          ctx.firePea(p, 0, p.burstIce, p.burstSpore);
          p.burst--;
          p.burstT = p.def.burstGap || 0.12;
          p.recoil = Math.max(p.recoil, 0.55);
          ctx.sfx(p.burstSpore ? 'spore' : 'shoot');
          shooterFx(ctx, p, p.burstIce, p.burstSpore);
        }
      }
      if (p.burst <= 0 && p.fire <= 0 && anyAhead(ctx, p, p.def.range)) {
        p.fire = p.def.rate! * rr(0.92, 1.08);
        p.recoil = 1;
        const n = p.def.shots || 1;
        p.burstIce = !!p.def.ice;
        p.burstSpore = !!p.def.spore;
        ctx.firePea(p, 0, p.burstIce, p.burstSpore);
        ctx.sfx(p.burstSpore ? 'spore' : 'shoot');
        shooterFx(ctx, p, p.burstIce, p.burstSpore);
        p.burst = n - 1;
        p.burstT = p.def.burstGap || 0.12;
      }
    },
  };
}

/** Fires one pea into its own lane and the two beside it. */
export function threepeater(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire > 0) return;
      const rows = [p.row - 1, p.row, p.row + 1].filter(r => r >= 0 && r < LAWN.rows);
      if (!rows.some(r => ctx.anyZombieAhead(r, p.x, p.def.range))) return;
      p.fire = p.def.rate! * rr(0.94, 1.06);
      p.recoil = 1;
      for (const r of rows) {
        const q = ctx.firePea(p, 0, false, false, r);
        if (!q) continue;
        const side = r - p.row;
        ctx.fx.part(q.x, q.y, p.z + side * .7, 1.6, .12, side * 5,
          COL.pea[0], COL.pea[1], COL.pea[2], .075, .18, { glow: true, grav: 1 });
      }
      ctx.sfx('shoot');
    },
  };
}

/** Waits for a zombie to come close, then leaps and flattens it. */
export function squash(widthCells: number): PlantBehavior {
  return {
    update(ctx, p, dt) {
      if (p.rise > 0) {
        p.rise = Math.min(1, p.rise + dt * 3.2);
        if (p.rise >= 1) {
          const cx = p.x + (p.squashOffset ?? .55);
          for (const z of ctx.state.zombies) {
            if (z.burrowing || z.dead || z.dying || z.submerged || z.charmed || z.row !== p.row) continue;
            if (Math.abs(z.x - cx) > widthCells * LAWN.cell / 2) continue;
            ctx.hitZombie(z, p.def.dmg!, true);
            ctx.fx.burst(z.x, 0.3, z.z, 8, COL.earth, 2.2, 0.1, 0.6, { grav: 7 });
          }
          ctx.fx.burst(cx, 0.2, p.z, 22, COL.earthD, 3.4, 0.15, 0.8, { grav: 7 });
          ctx.fx.shake(0.3);
          ctx.sfx('punch');
          ctx.killPlant(p);
        }
        return;
      }
      if (p.biteT > 0) {
        p.biteT -= dt;
        if (p.biteT <= 0) p.rise = 0.001;
        return;
      }
      let best: Zombie | null = null, bd = 1e9;
      for (const z of ctx.state.zombies) {
        if (z.burrowing || z.dead || z.dying || z.submerged || z.charmed || z.row !== p.row) continue;
        const d = z.x - p.x;
        if (Math.abs(d) <= LAWN.cell * 1.5 && Math.abs(d) < bd) { bd = Math.abs(d); best = z; }
      }
      if (best) {
        p.biteT = 0.22;
        p.punchDir = best.x < p.x ? -1 : 1;
        p.squashOffset = p.punchDir * clamp(bd, .55, LAWN.cell);
        p.pulse = 1;
        ctx.sfx('select');
      }
    },
  };
}

export function producer(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      if (p.growT > 0) {
        p.growT -= dt;
        if (p.growT <= 0) {
          p.grown = true;
          p.pulse = 1;
          ctx.fx.burst(p.x, p.baseY + 0.2, p.z, 12, COL.sunHot, 1.8, 0.08, 0.7, { glow: true, grav: -0.6 });
          ctx.sfx('grow');
        }
      }
      p.prod -= dt;
      if (p.prod <= 0) {
        p.prod = p.def.rate! * rr(0.88, 1.12);
        p.pulse = 1;
        const val = (p.grown && p.def.val2) || p.def.val || 25;
        const sy = plantSurfaceY(ctx.state.level, p.col, p.pad?.kind);
        ctx.spawnSun(p.x + rr(-0.08, 0.08), sy + p.baseY + 0.3, p.z + rr(-0.08, 0.08), false, val);
        ctx.sfx('bloom');
      }
    },
  };
}

export function lobber(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire <= 0) {
        const t = ctx.firstTargetAhead(p.row, p.x);
        if (t) {
          p.fire = p.def.rate! * rr(0.93, 1.07);
          p.recoil = 1;
          ctx.fireLob(p, t);
          ctx.sfx('lob');
        }
      }
    },
  };
}

export function bonk(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire <= 0) {
        const t = ctx.bonkTarget(p, p.def.reach!);
        if (t) {
          p.fire = p.def.rate!;
          p.recoil = 1;
          p.punchDir = t.x < p.x ? -1 : 1;
          if (!('type' in t)) {
            ctx.hurtGrave(t, p.def.dmg!);
            ctx.fx.burst(t.x, 0.7, t.z, 5, COL.sand, 1.5, 0.06, 0.4, { grav: 6 });
          } else {
            ctx.hitZombie(t, p.def.dmg!, false);
            ctx.fx.burst(t.x, 0.95, t.z, 5, COL.leaf, 1.5, 0.07, 0.4, { grav: 5 });
          }
          ctx.sfx('punch');
        }
      }
    },
  };
}

export function fume(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire > 0 || !anyAhead(ctx, p, p.def.range)) return;
      p.fire = p.def.rate! * rr(0.92, 1.08);
      p.recoil = 1;
      for (const z of ctx.state.zombies) {
        if (z.burrowing || z.dead || z.dying || z.submerged || z.charmed || z.row !== p.row) continue;
        if (z.x > p.x - 0.15 && z.x < p.x + p.def.range!) {
          ctx.hitZombie(z, p.def.dmg!, true, { both: true });
          ctx.fx.burst(z.x, 0.9, z.z, 3, COL.fume, 1.1, 0.06, 0.4, { glow: true, grav: 1.5 });
        }
      }
      for (const gv of ctx.state.graves.slice()) {
        if (gv.row !== p.row) continue;
        if (gv.x > p.x - 0.15 && gv.x < p.x + p.def.range!) ctx.hurtGrave(gv, p.def.dmg!);
      }
      const my = p.mouthY || 0.6, fx0 = p.x + 0.18, fx1 = p.x + p.def.range!;
      for (let i = 0; i < 52; i++) {
        const u = i / 51, x = fx0 + (fx1 - fx0) * clamp(u + rr(-0.02, 0.02), 0, 1);
        const spread = 0.18 + 0.5 * u;
        ctx.fx.part(x, my + rr(-0.2, 0.2) * (1 + u), p.z + rr(-spread, spread),
          rr(0.35, 1.5), rr(-0.08, 0.1), rr(-0.14, 0.14),
          COL.fume[0] * rr(0.85, 1.15), COL.fume[1] * rr(0.85, 1.15), COL.fume[2] * rr(0.9, 1.1),
          rr(0.14, 0.26), rr(0.5, 0.85), { glow: true, grav: -0.1, drag: 0.85 });
      }
      for (let i = 0; i < 14; i++) {
        const u = i / 13, x = fx0 + (fx1 - fx0) * (u + rr(-0.02, 0.02));
        ctx.fx.part(x, my + rr(-0.16, 0.16), p.z + rr(-0.3, 0.3),
          rr(0.2, 0.9), rr(-0.05, 0.06), rr(-0.08, 0.08), COL.fume[0], COL.fume[1], COL.fume[2],
          rr(0.32, 0.5), rr(0.65, 1.0), { glow: true, grav: -0.06, drag: 0.7 });
      }
      for (let i = 0; i < 22; i++) {
        const u = i / 21, x = fx0 + (fx1 - fx0) * (u + rr(-0.03, 0.03));
        ctx.fx.part(x, my + rr(-0.32, 0.32), p.z + rr(-0.5, 0.5),
          rr(0.2, 1.0), rr(-0.04, 0.06), rr(-0.1, 0.1),
          COL.fume[0] * 0.8, COL.fume[1] * 0.8, COL.fume[2] * 0.8,
          rr(0.62, 1.0), rr(0.65, 1.05), { grav: -0.03, drag: 0.65 });
      }
      ctx.sfx('fume');
    },
  };
}

export function scare(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      const danger = ctx.zombieInRowNear(p, p.def.shy!);
      p.hidden = danger;
      if (!danger) {
        p.fire -= dt;
        if (p.fire <= 0 && anyAhead(ctx, p)) {
          p.fire = p.def.rate! * rr(0.92, 1.08);
          p.recoil = 1;
          ctx.firePea(p, 0, false, true);
          ctx.sfx('spore');
          const m = muzzle(p);
          ctx.fx.part(m.x, m.y, p.z, 0.3, 0.2, rr(-0.2, 0.2), COL.spore[0], COL.spore[1], COL.spore[2], 0.055, 0.22, { glow: true, grav: 1 });
        }
      }
    },
  };
}

export function lure(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire <= 0) {
        p.fire = 0.85;
        ctx.fx.part(p.x + rr(-0.18, 0.18), p.baseY + rr(-0.05, 0.15), p.z + rr(-0.14, 0.14),
          0, rr(0.18, 0.42), 0, COL.charm[0], COL.charm[1], COL.charm[2],
          rr(0.05, 0.09), rr(0.5, 0.85), { glow: true, grav: -0.7 });
      }
      for (const z of ctx.state.zombies) {
        if (z.burrowing || z.dead || z.dying || z.charmed || z.def.lane || z.lure || z.row === p.row) continue;
        if (Math.abs(z.row - p.row) !== 1) continue;
        if (Math.abs(z.x - p.x) > p.def.lure! || isOpenSea(ctx.state.level, p.row, cellCol(z.x))) continue;
        z.lure = p;
        ctx.fx.burst(z.x, 0.35, z.z, 4, COL.charm, 1.2, 0.06, 0.4, { glow: true, grav: -1 });
      }
    },
  };
}

export function icebomb(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fuse -= dt;
      if (p.fuse > 0) return;
      for (const z of ctx.state.zombies) {
        // Ice-shroom's cold reaches submerged divers as well (without surfacing them).
        if (z.burrowing || z.dead || z.dying || z.charmed) continue;
        // Each zombie freezes solid for a random 5-10s; the rest of its 10s
        // chill is a slow instead of a full freeze.
        const roll = ctx.rng.range(5, 10);
        const dur = Math.max(z.freeze || 0, roll);
        z.freeze = dur;
        z.slow = 0;
        z.thawSlow = Math.max(z.thawSlow || 0, Math.max(0, p.def.freeze! - dur));
        ctx.extinguishTorch(z);
        ctx.fx.burst(z.x, roofHeightAt(ctx.state.level, z.x) + 1.05, z.z, 6, COL.ice, 1.9, 0.08, 0.55, { glow: true, grav: 1 });
      }
      const iy = plantSurfaceY(ctx.state.level, p.col, p.pad?.kind);
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * TAU, sp = rr(1.8, 4.4);
        ctx.fx.part(p.x, iy + 0.55, p.z, Math.cos(a) * sp, rr(0.2, 1.4), Math.sin(a) * sp,
          COL.ice[0], COL.ice[1], COL.ice[2], rr(0.08, 0.16), rr(0.55, 1.0), { glow: true, grav: 1.2 });
      }
      ctx.fx.burst(p.x, iy + 0.65, p.z, 38, COL.ice, 4.2, 0.13, 0.9, { glow: true, grav: 1 });
      ctx.fx.shake(0.35);
      ctx.sfx('icebomb');
      ctx.killPlant(p);
    },
  };
}

export function bomb(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fuse -= dt;
      if (p.fuse > 0) return;
      ctx.blastAt(p.x, p.z, p.def.radius!, p.def.dmg!, COL.cherry, COL.sunHot);
      if (p.def.crater) {
        ctx.makeCrater(p.row, p.col, p.def.crater, p.def.craterSize);
        ctx.fx.burst(p.x, roofHeightAt(ctx.state.level, p.x) + 0.3, p.z, 34, COL.earthD, 4.6, 0.16, 1.1, { grav: 6 });
        ctx.fx.shake(1.15);
      }
      ctx.killPlant(p);
    },
  };
}

export function mine(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      if (!p.armed) {
        p.arm -= dt;
        if (p.arm <= 0) {
          p.armed = true;
          p.rise = 0;
          p.pulse = 1;
          ctx.sfx('arm');
          ctx.fx.burst(p.x, 0.18, p.z, 9, COL.earth, 1.8, 0.09, 0.55, { grav: 6 });
        }
      } else if (p.rise < 1) {
        p.rise = Math.min(1, p.rise + dt * 4);
      }
      if (!p.armed) return;
      for (const z of ctx.state.zombies) {
        if (z.burrowing || z.dead || z.dying || z.submerged || z.charmed || z.row !== p.row) continue;
        if (z.x > p.x - 0.88 && z.x < p.x + 1.49) {
          ctx.blastAt(p.x, p.z, p.def.radius!, p.def.dmg!, COL.cherry, COL.sunHot);
          ctx.killPlant(p);
          return;
        }
      }
    },
  };
}

export function freeze(): PlantBehavior {
  return {
    update(ctx, p) {
      const width = (LAWN.cell / 2 + 0.25) * 1.75;
      if (!zombieInCell(ctx.state, p.row, p.x, width)) return;
      ctx.freezeCell(p.x, p.row, p.def.freeze!);
      ctx.fx.burst(p.x, 0.5, p.z, 20, COL.ice, 2.7, 0.12, 0.9, { glow: true, grav: 2 });
      ctx.fx.shake(0.24);
      ctx.sfx('freeze');
      ctx.killPlant(p);
    },
  };
}

export function chomp(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      if (p.chew > 0) {
        p.chew = Math.max(0, p.chew - dt);
        if (p.chew <= 0) p.prey = null;
        return;
      }
      if (p.biteT > 0) {
        p.biteT -= dt;
        if (p.biteT <= 0) {
          const zb = p.prey;
          if (zb && !zb.dead && !zb.dying) {
            zb.hp = 0;
            zb.armor = 0;
            ctx.startZombieDeath(zb);
            ctx.fx.burst(zb.x, 1.0, zb.z, 12, COL.leaf, 2.2, 0.1, 0.6, { grav: 7 });
            ctx.fx.burst(zb.x, 1.1, zb.z, 6, COL.cherry, 1.6, 0.08, 0.5, { grav: 5 });
          }
          p.prey = null;
          p.chew = p.def.chew!;
          ctx.sfx('chompBig');
          ctx.fx.shake(0.16);
        }
        return;
      }
      for (const z of ctx.state.zombies) {
        if (z.burrowing || z.dead || z.dying || z.submerged || z.charmed || z.row !== p.row) continue;
        const d = z.x - p.x;
        if (d > 0.1 && d < p.def.reach!) {
          p.prey = z;
          p.biteT = 0.3;
          break;
        }
      }
    },
  };
}

export function hypno(): PlantBehavior {
  return {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire > 0) return;
      p.fire = 0.55;
      const a = rr(0, TAU), rad = rr(0.14, 0.3);
      ctx.fx.part(p.x + Math.cos(a) * rad, p.baseY + rr(-0.08, 0.12), p.z + Math.sin(a) * rad,
        0, rr(0.18, 0.44), 0, COL.charm[0], COL.charm[1], COL.charm[2],
        rr(0.05, 0.09), rr(0.5, 0.8), { glow: true, grav: -0.7 });
    },
  };
}

export function gravebuster(): PlantBehavior {
  return {
    update(ctx, p) {
      const gv = (p.grave && !p.grave.dead) ? p.grave : (p.grave = ctx.graveAt(p.row, p.col));
      if (!gv) {
        if (p.t > 0.3) ctx.killPlant(p);
        return;
      }
      if (p.t > p.def.time!) {
        ctx.killGrave(gv);
        ctx.fx.burst(p.x, 0.5, p.z, 16, COL.stoneL, 2.6, 0.11, 0.8, { grav: 7 });
        ctx.sfx('dig');
        ctx.killPlant(p);
      }
    },
  };
}

export function wall(): PlantBehavior {
  return { update() { /* the wall only wobbles in the view */ } };
}

export function custom(update: PlantBehavior['update']): PlantBehavior {
  return { update };
}

export { easeOut };
