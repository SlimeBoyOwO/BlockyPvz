import type { ZombieDef } from '../../core/types';

const def: ZombieDef = {
  id: 'door',
  hp: 200,
  spd: 1.0,
  armor: 900,
  render: { body: 'walker', attachments: [{ key: 'door', slot: 'door' }] },
};

export default def;
