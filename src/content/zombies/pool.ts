import { advanceJump, protectedPlant } from '../../sim/plant-defense';
import type { ZombieDef } from '../../core/types';
import { LAWN, cellCol } from '../../core/config';
import { COL } from '../../core/palette';
import { easeInOut, lerp } from '../../core/math';

export const dolphin: ZombieDef = {
  id: 'dolphin', lane: 'water', hp: 300, spd: 4,
  render: { body: 'walker', attachments: [{ key: 'dolphin', slot: 'mount' }] },
  behavior: {
    updateBefore(ctx, z, dt) {
      if (z.vaulted) return;
      if (!z.vaultT) {
        let target;
        for (const p of ctx.state.plants) {
          if (p.dead || p.rider || p.row !== z.row || p.x > z.x + .08 || z.x - p.x > 1.55) continue;
          if (!target || p.x > target.x) target = p;
        }
        if (!target) return;
        if (target.kind === 'tallnut') {
          z.vaulted = true;
          z.spd /= 4;
          ctx.fx.burst(z.x, .2, z.z, 12, COL.ice, 2, .07, .5, { grav: 6 });
          return;
        }
        z.vaultFrom = z.x;
        z.vaultTo = target.x - 1.1;
        z.vaultT = 1;
        ctx.sfx('vault');
      }
      z.vaultT = Math.max(0, z.vaultT - dt / .78);
      const t = 1 - z.vaultT;
      if (advanceJump(ctx, z, lerp(z.vaultFrom, z.vaultTo, easeInOut(t)))) { z.spd /= 4; return true; }
      z.y = 2.15 * Math.sin(t * Math.PI);
      if (!z.vaultT) {
        z.y = 0;
        z.vaulted = true;
        z.spd /= 4;
        ctx.fx.burst(z.x, .2, z.z, 18, COL.ice, 2.6, .08, .55, { grav: 7 });
      }
      return true;
    },
  },
};

export const diver: ZombieDef = {
  id: 'diver', lane: 'water', hp: 220, spd: 1.12,
  render: { body: 'walker', attachments: [{ key: 'diver', slot: 'headLocal' }] },
  behavior: { init(_, z) { z.submerged = true; } },
};

export const brickhelm: ZombieDef = {
  id: 'brickhelm', hp: 650, armor: 1600, spd: .72,
  render: { body: 'walker', attachments: [{ key: 'brickhelm', slot: 'headLocal' }] }
};

export const icecar: ZombieDef = {
  id: 'icecar', lane: 'land', hp: 1280, spd: 0.71,
  render: { body: 'walker', attachments: [{ key: 'icecar', slot: 'mount' }] },
  behavior: {
    updateBefore(ctx, z) {
      const col = cellCol(z.x);
      if (col < 0 || col >= LAWN.cols) return;
      const plant = ctx.state.grid[z.row][col];
      if (plant && !protectedPlant(plant)) {
        ctx.killPlant(plant);
        ctx.fx.shake(.08);
      }
      if (z.lastIceCol === col) return;
      z.lastIceCol = col;
      const old = ctx.craterAt(z.row, col);
      if (old && !old.ice) return;
      const ice = old || ctx.makeCrater(z.row, col, 20);
      ice.ice = true;
      // A trailing car must not extend the timer set by the house-side tile.
      let front = ice;
      for (const c of ctx.state.craters) {
        if (c.ice && c.row === z.row && c.until > ctx.state.t && c.col < front.col) front = c;
      }
      const until = front === ice ? ctx.state.t + 20 : front.until;
      for (const c of ctx.state.craters) {
        if (c.ice && c.row === z.row && c.until > ctx.state.t) c.until = until;
      }
      ctx.fx.burst(ice.x, .1, ice.z, 7, COL.ice, 1.5, .08, .4, { grav: 5 });
    },
  },
};
