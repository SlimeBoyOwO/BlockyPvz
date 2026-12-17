import { advanceJump } from "../../sim/plant-defense";
import { explosionParticles } from "../../sim/combat";
import type { Plant, SimContext, Zombie, ZombieDef } from "../../core/types";
import { LAWN, cellX, cellZ, cellCol } from "../../core/config";
import { COL } from "../../core/palette";
import { easeInOut, lerp, PI } from "../../core/math";

/** Floats over the lane at double speed until its balloon is popped. */
export const balloon: ZombieDef = {
  id: "balloon",
  hp: 180,
  armor: 500,
  spd: 2,
  render: {
    body: "walker",
    attachments: [{ key: "balloon", slot: "balloon" }],
  },
  behavior: {
    onArmorBreak(ctx, z) {
      z.spd *= 0.5;
      z.y = 0;
      ctx.fx.burst(z.x, 1.4, z.z, 16, COL.white, 2.4, 0.08, 0.6, { grav: 2 });
      ctx.sfx("psst");
    },
    updateBefore(_, z) {
      z.y = z.armor > 0 ? 0.92 + 0.06 * Math.sin(z.t * 4.2) : 0;
    },
  },
};

/** Carries a jack-in-the-box and blows up before it can reach the house. */
export const clown: ZombieDef = {
  id: "clown",
  hp: 300,
  spd: 0.9,
  render: {
    body: "walker",
    attachments: [
      { key: "clownbox", slot: "hand" },
      { key: "clownhat", slot: "headLocal" },
    ],
  },
  behavior: {
    init(ctx, z) {
      z.boomT = ctx.rng.range(10, 35);
    },
    updateBefore(ctx, z, dt) {
      z.boomT = (z.boomT ?? 1) - dt;
      const end = z.x <= -LAWN.halfW + LAWN.cell * 1.5;
      if (z.boomT > 0 && !end) return;
      const col = cellCol(z.x);
      for (const p of ctx.state.plants) {
        if (p.dead) continue;
        if (Math.abs(p.row - z.row) > 1 || Math.abs(p.col - col) > 1) continue;
        ctx.hurtPlant(p, 2000, z);
      }
      explosionParticles(ctx, z.x, 0.75, z.z, COL.ember, COL.sunHot, 1.15);
      ctx.fx.shake(1);
      ctx.sfx("boom");
      ctx.startZombieDeath(z);
      return true;
    },
  },
};

const POGO_HOP = 0.42;

function pogoTarget(ctx: SimContext, z: Zombie): Plant | null {
  let target: Plant | null = null;
  for (const p of ctx.state.plants) {
    if (p.dead || p.rider || p.row !== z.row) continue;
    const d = z.x - p.x;
    if (d > 0.3 && d < 1.4 && (!target || p.x > target.x)) target = p;
  }
  return target;
}

