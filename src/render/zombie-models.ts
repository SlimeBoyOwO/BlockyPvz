import { Soup, L_PLASTER } from './gfx';
import { COL, C } from './palette';

const pixel = { l: L_PLASTER, jit: 0 };

export function headTrim(s: Soup, mummy: boolean) {
  if (mummy) {
    const skin = COL.linen, shade = COL.linenD;
    s.box(.372, .032, .39, 0, .303, -.001, COL.linenDD, { ...pixel, r: [0, 0, .085] });
    s.box(.366, .023, .385, 0, .116, -.002, shade, { ...pixel, r: [0, 0, -.065] });
    s.box(.04, .19, .026, .174, .126, .12, skin, { ...pixel, r: [0, 0, .22] });
    return;
  }
  {
    s.box(.381, .066, .389, 0, .321, 0, COL.tie, pixel);
    s.box(.316, .04, .287, 0, .369, 0, COL.tie, pixel);
    s.box(.07, .077, .067, .159, .307, -.163, COL.tie, pixel);
    s.box(.047, .122, .041, .18, .245, -.184, COL.tie, { ...pixel, r: [0, 0, .3] });
    s.box(.126, .115, .024, -.075, .215, .221, COL.shoe, pixel);
    s.box(.207, .019, .016, .043, .264, .218, COL.shoe, { ...pixel, r: [0, 0, .382] });
    s.box(.032, .052, .033, .2, .118, .028, COL.gold, pixel);
  }
}

// Stage costumes share a luminous equalizer motif, with different silhouettes.
export function stageHead(s: Soup, lead: boolean) {
  const ink = C(0x241842), neon = C(lead ? 0xff52bd : 0x54f9ee);
  const light = { ...pixel, emis: .85 };
  s.box(.41, .105, .39, 0, .36, 0, ink, pixel);
  if (lead) {
    for (let i = -2; i <= 2; i++) {
      const h = .23 - .065 * Math.abs(i);
      s.box(.087, h, .34, i * .088, .401 + h / 2, -.025, C(0x833ece), pixel);
      s.box(.087, .033, .35, i * .088, .41 + h, -.025, neon, light);
    }
    s.box(.407, .092, .04, 0, .222, .232, ink, pixel);
    for (const side of [-1, 1]) s.box(.144, .027, .02, side * .104, .234, .257, neon, light);
  } else {
    s.box(.37, .042, .18, 0, .324, .24, neon, light);
    s.box(.066, .04, .4, 0, .418, 0, COL.white, pixel);
  }
  for (const side of [-1, 1]) {
    s.box(.083, .182, .153, side * .213, .227, 0, ink, pixel);
    s.box(.025, .116, .099, side * .26, .227, 0, neon, light);
    s.box(.03, .057, .052, side * .267, .227, 0, ink, pixel);
  }
}

export function stageJacket(s: Soup, lead: boolean) {
  const fabric = C(lead ? 0x8830ae : 0x175f88), trim = C(lead ? 0xff57b3 : 0x56fff1);
  s.box(.435, .5, .28, 0, .27, 0, fabric, pixel);
  s.box(.45, .065, .295, 0, .067, 0, trim, { ...pixel, emis: .5 });
  for (const side of [-1, 1]) {
    s.box(.14, .115, .3, side * .225, .47, 0, lead ? COL.gold : COL.white, pixel);
    s.box(.062, .325, .04, side * .098, .357, .151, trim, { ...pixel, r: [0, 0, -side * .44], emis: .65 });
    for (let i = -1; i <= 1; i++) s.box(.022, .18 - .09 * Math.abs(i), .045, side * .219, .245, i * .072, trim, { ...pixel, emis: .8 });
  }
}

