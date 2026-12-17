import { hitBarrel } from "../content/zombies/harbor";
import {
  blockGentlemanLob,
  gentlemanUmbrellaAt,
} from "../content/zombies/roof";
import { triggerUmbrella, umbrellaProtects } from "../content/plants/roof";
import type { RollingBarrel, Basketball } from "../core/types";
import type { SimContext, Plant, Zombie, Grave, Pea, Lob } from "../core/types";
import { LAWN, PEA_CAP, cellCol, cellZ } from "../core/config";
import { roofHeightAt, isRoofSlopeCol, ROOF_LEVEL } from "../core/roof";
import { swapRemove } from "../core/math";
import { COL } from "../core/palette";
import { nextId } from "./state";
import { hitZombie } from "./combat";

export function fireStar(ctx: SimContext, p: Plant, angle: number): Pea | null {
  if (ctx.state.peas.length >= PEA_CAP) return null;
  const speed = 15,
    c = Math.cos(angle),
    sn = Math.sin(angle);
  const q: Pea = {
    id: nextId(),
    x: p.x + c * 0.42,
    y: roofHeightAt(ctx.state.level, p.x) + 0.58,
    z: p.z + sn * 0.42,
    row: p.row,
    trail: 0,
    spd: speed,
    dmg: p.def.dmg || 20,
    ice: false,
    spore: false,
    fire: false,
    star: { vx: c * speed, vz: sn * speed, spin: 0 },
  };
  if (ctx.state.level === ROOF_LEVEL && isRoofSlopeCol(p.col))
    q.roofBlocked = true;
  ctx.state.peas.push(q);
  return q;
}

export function firePea(
  ctx: SimContext,
  p: Plant,
  back = 0,
  ice = false,
  spore = false,
  row = p.row,
): Pea | null {
  if (ctx.state.peas.length >= PEA_CAP) return null;
  const q: Pea = {
    id: nextId(),
    x: p.x + (p.mouthX || 0.48) - back,
    y: roofHeightAt(ctx.state.level, p.x) + (p.mouthY || 0.92),
    z: cellZ(row),
    row,
    trail: 0,
    spd: spore ? 15 : 18,
    dmg: p.def.dmg || 20,
    ice: !!ice,
    spore: !!spore,
    fire: false,
  };
  if (ctx.state.level === ROOF_LEVEL && isRoofSlopeCol(p.col))
    q.roofBlocked = true;
  if (p.kind === "sniper" || p.kind === "boomerang" || p.kind === "cactus") {
    if (p.kind === "boomerang") p.spinStart = p.t;
    q.x = p.x + 0.2;
    q.spd =
      p.kind === "sniper" ? 72
      : p.kind === "cactus" ? 38
      : 30;
    q.pierce = {
      kind: p.kind === "cactus" ? "spike" : (p.kind as "boomerang" | "sniper"),
      origin: p.x,
      hits: new Set(),
      targets: new Set(),
      spin: 0,
    };
  }
  ctx.state.peas.push(q);
  return q;
}

// Visit crossed cell centers in travel order, even when a step spans several tiles.
function heatPea(ctx: SimContext, q: Pea, from: number, to: number): void {
  if (q.coconut || q.fire || q.spore) return;
  const lane = ctx.state.grid[q.row];
  const dir = q.reverse ? -1 : 1;
  const end = cellCol(to);
  for (let col = cellCol(from); dir * (col - end) <= 0; col += dir) {
    const cell = lane[col];
    const p = cell?.rider || cell;
    if (
      !p ||
      p.dead ||
      p.kind !== "torchwood" ||
      dir * (p.x - from) <= 0 ||
      dir * (p.x - to) > 0
    )
      continue;
    p.pulse = 1;
    if (q.ice) q.ice = false;
    else {
      q.fire = true;
      q.dmg *= 2;
      break;
    }
  }
}

