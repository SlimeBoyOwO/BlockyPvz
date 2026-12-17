import { makePoolnightPlant } from './poolnight-plants';
import * as THREE from 'three';
import type { Plant } from '../core/types';
import { HASH } from '../core/hash';
import { clamp, HPI, PI, TAU } from '../core/math';
import { R, MAT } from './state';
import { COL } from './palette';
import { Soup, L_EARTH, L_LEAF, L_PLASTER } from './gfx';
import { MC_DATA } from './mcdata';
import { buildMCModel, buildMCModelParts } from './mcbuild';
import { makeBlob } from './scenery';
import { makeBoomerang } from './boomerang';
import { CAM } from './camera';

// The generated block palette has no true pumpkin orange. Register a few local
// tints before any custom model is built; mcbuild reads MC_DATA.colors.
const MC_COLORS = MC_DATA.colors as Record<string, number>;
MC_COLORS.PUMPKIN_ORANGE = 0xe8892c;
MC_COLORS.PUMPKIN_DARK = 0xb85a1c;
MC_COLORS.PUMPKIN_LIGHT = 0xf6b84a;
MC_COLORS.MAGNET_PINK = 0xd67ab0;
MC_COLORS.MAGNET_PINK_DARK = 0x9c4b7f;
MC_COLORS.POT_CLAY = 0xc86f43;
MC_COLORS.POT_CLAY_D = 0x9d5334;
MC_COLORS.POT_CLAY_L = 0xe08a58;
MC_COLORS.POT_SOIL = 0x4a3324;
MC_COLORS.POT_SOIL_D = 0x2b1a10;
MC_COLORS.UMBRELLA_GREEN = 0x53a84a;
MC_COLORS.UMBRELLA_DARK = 0x2e773a;
MC_COLORS.UMBRELLA_LIGHT = 0x8ed45c;
MC_COLORS.GARLIC_CREAM = 0xf1e8d5;
MC_COLORS.GARLIC_SHADE = 0xd6c9b4;
MC_COLORS.GARLIC_PURPLE = 0xb69ac8;
MC_COLORS.GARLIC_DEEP = 0x8a6a9e;

export const PGEO: Record<string, THREE.BufferGeometry> = {};
export const MC_TEMPLATE: Record<string, any> = {};
export const MC_PLANT: Record<string, { name: string; scale: number; headParts: number[]; pivot: number[]; allHead?: boolean }> = {
  sniper: { name: '狙击射手', scale: .74, headParts: [5,6,7,8,9,10,11,12,13,14,15], pivot: [0,1.5,0] },
  boomerang: { name: '回旋镖射手', scale: .86, headParts: [], pivot: [0,1.405,0] },
  bean: { name: '巴豆', scale: .84, headParts: [], pivot: [0, .72, 0] },
  stack: { name: '裂甲射手', scale: .86, headParts: [], pivot: [0, .68, 0] },
  split: { name: '双向射手', scale: .86, headParts: [], pivot: [0, 1.1, 0] },
  frostmelon: { name: '冰瓜', scale: .88, headParts: [2], pivot: [0, .75, 0] },
  reed: { name: '电击芦苇', scale: 1.49, headParts: [4,5,6,7,8,9], pivot: [0, .68, 0] },
  pea: { name: '豌豆射手', scale: 0.74, headParts: [5], pivot: [0, 1.5, 0] },
  sun: { name: '向日葵', scale: 0.8, headParts: [5], pivot: [0, 1.375, 0] },
  wall: { name: '坚果墙', scale: 0.95, headParts: [0], pivot: [0, 1, 0] },
  potato: { name: '土豆地雷', scale: 1.0, headParts: [1], pivot: [0, 0.438, 0] },
  ice: { name: '冰冻生菜', scale: 1.0, headParts: [0], pivot: [0, 0.603, 0] },
  cherry: { name: '樱桃炸弹', scale: 0.95, headParts: [0, 1, 2, 3, 4], pivot: [0, 0.75, 0] },
  repeater: { name: '双发射手', scale: 0.74, headParts: [5], pivot: [0, 1.5, 0] },
  snowpea: { name: '寒冰射手', scale: 0.74, headParts: [5], pivot: [0, 1.5, 0] },
  chomp: { name: '大嘴花', scale: 0.8, headParts: [4], pivot: [0, 1.625, 0] },
  bonk: { name: '菜问', scale: 0.92, headParts: [0], pivot: [0, 0.82, 0] },
  cabbage: { name: '卷心菜投手', scale: 0.9, headParts: [0], pivot: [0, 0.75, 0] },
  kernel: { name: '玉米投手', scale: 0.9, headParts: [2], pivot: [0, 0.875, 0] },
  melon: { name: '西瓜投手', scale: 0.88, headParts: [2], pivot: [0, 0.75, 0] },
  gatling: { name: '机枪射手', scale: 0.74, headParts: [4, 5, 6], pivot: [0, 1.5, 0] },
  sunshroom: { name: '小阳光菇', scale: 0.92, headParts: [0], pivot: [0, 0.6875, 0] },
  puff: { name: '小喷菇', scale: 1.0, headParts: [1], pivot: [0, 0.65, 0] },
  fume: { name: '大喷菇', scale: 0.82, headParts: [1], pivot: [0, 1.1875, 0] },
  scare: { name: '胆小菇', scale: 0.92, headParts: [1], pivot: [0, 1.125, 0] },
  sweet: { name: '迷香菇', scale: .95, headParts: [0, 1, 2], pivot: [-0.0625, 1.0625, 0] },
  icebomb: { name: '寒冰菇', scale: 0.9, headParts: [1], pivot: [0, 1.125, 0] },
  doom: { name: '毁灭菇', scale: 0.95, headParts: [1], pivot: [0, 1.0414, 0] },
  hypno: { name: '魅惑菇', scale: 0.9, headParts: [1], pivot: [0, 1.4832, 0] },
  gravebuster: { name: '墓碑吞噬者', scale: 0.85, headParts: [0], pivot: [0, 1.1875, 0] },
  lily: { name: '莲叶', scale: 0.67, headParts: [12], pivot: [-0.5, 0.46, -0.42] },
  squash: { name: '倭瓜', scale: 1, headParts: [0], pivot: [0, 1.2, 0] },
  threepeater: { name: '三线射手', scale: .9, headParts: [6, 7, 8, 9, 10, 11], pivot: [0, 1.4, 0] },
  dragon: { name: '火龙草', scale: .92, headParts: [0], pivot: [0, 1.74, 0] },
  coconut: { name: '椰子加农炮', scale: .94, headParts: Array.from({length: 13}, (_, i) => i), pivot: [0, .9, 0] },
  spike: { name: '地刺', scale: .96, headParts: [0], pivot: [0, .12, 0] },
  steelspike: { name: '钢地刺', scale: .96, headParts: [0], pivot: [0, .12, 0] },
  kelp: { name: '缠绕水草', scale: .95, headParts: Array.from({ length: 64 }, (_, i) => i), pivot: [0, .45, 0] },
  jalapeno: { name: '火爆辣椒', scale: .92, headParts: Array.from({ length: 15 }, (_, i) => i), pivot: [0, .72, 0] },
  torchwood: { name: '火炬树桩', scale: .9, headParts: [0, 1, 2, 3], pivot: [0, 1.12, 0] },
  tallnut: { name: '高坚果', scale: 0.88, headParts: [0], pivot: [0, 1.6875, 0] },
  seashroom: { name: '水兵菇', scale: 1.0, headParts: [1], pivot: [0, .65, 0] },
  plantern: { name: '灯笼草', scale: 1.05, headParts: [0], pivot: [0, .95, 0] },
  cactus: { name: '仙人掌', scale: .98, headParts: [], allHead: true, pivot: [0, .85, 0] },
  blover: { name: '三叶草', scale: 1, headParts: [], pivot: [0, 1.06, 0] },
  starfruit: { name: '杨桃', scale: 1, headParts: Array.from({ length: 22 }, (_, i) => i + 3), pivot: [0, .27, 0] },
  pumpkin: { name: '南瓜头', scale: 1.0, headParts: [0], pivot: [0, .5, 0] },
  magnemush: { name: '磁力菇', scale: .95, headParts: Array.from({ length: 64 }, (_, i) => i), pivot: [0, .65, 0] },
  umbrella: { name: '叶子保护伞', scale: 1.0, headParts: [], allHead: true, pivot: [0, .95, 0] },
  garlic: { name: '大蒜', scale: 1.0, headParts: [], allHead: true, pivot: [0, .35, 0] },
  flowerpot: { name: '花盆', scale: 1.0, headParts: [], allHead: true, pivot: [0, .2, 0] },
};

