import type { Zombie, ZombieDef } from '../../core/types';
import { LAWN, cellZ } from '../../core/config';
import { COL } from '../../core/palette';

// Fold the outside wing inward on the two edge lanes.
function lane(leader: Zombie, slot: number) {
  const r = leader.row;
  if (slot === 2) return r === 0 ? 2 : r - 1;
  if (slot === 3) return r === LAWN.rows - 1 ? r - 2 : r + 1;
  return r;
}
function position(leader: Zombie, slot: number) {
  return leader.x + (slot === 0 ? -LAWN.cell : slot === 1 ? LAWN.cell : 0);
}

export const dancer: ZombieDef = {
  id: 'dancer', hp: 360, spd: .92,
  render: { body: 'walker', attachments: [{ key: 'dancer', slot: 'headLocal' }] },
  behavior: {
    init(_, z) { z.sumCd = 1; },
    updateBefore(ctx, z, dt) {
      if (z.x > LAWN.halfW || (z.sumCd -= dt) > 0) return;
      z.sumCd = 8;
      // Each leader owns four positions. Only replace fallen or charmed dancers.
      for (let slot = 0; slot < 4; slot++) {
        if (ctx.state.zombies.some(b => !b.dead && !b.dying && !b.charmed &&
          b.formation?.leader === z && b.formation.slot === slot)) continue;
        const x = position(z, slot);
        if (x < -LAWN.halfW) continue;
        const b = ctx.spawnZombie(lane(z, slot), { type: 'backup', x });
        if (!b) break;
        b.formation = { leader: z, slot };
        b.z = cellZ(b.row);
        b.riseT = .75;
        b.y = -1.3;
        b.ph = z.ph;
        ctx.fx.burst(x, .15, b.z, 7, COL.charm, 1.8, .08, .55, { glow: true, grav: 4 });
      }
    },
  },
};

export const backup: ZombieDef = {
  id: 'backup', hp: 150, spd: 1,
  render: { body: 'walker', attachments: [{ key: 'backup', slot: 'headLocal' }] },
};

// Called only for unblocked walkers. Keep bite, stun and lure rules intact.
export function formationSpeed(b: Zombie, speed: number) {
  const { leader, slot } = b.formation!;
  if (leader.dead || leader.dying || leader.charmed) {
    b.formation = undefined;
    return speed;
  }
  if (b.lure) return speed;
  b.row = lane(leader, slot);
  const error = b.x - position(leader, slot);
  const pace = leader.freeze || leader.stun || leader.eat > .1 ? 0 : leader.spd * (leader.slow ? .55 : 1);
  return Math.max(0, Math.min(speed * 1.85, pace + error * 3));
}