// Sweep the segment in travel order so a fast shot cannot skip a packed group.
function advancePiercing(ctx: SimContext, q: Pea, from: number, dt: number) {
  const shot = q.pierce!,
    sniper = shot.kind === "sniper",
    spike = shot.kind === "spike";
  const dir = q.reverse ? -1 : 1,
    end = LAWN.halfW + 5;
  shot.spin += dt * 21;
  q.x = q.reverse ? Math.max(q.x, shot.origin) : Math.min(q.x, end);
  const crosses = (x: number) =>
    dir * (x - from) >= -0.35 && dir * (x - q.x) <= 0.35;
  const targets: (Zombie | Grave | RollingBarrel)[] = [];
  for (const z of ctx.state.zombies) {
    if (
      z.row === q.row &&
      !z.dead &&
      !z.dying &&
      !z.charmed &&
      !z.burrowing &&
      !z.submerged &&
      crosses(z.x)
    )
      targets.push(z);
  }
  for (const g of ctx.state.graves)
    if (!g.dead && g.row === q.row && crosses(g.x)) targets.push(g);
  for (const b of ctx.state.barrels)
    if (b.row === q.row && crosses(b.x)) targets.push(b);
  targets.sort((a, b) => dir * (a.x - b.x));
  for (const target of targets) {
    if ("owner" in target) {
      hitBarrel(ctx, target, q.dmg);
      return true;
    }
    if (!("type" in target)) {
      ctx.hurtGrave(target, q.dmg);
      if (sniper) return true;
      continue;
    }
    if (shot.hits.has(target.id)) continue;
    if (!sniper && shot.targets.size >= 6 && !shot.targets.has(target.id))
      continue;
    const dmg = sniper ? q.dmg * Math.pow(0.7, shot.hits.size) : q.dmg;
    shot.hits.add(target.id);
    shot.targets.add(target.id);
    if (spike && target.type === "balloon" && target.armor > 0)
      ctx.breakArmor(target);
    hitZombie(ctx, target, dmg, true, { impulse: dir * (sniper ? 5 : 2) });
    ctx.fx.burst(
      target.x,
      q.y,
      q.z,
      4,
      sniper ? COL.pea : COL.sunHot,
      1.6,
      0.07,
      0.23,
      { grav: 3 },
    );
    if (sniper && shot.hits.size === 9) return true;
    if (spike && shot.hits.size >= 6) return true;
    if (!sniper && !spike && !q.reverse && shot.hits.size === 6) {
      q.x = target.x + 0.5;
      break;
    }
  }
  if (sniper) return q.x >= end;
  if (spike) return q.x >= end;
  if (q.reverse) return q.x <= shot.origin;
  if (q.x >= end || shot.hits.size === 6) {
    q.reverse = true;
    shot.hits.clear();
  }
  return false;
}

