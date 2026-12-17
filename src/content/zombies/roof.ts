import type {
  GameState,
  Plant,
  SimContext,
  Zombie,
  ZombieDef,
} from "../../core/types";
import { LAWN, cellCol, cellX, cellZ } from "../../core/config";
import { roofHeightAt } from "../../core/roof";
import { COL } from "../../core/palette";
import { triggerUmbrella, umbrellaProtects } from "../plants/roof";
import { houseBreached } from "../../sim/rules";
import { protectedPlant } from "../../sim/plant-defense";

/** Props a ladder on any plant whose maximum health is over 1800. */
export const ladder: ZombieDef = {
  id: "ladder",
  hp: 500,
  armor: 450,
  spd: 0.85,
  render: {
    body: "walker",
    attachments: [{ key: "ladder", slot: "ladderCarry" }],
  },
  behavior: {
    init(_, z) {
      z.hasLadder = true;
    },
    onArmorBreak(_, z) {
      z.hasLadder = false;
    },
    updateBefore(ctx, z) {
      if (!z.hasLadder) return;
      let target: Plant | null = null;
      for (const p of ctx.state.plants) {
        if (p.dead || p.rider || p.row !== z.row || p.ladder) continue;
        if (p.hp <= 1800) continue;
        const d = z.x - p.x;
        if (d >= -0.05 && d <= 1.15 && (!target || p.x > target.x)) target = p;
      }
      if (!target) return;
      target.ladder = true;
      z.hasLadder = false;
      // The ladder is now propped on the plant, so it no longer shields the carrier.
      z.armor = 0;
      z.armorMax = 0;
      ctx.fx.burst(
        target.x,
        roofHeightAt(ctx.state.level, target.x) + 0.85,
        target.z,
        12,
        COL.wood,
        2.2,
        0.08,
        0.5,
        { grav: 6 },
      );
      ctx.sfx("hammer");
      return true;
    },
  },
};

export const GENTLEMAN_UMBRELLA_BLOCKS = 30;

/** A dapper walker whose black umbrella swats aside lobbed plant shots. */
export const gentleman: ZombieDef = {
  id: "gentleman",
  hp: 180,
  spd: 0.95,
  render: {
    body: "walker",
    attachments: [
      { key: "gentlemanHat", slot: "headLocal" },
      { key: "gentlemanSuit", slot: "coat" },
      { key: "gentlemanUmbrella", slot: "coat" },
    ],
  },
  behavior: {
    init(_, z) {
      z.umbrellaCharges = GENTLEMAN_UMBRELLA_BLOCKS;
    },
  },
};

/** Finds the living gentleman umbrella covering a zombie's 3x3 neighbourhood. */
export function gentlemanUmbrellaAt(
  state: GameState,
  target: Zombie,
): Zombie | null {
  const col = cellCol(target.x);
  let best: Zombie | null = null,
    bd = 1e9;
  for (const g of state.zombies) {
    if (g.dead || g.dying || g.charmed || g.type !== "gentleman") continue;
    if (!g.umbrellaCharges || g.umbrellaCharges <= 0) continue;
    if (Math.abs(g.row - target.row) > 1) continue;
    if (Math.abs(cellCol(g.x) - col) > 1) continue;
    const d = Math.abs(g.x - target.x) + Math.abs(g.row - target.row);
    if (d < bd) {
      bd = d;
      best = g;
    }
  }
  return best;
}

/** Deflects one lobbed plant projectile; true when the umbrella ate the hit. */
export function blockGentlemanLob(ctx: SimContext, z: Zombie): boolean {
  if (!z.umbrellaCharges || z.umbrellaCharges <= 0) return false;
  z.umbrellaCharges--;
  z.umbrellaOpenAt = z.t;
  z.flash = Math.max(z.flash, 0.7);
  const y = roofHeightAt(ctx.state.level, z.x) + 1.1;
  ctx.fx.burst(z.x, y, z.z, 7, [0.14, 0.15, 0.19], 1.9, 0.08, 0.45, {
    grav: 2,
  });
  ctx.fx.burst(z.x, y - 0.12, z.z, 4, COL.white, 1.5, 0.07, 0.35, { grav: 1 });
  ctx.sfx("clank");
  if (z.umbrellaCharges === 0) {
    ctx.fx.burst(z.x, y, z.z, 16, [0.12, 0.13, 0.17], 2.7, 0.1, 0.7, {
      grav: 6,
    });
    ctx.fx.burst(z.x, y + 0.08, z.z, 8, COL.stoneL, 2.0, 0.08, 0.5, {
      grav: 5,
    });
  }
  return true;
}

