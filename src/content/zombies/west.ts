import basic from './basic';
import type { ZombieDef, SimContext, Zombie } from '../../core/types';
import { LAWN, cellX } from '../../core/config';
import { COL } from '../../core/palette';
import { launch } from './harbor';

export const piano: ZombieDef = {
  id: 'piano', hp: 1700, spd: .5, render: { body: 'walker' },
};
export const flock: ZombieDef = {
  id: 'flock', hp: 320, spd: 1.03, render: { body: 'walker' },
};
export function releaseFlock(ctx: SimContext, z: Zombie) {
  if (z.released) return;
  z.released = true;
  for (const row of [z.row - 1, z.row + 1]) {
    if (row < 0 || row >= LAWN.rows) continue;
    for (const dx of [-.25, .4, 1.05]) ctx.spawnZombie(row, { type: 'chick', x: z.x + dx });
  }
  ctx.fx.burst(z.x, 1, z.z, 12, COL.white, 2, .08, .45, { grav: 5 });
  ctx.sfx('flock');
}
export const chick: ZombieDef = {
  id: 'chick', hp: 20, spd: 3.6, render: { body: 'walker' },
  behavior: { init(_, z) { z.scale *= .48; } },
};
export const miner: ZombieDef = {
  id: 'miner', hp: basic.hp, spd: 1.2, render: { body: 'walker' },
  behavior: {
    init(_, z) { z.burrowing = true; z.y = -1.9; },
    updateBefore(ctx, z, dt) {
      if (!z.burrowing) return;
      z.x = Math.max(cellX(0) - .5, z.x - 5 * dt);
      if (Math.floor(z.t * 12) !== Math.floor((z.t - dt) * 12))
        ctx.fx.burst(z.x + .15, .19, z.z, 5, COL.earth, 1.85, .15, .46, { grav: 6 });
      if (z.x <= cellX(0) - .5) {
        z.burrowing = false; z.surfacedAt = z.t; z.stun = 5; z.reverse = true; z.yaw = Math.PI / 2; z.y = 0;
        ctx.fx.burst(z.x, .12, z.z, 16, COL.earth, 3, .12, .6, { grav: 7 });
        ctx.sfx('rise');
      }
      return true;
    },
  },
};
export const bull: ZombieDef = {
  id: 'bull', hp: 1700, spd: 2.15, render: { body: 'walker' },
  behavior: {
    init(_, z) { z.carryingImp = true; },
    updateBefore(ctx, z) {
      if (!z.carryingImp) return;
      for (const p of ctx.state.plants) {
        if (p.dead || p.row !== z.row || z.x - p.x < -.08 || z.x - p.x > 1.12) continue;
        if (!launch(ctx, z, z.row, Math.max(cellX(0), z.x - 2 * LAWN.cell), .82)) return true;
        z.carryingImp = false; z.spd *= .55;
        ctx.sfx('vault');
        break;
      }
    },
  },
};
