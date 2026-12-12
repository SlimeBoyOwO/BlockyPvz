import type { ZombieDef } from '../../core/types';
import { COL } from '../../core/palette';
import { LAWN, cellCol } from '../../core/config';
import { clamp } from '../../core/math';

const def: ZombieDef = {
  id: 'necro',
  hp: 320,
  spd: 0.82,
  render: {
    body: 'walker',
    headless: true,
    attachments: [
      { key: 'necroHood', slot: 'necroHood' },
      { key: 'necroRobe', slot: 'robe' },
      { key: 'necroStaff', slot: 'staff' },
    ],
  },
  behavior: {
    updateBefore(ctx, z, dt) {
      z.sumCd -= dt;
      if (z.sumCd > 0 || z.sumCount >= 6 || z.eat > 0.3) return false;
      const zc = clamp(cellCol(z.x), 0, LAWN.cols - 1);
      const near = [];
      for (const gv of ctx.state.graves) {
        if (gv.dead) continue;
        if (Math.abs(gv.row - z.row) <= 2 && Math.abs(gv.col - zc) <= 2) near.push(gv);
      }
      if (!near.length) {
        z.sumCd = 1.4;
        return false;
      }
      for (let i = near.length - 1; i > 0; i--) {
        const j = Math.floor(ctx.rng() * (i + 1));
        const t = near[i];
        near[i] = near[j];
        near[j] = t;
      }
      const n = Math.min(1 + Math.floor(ctx.rng() * 3), near.length, 6 - z.sumCount);
      for (let i = 0; i < n; i++) {
        const gv = near[i];
        const type = ctx.rng() < 0.5 ? 'skeleton' : 'basic';
        const nz = ctx.spawnZombie(gv.row, { type, x: gv.x + ctx.rng.range(-0.2, 0.2) });
        if (!nz) continue;
        nz.z = gv.z;
        nz.y = -1.3;
        nz.riseT = 0.75;
        z.sumCount++;
        gv.flash = 1;
        ctx.fx.burst(gv.x, 0.35, gv.z, 11, COL.necro, 2.1, 0.08, 0.7, { glow: true, grav: -0.8 });
      }
      z.sumCd = ctx.rng.range(9.5, 13.5);
      ctx.fx.shake(0.1);
      ctx.sfx('summon');
      return false;
    },
  },
};

export default def;