const BUNGEE_AIM = 3;
const BUNGEE_DROP = 0.3;
const BUNGEE_HANG = 5;
const BUNGEE_LIFT = 0.9;

/** Marks a random plant, drops onto it after 3s, then carries it off 5s later. */
export const bungee: ZombieDef = {
  id: "bungee",
  hp: 360,
  spd: 0.75,
  render: {
    body: "walker",
    attachments: [
      { key: "bungeePack", slot: "coat" },
      { key: "bungeeHelmet", slot: "headLocal" },
    ],
  },
  behavior: {
    init(ctx, z) {
      const live = ctx.state.plants.filter((p) => !p.dead);
      const tops = live.filter(
        (p) => !p.rider && p.kind !== "flowerpot" && p.kind !== "lily",
      );
      const pool = tops.length ? tops : live.filter((p) => !p.rider);
      const target =
        pool.length ? pool[Math.floor(ctx.rng() * pool.length)] : null;
      z.bungee = { target, phase: "aim", t: 0, stole: false };
      z.eat = 0;
      z.bite = 0;
      z.y = 14;
      if (target) {
        z.row = -1;
        z.x = target.x;
        z.z = target.z;
      } else {
        z.bungee.phase = "lift";
        z.bungee.t = 0;
      }
    },
    updateBefore(ctx, z, dt) {
      const b = z.bungee;
      if (!b) return;
      b.t += dt;
      if (b.airdrop) {
        // Air raid: hover over a cell, dive, release a buckethead, then leave.
        if (b.phase === "aim") {
          z.row = -1;
          z.y = 14 + Math.sin(z.t * 2.2) * 0.08;
          if (b.t >= 0) {
            b.phase = "drop";
            b.t = 0;
            z.row = b.dropRow ?? Math.max(0, z.row);
          }
          return true;
        }
        if (b.phase === "drop") {
          const row = b.dropRow ?? Math.max(0, z.row);
          z.row = row;
          const u = Math.min(1, b.t / 0.32);
          z.y = 14 * (1 - u * u);
          if (u >= 1 - 1e-6) {
            z.y = 0;
            const bucket = ctx.spawnZombie(row, { type: "bucket", x: z.x });
            if (bucket) {
              bucket.x = z.x;
              bucket.z = z.z;
              bucket.y = 0;
            }
            ctx.fx.burst(z.x, roofHeightAt(ctx.state.level, z.x) + 0.15, z.z, 10, COL.roofL, 2.0, 0.09, 0.55, { grav: 3.5 });
            b.phase = "lift";
            b.t = 0;
            z.y = 0.2;
          }
          return true;
        }
        // Lift off immediately and vanish without a death animation.
        z.y = 0.2 + b.t * 24;
        if (b.t >= 0.45) ctx.despawnZombie(z);
        return true;
      }
      const target = b.target;
      if (b.phase === "aim") {
        if (!target || target.dead) {
          b.phase = "lift";
          b.t = 0;
          return true;
        }
        z.row = -1;
        z.x = target.x;
        z.z = target.z;
        z.y = 14 + Math.sin(z.t * 2.2) * 0.08;
        if (b.t >= BUNGEE_AIM - 1e-6) {
          b.phase = "drop";
          b.t = 0;
          z.row = target.row;
        }
        return true;
      }
      if (b.phase === "drop") {
        if (!target || target.dead) {
          b.phase = "lift";
          b.t = 0;
          return true;
        }
        z.row = target.row;
        z.x = target.x;
        z.z = target.z;
        const u = Math.min(1, b.t / BUNGEE_DROP);
        z.y = 14 * (1 - u * u);
        if (u >= 1 - 1e-6) {
          z.y = 0;
          b.phase = "hang";
          // The drop is part of the 5s window, so the grab lands at 3s + 5s.
          b.t = BUNGEE_DROP;
          ctx.sfx("psst");
        }
        return true;
      }
      if (b.phase === "hang") {
        if (!target || target.dead) {
          b.phase = "lift";
          b.t = 0;
          return true;
        }
        z.row = target.row;
        z.x = target.x;
        z.z = target.z;
        z.y = 0.05;
        if (b.t >= BUNGEE_HANG - 1e-6) {
          if (umbrellaProtects(ctx.state, target.row, target.col)) {
            triggerUmbrella(ctx.state, target.row, target.col);
          } else {
            const ty = roofHeightAt(ctx.state.level, target.x);
            ctx.fx.burst(
              target.x,
              ty + 0.7,
              target.z,
              12,
              COL.leaf,
              2.2,
              0.09,
              0.55,
              { grav: 2 },
            );
            ctx.killPlant(target);
            b.stole = true;
          }
          b.target = null;
          b.phase = "lift";
          b.t = 0;
          z.y = 0.2;
          ctx.sfx("vault");
        }
        return true;
      }
      z.y = 0.2 + b.t * 10;
      if (b.t >= BUNGEE_LIFT) {
        // A bungee that successfully carried off its plant just flies away;
        // failed drops still fall and play the normal death.
        if (b.stole) ctx.despawnZombie(z);
        else ctx.startZombieDeath(z);
      }
      return true;
    },
  },
};

