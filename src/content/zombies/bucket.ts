import type { ZombieDef } from '../../core/types';

const def: ZombieDef = {
  id: 'bucket',
  hp: 180,
  spd: 1.0,
  armor: 1100,
  render: { body: 'walker', attachments: [{ key: 'bucket' }] },
};

export default def;