const lapis = C(0x193f81);
export function sunCrest(s: Soup) {
  s.box(.42, .1, .39, 0, .348, 0, lapis, pixel);
  s.box(.43, .035, .4, 0, .313, 0, COL.gold, pixel);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      s.box(.075, .12 + i * .047, .15, side * (.17 + i * .062), .393 + i * .04, -.065, i === 1 ? COL.teal : COL.gold, pixel);
    }
  }
  s.box(.26, .26, .26, 0, .524, 0, C(0xff7820), { ...pixel, emis: .55 });
  for (const a of [0, Math.PI / 2]) s.box(.272, .146, .146, 0, .524, 0, COL.sun, { ...pixel, r: [0, a, 0], emis: 1 });
  s.box(.09, .068, .112, 0, .168, .246, COL.gold, pixel);
  s.box(.066, .067, .052, 0, .13, .277, COL.goldD, pixel);
}

export const SOLAR_TIP = 1.86;
export function solarStaff(s: Soup) {
  s.box(.053, 1.64, .053, 0, .84, 0, lapis, pixel);
  for (const y of [.07, .99, 1.27, 1.59]) s.box(.081, .088, .081, 0, y, 0, COL.gold, pixel);
  s.box(.25, .071, .083, 0, 1.663, 0, COL.gold, pixel);
  for (const side of [-1, 1]) {
    s.box(.065, .19, .081, side * .138, 1.758, 0, COL.gold, pixel);
    s.box(.066, .081, .081, side * .138, 1.892, 0, COL.teal, pixel);
  }
  s.box(.144, .144, .144, 0, SOLAR_TIP, 0, COL.sun, { ...pixel, r: [0, 0, Math.PI / 4], emis: 1.5 });
}

export function pharaohMask(s: Soup) {
  s.box(.52, .153, .425, 0, .369, -.02, lapis, pixel);
  s.box(.43, .063, .38, 0, .469, -.02, COL.gold, pixel);
  s.box(.374, .283, .097, 0, .154, .207, COL.gold, pixel);
  s.box(.084, .17, .089, 0, -.03, .233, lapis, pixel);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) s.box(.111, .061, .41, side * (.206 + .01 * i), .34 - i * .061, .013, i % 2 ? lapis : COL.gold, pixel);
    s.box(.132, .053, .023, side * .094, .206, .26, lapis, pixel);
    s.box(.047, .029, .018, side * .083, .206, .278, COL.teal, { ...pixel, emis: 1 });
  }
  s.box(.107, .107, .063, 0, .358, .217, COL.teal, { ...pixel, r: [0, 0, Math.PI / 4] });
}

export function pharaohShell(s: Soup) {
  s.box(.5, .69, .364, 0, .15, 0, lapis, pixel);
  s.box(.566, .127, .402, 0, .426, 0, COL.gold, pixel);
  for (const y of [-.17, -.075, .29]) s.box(.518, .047, .387, 0, y, 0, COL.gold, pixel);
  for (const side of [-1, 1]) s.box(.04, .24, .399, side * .249, .114, 0, COL.teal, pixel);
  s.box(.158, .158, .044, 0, .167, .201, COL.gold, { ...pixel, r: [0, 0, Math.PI / 4] });
  s.box(.087, .105, .039, 0, .167, .237, COL.teal, pixel);
}

export function captainHat(s: Soup) {
  const dark = C(0x312a28);
  s.box(.525, .036, .43, 0, .39, 0, dark, pixel);
  s.box(.34, .13, .29, 0, .464, 0, dark, pixel);
  for (const side of [-1, 1]) {
    s.box(.168, .084, .04, side * .159, .437, .188, dark, pixel);
    s.box(.167, .017, .042, side * .159, .48, .188, COL.gold, pixel);
  }
  s.box(.164, .135, .043, 0, .466, .188, dark, pixel);
  s.box(.094, .062, .012, 0, .478, .215, COL.bone, pixel);
  s.box(.057, .025, .012, 0, .438, .215, COL.bone, pixel);
  for (const side of [-1, 1]) s.box(.021, .021, .01, side * .021, .475, .226, dark, pixel);
}