export const BASKETBALL_SHOTS = 35;

/** Parks in the second-to-last column and lobs 40-damage basketballs at the lane's rearmost plant. */
export const basketball: ZombieDef = {
  id: "basketball",
  hp: 650,
  spd: 0.625,
  render: {
    body: "walker",
    attachments: [{ key: "bballcart", slot: "mount" }],
  },
  behavior: {
    init(_, z) {
      z.bballCd = 0.85;
      z.bballShots = 0;
      z.bballDrive = false;
    },
    updateBefore(ctx, z, dt) {
      const stopX = cellX(LAWN.cols - 2);
      // Out of ammunition: the cart charges down the lane and runs plants over.
      if (z.bballDrive || (z.bballShots ?? 0) >= BASKETBALL_SHOTS) {
        z.bballDrive = true;
        const speed = z.spd * 2 * (z.slow > 0 ? 0.55 : 1);
        z.x -= speed * dt;
        z.z += (cellZ(z.row) - z.z) * (1 - Math.exp(-5 * dt));
        z.ph += dt * (2.1 + z.spd * 2) * (z.slow > 0 ? 0.6 : 1);
        z.eat = 0;
        const col = cellCol(z.x);
        if (col >= 0 && col < LAWN.cols) {
          const plant = ctx.state.grid[z.row][col];
          if (plant && !plant.dead && !protectedPlant(plant)) {
            ctx.killPlant(plant);
            ctx.fx.shake(0.08);
          }
        }
        if (z.x < -LAWN.halfW - 0.55) houseBreached(ctx);
        return true;
      }
      let target: Plant | null = null;
      for (const p of ctx.state.plants) {
        if (p.dead || p.rider || p.row !== z.row) continue;
        // Free flower pots are just soil holders, not targets.
        if (p.kind === "flowerpot" && !p.rider) continue;
        if (!target || p.x < target.x) target = p;
      }
      if (z.x > stopX + 1e-6) {
        const speed = z.spd * (z.slow > 0 ? 0.55 : 1);
        z.x = Math.max(stopX, z.x - speed * dt);
        z.z += (cellZ(z.row) - z.z) * (1 - Math.exp(-5 * dt));
        z.ph += dt * (1.6 + z.spd * 1.7) * (z.slow > 0 ? 0.6 : 1);
        return true;
      }
      if (!target) return false;
      z.x = stopX;
      z.eat = 0;
      z.z += (cellZ(z.row) - z.z) * (1 - Math.exp(-5 * dt));
      z.bballCd = (z.bballCd ?? 1) - dt;
      if (z.bballCd <= 0) {
        z.bballCd = 2.6;
        const shot = ctx.throwBasketball(z, target);
        if (shot) {
          z.bballShots = (z.bballShots ?? 0) + 1;
          if (z.bballShots >= BASKETBALL_SHOTS) z.bballDrive = true;
          ctx.fx.burst(
            z.x - 0.1,
            roofHeightAt(ctx.state.level, z.x) + 1.25,
            z.z,
            6,
            COL.ember,
            1.8,
            0.07,
            0.35,
            { grav: 3 },
          );
          ctx.sfx("lob");
        }
      }
      return true;
    },
  },
};
