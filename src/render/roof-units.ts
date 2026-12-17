import type { Soup } from './gfx';
import { C } from './palette';

const wood = C(0xb98a52), woodD = C(0x7d5a34), steel = C(0x8e979d), steelD = C(0x5a6369);
const tire = C(0x25282d), yellow = C(0xf0c34c), orange = C(0xe9792d), green = C(0x2f6f66);

/** Wooden ladder carried by the ladder zombie and propped against tall plants. */
export function ladder(s: Soup) {
  for (const d of [-1, 1]) {
    s.box(.08, 2.15, .09, d * .29, 1.075, 0, wood, { jit: .04 });
    s.box(.095, .12, .105, d * .29, .06, 0, steelD, { jit: .02 });
    s.box(.095, .12, .105, d * .29, 2.09, 0, steelD, { jit: .02 });
  }
  for (let i = 0; i < 7; i++) {
    const y = .2 + i * .29;
    s.box(.58, .07, .075, 0, y, 0, i % 2 ? woodD : wood, { jit: .04 });
  }
  // A small rope tie near the top rung.
  s.box(.64, .05, .1, 0, 1.36, 0, C(0xd8c28a), { jit: .02 });
}

/** Harness, rope coil and bright vest worn by the bungee zombie. */
export function bungeePack(s: Soup) {
  const teal = C(0x2b7d78), lime = C(0x9ad455), ink = C(0x20262b);
  s.box(.52, .5, .34, 0, .29, 0, teal, { jit: .03 });
  for (const d of [-1, 1]) {
    s.box(.085, .5, .36, d * .19, .3, 0, ink, { jit: .02 });
    s.box(.1, .12, .36, d * .19, .13, 0, lime, { jit: .02 });
    s.box(.1, .08, .36, d * .19, .47, 0, lime, { jit: .02 });
    s.box(.12, .12, .05, d * .19, .3, .195, yellow, { jit: .02 });
  }
  s.box(.38, .08, .37, 0, .07, 0, ink, { jit: .02 });
  // Coiled bungee cord strapped on the back.
  for (let i = 0; i < 3; i++) {
    s.box(.32, .055, .12, 0, .16 + i * .115, -.22, i % 2 ? C(0xc77b42) : C(0xde9552), { jit: .03 });
  }
  s.box(.12, .3, .08, 0, .28, -.28, ink, { jit: .02 });
}

/** Helmet with tinted goggles. */
export function bungeeHelmet(s: Soup) {
  const shell = C(0x315d5a), trim = C(0x9ad455), lens = C(0x8fe7ff);
  s.box(.45, .12, .41, 0, .37, 0, shell, { jit: .02 });
  s.box(.37, .1, .34, 0, .455, -.01, shell, { jit: .02 });
  s.box(.46, .045, .42, 0, .32, 0, trim, { jit: .02 });
  // Strap and goggles resting over the brow.
  s.box(.44, .055, .045, 0, .235, .215, C(0x1e2226), { jit: .02 });
  for (const d of [-1, 1]) {
    s.box(.15, .105, .05, d * .105, .235, .23, shell, { jit: .02 });
    s.box(.11, .07, .035, d * .105, .24, .26, lens, { emis: .45, jit: .01 });
  }
  s.box(.05, .16, .04, 0, .245, .23, C(0x1e2226), { jit: .02 });
  s.box(.34, .05, .08, 0, .445, .16, trim, { jit: .02 });
}

/** Black top hat with a crimson band and brass buckle. */
export function gentlemanHat(s: Soup) {
  const ink = C(0x181a20), sheen = C(0x2a2d37), band = C(0x7a2633), gold = C(0xd9b35a);
  s.box(.66, .045, .56, 0, .37, 0, sheen, { jit: .02 });
  s.box(.40, .38, .36, 0, .575, 0, ink, { jit: .02 });
  s.box(.42, .035, .38, 0, .77, 0, sheen, { jit: .02 });
  s.box(.415, .06, .375, 0, .435, 0, band, { jit: .02 });
  s.box(.10, .06, .03, 0, .435, .195, gold, { jit: .01 });
}

/** Tailcoat, cream shirt front and burgundy bow tie. */
export function gentlemanSuit(s: Soup) {
  const cloth = C(0x1f2129), lapel = C(0x2e313c), shirt = C(0xe8e2d0), bow = C(0x7d2230), gold = C(0xd9b35a);
  s.box(.455, .52, .285, 0, .27, 0, cloth, { jit: .02 });
  s.box(.16, .32, .03, 0, .32, .148, shirt, { jit: .02 });
  for (const d of [-1, 1]) {
    s.box(.07, .065, .03, d * .062, .425, .172, bow, { jit: .02 });
    s.box(.065, .34, .035, d * .105, .33, .155, lapel, { r: [0, 0, -d * .22], jit: .02 });
    s.box(.14, .1, .29, d * .24, .47, 0, cloth, { jit: .02 });
  }
  s.box(.075, .07, .032, 0, .425, .188, bow, { jit: .02 });
  for (const y of [.24, .15, .06]) s.box(.036, .036, .02, 0, y, .151, gold, { jit: .01 });
  s.box(.4, .26, .06, 0, -.02, -.16, cloth, { r: [-.14, 0, 0], jit: .02 });
}