// A lily pad in the same block-and-player-head idiom as the other plants:
// light-green tiles butted together (no overlapping tops), big block eyes
// and a small pink lotus head. The front-left tile is left out for the notch.
const LILY_PARTS: any[] = [
  { t: 'LIME_CONCRETE', p: [0, 0.19, 0], q: [0, 0, 0, 1], s: [1.25, 0.2, 1.25] },
  { t: 'LIME_CONCRETE', p: [0, 0.19, 0.8525], q: [0, 0, 0, 1], s: [1.25, 0.2, 0.455] },
  { t: 'LIME_CONCRETE', p: [0.265, 0.19, -0.8525], q: [0, 0, 0, 1], s: [0.72, 0.2, 0.455] },
  { t: 'LIME_CONCRETE', p: [0.8525, 0.19, 0], q: [0, 0, 0, 1], s: [0.455, 0.2, 1.25] },
  { t: 'LIME_CONCRETE', p: [-0.8525, 0.19, 0], q: [0, 0, 0, 1], s: [0.455, 0.2, 1.25] },
  { t: 'LIME_CONCRETE', p: [0.8525, 0.19, 0.8525], q: [0, 0, 0, 1], s: [0.455, 0.2, 0.455] },
  { t: 'LIME_CONCRETE', p: [-0.8525, 0.19, 0.8525], q: [0, 0, 0, 1], s: [0.455, 0.2, 0.455] },
  { t: 'LIME_CONCRETE', p: [0.8525, 0.19, -0.8525], q: [0, 0, 0, 1], s: [0.455, 0.2, 0.455] },
  // Big friendly eyes, in the same block idiom as the plants.
  { t: 'WHITE_CONCRETE', p: [-0.17, 0.305, 0.66], q: [0, 0, 0, 1], s: [0.3, 0.06, 0.24] },
  { t: 'WHITE_CONCRETE', p: [0.17, 0.305, 0.66], q: [0, 0, 0, 1], s: [0.3, 0.06, 0.24] },
  { t: 'BLACK_CONCRETE', p: [-0.11, 0.33, 0.7], q: [0, 0, 0, 1], s: [0.13, 0.045, 0.11] },
  { t: 'BLACK_CONCRETE', p: [0.11, 0.33, 0.7], q: [0, 0, 0, 1], s: [0.13, 0.045, 0.11] },
  { t: 'PLAYER_HEAD', p: [-0.5, 0.46, -0.42], q: [0, 0.223, 0, 0.975], s: [1.0, 0.78, 1.0], h: 44 },
];

// Three-peater: the peashooter stem on a wide crown, carrying three heads.
const THREE_PARTS: any[] = [
  { t: 'LIME_CONCRETE', p: [0, 0.4375, 0], q: [0, 1, 0, 0], s: [0.15, 0.8, 0.15] },
  { t: 'LIME_CONCRETE', p: [0, 0, 0], q: [0, 0.866, 0, -0.5], s: [0.4, 0.15, 0.85] },
  { t: 'LIME_TERRACOTTA', p: [0, 0.8125, 0], q: [0, 1, 0, 0], s: [0.2, 0.15, 0.2] },
  { t: 'LIME_CONCRETE', p: [0, 0, 0], q: [0, -0.3827, 0, 0.9239], s: [0.3999, 0.15, 0.8499] },
  ...[-1, 1].map(side => ({ t: 'LIME_CONCRETE', p: [0, .73, side * .32],
    q: [side * .465, 0, 0, .8853], s: [.14, .82, .14] })),
  ...[-1, 0, 1].flatMap(side => {
    const z = side * .7, yaw = -Math.PI / 4 - side * .09;
    return [
      { t: 'PLAYER_HEAD', p: [0, 1.4, z], q: [0, Math.sin(yaw), 0, Math.cos(yaw)], s: [1.12, 1.2, 1.76], h: 5 },
      { t: 'LIME_CONCRETE', p: [-.47, 1.23, z - side * .09], q: [0, 0, -.32, .9474], s: [.28, .12, .09] },
    ];
  }),
];

function block(t: string, x: number, y: number, z: number, w: number, h: number, d: number) {
  return { t, p: [x, y, z], s: [w, h, d], q: [0, 0, 0, 1] };
}

function eyes(y: number, z: number) {
  return [-1, 1].flatMap(side => [
    block('WHITE_CONCRETE', side * .17, y, z, .26, .26, .08),
    block('BLACK_CONCRETE', side * .14, y - .02, z + .05, .12, .17, .05),
  ]);
}

function spikeBed(steel: boolean) {
  const tip = steel ? 'IRON_BLOCK' : 'STRIPPED_BIRCH_LOG';
  const base = steel ? 'GRAY_CONCRETE' : 'BROWN_CONCRETE';
  return [block(base, 0,.16,0,1.56,.26,1.43), block(base,0,.15,0,1.76,.18,1.07),
    ...[-.52,0,.52].flatMap(x => [-.47,0,.47].flatMap(z => [
      block(tip,x,.36,z,.27,.19,.27), block(tip,x,steel ? .58 : .5,z,.12,steel ? .31 : .19,.12),
    ])), ...eyes(.19,.72)];
}
const leaves = [-1,1].flatMap(d => [block('GREEN_CONCRETE',0,.14,d*.4,.77,.2,.55),
  block('LIME_CONCRETE',d*.49,.22,0,.55,.2,.4)]);
