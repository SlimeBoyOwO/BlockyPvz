import type { ZombieDef } from '../../core/types';

const def: ZombieDef = {
  id: 'football',
  hp: 500,
  spd: 1.65,
  armor: 900,
  render: {
    body: 'walker',
    attachments: [
      { key: 'helmet', slot: 'helmet' },
      { key: 'pads', slot: 'vest' },
    ],
  },
};

export default def;
