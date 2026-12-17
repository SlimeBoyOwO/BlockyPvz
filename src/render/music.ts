import { LAWN, cellX, cellZ } from '../core/config';
import { makeRng } from '../core/rng';
import { Soup, L_PLASTER } from './gfx';
import { C } from './palette';

const ink = C(0x14132c), steel = C(0x48456b), silver = C(0xc3d5f5), ivory = C(0xffefd8);
const pink = C(0xff328a), cyan = C(0x25efff), gold = C(0xffbc43), violet = C(0x965aff);
const neon = { l: L_PLASTER, emis: 1.25 }, lacquer = { l: L_PLASTER, rough: .23 };
const face = { ...lacquer, n: 20, r: [Math.PI / 2, 0, 0] };

function keys(s: Soup, x: number, y: number, z: number, unit: number, count: number) {
  s.box(unit * count + .4, .4, unit * 3.6, x, y - .25, z, ink, lacquer);
  for (let i = 0; i < count; i++) {
    const k = x + (i - (count - 1) / 2) * unit;
    s.box(unit * .96, .15, unit * 3.3, k, y, z, ivory, lacquer);
    if (![2, 6].includes(i % 7)) s.box(unit * .55, .21, unit * 2, k + unit / 2, y + .12, z - unit * .65, ink, lacquer);
  }
}

function guitar(s: Soup, x: number, z: number, color: number[]) {
  s.cyl(.85, .46, x, .88, z, color, face);
  s.cyl(.66, .46, x, 1.78, z, color, face);
  s.cyl(.43, .05, x, 1.5, z + .24, ivory, face);
  s.cyl(.33, .08, x, 1.5, z + .26, ink, face);
  s.box(.34, 2.6, .22, x, 3.25, z + .15, ink, lacquer);
  s.box(.51, .76, .24, x, 4.8, z + .15, color, lacquer);
  for (let i = 0; i < 9; i++) s.box(.35, .03, .04, x, 2.28 + i * .25, z + .27, silver);
  for (let i = 0; i < 3; i++) s.box(.76, .09, .1, x, 4.6 + i * .21, z + .15, gold);
  s.box(.72, .15, .1, x, .75, z + .25, ink);
  for (const dx of [-.1, 0, .1]) s.box(.022, 3.95, .025, x + dx, 2.72, z + .32, ivory);
}

function drums(s: Soup, x: number, z: number) {
  s.cyl(1.04, 1.6, x, 1.05, z, pink, face);
  s.cyl(1.07, .12, x, 1.05, z + .8, silver, face);
  s.cyl(.97, .1, x, 1.05, z + .88, ink, face);
  s.cyl(.42, .1, x, 1.05, z + .95, cyan, { ...face, ...neon, n: 6 });
  for (const side of [-1, 1]) {
    for (const [dx, y] of [[.63, 2.35], [1.65, 1.14]]) {
      const tx = x + side * dx;
      s.cyl(.07, y, tx, y / 2, z, silver);
      s.cyl(.58, .78, tx, y, z, pink, lacquer);
      for (const h of [-.39, .39]) s.cyl(.61, .09, tx, y + h, z, silver, lacquer);
      s.cyl(.54, .04, tx, y + .45, z, ivory);
    }
    const cx = x + side * 2.28, h = 3.05 + side * .32;
    s.cyl(.055, h, cx, h / 2, z - .48, silver);
    s.cyl(.98, .13, cx, h, z - .48, gold, { ...lacquer, n: 16, rt: .22 });
    s.cyl(.13, .24, cx, h + .1, z - .48, ink);
  }
}

