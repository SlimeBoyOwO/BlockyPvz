import { L_WOOD, type Soup } from './gfx';
import { C } from './palette';

const ink = C(0x241b28), leather = C(0x613728), saddle = C(0xb76336), straw = C(0xe9b669);
const brass = C(0xffc449), scarlet = C(0xd53930), cream = C(0xffefd0), jade = C(0x239d91);
const denim = C(0x354d65), iron = C(0x48505c), plum = C(0x692c51);

function stetson(s: Soup, felt = saddle, band = jade) {
  s.box(.62,.04,.56,0,.357,.015,felt);
  for (const d of [-1,1]) {
    s.box(.11,.042,.52,d*.32,.383,.015,felt,{r:[0,0,d*.57]});
    s.box(.105,.052,.3,d*.116,.528,0,felt);
  }
  s.box(.41,.14,.38,0,.44,0,felt);
  s.box(.425,.052,.395,0,.406,0,band);
  s.box(.057,.057,.025,0,.41,.202,brass,{r:[0,0,.785]});
}

function vest(s: Soup, cloth = leather, scarf = scarlet) {
  s.box(.43,.45,.275,0,.28,0,cream);
  s.box(.46,.09,.31,0,.065,0,leather);
  s.box(.12,.075,.025,0,.067,.165,brass);
  s.box(.072,.04,.02,0,.067,.18,jade);
  for (const d of [-1,1]) {
    s.box(.166,.39,.305,d*.148,.306,0,cloth);
    s.box(.045,.26,.032,d*.085,.379,.162,saddle,{r:[0,0,-d*.3]});
    s.box(.113,.078,.031,d*.156,.21,.161,leather);
    s.box(.028,.028,.018,d*.156,.227,.184,brass);
    s.box(.134,.092,.16,d*.235,.49,0,cloth);
  }
  s.box(.39,.082,.365,0,.49,0,scarf);
  s.box(.167,.167,.041,0,.432,.181,scarf,{r:[0,0,.785]});
  s.box(.105,.09,.23,.17,.476,-.221,scarf,{r:[.25,-.35,0]});
}

function railTie(s: Soup) {
  s.box(.115,.11,.49,0,0,-.025,leather,{l:L_WOOD});
  s.box(.24,.217,1,0,0,.635,saddle,{l:L_WOOD});
  s.box(.221,.197,.016,0,0,1.14,straw);
  for (const z of [.21,.905]) {
    s.box(.265,.24,.102,0,0,z,iron);
    for (const x of [-.075,.075]) s.box(.044,.046,.05,x,.122,z,brass);
  }
  for (const d of [-1,1]) {
    s.box(.013,.036,.49,d*.12,.042,.55,leather);
    s.box(.013,.021,.29,d*.12,-.042,.48,straw);
  }
}

function upright(s: Soup) {
  const cherry = C(0x853831);
  s.box(1.06,1.13,.34,0,.69,.91,leather,{l:L_WOOD});
  s.box(1.16,.074,.42,0,1.28,.91,cherry);
  s.box(1.11,.027,.374,0,1.231,.91,brass);
  s.box(1.11,.106,.59,0,.159,.803,cherry);
  s.box(1.08,.086,.29,0,.836,.621,ink);
  for (let i=0;i<21;i++) {
    const x = (i-10)*.047;
    s.box(.044,.046,.242,x,.898,.623,cream);
    if (![2,6].includes(i%7)) s.box(.028,.045,.127,x+.023,.94,.68,ink);
  }
  for (const d of [-1,1]) {
    s.box(.09,1.04,.107,d*.5,.722,.708,cherry);
    s.box(.067,.696,.069,d*.5,.53,.548,leather);
    s.box(.089,.065,.282,d*.5,.903,.621,cherry);
    for (const z of [.58,1]) s.box(.095,.135,.132,d*.47,.075,z,iron);
    s.box(.04,.82,.235,d*.54,.692,.915,cherry);
    s.box(.042,.145,.145,d*.563,.846,.915,brass,{r:[.785,0,0]});
    s.box(.063,.038,.19,d*.059,.193,.501,brass);
  }
  for (const z of [.728,1.088]) {
    s.box(.84,.167,.027,0,1.104,z,cherry);
    for (let i=-2;i<=2;i++) s.box(.041,.14-.04*Math.abs(i),.042,i*.074,1.104,z,brass);
  }
}

function chicken(s: Soup) {
  s.box(.43,.38,.53,0,.39,0,cream);
  s.box(.33,.33,.33,0,.66,.208,cream);
  s.box(.17,.09,.16,0,.62,.431,brass);
  s.box(.092,.125,.086,0,.54,.379,scarlet);
  s.box(.078,.107,.26,0,.85,.19,scarlet);
  s.box(.08,.077,.09,0,.913,.21,scarlet);
  for (const d of [-1,1]) {
    s.box(.042,.068,.071,d*.16,.711,.29,ink);
    s.box(.105,.232,.375,d*.224,.385,-.049,straw,{r:[.27,0,0]});
    s.box(.113,.31,.145,d*.086,.536,-.282,denim,{r:[-.64,0,d*.28]});
  }
}