export function updatePeas(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  for (let i = state.peas.length - 1; i >= 0; i--) {
    const q = state.peas[i],
      x0 = q.x;
    if (q.roofBlocked) {
      // The rising roof stops every flat shot fired from the stepped tiers.
      ctx.fx.burst(q.x + 0.25, q.y, q.z, 5, COL.roofL, 1.2, 0.05, 0.28, {
        grav: 3,
      });
      ctx.fx.burst(
        q.x + 0.25,
        q.y + 0.05,
        q.z,
        2,
        COL.stoneL,
        0.9,
        0.045,
        0.25,
        { grav: 3 },
      );
      swapRemove(state.peas, i);
      continue;
    }
    if (q.star) {
      const sx = q.x,
        sz = q.z,
        segX = q.star.vx * dt,
        segZ = q.star.vz * dt;
      q.x += segX;
      q.z += segZ;
      q.star.spin += dt * 13;
      q.trail -= dt;
      if (q.trail <= 0) {
        q.trail = 0.05;
        ctx.fx.part(
          q.x,
          q.y,
          q.z,
          0,
          0.05,
          0,
          COL.sun[0],
          COL.sun[1],
          COL.sun[2],
          0.065,
          0.2,
          { glow: true, grav: 0 },
        );
      }
      if (
        q.x < -LAWN.halfW - 2 ||
        q.x > LAWN.halfW + 2 ||
        q.z < -LAWN.halfD - 2 ||
        q.z > LAWN.halfD + 2
      ) {
        swapRemove(state.peas, i);
        continue;
      }
      const segL2 = segX * segX + segZ * segZ || 1;
      const sweep = (tx: number, tz: number): number => {
        const u = Math.max(
          0,
          Math.min(1, ((tx - sx) * segX + (tz - sz) * segZ) / segL2),
        );
        const px = sx + segX * u,
          pz = sz + segZ * u;
        const d2 = (tx - px) * (tx - px) + (tz - pz) * (tz - pz);
        return d2 <= 0.56 * 0.56 ? u : 2;
      };
      let best = 2,
        hz: Zombie | null = null,
        hg: Grave | null = null,
        hb: RollingBarrel | null = null;
      for (const z of state.zombies) {
        if (z.burrowing || z.dead || z.dying || z.charmed || z.submerged)
          continue;
        const u = sweep(z.x, z.z);
        if (u < best) {
          best = u;
          hz = z;
          hg = null;
          hb = null;
        }
      }
      for (const gv of state.graves) {
        if (gv.dead) continue;
        const u = sweep(gv.x, gv.z);
        if (u < best) {
          best = u;
          hg = gv;
          hz = null;
          hb = null;
        }
      }
      for (const b of state.barrels) {
        const u = sweep(b.x, b.z);
        if (u < best) {
          best = u;
          hb = b;
          hz = null;
          hg = null;
        }
      }
      if (hb) {
        hitBarrel(ctx, hb, q.dmg);
        ctx.fx.burst(q.x, q.y, q.z, 5, COL.sun, 1.5, 0.055, 0.32, { grav: 5 });
        ctx.sfx("clank");
        swapRemove(state.peas, i);
      } else if (hg) {
        ctx.hurtGrave(hg, q.dmg);
        ctx.fx.burst(q.x, q.y, q.z, 5, COL.stoneL, 1.5, 0.055, 0.35, {
          grav: 5,
        });
        ctx.sfx("clank");
        swapRemove(state.peas, i);
      } else if (hz) {
        hitZombie(ctx, hz, q.dmg, false, { impulse: q.star.vx * 0.18 });
        ctx.fx.burst(q.x, q.y, q.z, 6, COL.sunHot, 1.6, 0.065, 0.35, {
          grav: 5,
          glow: true,
        });
        ctx.sfx("hit");
        swapRemove(state.peas, i);
      }
      continue;
    }
    const dir = q.reverse ? -1 : 1;
    q.x += dir * q.spd * dt;
    if (q.pierce) {
      if (advancePiercing(ctx, q, x0, dt)) swapRemove(state.peas, i);
      continue;
    }
    heatPea(ctx, q, x0, q.x);
    q.trail -= dt;
    if (q.trail <= 0) {
      q.trail = 0.045;
      const c =
        q.fire ? COL.ember
        : q.spore ? COL.spore
        : q.ice ? COL.ice
        : COL.pea;
      ctx.fx.part(
        q.x - dir * 0.12,
        q.y,
        q.z,
        0,
        0.06,
        0,
        c[0],
        c[1],
        c[2],
        q.fire ? 0.105 : 0.05,
        0.18,
        { glow: true, grav: 0 },
      );
    }
    let hit: Zombie | Grave | null = null;
    let bx = dir * 1e9;
    const nearer = (x: number, margin = 0.38) =>
      dir * (x - x0) > -margin && dir * (x - q.x) < 0.62 && dir * (x - bx) < 0;
    let hitIsGrave = false;
    for (const z of state.zombies) {
      if (
        z.burrowing ||
        z.dead ||
        z.dying ||
        z.charmed ||
        z.submerged ||
        z.row !== q.row
      )
        continue;
      if (nearer(z.x)) {
        bx = z.x;
        hit = z;
        hitIsGrave = false;
      }
    }
    for (const gv of state.graves) {
      if (gv.dead || gv.row !== q.row) continue;
      if (nearer(gv.x)) {
        bx = gv.x;
        hit = gv;
        hitIsGrave = true;
      }
    }
    let shield: RollingBarrel | undefined;
    for (const b of state.barrels) {
      if (b.row === q.row && nearer(b.x, 0.58)) {
        bx = b.x;
        shield = b;
      }
    }
    if (shield) {
      hitBarrel(ctx, shield, q.dmg);
      ctx.sfx("clank");
      if (q.coconut) {
        for (const z of state.zombies) {
          if (
            !z.burrowing &&
            !z.charmed &&
            !z.submerged &&
            !z.flight &&
            Math.abs(z.row - shield.row) <= 1 &&
            Math.abs(cellCol(z.x) - cellCol(bx)) <= 1
          )
            hitZombie(ctx, z, q.splashDmg!, true);
        }
        ctx.fx.shake(0.2);
        ctx.sfx("boom");
      }
      swapRemove(state.peas, i);
      continue;
    }
    if (hit) {
      if (hitIsGrave) {
        ctx.hurtGrave(hit as Grave, q.dmg);
        ctx.fx.burst(q.x, q.y, q.z, 5, COL.stoneL, 1.5, 0.055, 0.35, {
          grav: 5,
        });
        ctx.sfx("clank");
      } else {
        const z = hit as Zombie;
        if (q.coconut) {
          const center = cellCol(z.x);
          for (const other of state.zombies) {
            if (
              other.burrowing ||
              other.dead ||
              other.dying ||
              other.charmed ||
              other.submerged ||
              Math.abs(other.row - z.row) > 1 ||
              Math.abs(cellCol(other.x) - center) > 1
            )
              continue;
            hitZombie(ctx, other, other === z ? q.dmg : q.splashDmg!, true, {
              impulse: other === z ? 6 : Math.sign(other.x - z.x) * 3,
            });
          }
          ctx.fx.burst(z.x, 0.82, z.z, 34, COL.earth, 5, 0.23, 0.67, {
            grav: 6,
          });
          ctx.fx.burst(z.x, 0.82, z.z, 24, COL.sunHot, 5, 0.14, 0.5, {
            grav: 5,
            glow: true,
          });
          ctx.fx.shake(0.2);
          ctx.sfx("boom");
          swapRemove(state.peas, i);
          continue;
        }
        hitZombie(ctx, z, q.dmg, false, { impulse: dir * q.spd * 0.18 });
        if (q.fire) {
          z.slow = z.freeze = z.thawSlow = 0;
          for (const other of state.zombies) {
            if (
              other === z ||
              other.burrowing ||
              other.dead ||
              other.dying ||
              other.charmed ||
              other.submerged ||
              other.row !== q.row
            )
              continue;
            if (Math.abs(other.x - z.x) <= LAWN.cell * 0.5)
              hitZombie(ctx, other, q.dmg * 0.5);
          }
          ctx.fx.burst(q.x, q.y, q.z, 10, COL.ember, 2.1, 0.09, 0.4, {
            glow: true,
            grav: 2,
          });
        } else if (q.ice) {
          z.slow = Math.max(z.slow || 0, 5);
          ctx.extinguishTorch(z);
          ctx.fx.burst(q.x, q.y, q.z, 6, COL.ice, 1.6, 0.06, 0.4, {
            glow: true,
            grav: 4,
          });
          ctx.sfx("chill");
        } else {
          ctx.fx.burst(q.x, q.y, q.z, 5, COL.pea, 1.5, 0.055, 0.35, {
            grav: 5,
          });
        }
        ctx.sfx("hit");
      }
      swapRemove(state.peas, i);
      continue;
    }
    if (dir * q.x > LAWN.halfW + 6) swapRemove(state.peas, i);
  }
}

