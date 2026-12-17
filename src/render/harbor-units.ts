import type { Soup } from './gfx';
import { C } from './palette';

const iron = C(0x374350), brass = C(0xe9ad46), oak = C(0xa9592c), pale = C(0xf9f3df), tar = C(0x211e29);
// A short coopered helmet with a raised brow, so the pirate's face stays visible.
export function barrelhelm(s: Soup) {
  s.cyl(.26, .38, 0, .48, -.02, oak, { n: 12 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const x = Math.sin(a) * .258, z = Math.cos(a) * .258 - .02;
    s.seg([x,.31,z], [x,.65,z], .009, .009, C(0x633625), { n: 4 });
    if (i % 2 === 0) s.box(.029,.031,.029,x * 1.07,.34,(z + .02) * 1.07 - .02,brass);
  }
  for (const y of [.34, .62]) s.cyl(.276,.064,0,y,-.02,iron,{ n: 12 });
  s.cyl(.226,.019,0,.674,-.02,C(0xde9954),{ n: 12 });
  s.box(.14,.097,.032,0,.495,.24,pale);
  for (const d of [-1,1]) {
    s.box(.035,.039,.018,d*.034,.5,.26,tar);
    s.box(.058,.16,.2,d*.213,.243,-.04,oak);
  }
  s.box(.077,.055,.034,0,.448,.24,pale);
}

export function seaCoat(s: Soup) {
  const navy = C(0x1b3652), sash = C(0xb12d32);
  s.box(.5,.52,.32,0,.26,0,navy);
  s.box(.24,.4,.027,0,.32,.163,pale);
  for (let i=0; i<3; i++) s.box(.235,.048,.02,0,.2 + .1*i,.18,sash);
  s.box(.54,.103,.36,0,.087,0,sash);
  s.box(.118,.083,.04,0,.085,.193,brass);
  for (const d of [-1,1]) {
    s.box(.15,.088,.32,d*.239,.496,0,brass);
    s.box(.032,.38,.035,d*.13,.33,.17,brass);
    for (let i=0; i<3; i++) s.box(.031,.031,.033,d*.19,.205+i*.104,.17,brass);
  }
}

// Local origin at the narrow tail grip, snout toward +Z.
export function shark(s: Soup) {
  const blue = C(0x477899), fin = C(0x2b526f), belly = C(0xd9f2ef);
  s.seg([0,0,-.16],[0,0,.51],.047,.192,blue,{ n: 8 });
  s.seg([0,0,.51],[0,0,.9],.193,.157,blue,{ n: 8 });
  s.seg([0,0,.9],[0,.018,1.09],.157,.065,blue,{ n: 8 });
  s.box(.245,.072,.53,0,-.126,.66,belly);
  s.box(.246,.051,.21,0,-.076,.939,C(0x632832));
  s.box(.203,.038,.21,0,-.116,.921,belly);
  s.seg([0,.137,.54],[0,.394,.426],.11,.008,fin,{n: 4});
  for (const d of [-1,1]) {
    s.seg([0,0,-.12],[0,d*.215,-.281],.071,.013,fin,{n: 4});
    s.seg([d*.133,-.036,.6],[d*.37,-.123,.37],.089,.008,blue,{n: 4});
    s.box(.035,.043,.05,d*.15,.034,.879,tar);
    s.box(.014,.013,.014,d*.17,.044,.891,pale);
    for (let i=0; i<3; i++) {
      s.box(.02,.077,.015,d*.18,.013,.62+i*.043,fin);
      s.box(.019,.03,.023,d*.122,-.064,.88+i*.055,pale);
    }
  }
}

export function barrel(s: Soup) {
  for (const side of [-1, 1]) {
    s.seg([0,0,0], [side * .55,0,0], .58, .51, oak, { n: 14 });
    s.seg([side * .34,0,0], [side * .44,0,0], .56, .55, iron, { n: 14 });
    s.seg([side * .55,0,0], [side * .57,0,0], .43, .43, C(0xd98c44), { n: 14 });
    for (let i = 0; i < 14; i++) {
      const y = Math.sin(i * Math.PI / 7), z = Math.cos(i * Math.PI / 7);
      s.seg([0,.581*y,.581*z], [side*.55,.51*y,.51*z], .009,.009, C(0x643621), { n: 4 });
    }
  }
}
export function rope(s: Soup) {
  s.seg([0,0,0], [0,1,0], .034,.034,C(0xcf914b), { n: 6 });
}
export function gull(s: Soup) {
  s.box(.42,.28,.66,0,2.08,0,pale);
  s.box(.31,.32,.32,0,2.26,.29,pale);
  s.box(.17,.09,.24,0,2.22,.53,brass);
  s.box(.28,.07,.35,0,2.12,-.43,iron);
  for (const d of [-1,1]) {
    s.box(.047,.065,.066,d*.156,2.29,.37,tar);
    s.box(.69,.085,.39,d*.49,2.18,0,pale);
    s.box(.55,.07,.29,d*.97,2.23,-.06,C(0xb4ccda));
    s.box(.33,.065,.22,d*1.31,2.18,-.13,iron);
    s.seg([d*.12,2,0],[d*.25,1.32,.05],.035,.04,brass);
  }
}
export function impcannon(s: Soup) {
  s.box(1.2,.36,1.4,0,.37,.43,oak);
  for (const d of [-1,1]) {
    s.seg([d*.54,.39,.36],[d*.72,.39,.36],.38,.38,iron,{ n: 10 });
    s.seg([d*.71,.39,.36],[d*.76,.39,.36],.19,.19,brass);
  }
  s.seg([0,.68,.24],[0,1.07,1.36],.47,.36,iron,{ n: 12 });
  s.seg([0,1,1.18],[0,1.09,1.4],.42,.42,brass,{ n: 12 });
  s.seg([0,1.09,1.4],[0,1.1,1.43],.32,.32,tar,{ n: 12 });
}
export function imp(s: Soup) {
  s.box(.55,.16,.22,0,1.22,.04,C(0x159b95));
  s.box(.18,.34,.08,.19,1.08,-.15,C(0x107975));
}

// Staggered courses with a chipped top and exposed mortar.
export function brickhelm(s: Soup) {
  const clay = [C(0xb55236), C(0xd16a42), C(0x964438), C(0xc45c40)];
  s.box(.50,.31,.44,0,.486,0,C(0xe5c6a0));
  for (let row=0; row<3; row++) {
    const y = .38 + row*.112;
    const widths = row===1 ? [.124,.25,.124] : [.256,.256];
    let left = -.264;
    for (const [i,w] of widths.entries()) {
      s.box(w,.098,.47,left+w/2,y,0,clay[(i+row)%4]);
      left += w+.014;
    }
  }
  s.box(.25,.068,.21,-.085,.682,-.035,clay[2]);
  s.box(.09,.04,.15,.101,.669,-.08,clay[1]);
}

export function utilityPole(s: Soup) {
  const porcelain = C(0xb8dfdc);
  s.seg([0,0,-.26],[0,0,1.22],.075,.096,oak,{n:8});
  for (const z of [-.2,.14,.81,1.14]) s.box(.176,.175,.047,0,0,z,iron);
  for (const z of [.88,1.08]) {
    s.box(.69,.079,.075,0,0,z,C(0x714329));
    for (const d of [-1,1]) {
      s.box(.046,.116,.046,d*.28,.06,z,iron);
      for(const y of [.097,.139]) s.box(.088,.03,.078,d*.28,y,z,porcelain);
    }
  }
  s.box(.158,.04,.12,0,.089,.55,brass);
  s.box(.053,.045,.075,0,.092,.55,tar);
}

export function workVest(s: Soup) {
  const denim = C(0x344c65), orange = C(0xcf5527);
  s.box(.60,.53,.38,0,.258,0,denim);
  for(const d of [-1,1]) {
    s.box(.215,.47,.413,d*.19,.31,0,orange);
    s.box(.222,.066,.424,d*.19,.352,0,pale);
    s.box(.08,.51,.435,d*.116,.275,0,tar);
    s.box(.088,.085,.028,d*.116,.32,.229,brass);
    s.box(.165,.142,.075,d*.235,.08,.188,oak);
    s.box(.177,.036,.085,d*.235,.128,.197,iron);
  }
  s.box(.64,.105,.436,0,.07,0,tar);
  s.box(.137,.078,.044,0,.07,.23,brass);
  s.box(.45,.27,.119,0,.28,-.263,oak);
}

export function passenger(s: Soup) {
  const green=C(0x879b66), jeans=C(0x263249);
  s.box(.185,.218,.14,0,0,0,C(0x973728));
  for(const d of [-1,1]) {
    s.box(.068,.13,.083,d*.058,-.146,.032,jeans);
    s.box(.066,.07,.18,d*.115,.035,.064,green);
    s.box(.076,.046,.11,d*.057,-.212,.064,tar);
  }
  s.box(.24,.057,.165,0,-.055,0,oak);
}
