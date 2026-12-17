import { advanceJump } from '../../sim/plant-defense';
import type { ZombieDef } from '../../core/types';
import { COL } from '../../core/palette';
import { lerp, easeInOut, PI } from '../../core/math';
import { LAWN, cellCol } from '../../core/config';

const def: ZombieDef = {
  id: 'pole',
  hp: 500,
  spd: 1.7,
  render: {
    body: 'walker',
    attachments: [{ key: 'hair' }, { key: 'pole' }],
  },
  behavior: {
    updateBefore(ctx, z, dt) {
      if (z.vaultT > 0) {
        z.vaultT = Math.max(0, z.vaultT - dt / 0.7);
        const u = 1 - z.vaultT;
        if (advanceJump(ctx, z, lerp(z.vaultFrom, z.vaultTo, easeInOut(u)))) { z.spd /= 1.7; return true; }
        z.y = Math.sin(u * PI) * 1.9;
        z.ph += dt * 5;
        if (z.vaultT <= 0) {
          z.y = 0;
          z.vaulted = true;
          z.spd /= 1.7;
          ctx.fx.burst(z.x, 0.25, z.z, 6, COL.earth, 1.8, 0.09, 0.5, { grav: 6 });
        }
        return true;
      }
      if (z.vaulted) return false;
      let target = null;
      let ownCell = null;
      for (const p of ctx.state.plants) {
        if (p.dead || p.rider || p.row !== z.row) continue;
        // Spikeweeds do not block the vaulter; it walks over them and takes damage.
        if (p.kind === 'spike' || p.kind === 'steelspike') continue;
        const d = z.x - p.x;
        if (d > 1.4 || d < -LAWN.cell / 2) continue;
        // Any plant in the zombie's own cell counts even if it is just behind
        // centre, so the vaulter never stops to eat while its pole is unused.
        if (d < -0.08 && cellCol(p.x) !== cellCol(z.x)) continue;
        if (d < -0.08) {
          if (!ownCell || p.x > ownCell.x) ownCell = p;
        } else if (!target || p.x > target.x) target = p;
      }
      target = target || ownCell;
      if (!target) return false;
      z.vaultT = 1;
      z.vaultFrom = z.x;
      z.vaultTo = target.x - 1.1;
      z.eat = 0;
      ctx.sfx('vault');
      return true;
    },
  },
};

export default def;
