import { releaseFlock } from '../content/zombies/west';
import { protectedPlant } from './plant-defense';
import type { SimContext, Zombie, Plant, Grave } from '../core/types';
import { LAWN } from '../core/config';
import { roofHeightAt } from '../core/roof';
import { swapRemove, HPI, TAU } from '../core/math';
import { rr } from '../core/rng';
import { COL } from '../core/palette';

export function breakArmor(ctx: SimContext, z: Zombie): void {
  z.armor = 0;
  const col = z.type === 'paper' || z.type === 'football' ? COL.white
    : z.type === 'cone' ? COL.sandD
      : z.type === 'ladder' ? COL.wood
        : COL.stoneL;
  ctx.fx.burst(z.x, roofHeightAt(ctx.state.level, z.x) + 1.5, z.z, 12, col, 2.6, 0.1, 0.8, { grav: 8 });
  z.def.behavior?.onArmorBreak?.(ctx, z);
  ctx.sfx(z.type === 'paper' ? 'rage' : 'clank');
}

export function hitZombie(
  ctx: SimContext,
  z: Zombie,
  dmg: number,
  pierce = false,
  o: { bypassDoor?: boolean; both?: boolean; impulse?: number } = {},
): void {
  if (z.dead || z.dying) return;
  if (z.burrowing) return;
  if (z.type === 'flock' && dmg > 0) releaseFlock(ctx, z);
  z.flash = 1;
  // Newspapers, screen doors and carried ladders are held in front: lobbed
  // shots arc over them, while fume-shroom washes over shield and zombie together.
  const front = z.type === 'door' || z.type === 'paper' || z.type === 'ladder';
  if (z.armor > 0 && !(o.bypassDoor && front)) {
    const a = Math.min(z.armor, dmg);
    z.armor -= a;
    if (z.armor <= 0) breakArmor(ctx, z);
    if (!(o.both && front)) {
      dmg -= a;
      if (dmg <= 0 || !pierce) return;
    }
  }
  z.hp -= dmg;
  if (z.hp <= 0) {
    z.deathImpulse = o.impulse;
    startZombieDeath(ctx, z);
  } else if (!z.armLoss && z.hp <= z.maxHp * .5) {
    z.armLoss = { time: z.t, x: z.x, y: z.y, z: z.z, impulse: o.impulse ?? 0 };
  }
}