export function addMusic(s: Soup) {
  const rand = makeRng(0x808).range;
  // Recessed light panels share the planting grid. Keep the brightest lights outside it.
  s.box(50, 2.6, 31, 0, -1.4, -1, ink, lacquer);
  const panels = [0x253879, 0x324c92, 0x473181, 0x644099, 0x74356e, 0x934580].map(h => C(h));
  for (let c = 0; c < LAWN.cols; c++) for (let r = 0; r < LAWN.rows; r++) {
    const band = Math.floor((c + r * .5) / 4) % 3;
    s.box(1.94, .11, 1.94, cellX(c), -.055, cellZ(r), panels[band * 2 + (c + r) % 2], { ...lacquer, emis: .26 });
  }
  keys(s, 0, -.02, 11.56, .72, 56);
  for (const side of [-1, 1]) {
    const light = side < 0 ? cyan : pink;
    s.box(36, .1, .1, 0, 0, side * 10.04, light, neon);
    s.box(.1, .1, 20, side * 18.04, 0, 0, light, neon);
    for (let i = 0; i < 10; i++) s.box(3.4, .06, .12, side * 20.3, -.05, cellZ(i), light, neon);
    for (const z of [-12, -6, 0, 6, 11]) {
      const x = side * 23, h = z === -12 ? 6 : 3.8;
      s.box(2.5, h, 2, x, h / 2, z, steel, lacquer);
      for (let y = 1; y < h; y += 1.95) {
        s.cyl(.92, .13, x, y, z + 1, light, { ...face, ...neon });
        s.cyl(.82, .15, x, y, z + 1.09, ink, face);
        s.cyl(.38, .18, x, y, z + 1.16, steel, face);
      }
    }
    for (const x of [8, 11, 18]) guitar(s, x * side, -11.65, x === 11 ? gold : light);
    for (const z of [-8.6, 3.6]) guitar(s, side * 21.6, z, z < 0 ? violet : gold);
    drums(s, side * 4, -12.2);
    keys(s, side * 14.6, 1.34, -11.8, .33, 14);
    for (const dx of [-1.8, 1.8]) s.box(.16, 1.25, .5, side * 14.6 + dx, .53, -11.8, silver);
    for (let i = 0; i < 19; i++) {
      const h = rand(1, 6);
      s.box(.75, h, .38, side * (i + 3), h / 2, -15.4, i % 3 ? light : violet, { ...lacquer, emis: .56 });
    }
  }
  // Suspended mirror ball and lighting bridge.
  s.box(46, .28, .38, 0, 6.7, -14, steel);
  for (const x of [-22, 22]) s.box(.4, 6.8, .4, x, 3.3, -14, steel);
  for (let i = -10; i <= 10; i++) s.sph(.3, i * 2, 6.4, -13.9, [pink, cyan, gold][(i + 10) % 3], neon);
  s.cyl(.06, 1.7, 0, 5.9, -14, silver);
  s.ico(2.15, 3e-3, 3.25, -14, silver, { ...lacquer, d: 2, jit: .5 });
  for (let i = -4; i <= 4; i++) {
    const rad = Math.sqrt(4.65 - i * i * .2);
    for (let j = 0; j < 24; j++) {
      const a = j * Math.PI / 12;
      s.box(rad * .24, .38, .09, rad * Math.sin(a), 3.25 + i * .45, -14 + rad * Math.cos(a),
        [pink, cyan, silver, violet, ivory][Math.floor(rand(0, 5))], { ...lacquer, emis: .55, r: [0, a, 0] });
    }
  }
  // Skyline behind the stage.
  for (let i = -9; i <= 9; i++) {
    const x = i * 3.6, h = rand(5, 16);
    s.box(3.48, h, 4, x, h / 2 - 5, -20, i % 2 ? ink : C(0x29204c));
    s.box(3.4, .12, 4, x, h - 5, -20, i % 2 ? pink : cyan, neon);
    for (let y = -4; y < h - 5.5; y += 1.1) for (const dx of [-1, 0, 1]) {
      if (rand(0, 1) > .42) s.box(.54, .38, .06, x + dx, y, -17.98, rand(0, 1) > .6 ? gold : violet, neon);
    }
  }
}
