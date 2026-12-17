import { cellX, cellZ } from '../core/config';
import { tracks } from '../sim/carts';
import { L_WOOD, type Soup } from './gfx';
import { C, COL } from './palette';

const steel = C(0x495467), silver = C(0xacb9bf), dark = C(0x302432), brass = C(0xffbd43);
export function addRailScene(s: Soup) {
  for (const t of tracks) {
    const x = cellX(t.col);
    for (let r=t.first; r<=t.last; r++) {
      const z = cellZ(r);
      for (const i of [-.75,-.25,.25,.75]) {
        s.box(1.55,.065,.20,x,.035,z+i,C(0x794232),{l:L_WOOD});
        for (const d of [-1,1]) s.box(.08,.05,.08,x+d*.62,.087,z+i,brass);
      }
      for (const d of [-1,1]) {
        s.box(.13,.073,2,x+d*.48,.1,z,steel);
        s.box(.085,.015,2,x+d*.48,.144,z,silver);
      }
    }
    for (const d of [-1,1]) s.box(1.52,.18,.12,x,.16,cellZ(d<0?t.first:t.last)+d*.93,C(0xaf3623));
  }
}
export function cart(s: Soup) {
  s.box(1.46,.15,1.45,0,.31,0,steel);
  s.box(1.32,.09,1.32,0,.42,0,C(0x75402a),{l:L_WOOD});
  for (const d of [-1,1]) {
    s.box(1.56,.22,.09,0,.37,d*.73,C(0xb84926));
    s.box(.09,.22,1.54,d*.73,.37,0,C(0xb84926));
    s.box(1.6,.055,.12,0,.51,d*.73,brass);
    s.box(.12,.055,1.6,d*.73,.51,0,brass);
    for (const k of [-1,1]) {
      s.cyl(.16,.21,d*.51,.27,k*.49,dark,{n:8,r:[0,0,Math.PI/2]});
      s.box(.11,.15,.14,d*.79,.35,k*.49,silver);
      s.box(.08,.08,.04,d*.57,.38,k*.79,brass);
    }
  }
}
export function carthelm(s: Soup) {
  s.box(.59,.24,.55,0,.48,0,steel);
  s.box(.66,.065,.61,0,.355,0,silver);
  s.box(.54,.065,.49,0,.62,0,dark);
  for (const d of [-1,1]) {
    s.box(.12,.21,.025,d*.21,.48,.28,silver);
    for (const k of [-1,1]) {
      s.cyl(.087,.075,d*.24,.66,k*.16,dark,{n:8,r:[0,0,Math.PI/2]});
      s.box(.04,.06,.06,d*.284,.66,k*.16,brass);
    }
  }
  s.box(.1,.1,.035,0,.48,.29,brass,{r:[0,0,.785]});
}
export function sixgun(s: Soup) {
  s.box(.11,.19,.105,0,0,0,C(0x814026));
  s.box(.12,.11,.39,0,.11,.13,steel);
  s.box(.16,.14,.14,0,.095,.06,brass);
  s.box(.13,.12,.055,0,.11,.32,silver);
}
const gsRed = C(0xc8332c), gsDarkRed = C(0x86211d), gsGold = C(0xffc449), gsCream = C(0xf0e2bf);
const gsInk = C(0x2b2230), gsJade = C(0x2a9d8f), gsLeather = C(0x5c3322), gsDark = C(0x281c1b);
const gsHat = C(0x342a28), gsHatD = C(0x241c1c), gsHair = C(0x3a2c24), gsTrouser = C(0x3a3140);
const gsCigar = C(0x6d3d22), gsEmber = C(0xff7a1a);

export function gsPelvis(s: Soup) {
  s.box(.36, .16, .24, 0, -.02, 0, gsTrouser);
  s.box(.39, .075, .27, 0, .055, 0, gsLeather);
  s.box(.12, .10, .035, 0, .055, .145, gsGold);
  s.box(.055, .055, .04, 0, .055, .16, gsDark, { r: [0, 0, .785] });
  for (let i = -2; i <= 2; i++) if (i) s.box(.032, .06, .03, i * .062, .058, .14, gsGold);
  for (const d of [-1, 1]) {
    s.box(.095, .27, .125, d * .235, -.05, -.01, gsLeather);
    s.box(.105, .05, .135, d * .235, .075, -.01, gsGold);
    s.box(.045, .05, .05, d * .235, -.195, -.01, gsGold);
  }
}