function keeper(s: Soup) {
  vest(s,jade,straw);
  for (const y of [.055,.132,.208]) s.box(.67,.071,.38,0,y,-.31,saddle,{l:L_WOOD});
  for (const d of [-1,1]) {
    s.box(.05,.235,.405,d*.296,.135,-.31,leather);
    s.box(.225,.167,.21,d*.14,.278,-.33,cream);
    s.box(.143,.16,.144,d*.223,.395,-.286,cream);
    s.box(.043,.056,.104,d*.223,.491,-.286,scarlet);
    s.box(.07,.05,.064,d*.32,.375,-.286,brass);
    s.box(.035,.035,.16,d*.244,.425,-.286,ink);
  }
}

function lamp(s: Soup) {
  s.box(.464,.15,.442,0,.392,0,brass);
  s.box(.517,.038,.579,0,.348,.044,saddle);
  s.box(.052,.06,.406,0,.468,0,straw);
  s.box(.481,.047,.461,0,.397,0,leather);
  s.box(.168,.156,.096,0,.427,.26,iron);
  s.box(.117,.109,.035,0,.427,.318,cream,{emis:1.35});
}

function bull(s: Soup) {
  s.box(.657,.551,1.083,0,.712,-.082,saddle);
  s.box(.702,.635,.41,0,.781,.296,leather);
  s.box(.556,.52,.5,0,.862,.583,leather);
  s.box(.454,.231,.23,0,.722,.826,C(0xe29375));
  s.box(.127,.278,.065,0,1.011,.821,cream);
  s.box(.706,.315,.445,0,.881,-.182,jade);
  s.box(.722,.055,.451,0,.761,-.182,straw);
  s.box(.478,.12,.394,0,1.041,-.182,leather);
  s.box(.058,.504,.068,0,.7,-.68,leather,{r:[.25,0,0]});
  s.box(.111,.204,.109,0,.415,-.753,ink);
  for (const d of [-1,1]) {
    s.box(.21,.099,.131,d*.33,.97,.546,saddle,{r:[0,0,d*.33]});
    s.box(.294,.109,.124,d*.353,1.09,.639,cream,{r:[0,0,d*.24]});
    s.box(.078,.229,.091,d*.502,1.219,.639,straw,{r:[0,0,-d*.26]});
    s.box(.094,.089,.092,d*.243,.941,.807,cream);
    s.box(.056,.067,.06,d*.263,.937,.837,ink);
    s.box(.068,.048,.025,d*.126,.756,.941,ink);
    s.box(.038,.108,.041,d*.054,.602,.946,brass);
    s.box(.028,.134,.134,d*.357,.903,-.18,scarlet,{r:[.785,0,0]});
  }
  s.box(.141,.039,.044,0,.554,.946,brass);
}

import {
  cart, streak, carthelm, sixgun,
  gsPelvis, gsTorso, gsHead, gsArmU, gsArmL, gsLeg, gsBoot,
} from './west-carts';
export const westParts = {
  cart, streak,
  gsPelvis, gsTorso, gsHead, gsArmU, gsArmL, gsLeg, gsBoot,
  vest, stetson, chicken, bull, lamp, keeper,
  ranchHat: (s: Soup) => stetson(s,straw,scarlet),
  railHat: (s: Soup) => stetson(s,ink,brass),
  railVest(s: Soup) {
    vest(s,denim,scarlet);
    for (const d of [-1,1]) {
      s.box(.22,.126,.322,d*.24,.475,0,leather);
      s.box(.226,.031,.326,d*.24,.468,0,brass);
      for (const z of [-.1,0,.1]) s.box(.038,.114,.031,d*.334,.38,z,straw);
    }
  },
  showVest: (s: Soup) => vest(s,plum,jade),
  showHat(s: Soup) {
    s.box(.554,.046,.52,0,.364,0,ink);
    s.box(.396,.236,.377,0,.478,0,plum);
    s.box(.43,.043,.4,0,.59,0,ink);
    s.box(.406,.053,.389,0,.421,0,brass);
    s.box(.067,.258,.047,.215,.536,.081,jade,{r:[-.43,0,-.32]});
  },
  minerVest: (s: Soup) => vest(s,iron,brass),
  dirt(s: Soup) {
    s.box(.58,.142,.77,0,.062,0,saddle);
    for (let i=0;i<10;i++) s.box(.175,.167,.195,.292*Math.cos(i*.628),.098,.39*Math.sin(i*.628),i%2 ? leather : straw,{r:[i,.6,i]});
  },
  foot(s: Soup) {
    s.box(.055,.212,.053,0,-.097,0,brass);
    s.box(.115,.05,.191,0,-.19,.046,brass);
  },
  hoof(s: Soup) {
    s.box(.168,.322,.184,0,-.143,0,leather);
    s.box(.13,.162,.139,0,-.349,0,straw);
    s.box(.158,.124,.194,0,-.459,.014,ink);
  },
  boot(s: Soup) {
    s.box(.112,.14,.115,0,-.06,0,denim);
    s.box(.142,.198,.15,0,-.207,0,leather);
    s.box(.16,.051,.165,0,-.123,0,saddle);
    s.box(.153,.084,.263,0,-.304,.051,saddle);
    s.box(.159,.038,.27,0,-.346,.05,ink);
    s.box(.184,.044,.044,0,-.254,-.021,brass);
  },
};

export const westAccessories = { railTie, upright, carthelm, sixgun };
