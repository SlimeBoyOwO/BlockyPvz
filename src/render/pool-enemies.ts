import { L_PLASTER, type Soup } from './gfx';
import { C } from './palette';

export const poolAttachments: Record<string, { key: string; slot: string; visible?: boolean }[]> = {
  dolphin: [{ key: 'dolphin', slot: 'mount' }],
  diver: [{ key: 'diver', slot: 'headLocal' }],
  icecar: [{ key: 'icecar', slot: 'mount' }],
};

const panel = { l: L_PLASTER, jit: .025 };
const light = { jit: 0, emis: 1.2 };
const navy = C(0x173050), blue = C(0x167cca), ice = C(0x78dafa), white = C(0xeaffff);
const steel = C(0x42617e), aqua = C(0x31ffdc), amber = C(0xff9935);

// Mounts face +Z. The saddle meets the pelvis just above y=.6.
export function mechanicalDolphin(s: Soup) {
  s.box(.48, .36, 1.08, 0, .34, .02, blue, panel);
  s.box(.45, .19, 1.04, 0, .095, .05, white, panel);
  s.box(.4, .13, .43, 0, .56, 0, navy, panel);
  s.box(.5, .34, .45, 0, .405, .515, blue, panel);
  s.box(.38, .09, .32, 0, .61, .485, ice, panel);
  s.box(.39, .16, .37, 0, .215, .57, white, panel);
  s.box(.24, .102, .42, 0, .34, .89, ice, panel);
  s.box(.215, .06, .39, 0, .248, .89, white, panel);
  s.box(.21, .03, .36, 0, .283, .89, navy, panel);
  // Swept dorsal fin and articulated tail.
  s.box(.085, .37, .21, 0, .61, -.405, blue, { ...panel, r: [-.48, 0, 0] });
  s.box(.09, .095, .14, 0, .8, -.53, ice, panel);
  s.box(.33, .28, .32, 0, .275, -.64, ice, panel);
  s.box(.22, .18, .27, 0, .2, -.876, navy, panel);
  s.box(.17, .2, .09, 0, .2, -.87, aqua, light);
  for (const d of [-1, 1]) {
    s.box(.035, .14, .22, d * .25, .436, .596, navy, panel);
    s.box(.024, .055, .105, d * .27, .447, .62, aqua, light);
    s.box(.38, .075, .2, d * .363, .155, .255, blue, { ...panel, r: [0, d * .55, -d * .28] });
    s.box(.37, .085, .18, d * .174, .2, -1.045, blue, { ...panel, r: [0, d * .46, 0] });
    s.box(.025, .065, .18, d * .24, .3, -.36, white, panel);
  }
}

export function diverMask(s: Soup) {
  s.box(.391, .076, .365, 0, .212, 0, navy, panel);
  s.box(.45, .202, .115, 0, .21, .184, navy, panel);
  s.box(.401, .146, .036, 0, .21, .242, aqua, light);
  for (const d of [-1, 1]) {
    s.box(.152, .099, .021, d * .093, .21, .26, blue, panel);
    s.box(.031, .08, .014, d * .093 - .025, .222, .272, white, { ...light, r: [0, 0, -.42] });
    s.box(.047, .112, .135, d * .211, .204, .099, amber, panel);
  }
  s.box(.15, .095, .1, 0, .065, .216, steel, panel);
  s.box(.3, .052, .056, .141, .067, .224, navy, panel);
  s.box(.076, .074, .197, .28, .071, .15, navy, panel);
  s.box(.074, .75, .074, .28, .432, .078, amber, panel);
  for (const y of [.18, .59, .75]) s.box(.087, .051, .087, .28, y, .078, navy, panel);
  s.box(.107, .102, .167, .28, .839, .033, amber, panel);
  s.box(.082, .038, .093, .28, .903, .015, aqua, light);
}

export function diverPack(s: Soup) {
  s.box(.32, .41, .09, 0, .264, -.16, navy, panel);
  for (const d of [-1, 1]) {
    const x = d * .102;
    s.cyl(.095, .48, x, .283, -.253, amber, { ...panel, n: 8 });
    for (const y of [.12, .438]) s.cyl(.102, .058, x, y, -.253, steel, { ...panel, n: 8 });
    s.box(.1, .078, .1, x, .554, -.253, navy, panel);
    s.box(.052, .43, .04, d * .154, .302, .137, navy, panel);
  }
}

export function iceCrawler(s: Soup) {
  s.box(.83, .3, 1.18, 0, .486, 0, blue, panel);
  s.box(.7, .34, .48, 0, .706, .394, ice, panel);
  s.box(.74, .09, .5, 0, .875, .4, white, panel);
  s.box(.51, .44, .12, 0, .784, -.237, navy, panel);
  s.box(.56, .067, .08, 0, .953, .494, steel, panel);
  for (const d of [-1, 1]) {
    const x = d * .39;
    s.box(.245, .32, 1.23, x, .184, -.05, navy, panel);
    for (let i = -4; i <= 4; i++) s.box(.267, .37, .076, x, .19, i * .136 - .05, steel, panel);
    s.box(.025, .238, 1.14, d * .526, .187, -.05, navy, panel);
    for (const z of [-.464, -.188, .088, .364]) {
      s.seg([d * .53, .187, z], [d * .559, .187, z], .107, .107, ice, { ...panel, n: 8 });
      s.box(.027, .087, .087, d * .566, .187, z, blue, panel);
    }
    s.box(.295, .086, 1.32, x, .415, -.05, ice, panel);
    s.box(.099, .099, .458, x, .314, .635, blue, { ...panel, r: [.46, 0, 0] });
    s.box(.117, .093, .05, d * .264, .749, .641, amber, light);
  }
  // Hexagonal badge with a six-armed snow crystal.
  s.seg([0, .729, .63], [0, .729, .663], .164, .164, blue, { ...panel, n: 6 });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3;
    s.box(.028, .267, .018, 0, .729, .666 + i * .002, white, { ...light, r: [0, 0, a] });
    for (const d of [-1, 1]) s.box(.064, .022, .017, -.095 * d * Math.sin(a), .729 + .095 * d * Math.cos(a), .672, white, { ...light, r: [0, 0, a] });
  }
  s.seg([-.523, .21, .822], [.523, .21, .822], .208, .208, ice, { ...panel, n: 12 });
  for (let i = -3; i <= 3; i++) {
    const x = i * .15;
    s.seg([x - .026, .21, .822], [x + .026, .21, .822], .215, .215, white, { ...panel, n: 12 });
  }
  s.seg([-.54, .21, .822], [.54, .21, .822], .095, .095, navy, { ...panel, n: 8 });
}
