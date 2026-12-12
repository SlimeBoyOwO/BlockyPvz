import type { ZombieDef } from '../../core/types';

const def: ZombieDef = {
  id: 'dog',
  hp: 260,
  spd: 0.95,
  render: {
    body: 'walker',
    headless: true,
    shadowScale: 0.92,
    attachments: [{ key: 'dogHead', slot: 'doghead' }],
  },
  behavior: {
    updateBefore(ctx, z, dt) {
      if (z.freeze > 0 || z.stun > 0) return false;
      z.boneCd -= dt;
      if (z.boneCd <= 0 && z.eat < 0.3) {
        z.boneCd = ctx.rng.range(7, 10.5);
        ctx.throwBone(z);
      }
      return false;
    },
  },
};

export default def;
