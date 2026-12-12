import type { ZombieDef } from '../../core/types';

const def: ZombieDef = {
  id: 'cone',
  hp: 180,
  spd: 1.0,
  armor: 370,
  render: { body: 'walker', attachments: [{ key: 'cone' }] },
};

export default def;