export function startZombieDeath(ctx: SimContext, z: Zombie): void {
  if (z.dying) return;
  z.dying = true;
  z.dieT = 0;
  z.eat = 0;
  ctx.state.kills++;
  ctx.state.waveKilled = Math.min(ctx.state.waveTotal || 0, (ctx.state.waveKilled || 0) + 1);
  const flesh = z.type === 'skeleton' ? COL.bone : COL.skin;
  const fy = roofHeightAt(ctx.state.level, z.x);
  ctx.fx.burst(z.x, fy + 0.8, z.z, 10, flesh, 1.9, 0.09, 0.7, { grav: 7 });
  ctx.fx.burst(z.x, fy + 0.9, z.z, 5, z.type === 'skeleton' ? COL.boneD : COL.shirt, 1.4, 0.08, 0.6, { grav: 6 });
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
  if (p.dead || protectedPlant(p)) return;
  if (p.shellHp) {
    const absorbed = Math.min(p.shellHp, dmg);
    p.shellHp -= absorbed;
    dmg -= absorbed;
    p.wobble = 0.55;
    if (p.shellHp <= 0) {
      p.shellHp = 0;
      const sy = roofHeightAt(ctx.state.level, p.x);
      ctx.fx.burst(p.x, sy + 0.55, p.z, 16, COL.leafL, 2.4, 0.1, 0.65, { grav: 7 });
      ctx.fx.burst(p.x, sy + 0.35, p.z, 8, [0.95, 0.48, 0.1], 1.8, 0.09, 0.55, { grav: 6 });
      ctx.sfx('clank');
    }
    if (dmg <= 0) return;
  }
  p.hp -= dmg;
  p.wobble = 0.55;
  if (p.hp <= 0) {
    if (p.kind === 'bean' && by && !by.charmed) {
      by.bean = { delay: 1, damage: p.def.dmg!, duration: p.def.stun! };
      by.stun = Math.max(by.stun, 1);
      by.eat = 0;
    }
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
  const py = roofHeightAt(ctx.state.level, p.x);
  ctx.fx.burst(p.x, py + 0.4, p.z, 12, COL.leaf, 2.1, 0.1, 0.7, { grav: 6 });
  ctx.fx.burst(p.x, py + 0.2, p.z, 6, COL.earth, 1.4, 0.08, 0.6, { grav: 7 });
  ctx.sfx('plantDie');
  ctx.emit({ type: 'plant:died', plantId: p.id });
}

/** A dense multi-layer blast: white-hot core, embers, ground shock ring, smoke and debris. */
export function explosionParticles(ctx: SimContext, x: number, y: number, z: number, col: number[] = COL.cherry, hot: number[] = COL.sunHot, scale = 1): void {
  const n = (v: number) => Math.max(1, Math.round(v * scale));
  ctx.fx.burst(x, y + .2, z, n(54), COL.white, 6.8 * scale, .2 * scale, .7, { glow: true, grav: 1.4, drag: 2.1 });
  ctx.fx.burst(x, y + .12, z, n(46), hot, 5.6 * scale, .16 * scale, .9, { glow: true, grav: 2.2, drag: 1.6 });
  ctx.fx.burst(x, y + .18, z, n(44), col, 4.4 * scale, .14 * scale, 1.0, { grav: 4.5, drag: 1.5 });
  // Expanding shock ring hugging the ground.
  const ring = n(36);
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * TAU + rr(-.05, .05), sp = rr(8.5, 13.5) * scale;
    ctx.fx.part(x + Math.cos(a) * .22, y + .1, z + Math.sin(a) * .22,
      Math.cos(a) * sp, rr(.05, .55), Math.sin(a) * sp,
      hot[0], hot[1], hot[2], rr(.13, .22) * scale, rr(.3, .5), { glow: true, grav: .5, drag: 3.4 });
  }
  // Rising smoke columns and heavy debris.
  ctx.fx.burst(x, y + .45, z, n(42), COL.earthD, 2.5 * scale, .46 * scale, 1.5, { grav: -.7, drag: 1.2 });
  ctx.fx.burst(x, y + .2, z, n(34), COL.stoneL, 3.4 * scale, .21 * scale, 1.15, { grav: 6.5, drag: 1.35 });
  ctx.fx.burst(x, y + .3, z, n(26), [.36, .34, .32], 2.1 * scale, .56 * scale, 1.7, { grav: -1.0, drag: 1.05 });
  ctx.fx.burst(x, y + .1, z, n(24), COL.earth, 3.8 * scale, .18 * scale, 1.25, { grav: 8, drag: 1.2 });
}

export function blastAt(ctx: SimContext, x: number, z: number, radius: number, dmg: number, col: number[], hot?: number[]): void {
  const r2 = radius * radius;
  for (const zb of ctx.state.zombies) {
    // Ash blasts also hit divers that are still underwater.
    if (zb.dead || zb.dying || zb.charmed) continue;
    const dx = zb.x - x, dz = zb.z - z;
    if (dx * dx + dz * dz <= r2) hitZombie(ctx, zb, dmg, true);
  }
  for (const gv of ctx.state.graves.slice()) {
    const dx = gv.x - x, dz = gv.z - z;
    if (dx * dx + dz * dz <= r2) hurtGraveCtx(ctx, gv, dmg);
  }
  explosionParticles(ctx, x, roofHeightAt(ctx.state.level, x) + .55, z, col, hot || COL.sunHot, 1);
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
    if (zb.dead || zb.dying || zb.submerged || zb.charmed || zb.row !== row) continue;
    if (Math.abs(zb.x - x) > rad) continue;
    zb.freeze = Math.max(zb.freeze || 0, dur);
    zb.slow = 0;
    zb.thawSlow = 0;
    extinguishTorch(ctx, zb);
    ctx.fx.burst(zb.x, 1.1, zb.z, 5, COL.ice, 1.6, 0.09, 0.6, { glow: true, grav: 1 });
    any = true;
  }
  return any;
}
