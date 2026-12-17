import type { ZombieDef } from '../../core/types';
import basic from './basic';

export const slab: ZombieDef = {
  id: 'slab', hp: basic.hp, armor: basic.hp, spd: .85,
  render: { body: 'walker', attachments: [{ key: 'slab', slot: 'mount' }] },
  behavior: {
    init(_, z) { z.spd = .85 * .75 * z.def.spd; z.scale = 1; },
  },
};
