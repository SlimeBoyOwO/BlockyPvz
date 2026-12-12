import type { ZombieDef } from '../../core/types';
import { COL } from '../../core/palette';

const def: ZombieDef = {
  id: 'paper',
  hp: 200,
  spd: 1.0,
  armor: 400,
  render: { body: 'walker', attachments: [{ key: 'paper', slot: 'paper' }] },
  behavior: {
    onArmorBreak(ctx, z) {
      if (z.raged) return;
      z.raged = true;
      z.spd *= 1.7;
      ctx.fx.burst(z.x, 1.3, z.z, 8, COL.white, 2.2, 0.08, 0.7, { grav: 4 });
      ctx.sfx('rage');
    },
  },
};

export default def;
