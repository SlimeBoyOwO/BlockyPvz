import type { ZombieDef, SimContext, Zombie } from '../../core/types';

const AIM_TIME = 5;
const SHOT_GAP = 1;
const TARGET_COUNT = 8;
const SHOT_DAMAGE = 150;

function pickTargets(ctx: SimContext, z: Zombie): number[] {
  return ctx.state.plants
    .filter(p => !p.dead && !p.rider)
    .map(p => ({ p, d: Math.hypot(p.x - z.x, p.z - z.z) }))
    .sort((a, b) => a.d - b.d || a.p.id - b.p.id)
    .slice(0, TARGET_COUNT)
    .map(e => e.p.id);
}

export const revolver: ZombieDef = {
  id: 'revolver', hp: 280, spd: .78,
  render: {
    body: 'walker',
    attachments: [{ key: 'sixgun', slot: 'hand' }],
  },
  behavior: {
    updateBefore(ctx, z, dt) {
      let g = z.gunslinger;
      if (!g) {
        z.shotClock = (z.shotClock ?? 10) - dt;
        if (z.shotClock > 1e-8) return false;
        const targets = pickTargets(ctx, z);
        if (!targets.length) { z.shotClock = 1; return false; }
        z.shotClock = 0;
        g = z.gunslinger = { phase: 'aim', t: 0, targets, next: 0, nextAt: 0 };
        return true;
      }
      if (g.phase === 'aim') {
        g.t += dt;
        if (g.t < AIM_TIME - 1e-6) return true;
        g.phase = 'fire';
        g.t -= AIM_TIME;
        g.nextAt = 0;
      } else {
        g.t += dt;
      }
      while (g.next < g.targets.length && g.t >= g.nextAt - 1e-6) {
        const id = g.targets[g.next++];
        const plant = ctx.state.plants.find(p => p.id === id && !p.dead);
        if (plant) {
          ctx.hurtPlant(plant, SHOT_DAMAGE);
          ctx.fx.burst(plant.x, .8, plant.z, 6, [1, .7, .25], 1.5, .08, .18, { grav: 4 });
          ctx.fx.burst(z.x - .6, 1.1, z.z, 7, [1, .62, .19], 1.35, .06, .16, { glow: true, grav: .5 });
          ctx.sfx('revolver');
        }
        g.nextAt += SHOT_GAP;
      }
      if (g.next >= g.targets.length) {
        z.gunslinger = undefined;
        z.shotClock = 10;
      }
      return true;
    },
  },
};

export const carthelm: ZombieDef = {
  id: 'carthelm', hp: 650, armor: 1600, spd: .72,
  render: { body: 'walker', attachments: [{key:'carthelm',slot:'headLocal'}] },
};