export function gsTorso(s: Soup) {
  s.box(.34, .46, .24, 0, .25, 0, gsCream);
  s.box(.86, .32, .44, 0, .43, 0, gsRed);
  s.box(.72, .40, .38, 0, .16, 0, gsRed);
  for (const d of [-1, 1]) s.box(.3, .055, .46, d * .44, .30, 0, gsRed, { r: [0, 0, -d * .38] });
  for (const z of [.228, -.228]) {
    s.box(.86, .065, .028, 0, .475, z, gsGold);
    s.box(.86, .03, .03, 0, .405, z, gsInk);
    s.box(.72, .055, .03, 0, .28, z, gsGold);
    s.box(.72, .035, .03, 0, .225, z, gsJade);
    s.box(.72, .035, .03, 0, .15, z, gsInk);
    for (let i = -5; i <= 5; i++)
      s.box(.04, .095, .036, i * .07, -.076, z * .84, gsGold, { r: [0, 0, i % 2 ? .08 : -.08] });
  }
  for (const d of [-1, 1]) {
    s.box(.028, .085, .42, d * .437, .445, 0, gsGold);
    s.box(.028, .045, .42, d * .437, .385, 0, gsInk);
    s.box(.028, .075, .36, d * .367, .24, 0, gsGold);
  }
  s.box(.22, .14, .04, 0, .49, .228, gsCream);
  s.box(.10, .18, .045, 0, .47, .235, gsInk, { r: [0, 0, .785] });
  s.box(.10, .18, .045, 0, .47, .235, gsInk, { r: [0, 0, -.785] });
  s.box(.095, .62, .03, .02, .30, .242, gsLeather, { r: [0, 0, .65] });
  for (let i = -2; i <= 2; i++)
    s.box(.05, .075, .035, .02 + i * .085, .30 + i * .055, .257, gsGold, { r: [0, 0, .65] });
}

export function gsHead(s: Soup) {
  const skin = COL.skin, skinD = COL.skinD;
  s.box(.14, .10, .14, 0, .01, 0, skinD);
  s.box(.36, .34, .31, 0, .22, 0, skin);
  s.box(.32, .13, .28, 0, .095, .015, skinD);
  s.box(.38, .10, .33, 0, .32, 0, skin);
  for (const d of [-1, 1]) {
    s.box(.055, .11, .085, d * .205, .20, 0, skin);
    s.box(.105, .075, .03, d * .095, .255, .158, gsInk);
    s.box(.045, .035, .025, d * .095, .255, .172, C(0xffb43c), { emis: 1.4 });
    s.box(.13, .032, .035, d * .095, .315, .17, gsHair, { r: [0, 0, -d * .18] });
    s.box(.16, .06, .05, d * .11, .17, .196, C(0x1c1614), { r: [0, 0, -d * .22] });
    s.box(.11, .05, .045, d * .225, .22, .19, C(0x1c1614), { r: [0, 0, -d * .72] });
    s.box(.06, .045, .04, d * .28, .265, .18, C(0x1c1614), { r: [0, 0, -d * 1.15] });
    s.box(.035, .14, .16, d * .182, .16, -.02, gsHair);
  }
  s.box(.08, .095, .095, 0, .21, .17, skin);
  s.box(.15, .07, .055, 0, .155, .195, C(0x1c1614));
  s.box(.075, .07, .04, 0, .065, .165, C(0x1c1614));
  s.box(.38, .22, .06, 0, .22, -.165, gsHair);
  // Big lit cigar jutting forward from the mouth.
  s.cyl(.048, .52, .09, .15, .45, gsCigar, { n: 6, r: [Math.PI / 2, 0, 0] });
  s.box(.105, .105, .045, .09, .15, .31, C(0xc99a3d));
  s.box(.10, .10, .045, .09, .15, .70, C(0x8a8178));
  s.box(.088, .088, .045, .09, .15, .735, gsEmber, { emis: 2.2 });
  // Compact tilted sombrero kept clear of the face so the cigar shows.
  s.box(.76, .05, .58, 0, .445, -.04, gsHat);
  s.box(.78, .026, .04, 0, .472, .252, gsGold);
  s.box(.78, .026, .04, 0, .472, -.332, gsGold);
  s.box(.04, .026, .60, .382, .472, -.04, gsGold);
  s.box(.04, .026, .60, -.382, .472, -.04, gsGold);
  s.box(.72, .05, .13, 0, .49, .275, gsHat, { r: [.38, 0, 0] });
  s.box(.72, .05, .13, 0, .49, -.355, gsHat, { r: [-.38, 0, 0] });
  s.box(.13, .05, .56, .41, .49, -.04, gsHat, { r: [0, 0, .38] });
  s.box(.13, .05, .56, -.41, .49, -.04, gsHat, { r: [0, 0, -.38] });
  s.box(.42, .24, .36, 0, .57, -.04, gsHat);
  s.box(.34, .16, .30, 0, .73, -.04, gsHat);
  s.box(.22, .06, .18, 0, .815, -.04, gsHatD);
  s.box(.445, .08, .385, 0, .505, -.04, gsRed);
  s.box(.11, .11, .035, 0, .505, .16, gsGold, { r: [0, 0, .785] });
  for (const d of [-1, 1]) s.box(.035, .035, .035, d * .13, .505, .155, gsGold);
}

