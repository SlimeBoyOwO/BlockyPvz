import type { SimContext, Zombie, Plant, Grave } from '../core/types';
import { LAWN } from '../core/config';
import { swapRemove, HPI } from '../core/math';
import { COL } from '../core/palette';

export function breakArmor(ctx: SimContext, z: Zombie): void {
  z.armor = 0;
  const col = z.type === 'paper' || z.type === 'football' ? COL.white
    : z.type === 'cone' ? COL.sandD
      : COL.stoneL;
  ctx.fx.burst(z.x, 1.5, z.z, 12, col, 2.6, 0.1, 0.8, { grav: 8 });
  z.def.behavior?.onArmorBreak?.(ctx, z);
  ctx.sfx(z.type === 'paper' ? 'rage' : 'clank');
}

export function hitZombie(
  ctx: SimContext,
  z: Zombie,
  dmg: number,
  pierce = false,
  o: { bypassDoor?: boolean } = {},
): void {
  if (z.dead || z.dying) return;
  z.flash = 1;
  if (z.armor > 0 && !(o.bypassDoor && z.type === 'door')) {
    const a = Math.min(z.armor, dmg);
    z.armor -= a;
    if (z.armor <= 0) breakArmor(ctx, z);
    dmg -= a;
    if (dmg <= 0 || !pierce) return;
  }
  z.hp -= dmg;
  if (z.hp <= 0) startZombieDeath(ctx, z);
}

export function startZombieDeath(ctx: SimContext, z: Zombie): void {
  if (z.dying) return;
  z.dying = true;
  z.dieT = 0;
  z.eat = 0;
  ctx.state.kills++;
  ctx.state.waveKilled = Math.min(ctx.state.waveTotal || 0, (ctx.state.waveKilled || 0) + 1);
  const flesh = z.type === 'skeleton' ? COL.bone : COL.skin;
  ctx.fx.burst(z.x, 0.8, z.z, 10, flesh, 1.9, 0.09, 0.7, { grav: 7 });
  ctx.fx.burst(z.x, 0.9, z.z, 5, z.type === 'skeleton' ? COL.boneD : COL.shirt, 1.4, 0.08, 0.6, { grav: 6 });
  z.def.behavior?.onDeath?.(ctx, z);
  ctx.sfx('die');
  ctx.emit({ type: 'zombie:died', zombieId: z.id });
}

export function charmZombie(ctx: SimContext, z: Zombie, p: Plant): void {
  if (!z || z.dead || z.dying || z.charmed) return;
  z.charmed = true;
  z.lure = null;
  z.eat = 0;
  z.bite = 0;
  z.yaw = HPI;
  z.charmT = 0;
  ctx.fx.burst(z.x, 1.0, z.z, 20, COL.charm, 2.9, 0.11, 0.9, { glow: true, grav: 1 });
  ctx.fx.shake(0.18);
  ctx.sfx('charm');
}

export function extinguishTorch(ctx: SimContext, z: Zombie): void {
  if (!z || z.type !== 'torch' || z.torchOut) return;
  z.torchOut = true;
  ctx.fx.burst(z.x, 1.3, z.z, 8, COL.stoneL, 1.7, 0.06, 0.55, { grav: -1.2 });
  ctx.fx.burst(z.x, 1.2, z.z, 4, COL.ice, 1.2, 0.05, 0.45, { glow: true, grav: 1 });
  ctx.sfx('psst');
}

export function hurtPlant(ctx: SimContext, p: Plant, dmg: number, by?: Zombie): void {
  if (p.dead) return;
  p.hp -= dmg;
  p.wobble = 0.55;
  if (p.hp <= 0) {
    if (p.def.kind === 'hypno' && by && !by.charmed && !by.dying) charmZombie(ctx, by, p);
    killPlant(ctx, p);
  }
}

export function killPlant(ctx: SimContext, p: Plant): void {
  if (p.dead) return;
  p.dead = true;
  const cell = ctx.state.grid[p.row][p.col];
  if (p.pad) {
    // The rider is gone; the lily pad underneath stays in the cell.
    const pad = p.pad;
    p.pad = null;
    if (!pad.dead) {
      pad.rider = null;
      if (cell === p || !cell) ctx.state.grid[p.row][p.col] = pad;
    }
  } else {
    if (p.rider && !p.rider.dead) killPlant(ctx, p.rider);
    p.rider = null;
    if (cell === p) ctx.state.grid[p.row][p.col] = null;
  }
  if (p.def.kind === 'lure') for (const z of ctx.state.zombies) if (z.lure === p) z.lure = null;
  const i = ctx.state.plants.indexOf(p);
  if (i >= 0) swapRemove(ctx.state.plants, i);
  p.def.behavior?.onDeath?.(ctx, p);
  ctx.fx.burst(p.x, 0.4, p.z, 12, COL.leaf, 2.1, 0.1, 0.7, { grav: 6 });
  ctx.fx.burst(p.x, 0.2, p.z, 6, COL.earth, 1.4, 0.08, 0.6, { grav: 7 });
  ctx.sfx('plantDie');
  ctx.emit({ type: 'plant:died', plantId: p.id });
}

export function blastAt(ctx: SimContext, x: number, z: number, radius: number, dmg: number, col: number[], hot?: number[]): void {
  const r2 = radius * radius;
  for (const zb of ctx.state.zombies) {
    if (zb.dead || zb.dying || zb.charmed) continue;
    const dx = zb.x - x, dz = zb.z - z;
    if (dx * dx + dz * dz <= r2) hitZombie(ctx, zb, dmg, true);
  }
  for (const gv of ctx.state.graves.slice()) {
    const dx = gv.x - x, dz = gv.z - z;
    if (dx * dx + dz * dz <= r2) hurtGraveCtx(ctx, gv, dmg);
  }
  ctx.fx.burst(x, 0.55, z, 28, col, 5.2, 0.14, 0.9, { grav: 4 });
  ctx.fx.burst(x, 0.75, z, 14, hot || COL.sunHot, 3.4, 0.2, 1.0, { glow: true, grav: 2 });
  ctx.fx.burst(x, 0.25, z, 10, COL.earthD, 2.6, 0.12, 0.8, { grav: 6 });
  ctx.fx.shake(0.85);
  ctx.sfx('boom');
}

// A small indirection keeps combat.ts from importing the spawn module for the
// damage path; the context wires this to hurtGrave.
function hurtGraveCtx(ctx: SimContext, gv: Grave, dmg: number): void {
  ctx.hurtGrave(gv, dmg);
}

export function freezeCell(ctx: SimContext, x: number, row: number, dur: number): boolean {
  const rad = (LAWN.cell / 2 + 0.35) * 1.75;
  let any = false;
  for (const zb of ctx.state.zombies) {
    if (zb.dead || zb.dying || zb.charmed || zb.row !== row) continue;
    if (Math.abs(zb.x - x) > rad) continue;
    zb.freeze = Math.max(zb.freeze || 0, dur);
    zb.slow = 0;
    extinguishTorch(ctx, zb);
    ctx.fx.burst(zb.x, 1.1, zb.z, 5, COL.ice, 1.6, 0.09, 0.6, { glow: true, grav: 1 });
    any = true;
  }
  return any;
}
