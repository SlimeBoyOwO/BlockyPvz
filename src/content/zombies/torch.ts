import type { ZombieDef } from '../../core/types';
import { COL } from '../../core/palette';

const def: ZombieDef = {
  id: 'torch',
  hp: 180,
  spd: 1.0,
  render: {
    body: 'walker',
    attachments: [
      { key: 'torch', slot: 'hand' },
      { key: 'torchOut', slot: 'hand', visible: false },
    ],
  },
  behavior: {
    onBite(ctx, z, target) {
      if (z.torchOut) {
        z.bite = 0.5;
        ctx.hurtPlant(target, 30, z);
        ctx.sfx('chomp');
        ctx.fx.burst(target.x, 0.55, target.z, 3, COL.leaf, 1.1, 0.06, 0.4, { grav: 5 });
        return;
      }
      z.bite = 0.6;
      ctx.hurtPlant(target, 9999, z);
      ctx.fx.burst(target.x, 0.6, target.z, 14, COL.sunHot, 2.4, 0.1, 0.6, { glow: true, grav: 2 });
      ctx.fx.burst(target.x, 0.3, target.z, 8, COL.earthD, 1.7, 0.07, 0.5, { grav: 5 });
      ctx.sfx('burn');
    },
  },
};

export default def;