export function clearPeas(ctx: SimContext): void {
  ctx.state.peas.length = 0;
}

export function fireLob(
  ctx: SimContext,
  p: Plant,
  target: Zombie | Grave,
  butterOverride?: boolean,
): Lob | null {
  const def = p.def;
  const butter =
    butterOverride === undefined ?
      !!(def.butter && ctx.rng() < def.butter)
    : !!butterOverride;
  const proj = butter ? "butter" : def.proj || "kernel";
  const tx = target.x + 0.1;
  const tz = target.z === undefined ? p.z : target.z;
  const roof0 = roofHeightAt(ctx.state.level, p.x);
  const roof1 = roofHeightAt(ctx.state.level, tx);
  const b: Lob = {
    id: nextId(),
    row: p.row,
    x0: p.x + 0.22,
    y0: roof0 + Math.max(1.05, (p.baseY || 0) + 0.75),
    z0: p.z,
    x1: tx,
    y1: roof1 + 0.82,
    z1: tz,
    t: 0,
    dur: ctx.rng.range(0.64, 0.8),
    spin: ctx.rng.range(7, 12),
    dmg: butter ? def.butterDmg || def.dmg || 0 : def.dmg || 0,
    proj,
    butter,
    splash: def.splash || 0,
    splashDmg: def.splashDmg || 0,
    frost: p.kind === "frostmelon",
    stun: def.freeze || def.stun || 0,
  };
  ctx.state.lobs.push(b);
  return b;
}

