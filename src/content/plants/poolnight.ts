import { LAWN, FOG_CLEAR_TIME } from "../../core/config";
import { roofHeightAt, plantSurfaceY } from "../../core/roof";
import { COL } from "../../core/palette";
import { rr } from "../../core/rng";
import type { Plant, PlantDef, Zombie } from "../../core/types";
import { shooter } from "./behaviors";

/** Direct-water mushroom. It may be planted on an empty pool tile. */
export const seashroom: PlantDef = {
  id: "seashroom",
  name: "SEA-SHROOM",
  cost: 0,
  cd: 7.5,
  hp: 300,
  page: 6,
  model: "seashroom",
  kind: "shoot",
  rate: 1.6,
  dmg: 15,
  range: 10,
  spore: true,
  mouthY: 0.82,
  behavior: shooter(),
};

/** Lights the surrounding water; hidden divers inside its glow are exposed. */
export const plantern: PlantDef = {
  id: "plantern",
  name: "PLANTERN",
  cost: 25,
  cd: 7.5,
  hp: 300,
  page: 6,
  model: "plantern",
  kind: "custom",
  behavior: {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire > 0) return;
      p.fire = 0.24;
      const rad = 11.7;
      for (const z of ctx.state.zombies) {
        if (z.dead || z.dying || z.charmed || !z.submerged) continue;
        if (Math.hypot(z.x - p.x, z.z - p.z) > rad) continue;
        z.submerged = false;
        z.revealed = true;
        ctx.fx.burst(z.x, 0.9, z.z, 9, COL.sunHot, 1.7, 0.07, 0.55, {
          glow: true,
          grav: -0.4,
        });
      }
      const a = rr(0, Math.PI * 2),
        d = rr(0.1, 0.3);
      ctx.fx.part(
        p.x + Math.cos(a) * d,
        1.38,
        p.z + Math.sin(a) * d,
        0,
        rr(0.15, 0.35),
        0,
        COL.sunHot[0],
        COL.sunHot[1],
        COL.sunHot[2],
        rr(0.05, 0.09),
        rr(0.5, 0.85),
        { glow: true, grav: -0.7 },
      );
    },
  },
};

/** Its needles fly straight through a line of zombies. */
export const cactus: PlantDef = {
  id: "cactus",
  name: "CACTUS",
  cost: 225,
  cd: 5,
  hp: 300,
  page: 6,
  model: "cactus",
  kind: "shoot",
  rate: 1.45,
  dmg: 20,
  behavior: shooter(),
};