/** Hops one bounce at a time on its pogo stick, pauses for two hops before vaulting. */
export const pogo: ZombieDef = {
  id: "pogo",
  hp: 400,
  spd: 1.275,
  lane: "land",
  render: { body: "walker", attachments: [{ key: "pogo", slot: "pogo" }] },
  behavior: {
    updateBefore(ctx, z, dt) {
      if (z.pogoLost) {
        if (z.y || z.vaultT || z.pogoPrep !== undefined) {
          z.y = 0;
          z.vaultT = 0;
          z.pogoPrep = undefined;
          z.pogoHop = 0;
        }
        return;
      }
      if (z.pogoPrep !== undefined) {
        // Stop in place and make two full hops before taking off over the plant.
        z.pogoPrep += dt;
        const total = POGO_HOP * 2;
        const hop = Math.min(1, (z.pogoPrep % POGO_HOP) / POGO_HOP);
        z.y = Math.sin(hop * PI) * 0.62;
        z.ph += dt * 5;
        if (z.pogoPrep >= total) {
          z.pogoPrep = undefined;
          z.y = 0;
          const target = pogoTarget(ctx, z);
          if (target && target.kind !== "tallnut") {
            z.vaultT = 1;
            z.vaultFrom = z.x;
            z.vaultTo = target.x - 1.1;
            z.eat = 0;
            ctx.sfx("vault");
          }
        }
        return true;
      }
      if (z.vaultT > 0) {
        z.vaultT = Math.max(0, z.vaultT - dt / 0.7);
        const u = 1 - z.vaultT;
        if (advanceJump(ctx, z, lerp(z.vaultFrom, z.vaultTo, easeInOut(u)))) {
          z.vaultT = 0;
          z.y = 0;
          return true;
        }
        z.y = Math.sin(u * PI) * 1.8;
        z.ph += dt * 5;
        if (z.vaultT <= 0) {
          z.y = 0;
          ctx.fx.burst(z.x, 0.2, z.z, 6, COL.earth, 1.6, 0.08, 0.45, {
            grav: 6,
          });
        }
        return true;
      }
      if (z.eat > 0.05) {
        if (z.y) z.y = 0;
        return;
      }
      // Bouncing gait while crossing the lawn one hop at a time.
      z.pogoHop = (z.pogoHop ?? 0) + dt / 0.55;
      z.y = Math.abs(Math.sin(z.pogoHop * Math.PI)) * 0.3;
      const target = pogoTarget(ctx, z);
      if (!target || target.kind === "tallnut") return;
      z.y = 0;
      z.pogoHop = 0;
      z.pogoPrep = 0;
      z.eat = 0;
      return true;
    },
  },
};

/** A knight in a heavy helm. The joust throws this body when it crashes. */
export const knight: ZombieDef = {
  id: "knight",
  hp: 250,
  armor: 2000,
  spd: 0.75,
  lane: "land",
  render: {
    body: "walker",
    attachments: [{ key: "knighthelm", slot: "headLocal" }],
  },
  behavior: {
    updateBefore(ctx, z, dt) {
      const f = z.flight;
      if (!f) return;
      const t = Math.min(1, (f.elapsed += dt) / f.duration);
      if (advanceJump(ctx, z, f.from + (f.x - f.from) * t)) {
        z.flight = undefined;
        z.y = 0;
        return true;
      }
      z.z = f.z + (cellZ(z.row) - f.z) * t;
      z.y = (1 - t) * (f.height ?? 1) + 9.5 * t * (1 - t) * f.duration;
      if (t === 1) {
        z.flight = undefined;
        z.y = 0;
      }
      return true;
    },
  },
};

/** A lance-riding knight: the horse and rider split into two independent zombies on impact. */
export const joust: ZombieDef = {
  id: "joust",
  hp: 900,
  armor: 500,
  spd: 2.05,
  lane: "land",
  render: {
    body: "walker",
    attachments: [
      { key: "warhorse", slot: "mount" },
      { key: "knighthelm", slot: "headLocal" },
    ],
  },
  behavior: {
    init(_, z) {
      z.carryingImp = true;
    },
    updateBefore(ctx, z) {
      if (!z.carryingImp) return;
      for (const p of ctx.state.plants) {
        if (p.dead || p.row !== z.row) continue;
        const d = z.x - p.x;
        if (d < -0.08 || d > 1.2) continue;
        ctx.hurtPlant(p, 2000, z);
        const landing = Math.max(cellX(0), z.x - 2 * LAWN.cell);
        const rider = ctx.spawnZombie(z.row, { type: "knight", x: z.x });
        if (rider) {
          rider.x = z.x;
          rider.y = 1.1;
          rider.flight = {
            x: landing,
            from: z.x,
            z: z.z,
            height: 1.1,
            elapsed: 0,
            duration: 0.8,
          };
        }
        // Like the bull, the mount keeps walking after throwing its rider.
        z.carryingImp = false;
        z.armor = 0;
        z.armorMax = 0;
        z.spd *= 0.55;
        ctx.fx.burst(z.x, 0.9, z.z, 20, COL.earth, 2.8, 0.12, 0.6, { grav: 6 });
        ctx.fx.shake(0.24);
        ctx.sfx("vault");
        return true;
      }
    },
  },
};