export function lobImpact(ctx: SimContext, b: Lob): void {
  const splash = b.splash || 0;
  const victims: { z: Zombie; direct: boolean; guard: Zombie | null }[] = [];
  for (const z of ctx.state.zombies) {
    if (z.burrowing || z.dead || z.dying || z.charmed) continue;
    const direct = z.row === b.row && Math.abs(z.x - b.x1) < 1.1;
    const d = Math.hypot(z.x - b.x1, z.z - b.z1);
    if (!direct && !(splash && d <= splash)) continue;
    victims.push({ z, direct, guard: gentlemanUmbrellaAt(ctx.state, z) });
  }
  const spent = new Set<number>();
  for (const { z, direct, guard } of victims) {
    if (guard) {
      // One thrown projectile is swatted once even if its splash crosses several protected zombies.
      if (!spent.has(guard.id)) {
        spent.add(guard.id);
        blockGentlemanLob(ctx, guard);
      }
      continue;
    }
    hitZombie(
      ctx,
      z,
      b.butter && direct && z.type === "gull" ? z.hp
      : direct ? b.dmg
      : b.splashDmg,
      false,
      { bypassDoor: true },
    );
    if (b.butter && direct && !z.dying) {
      z.stun = Math.max(z.stun || 0, b.stun);
      z.butterT = Math.max(z.butterT || 0, b.stun);
    }
    if (b.frost && !z.dying) {
      z.freeze = Math.max(z.freeze || 0, b.stun);
      z.slow = Math.max(z.slow || 0, 4);
      ctx.extinguishTorch(z);
    }
    if (!direct)
      ctx.fx.burst(
        z.x,
        0.9,
        z.z,
        4,
        b.frost ? COL.ice : COL.melon,
        1.4,
        0.06,
        0.4,
        { grav: 6 },
      );
  }
  for (const gv of ctx.state.graves) {
    if (gv.dead) continue;
    const direct = gv.row === b.row && Math.abs(gv.x - b.x1) < 1.1;
    const d = Math.hypot(gv.x - b.x1, gv.z - b.z1);
    if (direct) ctx.hurtGrave(gv, b.dmg);
    else if (splash && d <= splash) ctx.hurtGrave(gv, b.splashDmg);
  }
  const col =
    b.frost ? COL.ice
    : b.butter ? COL.butter
    : b.proj === "melon" ? COL.melon
    : b.proj === "cabbage" ? COL.cabbage
    : COL.kernel;
  const ly = roofHeightAt(ctx.state.level, b.x1);
  ctx.fx.burst(
    b.x1,
    ly + 0.55,
    b.z1,
    b.splash ? 18 : 9,
    col,
    b.splash ? 3.0 : 1.8,
    0.08,
    0.55,
    { grav: 6 },
  );
  if (b.splash)
    ctx.fx.burst(b.x1, ly + 0.35, b.z1, 8, COL.earthD, 2.0, 0.09, 0.5, {
      grav: 6,
    });
  ctx.fx.shake(b.splash ? 0.14 : 0.04);
  ctx.sfx(
    b.frost ? "chill"
    : b.butter ? "butter"
    : "splat",
  );
}