/** One gust clears every airborne zombie and blows the night fog away for 30s. */
export const blover: PlantDef = {
  id: "blover",
  name: "BLOVER",
  cost: 100,
  cd: 30,
  hp: 300,
  page: 6,
  model: "blover",
  kind: "custom",
  behavior: {
    init(_, p) {
      p.fire = 0;
    },
    update(ctx, p, dt) {
      if (p.bloverT !== undefined) {
        p.bloverT -= dt;
        if (p.bloverT <= 0) ctx.killPlant(p);
        return;
      }
      p.fire -= dt;
      if (p.fire > 0) return;
      for (const z of [...ctx.state.zombies]) {
        if (z.dead || z.dying || z.charmed) continue;
        const y = z.y || 0;
        const airborne =
          y > 0.06 ||
          !!z.flight ||
          z.type === "gull" ||
          (z.type === "balloon" && z.armor > 0) ||
          (!z.vaulted && (z.vaultT > 0 || z.pogoPrep !== undefined));
        if (!airborne) continue;
        ctx.fx.burst(z.x, 1.1, z.z, 12, COL.white, 3.2, 0.09, 0.6, {
          grav: -0.5,
        });
        ctx.startZombieDeath(z);
      }
      ctx.state.fogClear = FOG_CLEAR_TIME;
      ctx.state.fogReturn = 0;
      for (let row = 0; row < LAWN.rows; row++) {
        for (let i = 0; i < 10; i++) {
          ctx.fx.part(
            rr(-LAWN.halfW, LAWN.halfW),
            rr(0.2, 1.6),
            (row - (LAWN.rows - 1) / 2) * LAWN.cell,
            rr(2, 6),
            rr(0, 0.5),
            rr(-0.3, 0.3),
            COL.white[0],
            COL.white[1],
            COL.white[2],
            rr(0.07, 0.14),
            rr(0.4, 0.8),
            { grav: -0.1, drag: 0.9 },
          );
        }
      }
      // Leafy swirl around the clover while it spins up.
      for (let i = 0; i < 28; i++) {
        const a = rr(0, Math.PI * 2),
          rad = rr(0.3, 1.15),
          sp = rr(2.4, 4.4);
        ctx.fx.part(
          p.x + Math.cos(a) * rad,
          rr(0.35, 1.55),
          p.z + Math.sin(a) * rad,
          -Math.sin(a) * sp,
          rr(0.1, 0.55),
          Math.cos(a) * sp,
          COL.leafL[0],
          COL.leafL[1],
          COL.leafL[2],
          rr(0.07, 0.12),
          rr(0.45, 0.75),
          { grav: -0.15, drag: 0.55 },
        );
      }
      ctx.fx.burst(p.x, 0.8, p.z, 18, COL.leafL, 3.4, 0.1, 0.7, { grav: -0.4 });
      ctx.sfx("flock");
      p.bloverT = 0.65;
      p.fire = 999;
    },
  },
};

/** Fires five star bullets along the five points of a star, across the ground. */
export const starfruit: PlantDef = {
  id: "starfruit",
  name: "STARFRUIT",
  cost: 125,
  cd: 7.5,
  hp: 300,
  page: 6,
  model: "starfruit",
  kind: "shoot",
  rate: 1.55,
  dmg: 40,
  behavior: {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire > 0) return;
      const hasTarget =
        ctx.state.zombies.some(
          (z) =>
            !z.dead && !z.dying && !z.charmed && !z.submerged && !z.burrowing,
        ) || ctx.state.graves.some((g) => !g.dead);
      if (!hasTarget) return;
      p.fire = p.def.rate! * rr(0.94, 1.06);
      p.recoil = 1;
      for (const deg of [45, 90, 180, 270, 315]) {
        const a = (deg * Math.PI) / 180;
        const q = ctx.fireStar(p, a);
        if (!q) continue;
        const c = Math.cos(a),
          sn = Math.sin(a);
        ctx.fx.part(
          q.x,
          q.y,
          q.z,
          c * 1.2,
          0.08,
          sn * 1.2,
          COL.sunHot[0],
          COL.sunHot[1],
          COL.sunHot[2],
          0.07,
          0.22,
          { glow: true, grav: 0 },
        );
      }
      ctx.sfx("shoot");
    },
  },
};

/** Not planted directly: this definition supplies the shell's card, cost and HP. */
export const pumpkin: PlantDef = {
  id: "pumpkin",
  name: "PUMPKIN",
  cost: 125,
  cd: 30,
  hp: 4000,
  page: 6,
  model: "pumpkin",
  kind: "wall",
  behavior: {},
};

const METAL = new Set([
  "bucket",
  "football",
  "brickhelm",
  "barrelhelm",
  "carthelm",
  "knight",
  "joust",
]);