// BD Engine stores row-major item matrices. Turn the authored face toward +X.
const reedParts = MC_DATA.reedParts.map(({ type, matrix }) => {
  const m = new THREE.Matrix4().fromArray(matrix).transpose().premultiply(new THREE.Matrix4().makeRotationY(PI));
  const pos = new THREE.Vector3(), rot = new THREE.Quaternion(), scale = new THREE.Vector3();
  m.decompose(pos, rot, scale);
  const head = type === 'PLAYER_HEAD';
  // BD item displays anchor a skull at its top face. Offset along its tilted
  // local Y so the small cap sits above the tall face, not inside it.
  if (head) pos.addScaledVector(new THREE.Vector3().setFromMatrixColumn(m, 1), -.25);
  return { t: type, p: pos.toArray(), q: rot.toArray(), s: scale.toArray(),
    h: head ? MC_DATA.reedHead : undefined, centered: true };
});
const peaHead = MC_DATA.models['豌豆射手'][5];
const rearHead = MC_DATA.models['双发射手'][5];
const CUSTOM_MODELS: Record<string, any[]> = {
  sniper: [
    ...MC_DATA.models['豌豆射手'],
    block('GREEN_CONCRETE',-.05,1.54,0,1.01,.19,.72),
    block('GREEN_TERRACOTTA',-.07,1.68,0,.8,.11,.57),
    block('BLACK_CONCRETE',.1,1.46,0,1.13,.07,.77),
    block('LIME_TERRACOTTA',-.08,1.75,0,.13,.06,.55),
    block('GRAY_CONCRETE',.95,1.18,0,1.14,.17,.17),
    block('GREEN_TERRACOTTA',.53,1.18,0,.23,.29,.29),
    block('BLACK_CONCRETE',1.48,1.18,0,.18,.24,.24),
    block('LIME_CONCRETE',1.36,1.18,0,.055,.2,.2),
    ...[-1,1].map(d=>block('GREEN_TERRACOTTA',-.31,1.34,d*.33,.27,.33,.095)),
  ],
  bean: [
    { t: 'PLAYER_HEAD', h: MC_DATA.beanHead, p: [0,.73,0], s: [1.85,2.12,1.7], q: [0,-Math.SQRT1_2,0,Math.SQRT1_2], centered: true },
    ...[-1,1].flatMap(d => [block('BLACK_CONCRETE',.435,.78,.19*d,.06,.19,.125),
      block('WHITE_CONCRETE',.47,.83,.19*d,.02,.065,.06)]), ...leaves,
  ],
  stack: [
    { ...peaHead, p: [0,.62,0], centered: true },
    block('GREEN_CONCRETE',-.4,.61,0,.18,.69,.61),
    ...[-1,1].map(d => block('LIME_CONCRETE',-.23,.46,d*.29,.44,.39,.09)),
    block('GREEN_CONCRETE',-.39,1.01,0,.1,.2,.11),
    block('LIME_CONCRETE',-.31,1.1,0,.22,.075,.09), ...leaves,
  ],
  split: [
    { ...peaHead, p:[.45,1.18,0], centered:true },
    { ...rearHead, p:[-.46,1.29,0], q:[0,Math.SQRT1_2,0,Math.SQRT1_2], centered:true },
    block('GREEN_CONCRETE',0,.59,0,.19,.92,.2),
    block('LIME_CONCRETE',0,.89,0,1.04,.2,.2), ...leaves,
  ],
  frostmelon: MC_DATA.models['西瓜投手'].map(part => part.h == null ? part :
    { ...part, h: (MC_DATA.iceHeads as Record<number,number>)[part.h] }),
  reed: reedParts,
  spike: spikeBed(false), steelspike: spikeBed(true),
  dragon: [
    { t: 'PLAYER_HEAD', h: MC_DATA.dragonHead, p: [0, 1.74, 0], s: [2.22, 2.22, 2.22], q: [0, -Math.SQRT1_2, 0, Math.SQRT1_2] },
    block('GREEN_CONCRETE', -.08, .52, 0, .32, .81, .32),
    ...[-1, 1].map(d => block('LIME_CONCRETE', -.08, .55, d * .25, .48, .14, .38)), ...leaves],
  coconut: [
    block('BROWN_CONCRETE',-.15,.92,0,1.18,1.07,1.1),
    block('DARK_OAK_WOOD',-.15,.92,0,.95,1.29,.85),
    block('BROWN_CONCRETE',-.16,.92,0,.96,.85,1.29),
    block('STRIPPED_BIRCH_LOG',.55,.95,0,.48,.89,.9),
    block('DARK_OAK_WOOD',.77,.95,0,.16,.73,.74),
    block('BLACK_CONCRETE',.86,.95,0,.06,.51,.52),
    ...[-1,1].flatMap(d => [block('WHITE_CONCRETE',.06,1.08,d*.64,.32,.31,.06),
      block('BLACK_CONCRETE',.14,1.08,d*.68,.15,.22,.05),
      block('LIME_CONCRETE',-.39,1.58,d*.21,.52,.13,.19)]),
    block('GREEN_CONCRETE',-.37,1.63,0,.21,.24,.21), ...leaves],
  kelp: (() => {
    const vines: any[] = [];
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 7 + .12;
      const c = Math.cos(a), sn = Math.sin(a);
      const bx = c * .34, bz = sn * .26;
      const h = .78 + (i % 4) * .11;
      vines.push(
        block('GREEN_CONCRETE', bx, .27, bz, .2, .5, .2),
        block('GREEN_TERRACOTTA', bx + c * .07, .55, bz + sn * .06, .18, .3, .18),
        block('LIME_CONCRETE', bx + c * .14, h * .95, bz + sn * .12, .16, .28, .16),
        block('GREEN_CONCRETE', bx + c * .21, h + .2, bz + sn * .18, .13, .22, .13),
        block('LIME_TERRACOTTA', bx + c * .28, h + .38, bz + sn * .23, .12, .15, .12),
      );
      if (i % 2 === 0) vines.push({
        t: 'RED_CONCRETE', p: [bx + c * .34, h + .5, bz + sn * .28],
        q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)], s: [.09, .18, .09],
      });
    }
    return [
      // Low mound with a dark central maw and warm glint, like the reference art.
      block('GREEN_TERRACOTTA', 0, .12, 0, 1.25, .14, .9),
      block('GREEN_CONCRETE', 0, .24, 0, 1.0, .22, .7),
      block('BLACK_CONCRETE', 0, .34, .18, .72, .42, .32),
      block('RED_CONCRETE', 0, .23, .37, .46, .12, .08),
      block('ORANGE_TERRACOTTA', 0, .29, .36, .28, .06, .06),
      ...vines,
      // Side tendrils curl outwards with small red thorns.
      block('LIME_CONCRETE', -.55, .34, .02, .3, .16, .16),
      block('LIME_TERRACOTTA', -.72, .46, .03, .26, .14, .14),
      block('GREEN_CONCRETE', -.85, .6, .02, .2, .12, .12),
      block('RED_CONCRETE', -.92, .72, .02, .08, .13, .08),
      block('LIME_CONCRETE', .55, .38, -.04, .28, .15, .15),
      block('LIME_TERRACOTTA', .7, .52, -.05, .24, .13, .13),
      block('GREEN_CONCRETE', .82, .66, -.04, .18, .12, .12),
      block('RED_CONCRETE', .88, .78, -.03, .08, .13, .08),
      block('GREEN_CONCRETE', -.18, 1.02, -.05, .14, .24, .14),
      block('LIME_CONCRETE', -.36, 1.18, -.04, .18, .12, .14),
      block('LIME_TERRACOTTA', -.54, 1.24, -.02, .14, .1, .12),
      block('RED_CONCRETE', -.63, 1.34, -.02, .08, .14, .08),
    ];
  })(),
  jalapeno: [
    block('RED_CONCRETE', 0, .91, 0, .86, .8, .7),
    block('RED_CONCRETE', -.1, .36, 0, .65, .3, .54),
    block('RED_CONCRETE', -.39, .17, 0, .48, .21, .34),
    block('ORANGE_TERRACOTTA', -.71, .23, 0, .18, .16, .2),
    block('GREEN_CONCRETE', 0, 1.36, 0, .62, .14, .53),
    block('LIME_TERRACOTTA', .05, 1.54, 0, .16, .24, .17),
    block('LIME_CONCRETE', .19, 1.69, 0, .28, .12, .16),
    ...eyes(.99, .36),
    block('BLACK_CONCRETE', 0, .69, .36, .49, .16, .07),
    block('WHITE_CONCRETE', 0, .72, .41, .38, .06, .04),
    ...[-1, 1].map(side => block('BLACK_CONCRETE', side * .24, 1.14, .41, .31, .08, .07)),
  ],
  torchwood: [
    block('RED_CONCRETE', 0, 1.33, 0, .85, .48, .68),
    block('ORANGE_TERRACOTTA', -.16, 1.69, 0, .4, .46, .4),
    block('ORANGE_TERRACOTTA', .33, 1.66, .04, .2, .29, .28),
    block('GOLD_NUGGET', .04, 1.44, .34, .38, .53, .14),
    { t: 'PLAYER_HEAD', h: MC_DATA.trunkHead, centered: true, p: [0,.58,0], s: [2,2.12,1.78], q: [0,1,0,0] },
    block('STRIPPED_BIRCH_LOG', 0, 1.13, 0, 1.05, .1, .95),
    ...[-1, 1].flatMap(side => [
      block('DARK_OAK_WOOD', side * .46, .53, .4, .14, 1.02, .18),
      block('BROWN_CONCRETE', side * .59, .14, .12, .26, .28, .86),
    ]),
    ...eyes(.73, .46),
    block('DARK_OAK_WOOD', 0, .36, .46, .55, .18, .08),
    block('GOLD_NUGGET', 0, .34, .51, .38, .06, .04),
  ],
  lily: LILY_PARTS,
  threepeater: THREE_PARTS,
  // Sea-shroom is the puff-shroom model with its cap swapped to the green atlas cell.
  seashroom: MC_DATA.models['小喷菇'].map((part: any) => {
    const h = (MC_DATA as any).seaHeads[part.h];
    return h === undefined ? { ...part } : { ...part, h };
  }),
  plantern: [
    // The main body is the glowing minecraft-heads lantern cube (custom head 129484),
    // smaller and turned so its face looks toward the zombies (+X).
    { t: 'PLAYER_HEAD', h: (MC_DATA as any).planternHead, p: [0, .95, 0], s: [1.7, 1.7, 1.7], q: [0, -Math.SQRT1_2, 0, Math.SQRT1_2], centered: true },
    block('GREEN_CONCRETE', 0, .27, 0, .15, .54, .15),
    block('GREEN_CONCRETE', -.29, .1, 0, .42, .12, .28),
    block('GREEN_CONCRETE', .29, .1, 0, .42, .12, .28),
    block('LIME_CONCRETE', -.33, .18, 0, .26, .09, .22),
    block('LIME_CONCRETE', .33, .18, 0, .26, .09, .22),
    block('POLISHED_BLACKSTONE', 0, .5, 0, .34, .1, .34),
  ],
  cactus: [
    block('GREEN_CONCRETE', 0, .85, 0, .64, 1.46, .58),
    block('GREEN_CONCRETE', 0, 1.63, 0, .52, .22, .46),
    block('GREEN_CONCRETE', 0, .95, -.53, .34, .78, .3),
    block('LIME_CONCRETE', 0, .7, -.4, .32, .2, .32),
    block('GREEN_CONCRETE', 0, .82, .53, .34, .58, .3),
    block('LIME_CONCRETE', 0, .62, .4, .32, .2, .32),
    block('LIME_TERRACOTTA', -.14, .85, .3, .06, 1.3, .04),
    block('LIME_TERRACOTTA', .16, .85, .3, .06, 1.3, .04),
    block('LIME_TERRACOTTA', 0, .85, -.3, .26, 1.3, .04),
    // Layered square petals and small pollen blocks replace the old cap.
    ...[-1, 1].flatMap(d => [
      block('RED_CONCRETE', d * .18, 1.79, 0, .22, .13, .22),
      block('RED_CONCRETE', 0, 1.81, d * .18, .23, .13, .2),
      block('RED_CONCRETE', d * .12, 1.88, d * .1, .18, .12, .16),
      block('GREEN_CONCRETE', d * .1, 1.99, -.04, .035, .15, .035),
      block('YELLOW_WOOL', d * .1, 2.07, -.04, .065, .065, .065),
    ]),
    block('YELLOW_WOOL', 0, 1.89, 0, .12, .1, .12),
    block('WHITE_CONCRETE', .335, 1.34, .1, .05, .17, .15),
    block('BLACK_CONCRETE', .365, 1.34, .1, .03, .1, .09),
    block('WHITE_CONCRETE', .335, 1.34, -.1, .05, .17, .15),
    block('BLACK_CONCRETE', .365, 1.34, -.1, .03, .1, .09),
    // A rectangular projecting snout with a hollow-looking square lip.
    block('GREEN_CONCRETE', .43, 1.06, 0, .24, .22, .23),
    block('BLACK_CONCRETE', .564, 1.06, 0, .025, .17, .17),
    block('LIME_CONCRETE', .59, 1.18, 0, .09, .07, .3),
    block('LIME_CONCRETE', .59, .94, 0, .09, .07, .3),
    block('LIME_CONCRETE', .59, 1.06, -.115, .09, .17, .07),
    block('LIME_CONCRETE', .59, 1.06, .115, .09, .17, .07),
    block('LIME_CONCRETE', -.35, 1.12, .12, .03, .06, .06),
  ],
  starfruit: [
    block('GREEN_CONCRETE', 0, .08, -.5, .22, .08, .34),
    block('LIME_CONCRETE', -.48, .08, .34, .28, .08, .22),
    block('GREEN_CONCRETE', .5, .08, .32, .26, .08, .22),
    block('YELLOW_WOOL', 0, .27, 0, .7, .24, .7),
    ...[0, 1, 2, 3, 4].flatMap(i => {
      const a = i * Math.PI * 2 / 5;
      const c = Math.cos(a), sn = Math.sin(a);
      const q = [0, -Math.sin(a / 2), 0, Math.cos(a / 2)];
      return [
        { t: 'YELLOW_WOOL', p: [c * .38, .27, sn * .38], q, s: [.46, .24, .4] },
        { t: 'YELLOW_WOOL', p: [c * .64, .25, sn * .64], q, s: [.3, .2, .28] },
      ];
    }),
    // Retain the original flat fruit, changing only its top-facing expression.
    ...[-1, 1].flatMap(d => [
      block('BLACK_CONCRETE', d * .135, .399, -.12, .19, .025, .23),
      block('WHITE_CONCRETE', d * .135, .419, -.12, .16, .025, .20),
      block('BLACK_CONCRETE', d * .135 + .025, .44, -.095, .075, .025, .11),
      block('WHITE_CONCRETE', d * .135 + .012, .458, -.125, .032, .018, .035),
      { t: 'BLACK_CONCRETE', p: [d * .055, .413, .14],
        q: [0, -Math.sin(d * .28 / 2), 0, Math.cos(d * .28 / 2)], s: [.13, .025, .035] },
    ]),
    block('WHITE_CONCRETE', .025, .431, .17, .05, .025, .07),
  ],
  pumpkin: (() => {
    const corner = (x: number, z: number, y: number, s: number, h: number, d: number) => {
      const a = (x * z > 0 ? Math.PI / 4 : -Math.PI / 4) / 2;
      return { t: 'PUMPKIN_ORANGE', p: [x, y, z], q: [0, Math.sin(a), 0, Math.cos(a)], s: [s, h, d] };
    };
    return [
      // Hollow shell: the three stepped rings form thick walls around an open
      // interior, with a floor under it and an open rim at the top.
      block('PUMPKIN_DARK', 0, .05, 0, 1.0, .08, 1.0),
      block('PUMPKIN_ORANGE', 0, .46, .72, 1.4, .4, .22),
      block('PUMPKIN_ORANGE', 0, .46, -.72, 1.4, .4, .22),
      block('PUMPKIN_ORANGE', -.72, .46, 0, .22, .4, 1.26),
      block('PUMPKIN_ORANGE', .72, .46, 0, .22, .4, 1.26),
      corner(.56, .56, .46, .44, .4, .22),
      corner(-.56, .56, .46, .44, .4, .22),
      corner(.56, -.56, .46, .44, .4, .22),
      corner(-.56, -.56, .46, .44, .4, .22),
      block('PUMPKIN_ORANGE', 0, .7, .62, 1.1, .22, .2),
      block('PUMPKIN_ORANGE', 0, .7, -.62, 1.1, .22, .2),
      block('PUMPKIN_ORANGE', -.62, .7, 0, .2, .22, .96),
      block('PUMPKIN_ORANGE', .62, .7, 0, .2, .22, .96),
      corner(.48, .48, .7, .34, .22, .2),
      corner(-.48, .48, .7, .34, .22, .2),
      corner(.48, -.48, .7, .34, .22, .2),
      corner(-.48, -.48, .7, .34, .22, .2),
      block('PUMPKIN_ORANGE', 0, .18, .6, 1.15, .34, .2),
      block('PUMPKIN_ORANGE', 0, .18, -.6, 1.15, .34, .2),
      block('PUMPKIN_ORANGE', -.6, .18, 0, .2, .34, 1.0),
      block('PUMPKIN_ORANGE', .6, .18, 0, .2, .34, 1.0),
      corner(.48, .48, .18, .36, .34, .2),
      corner(-.48, .48, .18, .36, .34, .2),
      corner(.48, -.48, .18, .36, .34, .2),
      corner(-.48, -.48, .18, .36, .34, .2),
      // Open top rim (no lid) so plants are visible inside.
      block('PUMPKIN_ORANGE', 0, .86, .62, 1.16, .12, .16),
      block('PUMPKIN_ORANGE', 0, .86, -.62, 1.16, .12, .16),
      block('PUMPKIN_ORANGE', -.62, .86, 0, .16, .12, 1.08),
      block('PUMPKIN_ORANGE', .62, .86, 0, .16, .12, 1.08),
      corner(.48, .48, .86, .34, .12, .16),
      corner(-.48, .48, .86, .34, .12, .16),
      corner(.48, -.48, .86, .34, .12, .16),
      corner(-.48, -.48, .86, .34, .12, .16),
      block('PUMPKIN_DARK', 0, .8, .53, 1.04, .1, .05),
      block('PUMPKIN_DARK', 0, .8, -.53, 1.04, .1, .05),
      block('PUMPKIN_DARK', -.53, .8, 0, .05, .1, .96),
      block('PUMPKIN_DARK', .53, .8, 0, .05, .1, .96),
      block('GREEN_CONCRETE', 0, 1.0, -.42, .18, .26, .18),
      block('GREEN_CONCRETE', .17, 1.08, -.44, .22, .07, .08),
      // Jack-o'-lantern face on the front wall.
      block('BLACK_CONCRETE', -.25, .5, .845, .22, .2, .05),
      block('BLACK_CONCRETE', .25, .5, .845, .22, .2, .05),
      block('BLACK_CONCRETE', -.22, .34, .845, .22, .14, .05),
      block('BLACK_CONCRETE', 0, .3, .845, .18, .2, .05),
      block('BLACK_CONCRETE', .22, .34, .845, .22, .14, .05),
      block('PUMPKIN_LIGHT', -.54, .46, .84, .12, .38, .025),
      block('PUMPKIN_LIGHT', .54, .46, .84, .12, .38, .025),
      block('PUMPKIN_DARK', -.34, .46, .85, .05, .42, .025),
      block('PUMPKIN_DARK', .34, .46, .85, .05, .42, .025),
      block('PUMPKIN_DARK', .84, .46, .4, .025, .42, .05),
      block('PUMPKIN_DARK', -.84, .46, .4, .025, .42, .05),
    ];
  })(),
  magnemush: [
    // Small stem and pink collar under the horseshoe magnet.
    block('MUSHROOM_STEM', 0, .12, 0, .12, .24, .12),
    block('LIME_CONCRETE', 0, .27, 0, .3, .1, .24),
    block('MAGNET_PINK', 0, .4, 0, .52, .16, .44),
    block('MAGNET_PINK_DARK', 0, .33, 0, .42, .08, .36),
    // Red horseshoe body with steel tips, open toward the sky.
    block('RED_CONCRETE', 0, .62, 0, .82, .3, .34),
    block('RED_CONCRETE', -.34, .8, 0, .2, .5, .34),
    block('RED_CONCRETE', .34, .8, 0, .2, .5, .34),
    block('RED_CONCRETE', -.3, .5, 0, .18, .2, .32),
    block('RED_CONCRETE', .3, .5, 0, .18, .2, .32),
    block('IRON_BLOCK', -.34, 1.1, 0, .24, .16, .36),
    block('IRON_BLOCK', .34, 1.1, 0, .24, .16, .36),
    block('GRAY_CONCRETE', -.34, 1.19, 0, .18, .06, .24),
    block('GRAY_CONCRETE', .34, 1.19, 0, .18, .06, .24),
    block('RED_CONCRETE', 0, .62, -.18, .55, .12, .03),
    // Eyes sit on the magnet's face, as in the reference.
    block('BLACK_CONCRETE', -.13, .72, .185, .1, .12, .04),
    block('BLACK_CONCRETE', .13, .72, .185, .1, .12, .04),
    block('WHITE_CONCRETE', -.13, .75, .205, .03, .035, .02),
    block('WHITE_CONCRETE', .13, .75, .205, .03, .035, .02),
  ],
  umbrella: [
    // Stem with a small friendly face.
    block('UMBRELLA_DARK', 0, .45, 0, .24, .9, .24),
    block('LIME_CONCRETE', -.34, .15, .02, .5, .11, .3),
    block('LIME_CONCRETE', .34, .15, .02, .5, .11, .3),
    block('GREEN_CONCRETE', 0, .13, .32, .32, .1, .44),
    // Broad layered leaf canopy.
    block('UMBRELLA_DARK', 0, 1.0, 0, 1.16, .12, 1.16),
    block('UMBRELLA_GREEN', 0, 1.1, 0, 1.36, .13, 1.36),
    block('UMBRELLA_GREEN', -.52, 1.19, 0, .44, .13, 1.02),
    block('UMBRELLA_GREEN', .52, 1.19, 0, .44, .13, 1.02),
    block('UMBRELLA_GREEN', 0, 1.19, -.52, 1.02, .13, .44),
    block('UMBRELLA_GREEN', 0, 1.19, .52, 1.02, .13, .44),
    block('UMBRELLA_LIGHT', 0, 1.24, 0, .72, .12, .72),
    block('UMBRELLA_LIGHT', 0, 1.32, 0, .38, .1, .38),
    // Leaf ribs and a little top bud.
    block('UMBRELLA_DARK', 0, 1.205, 0, .16, .16, 1.38),
    block('UMBRELLA_DARK', 0, 1.205, 0, 1.38, .16, .16),
    block('UMBRELLA_LIGHT', 0, 1.41, 0, .16, .12, .16),
    // Face on the front of the stem.
    block('WHITE_CONCRETE', -.075, .62, .125, .11, .11, .035),
    block('WHITE_CONCRETE', .075, .62, .125, .11, .11, .035),
    block('BLACK_CONCRETE', -.07, .615, .15, .055, .075, .025),
    block('BLACK_CONCRETE', .07, .615, .15, .055, .075, .025),
  ],
  garlic: [
    block('GARLIC_SHADE', 0, .1, 0, .94, .2, .88),
    block('GARLIC_CREAM', 0, .3, 0, 1.0, .28, .94),
    block('GARLIC_CREAM', -.3, .48, 0, .34, .38, .72),
    block('GARLIC_CREAM', .3, .48, 0, .34, .38, .72),
    block('GARLIC_CREAM', 0, .48, .22, .42, .38, .6),
    block('GARLIC_SHADE', 0, .56, -.18, .66, .34, .62),
    block('GARLIC_CREAM', 0, .73, 0, .56, .22, .54),
    block('GARLIC_CREAM', 0, .88, 0, .28, .2, .28),
    block('GARLIC_SHADE', 0, 1.0, 0, .14, .12, .14),
    block('GARLIC_PURPLE', -.4, .46, 0, .07, .36, .54),
    block('GARLIC_PURPLE', .4, .46, 0, .07, .36, .54),
    block('GARLIC_DEEP', 0, .82, .18, .1, .22, .1),
    // Prominent eyes sit in front of the bulb face, with a small mouth below.
    block('WHITE_CONCRETE', -.18, .57, .545, .17, .17, .05),
    block('WHITE_CONCRETE', .18, .57, .545, .17, .17, .05),
    block('BLACK_CONCRETE', -.16, .56, .58, .085, .12, .035),
    block('BLACK_CONCRETE', .16, .56, .58, .085, .12, .035),
    block('WHITE_CONCRETE', -.18, .605, .596, .035, .035, .015),
    block('WHITE_CONCRETE', .18, .605, .596, .035, .035, .015),
    block('BLACK_CONCRETE', 0, .36, .485, .18, .05, .03),
  ],
  flowerpot: [
    // Chunky thrown-clay body with a broad lip and a recessed dark soil bed.
    block('POT_CLAY_D', 0, .055, 0, .78, .11, .78),
    block('POT_CLAY', 0, .16, 0, .98, .14, .98),
    block('POT_CLAY', 0, .28, 0, 1.1, .16, 1.1),
    block('POT_CLAY', 0, .37, 0, 1.2, .1, 1.2),
    // Four rim walls leave the soil bed open in the middle.
    block('POT_CLAY_L', 0, .455, .58, 1.3, .15, .16),
    block('POT_CLAY_L', 0, .455, -.58, 1.3, .15, .16),
    block('POT_CLAY_L', -.57, .455, 0, .16, .15, 1.02),
    block('POT_CLAY_L', .57, .455, 0, .16, .15, 1.02),
    // Inner lip shadow.
    block('POT_CLAY_D', 0, .405, .49, 1.0, .06, .05),
    block('POT_CLAY_D', 0, .405, -.49, 1.0, .06, .05),
    block('POT_CLAY_D', -.49, .405, 0, .05, .06, .94),
    block('POT_CLAY_D', .49, .405, 0, .05, .06, .94),
    // Soil: medium brown around the rim, darker and deeper toward the centre.
    block('POT_SOIL', 0, .43, 0, 1.0, .06, 1.0),
    block('POT_SOIL_D', 0, .455, 0, .72, .04, .72),
    block('POT_SOIL_D', 0, .465, 0, .4, .03, .4),
    // Eyes on the front belly.
    block('WHITE_CONCRETE', -.2, .3, .556, .17, .17, .045),
    block('WHITE_CONCRETE', .2, .3, .556, .17, .17, .045),
    block('BLACK_CONCRETE', -.18, .29, .585, .085, .115, .035),
    block('BLACK_CONCRETE', .18, .29, .585, .085, .115, .035),
  ],
};
export const CLASSIC_MODELS = !!HASH.classic;