export function updateLobs(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  for (let i = state.lobs.length - 1; i >= 0; i--) {
    const b = state.lobs[i];
    b.t = Math.min(1, b.t + dt / b.dur);
    if (b.t < 1) continue;
    swapRemove(state.lobs, i);
    if (state.state === "play") lobImpact(ctx, b);
  }
}

export function clearLobs(ctx: SimContext): void {
  ctx.state.lobs.length = 0;
}

export function throwBasketball(
  ctx: SimContext,
  z: Zombie,
  target: Plant,
): Basketball | null {
  const state = ctx.state;
  if (state.balls.length >= 32) return null;
  const y0 = roofHeightAt(state.level, z.x) + 1.05;
  const y1 = roofHeightAt(state.level, target.x) + 0.42;
  const b: Basketball = {
    id: nextId(),
    row: z.row,
    x0: z.x - 0.12,
    y0,
    z0: z.z,
    x1: target.x,
    y1,
    z1: target.z,
    t: 0,
    dur: 0.78,
    spin: ctx.rng.range(5, 9),
    dmg: 40,
    targetId: target.id,
  };
  state.balls.push(b);
  return b;
}

export function updateBalls(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  for (let i = state.balls.length - 1; i >= 0; i--) {
    const b = state.balls[i];
    b.t = Math.min(1, b.t + dt / b.dur);
    if (b.t < 1) continue;
    swapRemove(state.balls, i);
    if (state.state !== "play") continue;
    const target = state.plants.find((p) => p.id === b.targetId && !p.dead);
    if (target) {
      if (umbrellaProtects(state, target.row, target.col)) {
        triggerUmbrella(state, target.row, target.col);
        ctx.fx.burst(
          target.x,
          b.y1 + 0.25,
          target.z,
          14,
          COL.white,
          3.2,
          0.09,
          0.55,
          { glow: true, grav: 1 },
        );
        ctx.fx.burst(
          target.x,
          b.y1 + 0.15,
          target.z,
          9,
          COL.sunHot,
          2.6,
          0.08,
          0.48,
          { grav: 2 },
        );
        b.deflected = true;
        ctx.sfx("clank");
        continue;
      }
      ctx.hurtPlant(target, b.dmg);
      ctx.fx.burst(target.x, b.y1, target.z, 10, COL.ember, 2.4, 0.09, 0.5, {
        grav: 5,
      });
      ctx.fx.burst(
        target.x,
        b.y1 + 0.05,
        target.z,
        6,
        COL.earth,
        1.8,
        0.08,
        0.45,
        { grav: 4 },
      );
      ctx.sfx("hit");
    } else {
      ctx.fx.burst(b.x1, b.y1, b.z1, 6, COL.ember, 1.8, 0.08, 0.4, { grav: 5 });
    }
  }
}

export function clearBalls(ctx: SimContext): void {
  ctx.state.balls.length = 0;
}