/** Pulls metallic headgear and pogo sticks off nearby zombies. */
export const magnemush: PlantDef = {
  id: "magnemush",
  name: "MAGNET-SHROOM",
  cost: 100,
  cd: 5,
  hp: 300,
  page: 6,
  model: "magnemush",
  kind: "custom",
  behavior: {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.magnetHold) {
        if (p.fire <= 0) p.magnetHold = undefined;
        else p.magnetHold.age += dt;
      }
      if (p.fire > 0) return;
      let best: Zombie | null = null,
        placed: Plant | null = null,
        bd = 16.2,
        pull: "armor" | "pogo" | "ladder" | "umbrella" = "armor";
      for (const z of ctx.state.zombies) {
        if (z.dead || z.dying || z.charmed || z.burrowing || z.submerged)
          continue;
        const d = Math.hypot(z.x - p.x, z.z - p.z);
        if (d >= bd) continue;
        if (METAL.has(z.type) && z.armor > 0) {
          bd = d;
          best = z;
          placed = null;
          pull = "armor";
        } else if (z.type === "ladder" && z.hasLadder) {
          bd = d;
          best = z;
          placed = null;
          pull = "ladder";
        } else if (z.type === "gentleman" && (z.umbrellaCharges ?? 0) > 0) {
          bd = d;
          best = z;
          placed = null;
          pull = "umbrella";
        } else if (z.type === "pogo" && !z.pogoLost) {
          bd = d;
          best = z;
          placed = null;
          pull = "pogo";
        }
      }
      for (const plant of ctx.state.plants) {
        if (plant.dead || !plant.ladder) continue;
        const d = Math.hypot(plant.x - p.x, plant.z - p.z);
        if (d >= bd) continue;
        bd = d;
        best = null;
        placed = plant;
        pull = "ladder";
      }
      if (!best && !placed) {
        p.fire = 0.8;
        return;
      }
      // Digestion takes 2.5x longer before the magnet can pull again.
      p.fire = 20;
      p.pulse = 1;
      const sy = plantSurfaceY(ctx.state.level, p.col, p.pad?.kind);
      const zy = roofHeightAt(ctx.state.level, best ? best.x : placed!.x);
      const tx = best ? best.x : placed!.x,
        ty =
          best ?
            zy + 1.15
          : plantSurfaceY(ctx.state.level, placed!.col, placed!.pad?.kind) +
            1.1,
        tz = best ? best.z : placed!.z;
      p.magnetHold = {
        zombieType: pull === "armor" ? best!.type : pull,
        fromX: tx,
        fromY: best ? zy + (best.y || 0) + 1.35 * (best.scale || 1) : ty,
        fromZ: tz,
        age: 0,
        dur: 0.55,
      };
      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        ctx.fx.part(
          tx + (p.x - tx) * u,
          ty + (sy + 1.1 - ty) * u,
          tz + (p.z - tz) * u,
          rr(-0.2, 0.2),
          rr(-0.1, 0.25),
          rr(-0.2, 0.2),
          COL.ironL[0],
          COL.ironL[1],
          COL.ironL[2],
          rr(0.04, 0.08),
          rr(0.25, 0.45),
          { glow: true, grav: 1.2 },
        );
      }
      if (pull === "pogo") {
        const z = best!;
        z.pogoLost = true;
        z.vaultT = 0;
        z.pogoPrep = undefined;
        z.pogoHop = 0;
        z.y = 0;
        z.spd *= 0.55;
        ctx.fx.burst(z.x, zy + 0.5, z.z, 10, COL.ironL, 2.2, 0.09, 0.55, {
          grav: 5,
        });
        ctx.sfx("clank");
      } else if (pull === "ladder") {
        if (best) {
          ctx.breakArmor(best);
        } else if (placed) {
          placed.ladder = false;
          ctx.fx.burst(placed.x, ty, placed.z, 10, COL.wood, 2.2, 0.09, 0.55, {
            grav: 5,
          });
          ctx.sfx("clank");
        }
      } else if (pull === "umbrella") {
        const z = best!;
        z.umbrellaCharges = 0;
        z.umbrellaOpenAt = undefined;
        ctx.fx.burst(
          z.x,
          zy + 1.1,
          z.z,
          10,
          [0.14, 0.15, 0.19],
          2.2,
          0.09,
          0.55,
          {
            grav: 5,
          },
        );
        ctx.sfx("clank");
      } else {
        ctx.breakArmor(best!);
      }
    },
  },
};