export interface PlantView {
  group: THREE.Group;
  head: THREE.Object3D;
  headBase: THREE.Vector3;
  mcS: number;
  mc: boolean;
  visual?: THREE.Object3D;
  chewVis?: THREE.Object3D;
  growVis?: THREE.Object3D;
  growHead?: THREE.Object3D;
  growBase?: THREE.Vector3;
  growS?: number;
  canopy?: {
    mesh: THREE.Object3D; base: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3;
    dx?: number; dz?: number; spread?: number; lift?: number; tilt?: number; ex?: number; ez?: number;
  }[];
  fearVis?: THREE.Object3D;
  fearHead?: THREE.Object3D;
  fearBase?: THREE.Vector3;
  fearS?: number;
  normalVis?: THREE.Object3D;
  normalHead?: THREE.Object3D;
  normalBase?: THREE.Vector3;
  normalS?: number;
  tiers?: THREE.Object3D[];
  mound?: THREE.Mesh;
  baseY: number;
  baseZ: number;
}

function leafS(S: Soup, x: number, y: number, z: number, yaw: number, len: number, col: number[]) {
  S.ico(len * 0.55, x + Math.cos(yaw) * len * 0.48, y, z + Math.sin(yaw) * len * 0.48, col,
    { sc: [1, 0.12, 0.4], r: [0, -yaw, 0.08], l: L_LEAF, jit: 0.08, uvs: 0.8 });
}

