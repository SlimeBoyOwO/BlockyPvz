import { L_PLASTER, type Soup } from './gfx';
import { C } from './palette';

const panel = { l: L_PLASTER, jit: .025 };
const light = { jit: 0, emis: 1.2 };
const red = C(0xd94a4a), redD = C(0x9d2f33), cream = C(0xf2e6c8);
const yellow = C(0xf2c94c), navy = C(0x20263c), steel = C(0x9aa1a8);
const brown = C(0x6b4a2e), brownD = C(0x4a3220), green = C(0x3f7d43);

/** A round party balloon with three strings, anchored above the zombie. */
export function balloon(s: Soup) {
  s.box(.56, .62, .56, 0, 0, 0, red, panel);
  s.box(.6, .12, .6, 0, .02, 0, yellow, { ...panel, jit: .04 });
  s.box(.42, .18, .42, 0, .34, 0, red, panel);
  s.box(.3, .1, .3, 0, -.34, 0, redD, panel);
  s.box(.12, .12, .12, 0, -.43, 0, yellow, panel);
  for (const [dx, dz] of [[-.16, .06], [.12, .12], [.02, -.16]]) {
    s.box(.018, 1.5, .018, dx, -1.15, dz, cream, { ...panel, r: [dz * .1, 0, dx * .1], jit: 0 });
  }
}

/** The pogo stick under the rider, with a spring and a handle bar. */
export function pogoStick(s: Soup) {
  s.box(.09, 1.3, .09, 0, .66, .04, green, panel);
  s.box(.62, .09, .09, 0, 1.28, .04, steel, panel);
  for (const d of [-1, 1]) s.box(.06, .18, .06, d * .28, 1.27, .04, navy, panel);
  s.box(.44, .06, .3, 0, .05, .04, steel, panel);
  s.box(.46, .025, .32, 0, .0125, .04, navy, panel);
  for (let i = 0; i < 4; i++) s.box(.16, .025, .12, 0, .09 + i * .05, .04, steel, { ...panel, r: [0, i * .3, 0] });
  s.box(.11, .1, .11, 0, .72, .04, yellow, { jit: 0 });
  s.box(.13, .05, .13, 0, 1.18, .04, red, panel);
}

/** A striped jack-in-the-box: the crank, the lid and the spring-loaded head. */
export function clownBox(s: Soup) {
  s.box(.68, .5, .58, 0, -.3, 0, red, panel);
  s.box(.7, .09, .6, 0, -.04, 0, yellow, panel);
  s.box(.04, .3, .04, .38, -.3, 0, steel, panel);
  s.box(.18, .04, .04, .45, -.16, 0, yellow, panel);
  s.box(.34, .1, .3, 0, -.47, 0, cream, panel);
  for (const d of [-1, 1]) s.box(.08, .08, .08, d * .2, -.47, .04, navy, panel);
  s.box(.09, .42, .09, 0, .22, 0, steel, { ...panel, r: [0, 0, .08] });
  s.box(.3, .26, .28, 0, .48, 0, cream, panel);
  s.box(.32, .08, .3, 0, .63, 0, red, panel);
  s.box(.1, .1, .06, -.27, .48, 0, red, panel);
  s.box(.1, .1, .06, .27, .48, 0, red, panel);
  s.box(.06, .06, .03, 0, .53, .16, red, { jit: 0 });
}

/** A tall striped clown hat with a bobbing bobble. */
export function clownHat(s: Soup) {
  s.box(.6, .08, .52, 0, .3, 0, redD, panel);
  s.box(.42, .18, .38, 0, .42, 0, red, panel);
  s.box(.36, .18, .32, 0, .58, 0, cream, panel);
  s.box(.3, .16, .27, 0, .73, 0, red, panel);
  s.box(.2, .14, .18, 0, .87, 0, navy, panel);
  s.box(.14, .14, .14, 0, 1.0, 0, yellow, { jit: 0 });
}

/** A great helm with a visor slit and a red plume. */
export function knightHelm(s: Soup) {
  s.box(.62, .24, .56, 0, .26, 0, steel, panel);
  s.box(.6, .34, .1, 0, .05, .26, steel, panel);
  s.box(.56, .32, .1, 0, .05, -.26, steel, panel);
  for (const d of [-1, 1]) s.box(.1, .34, .5, d * .28, .05, 0, steel, panel);
  s.box(.46, .06, .06, 0, .09, .31, navy, { jit: 0 });
  for (const d of [-1, 1]) s.box(.05, .16, .05, d * .19, -.05, .32, steel, panel);
  s.box(.2, .07, .24, 0, .42, .02, red, panel);
  s.box(.09, .2, .1, 0, .52, -.02, redD, { ...panel, r: [.2, 0, 0] });
  s.box(.52, .05, .48, 0, .12, 0, C(0xc7ccd2), { ...panel, jit: 0 });
}

/** A caparisoned warhorse with a lance couched along its right flank. */
export function warhorse(s: Soup) {
  s.box(.5, .46, 1.25, 0, .45, 0, brown, panel);
  s.box(.56, .16, .72, 0, .66, -.05, red, panel);
  s.box(.4, .34, .44, 0, .78, .58, brown, { ...panel, r: [-.18, 0, 0] });
  s.box(.34, .28, .4, 0, .92, .78, brownD, { ...panel, r: [.2, 0, 0] });
  s.box(.2, .14, .18, 0, .94, .99, brown, panel);
  for (const d of [-1, 1]) {
    s.box(.09, .15, .09, d * .2, 1.06, .7, cream, panel);
    s.box(.06, .07, .06, d * .2, 1.15, .7, brownD, { jit: 0 });
  }
  s.box(.12, .5, .12, 0, .72, .39, brownD, { ...panel, r: [.32, 0, 0] });
  s.box(.44, .14, .1, 0, .6, -.66, redD, panel);
  s.box(.14, .42, .14, 0, .58, -.72, brown, { ...panel, r: [-.4, 0, 0] });
  for (const d of [-1, 1]) {
    for (const z of [-.42, .36]) {
      s.box(.13, .52, .13, d * .28, .24, z, brownD, { ...panel, r: [d === z ? .1 : 0, 0, 0] });
      s.box(.16, .08, .2, d * .28, .02, z, navy, panel);
    }
    s.box(.07, .1, .68, d * .27, .42, .02, steel, panel);
  }
  // Couched lance: a long shaft, a steel tip and a small pennant.
  s.box(.055, .055, 1.95, .46, .8, .48, C(0xc9a06a), { ...panel, r: [-.09, 0, 0] });
  s.box(.08, .08, .26, .46, .86, 1.52, steel, { ...panel, r: [-.09, 0, 0] });
  s.box(.025, .22, .3, .43, .95, 1.06, red, { ...panel, r: [0, .18, 0] });
  s.box(.32, .14, .06, .46, .72, .36, yellow, { ...panel, jit: 0 });
}