export function gsArmU(s: Soup) {
  s.box(.17, .27, .17, 0, -.13, 0, gsRed);
  s.box(.18, .055, .18, 0, -.255, 0, gsGold);
  s.box(.185, .03, .185, 0, -.225, 0, gsInk);
  for (let i = -1; i <= 1; i++) s.box(.05, .075, .05, i * .055, -.29, 0, gsGold);
}

export function gsArmL(s: Soup) {
  s.box(.12, .20, .12, 0, -.10, 0, gsCream);
  s.box(.125, .045, .125, 0, -.19, 0, gsLeather);
  s.box(.035, .035, .035, 0, -.19, .07, gsGold);
  s.box(.105, .13, .105, 0, -.26, 0, COL.skin);
  s.box(.115, .065, .13, 0, -.315, .01, COL.skinD);
  for (let i = -1; i <= 1; i++) s.box(.03, .025, .09, i * .038, -.31, .075, COL.skinD);
}

export function gsLeg(s: Soup) {
  s.box(.145, .36, .15, 0, -.18, 0, gsTrouser);
  s.box(.165, .29, .035, 0, -.15, .082, gsLeather);
  s.box(.165, .29, .035, 0, -.15, -.082, gsLeather);
  s.box(.17, .04, .04, 0, -.015, .084, gsGold);
  for (let i = -1; i <= 1; i++) s.box(.035, .05, .04, i * .05, -.285, .088, gsGold);
}

export function gsBoot(s: Soup) {
  s.box(.14, .24, .15, 0, -.125, 0, gsLeather);
  s.box(.16, .07, .165, 0, -.045, 0, gsDark);
  s.box(.155, .045, .16, 0, -.25, 0, gsDark);
  s.box(.185, .095, .31, 0, -.325, .065, gsDark);
  s.box(.195, .035, .33, 0, -.372, .065, C(0x1d1514));
  s.box(.18, .045, .10, 0, -.34, -.065, gsDark);
  s.box(.11, .03, .045, 0, -.28, -.125, gsGold);
  s.box(.065, .065, .035, 0, -.28, -.16, gsGold, { r: [0, 0, .785] });
  s.box(.04, .04, .04, .055, -.28, -.15, C(0xbbc4c8));
}

export function streak(s: Soup) {
  s.box(.28,.09,.09,0,0,0,brass,{emis:1});
  s.box(.42,.04,.04,.28,0,0,C(0xffedb4),{emis:1});
}