export function initPlantTemplates() {
  {
    const S = new Soup();
    S.seg([0, 0.02, 0], [0, 0.74, 0.02], 0.075, 0.042, COL.stem, { n: 6, l: L_LEAF, uvs: 0.8 });
    for (let i = 0; i < 4; i++) {
      const a = i * HPI + 0.4;
      leafS(S, 0, 0.21 + (i & 1) * 0.04, 0, a, 0.36, i & 1 ? COL.leaf : COL.leafL);
    }
    for (const s of [-1, 1]) leafS(S, 0, 0.5, 0.01, s > 0 ? 1.1 : PI - 1.1, 0.28, COL.leaf);
    PGEO.peaStem = S.build();
  }
  {
    const S = new Soup();
    S.sph(0.225, 0, 0, 0, COL.peaHead, { sc: [1, 1.02, 0.97], l: L_LEAF, smooth: false, rough: 0.8, uvs: 0.8 });
    S.cyl(0.128, 0.3, 0, -0.015, 0.3, COL.peaHead, { n: 8, rt: 0.94, r: [HPI, 0, 0], l: L_LEAF, rough: 0.78, uvs: 0.8 });
    S.cyl(0.15, 0.06, 0, -0.015, 0.46, COL.peaDark, { n: 8, rt: 1.04, r: [HPI, 0, 0], l: L_LEAF, jit: 0, uvs: 0.8 });
    S.cyl(0.078, 0.02, 0, -0.015, 0.492, COL.eye, { n: 8, r: [HPI, 0, 0], jit: 0 });
    for (const s of [-1, 1]) {
      S.sph(0.06, s * 0.11, 0.07, 0.14, COL.eye, { sc: [1, 1.15, 0.55], l: L_PLASTER, smooth: false, jit: 0, uvs: 1 });
      S.box(0.03, 0.04, 0.022, s * 0.11, 0.06, 0.19, COL.pupil, { l: L_PLASTER, jit: 0 });
      S.box(0.07, 0.022, 0.02, s * 0.11, 0.112, 0.177, COL.peaDark, { r: [0, 0, s * 0.12], l: L_PLASTER, jit: 0.03 });
    }
    S.seg([0, 0.15, -0.12], [0, 0.33, -0.3], 0.026, 0.014, COL.stem, { n: 5, l: L_LEAF });
    leafS(S, 0, 0.33, -0.28, PI - 0.3, 0.24, COL.leafL);
    PGEO.peaHead = S.build();
  }
  {
    const S = new Soup();
    S.seg([0, 0.02, 0], [0, 0.92, 0.02], 0.06, 0.04, COL.stem, { n: 6, l: L_LEAF, uvs: 0.8 });
    for (const s of [-1, 1]) leafS(S, 0, 0.25 + s * 0.03, 0, s > 0 ? 0.3 : PI - 0.3, 0.38, COL.leaf);
    for (const s of [-1, 1]) leafS(S, 0, 0.52, 0.01, s > 0 ? 1.1 : PI - 1.1, 0.3, COL.leaf);
    PGEO.sunStem = S.build();
  }
  {
    const S = new Soup();
    S.cyl(0.235, 0.1, 0, 0, -0.03, COL.center, { n: 12, r: [HPI, 0, 0], rt: 0.92, l: L_EARTH, uvs: 0.7 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      S.ico(0.075, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, i % 2 ? COL.petal : COL.petalL, { sc: [0.62, 1, 0.55], r: [0, 0, a - HPI], l: L_LEAF, jit: 0.03, uvs: 1 });
    }
    S.cyl(0.205, 0.07, 0, 0, 0.045, COL.centerL, { n: 12, r: [HPI, 0, 0], rt: 0.95, l: L_EARTH, uvs: 1 });
    S.cyl(0.15, 0.02, 0, 0, 0.085, COL.center, { n: 10, r: [HPI, 0, 0], rt: 1.05, l: L_EARTH, jit: 0 });
    for (const s of [-1, 1]) {
      S.sph(0.038, s * 0.068, 0.035, 0.1, COL.eye, { sc: [1, 1.05, 0.4], l: L_PLASTER, smooth: false, jit: 0 });
      S.sph(0.018, s * 0.068, 0.032, 0.12, COL.pupil, { sc: [1, 1.1, 0.4], l: L_PLASTER, smooth: false, jit: 0 });
    }
    S.box(0.085, 0.022, 0.02, 0, -0.06, 0.105, COL.pupil, { l: L_PLASTER, jit: 0 });
    for (const s of [-1, 1]) S.box(0.028, 0.022, 0.02, s * 0.062, -0.045, 0.105, COL.pupil, { l: L_PLASTER, jit: 0 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      S.box(0.018, 0.018, 0.018, Math.cos(a) * 0.11, Math.sin(a) * 0.11 - 0.14, 0.1, COL.center, { l: L_EARTH, jit: 0 });
    }
    PGEO.sunHead = S.build();
  }
  {
    const S = new Soup();
    S.sph(0.27, 0, 0.02, 0, COL.earth, { sc: [1.12, 0.38, 1.12], l: L_EARTH, rough: 0.98, uvs: 0.7 });
    S.ico(0.06, 0.05, 0.16, 0.04, COL.leaf, { sc: [1, 0.38, 0.7], l: L_LEAF, jit: 0.1 });
    PGEO.mound = S.build();
  }
  for (const kind in MC_PLANT) {
    if (kind === 'blover') {
      MC_TEMPLATE[kind] = makePoolnightPlant(kind, MC_PLANT[kind].scale);
      continue;
    }
    if (kind === 'boomerang') {
      MC_TEMPLATE[kind] = makeBoomerang(MC_PLANT[kind].scale);
      continue;
    }
    if (CUSTOM_MODELS[kind]) continue;
    const def = MC_PLANT[kind];
    try {
      const m = buildMCModel(def.name, { scale: def.scale, headParts: def.headParts, headPivot: def.pivot });
      // The tall nut's source face points along -Z; turn it to face +X.
      // Bonk choy's source faces -Z (away from the board camera); turn it
      // around to face the player so it is not left in a 90° side profile.
      if (m && kind === 'tallnut') m.group.rotation.y = -HPI;
      if (m && kind === 'bonk') m.group.rotation.y = PI;
      if (m) MC_TEMPLATE[kind] = m;
    } catch (e) {
      console.warn('MC model failed', def.name, e);
    }
  }
  for (const kind in CUSTOM_MODELS) {
    const def = MC_PLANT[kind];
    // Western crowns move as one piece above the four basal leaves; the roof
    // plants opt into one whole-body head instead.
    if (!def.headParts.length) def.headParts = def.allHead
      ? CUSTOM_MODELS[kind].map((_, i) => i)
      : CUSTOM_MODELS[kind].slice(0, -leaves.length).map((_, i) => i);
    try {
      const m = buildMCModelParts(CUSTOM_MODELS[kind], {
        scale: def.scale, headParts: def.headParts, headPivot: def.pivot,
      });
      if (m && kind === 'magnemush') m.group.rotation.y = Math.PI / 2;
      if (m) MC_TEMPLATE[kind] = m;
    } catch (e) {
      console.warn('MC model failed', def.name, e);
    }
  }
  // The plantern's head is its light source: let the head texture self-illuminate
  // so the warm lantern still reads clearly on the dark night lawn.
  {
    const t = MC_TEMPLATE.plantern;
    if (t) {
      const glowMats = new Map<THREE.Material, THREE.Material>();
      t.group.traverse((o: any) => {
        if (!o.isMesh || !o.material || !o.material.map || !(o.material.alphaTest > 0)) return;
        let m = glowMats.get(o.material);
        if (!m) {
          const gm = o.material.clone();
          gm.emissive = new THREE.Color(0xffffff);
          gm.emissiveMap = gm.map;
          gm.emissiveIntensity = .9;
          gm.needsUpdate = true;
          m = gm;
          glowMats.set(o.material, m);
        }
        o.material = m;
      });
    }
  }
  try {
    const m = buildMCModel('咀嚼的大嘴花', { scale: 0.8, headParts: [4], headPivot: [0, 1.625, 0] });
    if (m) MC_TEMPLATE.chompChew = m;
  } catch (e) { console.warn('MC model failed', '咀嚼的大嘴花', e); }
  try {
    const m = buildMCModel('大阳光菇', { scale: 0.82, headParts: [0], headPivot: [0, 1.1875, 0] });
    if (m) MC_TEMPLATE.sunshroomGrown = m;
  } catch (e) { console.warn('MC model failed', '大阳光菇', e); }
  try {
    const m = buildMCModel('害怕的胆小菇', { scale: 0.92, headParts: [1], headPivot: [0, 0.625, 0] });
    if (m) MC_TEMPLATE.scareFear = m;
  } catch (e) { console.warn('MC model failed', '害怕的胆小菇', e); }
}

export function createPlantView(p: Plant): PlantView {
  const g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  const kind = p.def.model;
  const mc = MC_TEMPLATE[kind];
  const classic = CLASSIC_MODELS && (kind === 'pea' || kind === 'sun');
  let view: PlantView;
  if (mc && !classic) {
    const visual = mc.group.clone(true);
    const head = visual.getObjectByName('mcHead');
    const mcS = MC_PLANT[kind].scale;
    const headBase = head.position.clone();
    view = {
      group: g, head, headBase, mcS, mc: true, visual,
      baseY: headBase.y * mcS, baseZ: 0,
      mouthX: 0.48 * mcS, mouthY: headBase.y * mcS,
    } as PlantView;
    if (kind === 'stack') {
      const crown = head.clone(true);
      view.tiers = Array.from({ length: 4 }, (_, i) => {
        const tier = crown.clone(true);
        tier.name = `pod${i + 2}`;
        const side = i === 1 ? -1 : i === 2 ? 1 : 0;
        tier.position.set(side ? -.07 : -.04, side ? .17 : i === 0 ? .66 : 1.32, side * .64);
        tier.rotation.y = -side * .24;
        tier.rotation.x = -side * .13;
        tier.visible = false;
        head.add(tier);
        return tier;
      });
    }
    if (kind === 'potato') {
      visual.position.y = -1.02;
      view.mound = new THREE.Mesh(PGEO.mound, MAT.world);
      view.mound.castShadow = view.mound.receiveShadow = true;
      g.add(view.mound);
    }
    g.add(visual);
    if (kind === 'umbrella') {
      // Parts 4..14 of CUSTOM_MODELS.umbrella are the leaf canopy; keep them
      // separately animated so a deflection can flare the whole canopy open.
      const specs: { i: number; dx?: number; dz?: number; spread?: number; lift?: number; tilt?: number; ex?: number; ez?: number }[] = [
        { i: 4, lift: .08, ex: .28, ez: .28 },
        { i: 5, lift: .14, ex: .38, ez: .38 },
        { i: 6, dx: -1, spread: .42, lift: .18, tilt: .46, ex: .06, ez: .06 },
        { i: 7, dx: 1, spread: .42, lift: .18, tilt: .46, ex: .06, ez: .06 },
        { i: 8, dz: -1, spread: .42, lift: .18, tilt: .46, ex: .06, ez: .06 },
        { i: 9, dz: 1, spread: .42, lift: .18, tilt: .46, ex: .06, ez: .06 },
        { i: 10, lift: .19, ex: .26, ez: .26 },
        { i: 11, lift: .25, ex: .18, ez: .18 },
        { i: 12, lift: .14, ez: .30 },
        { i: 13, lift: .14, ex: .30 },
        { i: 14, lift: .36, ex: .12, ez: .12 },
      ];
      const canopy: NonNullable<PlantView['canopy']> = [];
      for (const sp of specs) {
        const mesh = head.getObjectByName('mcPart' + sp.i);
        if (!mesh) continue;
        canopy.push({ mesh, base: mesh.position.clone(), rot: mesh.rotation.clone(), scale: mesh.scale.clone(), ...sp });
      }
      view.canopy = canopy;
    }
    if (kind === 'chomp' && MC_TEMPLATE.chompChew) {
      view.chewVis = MC_TEMPLATE.chompChew.group.clone(true);
      view.chewVis.visible = false;
      g.add(view.chewVis);
    }
    if (kind === 'sunshroom' && MC_TEMPLATE.sunshroomGrown) {
      view.growS = 0.82;
      view.growVis = MC_TEMPLATE.sunshroomGrown.group.clone(true);
      view.growVis.visible = false;
      view.growHead = view.growVis.getObjectByName('mcHead')!;
      view.growBase = view.growHead.position.clone();
      g.add(view.growVis);
    }
    if (kind === 'scare' && MC_TEMPLATE.scareFear) {
      view.fearS = 0.92;
      view.fearVis = MC_TEMPLATE.scareFear.group.clone(true);
      view.fearVis.visible = false;
      view.fearHead = view.fearVis.getObjectByName('mcHead')!;
      view.fearBase = view.fearHead.position.clone();
      view.normalVis = view.visual;
      view.normalHead = view.head;
      view.normalBase = view.headBase.clone();
      view.normalS = view.mcS;
      g.add(view.fearVis);
    }
  } else {
    g.rotation.y = kind === 'pea' ? HPI : -0.22;
    const stem = new THREE.Mesh(kind === 'pea' ? PGEO.peaStem : PGEO.sunStem, MAT.world);
    const head = new THREE.Mesh(kind === 'pea' ? PGEO.peaHead : PGEO.sunHead, MAT.world);
    const baseY = kind === 'pea' ? 0.86 : 1.02;
    const baseZ = kind === 'pea' ? 0.02 : 0;
    head.position.set(0, baseY, baseZ);
    stem.castShadow = stem.receiveShadow = true;
    head.castShadow = head.receiveShadow = true;
    g.add(stem, head);
    view = { group: g, head, headBase: head.position.clone(), mcS: 1, mc: false, baseY, baseZ } as PlantView;
  }
  if (p.pad) g.position.y = 0.12;
  if (kind !== 'lily') {
    const blobS = kind === 'wall' || kind === 'sweet' ? 1.5
      : kind === 'cherry' || kind === 'chomp' || kind === 'doom' ? 1.7
        : kind === 'squash' ? 1.35 : 1.0;
    g.add(makeBlob(blobS, 0.5));
  }
  if (kind === 'plantern') {
    const glow = new THREE.Sprite(MAT.glow.clone());
    glow.material.color.setHex(0xffd27a);
    glow.material.opacity = 0.26;
    glow.position.set(0, 1.05, 0);
    glow.scale.set(2.0, 2.0, 1);
    glow.renderOrder = 4;
    g.add(glow);
  }
  R.scene!.add(g);
  return view;
}

export function disposePlantView(v: PlantView) {
  R.scene?.remove(v.group);
  v.group.traverse((o: any) => {
    if (o.material && (o.material.isMeshBasicMaterial || o.isSprite)) o.material.dispose();
  });
}

export function animatePlantView(v: PlantView, p: Plant, dt: number) {
  const bob = Math.sin(p.t * 2.2 + p.phase) * 0.022;
  if (v.mc) {
    v.head.position.copy(v.headBase);
    v.head.position.y = v.headBase.y + bob / v.mcS;
    v.head.rotation.set(0, 0, 0);
    v.head.scale.setScalar(1);
  } else {
    v.head.position.copy(v.headBase);
    v.head.position.y = v.baseY + bob;
    v.head.position.z = v.baseZ || 0;
    v.head.rotation.set(0, 0, 0);
    v.head.scale.setScalar(1);
  }
  const kind = p.def.kind;

  if (p.kind === 'boomerang') {
    const u = clamp((p.t - (p.spinStart ?? -1)) / .52, 0, 1);
    v.head.rotation.y = u < 1 ? TAU * u * (2 - u) : 0;
    v.head.position.y = v.headBase.y + .07 * Math.sin(PI * u);
  } else if (v.tiers) {
    const count = p.stacks ?? 1;
    v.tiers.forEach((tier, i) => { tier.visible = i + 1 < count; });
    const scale = count === 1 ? 1.12 : count === 5 ? .86 : .96;
    v.head.scale.setScalar(scale);
    v.head.position.x -= p.recoil * .14;
  } else if (p.kind === 'reed') {
    v.head.rotation.z = .055 * Math.sin(p.t * 3) + .14 * p.recoil;
    v.head.scale.x = 1 + p.recoil * .19;
  } else if (kind === 'shoot') {
    if (v.mc) {
      v.head.position.x = v.headBase.x - p.recoil * 0.38;
      v.head.rotation.z = -p.recoil * 0.14 + Math.sin(p.t * 1.7 + p.phase) * 0.02;
    } else {
      v.head.position.z = (v.baseZ || 0) - p.recoil * 0.14;
      v.head.rotation.x = -p.recoil * 0.25 + Math.sin(p.t * 1.7 + p.phase) * 0.02;
    }
  } else if (kind === 'bonk') {
    const dir = p.punchDir || 1;
    // The template is turned 180°, so local -X is world +X.
    v.head.position.x = v.headBase.x - p.recoil * 0.2 * dir;
    v.head.rotation.z = p.recoil * 0.22 * dir;
  } else if (kind === 'lob') {
    if (v.mc) {
      v.head.rotation.z = -p.recoil * 0.22 + Math.sin(p.t * 1.6 + p.phase) * 0.025;
      v.head.position.x = v.headBase.x - p.recoil * 0.08;
    }
  } else if (kind === 'sun') {
    if (p.grown && v.growVis) {
      if (v.visual) v.visual.visible = false;
      v.growVis.visible = true;
      v.head = v.growHead!;
      v.headBase = v.growBase!.clone();
      v.mcS = v.growS || v.mcS;
    }
    v.head.rotation.set(
      Math.sin(p.t * 1.1 + p.phase) * 0.035,
      v.mc ? CAM.yaw - HPI + 0.18 : CAM.yaw + 0.22,
      Math.sin(p.t * 1.35 + p.phase) * 0.07,
    );
    v.head.scale.setScalar(1 + p.pulse * 0.15);
  } else if (kind === 'fume') {
    if (v.mc) {
      v.head.position.x = v.headBase.x + p.recoil * 0.12;
      v.head.rotation.z = -p.recoil * 0.06;
    }
  } else if (kind === 'scare') {
    const fear = p.hidden;
    if (v.fearVis && v.normalVis && p.hidden !== (v.fearVis.visible)) {
      v.fearVis.visible = fear;
      v.normalVis.visible = !fear;
      v.head = fear ? v.fearHead! : v.normalHead!;
      v.headBase = (fear ? v.fearBase! : v.normalBase!).clone();
      v.mcS = (fear ? v.fearS : v.normalS) || v.mcS;
      v.baseY = v.headBase.y * v.mcS;
    }
    if (v.mc) {
      v.head.position.x = v.headBase.x - p.recoil * 0.3;
      v.head.rotation.z = -p.recoil * 0.1 + (fear ? Math.sin(p.t * 17) * 0.02 : 0);
    }
  } else if (kind === 'lure') {
    v.head.rotation.set(0, CAM.yaw - HPI + Math.sin(p.t * 0.9 + p.phase) * 0.35, Math.sin(p.t * 1.6 + p.phase) * 0.04);
    v.head.scale.setScalar(1 + p.pulse * 0.04);
  } else if (kind === 'icebomb') {
    const f = Math.max(0, Math.min(1, 1 - p.fuse / (p.def.fuse || 1.1)));
    v.head.rotation.z = Math.sin(p.t * 26) * 0.07 * f;
    v.head.scale.setScalar(1 + Math.sin(p.t * 29) * 0.05 * f);
  } else if (kind === 'hypno') {
    v.head.rotation.set(0, CAM.yaw - HPI + Math.sin(p.t * 0.7 + p.phase) * 0.18, Math.sin(p.t * 2.1 + p.phase) * 0.05);
    v.head.scale.setScalar(1 + Math.sin(p.t * 2.8 + p.phase) * 0.03);
  } else if (kind === 'gravebuster') {
    v.head.rotation.z = Math.sin(p.t * 14) * 0.2;
    v.head.rotation.x = Math.sin(p.t * 9) * 0.14;
    v.head.scale.setScalar(1 + Math.sin(p.t * 20) * 0.05);
  } else if (kind === 'lily') {
    v.head.rotation.y = Math.sin(p.t * 0.8 + p.phase) * 0.2;
    v.head.rotation.z = Math.sin(p.t * 1.3 + p.phase) * 0.04;
  } else if (p.kind === 'umbrella') {
    let open = 0;
    if (p.openAt !== undefined) {
      const elapsed = p.t - p.openAt;
      if (elapsed >= 0 && elapsed <= .62) {
        const rise = Math.min(1, elapsed / .13);
        const ease = 1 - Math.pow(1 - rise, 3);
        const back = Math.min(1, Math.max(0, (elapsed - .36) / .24));
        const settle = back * back * (3 - 2 * back);
        const overshoot = 1 + .14 * Math.sin(Math.min(1, elapsed / .62) * PI);
        open = ease * (1 - settle) * overshoot;
      }
    }
    if (v.canopy) {
      for (const c of v.canopy) {
        c.mesh.position.set(
          c.base.x + (c.dx || 0) * (c.spread || 0) * open,
          c.base.y + (c.lift || 0) * open,
          c.base.z + (c.dz || 0) * (c.spread || 0) * open,
        );
        c.mesh.rotation.set(
          c.rot.x + (c.dz ? -c.dz * (c.tilt || 0) * open : 0),
          c.rot.y,
          c.rot.z + (c.dx ? c.dx * (c.tilt || 0) * open : 0),
        );
        c.mesh.scale.set(
          c.scale.x * (1 + (c.ex || 0) * open),
          c.scale.y * (1 + .06 * open),
          c.scale.z * (1 + (c.ez || 0) * open),
        );
      }
    }
    v.head.rotation.z = Math.sin(p.t * 1.7 + p.phase) * 0.035 - p.recoil * 0.2 - open * 0.04;
    v.head.rotation.x = Math.sin(p.t * 1.2 + p.phase) * 0.025 + p.recoil * 0.12 + open * 0.05;
    v.head.rotation.y = p.recoil * 0.16;
    v.head.scale.setScalar(1 + open * 0.10 + p.pulse * 0.03);
  } else if (p.kind === 'garlic') {
    v.head.rotation.z = Math.sin(p.t * 1.5 + p.phase) * 0.035 + p.wobble * 0.08;
    v.head.scale.set(1 + p.wobble * 0.06, 1 - p.wobble * 0.05, 1 + p.wobble * 0.06);
  } else if (p.kind === 'flowerpot') {
    v.head.rotation.y = Math.sin(p.t * 0.7 + p.phase) * 0.06;
    v.head.rotation.z = p.wobble * 0.08;
  } else if (kind === 'squash') {
    const dir = p.punchDir || 1;
    const t = Math.min(1, Math.max(0, p.rise));
    const wind = t > 0 ? Math.max(0, 1 - t * 7) : p.biteT > 0 ? 1 - p.biteT / .22 : 0;
    const travel = Math.min(1, t / .72);
    const up = Math.min(1, t / .48);
    const drop = Math.min(1, Math.max(0, (t - .57) / .35));
    const hop = up * (2 - up) - drop * drop;
    const impact = Math.min(1, Math.max(0, (t - .88) / .04));
    const stretch = .16 * Math.sin(PI * up) + .12 * drop - .25 * wind - .52 * impact;
    const width = 1 / Math.sqrt(1 + stretch);
    v.head.scale.set(width, 1 + stretch, width);
    v.head.position.x = v.headBase.x + (p.squashOffset ?? dir * .55) * travel * (2 - travel) / v.mcS;
    v.head.position.y = v.headBase.y * (1 + stretch) + (1.52 * hop + (t ? 0 : bob)) / v.mcS;
    v.head.rotation.z = dir * (.12 * wind - .24 * hop);
  } else if (kind === 'wall') {
    v.head.rotation.z = Math.sin(p.t * 1.3 + p.phase) * 0.018;
    v.head.scale.set(1 + p.wobble * 0.05, 1 - p.wobble * 0.06, 1 + p.wobble * 0.05);
  } else if (kind === 'mine') {
    const rise = p.armed ? 1 - Math.pow(1 - Math.min(1, p.rise), 3) : 0;
    if (v.visual) v.visual.position.y = -1.02 * (1 - rise);
    if (v.mound) {
      v.mound.visible = rise < 0.96;
      v.mound.scale.setScalar(1 - 0.4 * rise);
    }
  } else if (p.kind === 'dragon' || p.kind === 'coconut') {
    v.head.position.x -= p.recoil * .26;
    v.head.rotation.z = p.recoil * .16 - (p.kind === 'coconut' && p.fire > 0 ? .37 : 0);
  } else if (p.kind === 'torchwood') {
    v.head.scale.y = 1 + .12 * Math.sin(p.t * 13) + .32 * p.pulse;
    v.head.rotation.z = .09 * Math.sin(p.t * 8);
  } else if (p.kind === 'kelp') {
    v.head.rotation.z = .15 * Math.sin(p.t * 3 + p.phase);
  } else if (p.kind === 'blover' && p.bloverT !== undefined) {
    const u = Math.min(1, Math.max(0, 1 - p.bloverT / .65));
    if (v.mc) {
      v.head.rotation.z = u * u * TAU * 3.2;
      v.head.scale.setScalar(1 + Math.sin(u * PI) * .32);
    }
  } else if (kind === 'bomb') {
    const f = Math.max(0, Math.min(1, 1 - p.fuse / (p.def.fuse || 1.1)));
    v.head.rotation.z = Math.sin(p.t * 24) * 0.08 * f;
    v.head.scale.setScalar(1 + Math.sin(p.t * 27) * 0.06 * f);
  } else if (kind === 'freeze') {
    v.head.scale.setScalar(1 + Math.sin(p.t * 20) * 0.045);
  } else if (kind === 'chomp') {
    if (p.chew > 0) {
      if (v.chewVis) {
        v.chewVis.visible = true;
        if (v.visual) v.visual.visible = false;
        v.chewVis.rotation.z = Math.sin(p.t * 7.5 + p.phase) * 0.022;
      }
    } else if (p.biteT > 0) {
      const u = Math.max(0, Math.min(1, 1 - p.biteT / 0.3));
      v.head.position.x = v.headBase.x + Math.sin(u * PI) * 0.55;
      v.head.rotation.z = -Math.sin(u * PI) * 0.1;
    } else {
      if (v.chewVis) v.chewVis.visible = false;
      if (v.visual) v.visual.visible = true;
    }
  }
  v.group.rotation.z = Math.sin(p.t * 41) * p.wobble * 0.07;
  void dt;
}

export function plantViewInfo(v: PlantView) {
  return {
    head: v.head,
    headBase: v.headBase,
    mcS: v.mcS,
    visual: v.visual,
    mound: v.mound,
    growVis: v.growVis,
    fearVis: v.fearVis,
    normalVis: v.normalVis,
    chewVis: v.chewVis,
  };
}