/** Black umbrella held beside the gentleman zombie. */
export function gentlemanUmbrella(s: Soup) {
  const black = C(0x14161c), sheen = C(0x262a34), wood = C(0x4b3322), metal = C(0xb8a05a);
  const cx = .43, cz = .06;
  // J-handle and shaft.
  s.seg([cx, -.05, cz], [cx, .1, cz], .026, .026, wood, { n: 6 });
  s.seg([cx, -.05, cz], [cx - .1, -.16, cz], .026, .026, wood, { n: 6 });
  s.seg([cx - .1, -.16, cz], [cx - .17, -.07, cz], .026, .026, wood, { n: 6 });
  s.seg([cx, .08, cz], [cx, 1.62, cz], .022, .02, wood, { n: 6 });
  s.seg([cx, 1.56, cz], [cx, 1.8, cz], .024, .016, metal, { n: 6 });
  // Broad canopy with a tipped cap and ribs running to the rim.
  s.cone(.7, .38, cx, 1.59, cz, black, { n: 12, jit: .015 });
  s.cone(.7, .1, cx, 1.39, cz, sheen, { n: 12, jit: .01 });
  s.cone(.24, .14, cx, 1.82, cz, black, { n: 10, jit: .01 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bx = cx + Math.sin(a) * .67, bz = cz + Math.cos(a) * .67;
    s.seg([cx, 1.78, cz], [bx, 1.4, bz], .011, .007, sheen, { n: 4 });
  }
  s.seg([cx, 1.88, cz], [cx, 2.0, cz], .022, .008, metal, { n: 6 });
}

/** A small wheeled catapult cart with a padded seat and an arm-basket. */
export function bballcart(s: Soup) {
  const pale = C(0xd9d0b4), seat = C(0x75432e);
  // Chassis and side panels.
  s.box(1.0, .26, 1.56, 0, .38, .04, green, { jit: .03 });
  s.box(.92, .16, 1.34, 0, .56, -.02, C(0x3d8278), { jit: .03 });
  s.box(.86, .07, .24, 0, .51, .62, yellow, { jit: .02 });
  s.box(.86, .07, .24, 0, .51, -.58, yellow, { jit: .02 });
  for (const d of [-1, 1]) {
    s.box(.11, .18, 1.22, d * .5, .48, .02, C(0x25564f), { jit: .03 });
    // Wheels (axis along X).
    for (const z of [-.42, .48]) {
      s.cyl(.24, .12, d * .54, .26, z, tire, { n: 12, r: [0, 0, Math.PI / 2], jit: .02 });
      s.cyl(.12, .135, d * .55, .26, z, steel, { n: 8, r: [0, 0, Math.PI / 2], jit: .02 });
      s.box(.16, .07, .07, d * .56, .26, z, yellow, { jit: .01 });
    }
  }
  // Padded driving seat at the rear (local -Z).
  s.box(.64, .12, .44, 0, .68, -.26, seat, { jit: .03 });
  s.box(.64, .48, .12, 0, .9, -.48, seat, { jit: .03 });
  s.box(.56, .08, .1, 0, 1.13, -.48, yellow, { jit: .02 });
  s.box(.55, .22, .1, 0, .85, .18, steelD, { jit: .02 });
  // Catapult frame and throwing arm.
  for (const d of [-1, 1]) {
    s.box(.1, .62, .12, d * .32, .86, .28, steelD, { jit: .02 });
    s.box(.1, .12, .52, d * .32, 1.12, .36, steel, { jit: .02 });
  }
  s.box(.72, .1, .12, 0, 1.13, .34, steel, { jit: .02 });
  s.box(.12, .12, 1.05, 0, .98, .54, wood, { r: [-.82, 0, 0], jit: .03 });
  s.box(.55, .13, .4, 0, 1.25, .82, woodD, { r: [-.3, 0, 0], jit: .03 });
  // A spare basketball resting in the throwing cup.
  s.box(.3, .3, .3, 0, 1.34, .84, orange, { jit: .02 });
  s.box(.31, .055, .08, 0, 1.34, .84, C(0x3c2820), { jit: .01 });
  s.box(.08, .31, .055, 0, 1.34, .84, C(0x3c2820), { jit: .01 });
  // Front bumper / ball rack.
  s.box(.96, .1, .16, 0, .34, .86, steelD, { jit: .02 });
  s.box(.7, .09, .2, 0, .44, .8, pale, { jit: .03 });
}
