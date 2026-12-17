import type { SimContext, Plant } from '../../core/types';
import { cellX, cellZ } from '../../core/config';
import { plantSurfaceY } from '../../core/roof';
import { COL } from '../../core/palette';
import { nextId } from '../state';
import { PLANT } from '../../content/plants';

export function createPlant(ctx: SimContext, kind: string, row: number, col: number, quiet = false): Plant {
  const def = PLANT[kind];
  const p: Plant = {
    id: nextId(),
    kind,
    def,
    row, col,
    x: cellX(col), z: cellZ(row),
    hp: def.hp, maxHp: def.hp,
    t: 0,
    phase: ctx.rng() * 10,
    fire: ctx.rng.range(0.2, 0.6),
    prod: def.first || 0,
    recoil: 0, pulse: 0, wobble: 0,
    dead: false,
    arm: def.arm || 0,
    armed: !def.arm,
    fuse: def.fuse || 0,
    rise: 0,
    burst: 0, burstT: 0, burstIce: false, burstSpore: false,
    chew: 0, biteT: 0, prey: null,
    growT: def.grow || 0,
    grown: false,
    hidden: false,
    punchDir: 1,
    baseY: def.baseY || 1.0,
    mouthX: def.mouthX || 0.48,
    mouthY: def.mouthY || 0.92,
    grave: null,
    pad: null,
    rider: null,
  };
  ctx.state.grid[row][col] = p;
  ctx.state.plants.push(p);
  p.def.behavior.init?.(ctx, p);
  if (!quiet) {
    ctx.fx.burst(p.x, plantSurfaceY(ctx.state.level, col) + 0.1, p.z, 7, COL.earth, 1.4, 0.07, 0.5, { grav: 6 });
    ctx.sfx('plant');
  }
  ctx.emit({ type: 'plant:planted', plantId: p.id });
  return p;
}

export function updatePlants(ctx: SimContext, dt: number): void {
  for (let i = ctx.state.plants.length - 1; i >= 0; i--) {
    const p = ctx.state.plants[i];
    if (p.dead) continue;
    p.t += dt;
    p.recoil = Math.max(0, p.recoil - dt * 5.5);
    p.pulse = Math.max(0, p.pulse - dt * 2.2);
    p.wobble = Math.max(0, p.wobble - dt * 5);
    p.def.behavior.update?.(ctx, p, dt);
  }
}

