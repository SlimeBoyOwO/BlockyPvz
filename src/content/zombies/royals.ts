import type { ZombieDef } from '../../core/types';
import { LAWN } from '../../core/config';
import { COL } from '../../core/palette';

export const ra: ZombieDef = {
  id: 'ra', hp: 420, spd: .85,
  render: { body: 'mummy', attachments: [
    { key: 'ra', slot: 'headLocal' }, { key: 'solarStaff', slot: 'solarStaff' },
  ] },
  behavior: {
    init(_, z) { z.stolenSun = 0; },
    updateBefore(ctx, z, dt) {
      if (z.x > LAWN.halfW || (z.sumCd -= dt) > 0) return;
      let nearest, best = Infinity;
      for (const s of ctx.state.suns) {
        if (s.pulledBy === z) return;
        if (s.pulledBy) continue;
        const d = Math.hypot(s.x - z.x, s.z - z.z);
        if (d < best) { nearest = s; best = d; }
      }
      if (nearest) nearest.pulledBy = z;
    },
    onDeath(ctx, z) {
      const value = z.stolenSun || 0;
      if (!value) return;
      z.stolenSun = 0;
      if (ctx.state.savedSun === undefined) ctx.state.sun += value;
      ctx.emit({ type: 'sun:collected', sunId: z.id, value, x: z.x, y: 1.86, z: z.z });
      ctx.fx.burst(z.x, 1.86, z.z, 20, COL.sunHot, 2.5, .09, .65, { glow: true, grav: 2 });
      ctx.sfx('sun');
    },
  },
};

export const pharaoh: ZombieDef = {
  id: 'pharaoh', hp: 650, armor: 1600, spd: .72,
  render: { body: 'mummy', attachments: [{ key: 'pharaoh', slot: 'headLocal' }] },
};
