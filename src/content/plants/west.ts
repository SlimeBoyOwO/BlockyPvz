import type { PlantDef, Plant, SimContext, Zombie } from "../../core/types";
import { LAWN } from "../../core/config";
import { COL } from "../../core/palette";
import { wall } from "./behaviors";
import melon from "./melon";

export const STACK_LIMIT = 5;

export const bean: PlantDef = {
  id: "bean",
  model: "bean",
  name: "BURP BEAN",
  page: 5,
  kind: "wall",
  cost: 50,
  cd: 15,
  hp: 100,
  dmg: 1800,
  stun: 8,
  behavior: wall(),
};

export const stack: PlantDef = {
  id: "stack",
  model: "stack",
  name: "RIFT POD",
  page: 5,
  kind: "shoot",
  cost: 125,
  cd: 5,
  hp: 300,
  rate: 1.45,
  dmg: 20,
  behavior: {
    init(_, p) {
      p.stacks = 1;
    },
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire > 0 || !ctx.anyZombieAhead(p.row, p.x)) return;
      p.fire = p.def.rate!;
      p.recoil = 1;
      for (let i = 0; i < (p.stacks ?? 1); i++) {
        const q = ctx.firePea(p);
        if (q) q.y = 0.58 + i * 0.28;
      }
      ctx.sfx("shoot");
    },
  },
};

function rearShot(ctx: SimContext, p: Plant, y: number) {
  const q = ctx.firePea(p);
  if (!q) return;
  q.reverse = true;
  q.x = p.x - 0.48;
  q.y = y;
}

export const split: PlantDef = {
  id: "split",
  model: "split",
  name: "SWITCHBACK",
  page: 5,
  kind: "shoot",
  cost: 125,
  cd: 5,
  hp: 300,
  rate: 1.45,
  dmg: 20,
  behavior: {
    update(ctx, p, dt) {
      p.fire -= dt;
      p.burstT -= dt;
      if (p.burst && p.burstT <= 0) {
        rearShot(ctx, p, 1.1);
        p.burst = 0;
        ctx.sfx("shoot");
      }
      if (p.fire > 0) return;
      const front = ctx.anyZombieAhead(p.row, p.x);
      const back =
        ctx.state.zombies.some(
          (z) => z.row === p.row && z.x < p.x - 0.2 && exposed(z),
        ) ||
        ctx.state.graves.some(
          (g) => !g.dead && g.row === p.row && g.x < p.x - 0.2,
        );
      if (!front && !back) return;
      if (front) ctx.firePea(p);
      if (back) {
        rearShot(ctx, p, 0.81);
        p.burst = 1;
        p.burstT = 0.13;
      }
      p.fire = p.def.rate!;
      p.recoil = 1;
      ctx.sfx("shoot");
    },
  },
};

export const frostmelon: PlantDef = {
  ...melon,
  id: "frostmelon",
  model: "frostmelon",
  name: "FROST MELON",
  page: 5,
  cost: 500,
  freeze: 1,
};

function exposed(z: Zombie) {
  return !z.dead && !z.dying && !z.charmed && !z.submerged && !z.burrowing;
}

export const reed: PlantDef = {
  id: "reed",
  model: "reed",
  name: "STORM REED",
  page: 5,
  kind: "shoot",
  cost: 125,
  cd: 5,
  hp: 300,
  dmg: 10,
  rate: 1.1,
  behavior: {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire > 0) return;
      const struck = new Set<Zombie>();
      let x = p.x,
        z = p.z;
      for (let hop = 0; hop < 4; hop++) {
        let best: Zombie | undefined,
          distance = hop ? LAWN.cell * 2 : Infinity;
        for (const target of ctx.state.zombies) {
          if (!exposed(target) || struck.has(target)) continue;
          if (!hop && (target.x < x || Math.abs(target.row - p.row) > 1))
            continue;
          const d = Math.hypot(target.x - x, target.z - z);
          if (d < distance) {
            best = target;
            distance = d;
          }
        }
        if (!best) break;
        struck.add(best);
        const steps = Math.min(80, Math.ceil(distance / 0.12));
        for (let i = 0; i < steps; i++) {
          const u = i / steps;
          ctx.fx.part(
            x + (best.x - x) * u,
            1 + Math.sin(i * 1.15) * 0.1,
            z + (best.z - z) * u,
            0,
            0.1,
            0,
            0.38,
            0.89,
            1,
            0.14,
            0.17,
            { glow: true, grav: 0 },
          );
        }
        x = best.x;
        z = best.z;
        ctx.fx.burst(x, 1, z, 4, COL.ice, 1.6, 0.09, 0.24, {
          glow: true,
          grav: 0,
        });
        ctx.hitZombie(best, p.def.dmg!, false, { bypassDoor: true });
      }
      if (!struck.size) return;
      p.fire = p.def.rate!;
      p.recoil = 1;
      ctx.sfx("chill");
    },
  },
};
