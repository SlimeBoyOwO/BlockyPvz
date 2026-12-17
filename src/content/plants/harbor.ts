import { hitBarrel } from '../zombies/harbor';
import type { Plant, PlantDef, SimContext } from "../../core/types";
import { LAWN, cellZ } from "../../core/config";
import { COL } from "../../core/palette";

export const dragon: PlantDef = {
  id: "dragon",
  name: "FIRE BLOOM",
  model: "dragon",
  kind: "custom",
  page: 4,
  cost: 150,
  hp: 300,
  cd: 7.5,
  dmg: 30,
  behavior: {
    update(ctx, p, dt) {
      if ((p.fire -= dt) > 0) return;
      let fired = false;
      for (const z of ctx.state.zombies) {
        if (
          z.burrowing || z.dead ||
          z.dying ||
          z.charmed ||
          z.submerged ||
          Math.abs(p.row - z.row) > 1 ||
          z.x < p.x ||
          z.x > p.x + 4 * LAWN.cell
        )
          continue;
        ctx.hitZombie(z, p.def.dmg!);
        z.slow = z.freeze = z.thawSlow = 0;
        fired = true;
      }
      if (!fired) return;
      p.fire = 1.5;
      p.recoil = 1;
      ctx.sfx("fire");
      for (
        let row = Math.max(0, p.row - 1);
        row <= Math.min(LAWN.rows - 1, p.row + 1);
        row++
      ) {
        for (let i = 0; i < 32; i++) {
          const c = i % 3 ? COL.ember : COL.sunHot;
          ctx.fx.part(
            p.x + 0.55 + (i % 16) * 0.45,
            0.36,
            cellZ(row) + ctx.rng.range(-0.93, 0.93),
            2,
            ctx.rng.range(1, 4),
            0,
            c[0],
            c[1],
            c[2],
            0.24,
            0.43,
            { glow: true, grav: 1 },
          );
        }
      }
    },
  },
};

export const coconut: PlantDef = {
  id: "coconut",
  name: "COCONUT",
  model: "coconut",
  kind: "custom",
  page: 4,
  cost: 400,
  hp: 300,
  cd: 5,
  dmg: 1500,
  splashDmg: 750,
  behavior: {
    init(_, p) {
      p.fire = 0;
    },
    update(_, p, dt) {
      p.fire = Math.max(0, p.fire - dt);
    },
  },
};

export function fireCoconut(ctx: SimContext, p: Plant) {
  if (p.dead || p.kind !== "coconut" || p.fire > 0) return;
  const shot = ctx.firePea(p);
  if (!shot) return;
  shot.coconut = true;
  shot.spd = 72;
  shot.splashDmg = p.def.splashDmg;
  shot.x = p.x + 0.8;
  shot.y = 0.95;
  p.fire = 15;
  p.recoil = 1;
  ctx.sfx("boom");
  ctx.fx.burst(shot.x, shot.y, p.z, 10, COL.earth, 2, 0.09, 0.38, { grav: 3 });
}

function spikes(id: string, steel: boolean): PlantDef {
  return {
    id,
    name: steel ? "STEEL SPIKES" : "SPIKES",
    model: id,
    kind: "custom",
    page: 4,
    cost: steel ? 250 : 100,
    hp: 300,
    cd: 7.5,
    dmg: steel ? 40 : 20,
    behavior: {
      init(_, p) {
        p.charges = steel ? 9 : 1;
      },
      update(ctx, p, dt) {
        p.fire -= dt;
        for (let i = ctx.state.barrels.length - 1; i >= 0; i--) {
          const b = ctx.state.barrels[i];
          if (b.row !== p.row || Math.abs(b.x - p.x) > LAWN.cell) continue;
          hitBarrel(ctx, b, b.hp);
          if (--p.charges! === 0) { ctx.killPlant(p); return; }
        }
        let hit = false;
        for (const z of ctx.state.zombies) {
          if (
            z.row !== p.row ||
            z.burrowing || z.dead ||
            z.dying ||
            z.charmed ||
            z.submerged ||
            z.type === "gull" ||
            z.flight ||
            z.y > 0.1
          )
            continue;
          if (Math.abs(z.x - p.x) > LAWN.cell) continue;
          if (p.fire <= 0) {
            ctx.hitZombie(z, p.def.dmg!);
            hit = true;
          }
        }
        if (hit) {
          p.fire = 0.75;
          p.pulse = 1;
        }
      },
    },
  };
}
export const spike = spikes("spike", false);
export const steelspike = spikes("steelspike", true);
