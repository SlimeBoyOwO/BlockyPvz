import * as THREE from 'three';
import { clamp, TAU, HPI, PI, h2, pfbm, easeOut } from '../core/math';
import { makeRng, rnd, rr } from '../core/rng';
import { LAWN, cellX, cellZ } from '../core/config';
import { R, MAT } from './state';
import { COL, C, mixC, mulC } from './palette';
import { Soup, L_GRASS, L_EARTH, L_WOOD, L_PLASTER, L_STONE, L_LEAF, fxBurst } from './gfx';
import { MC_ASSET } from './mcbuild';
import { initSunGeo } from './scenery';
import { LEVEL_COUNT } from '../content/levels';
import { POOL_WATER_ROWS } from '../content/levels/pool';
import { G } from '../sim/state';
import { sfx } from '../platform/audio';



export const WORLD: any = {
  group: null, lamp: null, door: null, glows: [],
  meadowDay: null, meadowNight: null, egyptGroup: null, egyptGlows: [],
  poolGroup: null,
  woods: null, streetMesh: null, streetGlow: null, fence: null,
  lights: {}, night: false, egypt: false, pool: false, level: 0,
  trans: null, split: null, glowList: [],
};
const WRNG = makeRng(0xBEEF);
const wrand = (a, b) => a + (b - a) * WRNG();

function worldMesh(S, cast = true, chunk = 6) {
  const m = new THREE.Mesh(S.build(), MAT.world);
  m.castShadow = cast; m.receiveShadow = true;
  m.userData.chunkSize = chunk;
  return m;
}
function spriteGlow(x, y, z, sx, sy, color, opacity) {
  const s = new THREE.Sprite(MAT.glow.clone());
  s.material.color.setHex(color); s.material.opacity = opacity;
  s.position.set(x, y, z); s.scale.set(sx, sy, 1); s.renderOrder = 4;
  WORLD.group.add(s); WORLD.glows.push(s); return s;
}
function tuft(S, x, z, col) {
  for (let k = 0; k < 3; k++) {
    const a = WRNG() * TAU, h = wrand(.09, .23), lean = wrand(.03, .1);
    S.tri([x, 0, z], [x + Math.cos(a) * lean, h, z + Math.sin(a) * lean], [x + Math.cos(a + .7) * .02, h * .55, z + Math.sin(a + .7) * .02], col, L_LEAF, .9, { uvs: .8, dbl: true });
  }
}
function daisy(S, x, z) {
  const h = wrand(.16, .24);
  S.seg([x, 0, z], [x, h, z], .012, .009, COL.leaf, { n: 4, l: L_LEAF, uvs: .6 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; S.ico(.03, x + Math.cos(a) * .04, h + .01, z + Math.sin(a) * .04, COL.white, { sc: [1, .5, .7], l: L_LEAF, jit: 0, r: [0, -a, 0] }); }
  S.ico(.022, x, h + .02, z, COL.petal, { l: L_LEAF, d: 0, jit: 0 });
}

const LAWN_W = LAWN.cols * LAWN.cell, LAWN_D = LAWN.rows * LAWN.cell;
const LAWN_X = LAWN_W / 2 + .25, LAWN_Z = LAWN_D / 2 + .25;   // outer slab half size

function buildLawn() {
  const S = new Soup(), C = LAWN.cell;
  S.box(LAWN_W + .5, .62, LAWN_D + .5, 0, -.31, 0, COL.earth, { l: L_EARTH, uvs: .3, rough: .98 });
  S.box(LAWN_W + .3, .1, LAWN_D + .3, 0, -.05, 0, COL.earthD, { l: L_EARTH, uvs: .5 });
  for (let r = 0; r < LAWN.rows; r++) for (let c = 0; c < LAWN.cols; c++) {
    const x = cellX(c), z = cellZ(r), k = (r + c) % 2 ? 1 : .86, v = .96 + .08 * h2(c, r, 3), h = C / 2;
    S.quad([x - h, .006, z - h], [x - h, .006, z + h], [x + h, .006, z + h], [x + h, .006, z - h], mulC(k > .95 ? COL.grass : COL.grassB, v), L_GRASS, .93, { uvs: .55, jit: 0 });
  }
  S.box(LAWN_W + .22, .15, .17, 0, .075, LAWN_Z - .18, COL.stoneD, { l: L_STONE, uvs: 1.1 });
  S.box(LAWN_W + .22, .15, .17, 0, .075, -(LAWN_Z - .18), COL.stoneD, { l: L_STONE, uvs: 1.1 });
  S.box(.17, .15, LAWN_D + .3, LAWN_X - .18, .075, 0, COL.stoneD, { l: L_STONE, uvs: 1.1 });
  S.box(.17, .15, LAWN_D + .3, -(LAWN_X - .18), .075, 0, COL.stoneD, { l: L_STONE, uvs: 1.1 });
  const px = LAWN_X - .18, pz = LAWN_Z - .18;
  for (const [x, z] of [[-px, -pz], [px, -pz], [-px, pz], [px, pz]]) S.box(.3, .22, .3, x, .11, z, COL.stone, { l: L_STONE, uvs: 1 });
  for (let i = 0; i < 72; i++) {
    let x, z;
    if (i % 3 === 0) { x = wrand(-LAWN_X + .45, LAWN_X - .45); z = WRNG() < .5 ? wrand(-LAWN_Z + .2, -LAWN_Z + .45) : wrand(LAWN_Z - .45, LAWN_Z - .2); }
    else { x = WRNG() < .5 ? wrand(-LAWN_X + .2, -LAWN_X + .45) : wrand(LAWN_X - .45, LAWN_X - .2); z = wrand(-LAWN_Z + .35, LAWN_Z - .35); }
    tuft(S, x, z, mixC(COL.leaf, COL.leafL, WRNG() * .7));
  }
  WORLD.group.add(worldMesh(S, true, 6));
}

function buildHouse() {
  const S = new Soup();
  const FX = -(LAWN_X + .35);              // front wall, facing the lawn
  const baseY = .3, wallH = 2.3, eave = baseY + wallH;
  const D = 4.2, MAIN_W = 6.0;             // main house: 4.2 deep, 6 wide
  const GAR_W = 3.6, GAR_D = 3.6, GAR_Z = MAIN_W / 2 + GAR_W / 2;
  const ANN_W = 3.4, ANN_D = 3.4, ANN_Z = -(MAIN_W / 2 + ANN_W / 2);
  const HX = FX - D / 2, back = FX - D;
  const trim = COL.woodD, trimL = COL.wood;

  // One continuous foundation under main house, garage and annex.
  S.box(D + .6, baseY, MAIN_W + GAR_W + ANN_W + .8, HX - .05, baseY / 2, .1, COL.stoneD, { l: L_STONE, uvs: .7 });
  S.box(.14, .34, MAIN_W + GAR_W + ANN_W + .3, FX + .06, baseY / 2, .1, COL.stone, { l: L_STONE, uvs: 1 });

  // Three connected volumes sharing one front wall plane.
  S.box(D, wallH, MAIN_W, HX, baseY + wallH / 2, 0, COL.plaster, { l: L_PLASTER, uvs: .55 });
  S.box(GAR_D, wallH, GAR_W, FX - GAR_D / 2, baseY + wallH / 2, GAR_Z, COL.plaster, { l: L_PLASTER, uvs: .55 });
  S.box(ANN_D, wallH, ANN_W, FX - ANN_D / 2, baseY + wallH / 2, ANN_Z, COL.plaster, { l: L_PLASTER, uvs: .55 });

  // Continuous half-timber trim: two rails and posts at every joint.
  const rail = (w, y, zc) => S.box(.1, .13, w, FX + .02, y, zc, trim, { l: L_WOOD, uvs: .8 });
  const post = z => S.box(.12, wallH, .14, FX + .02, baseY + wallH / 2, z, trim, { l: L_WOOD, uvs: .8 });
  for (const zc of [0, GAR_Z, ANN_Z]) {
    const w = zc === 0 ? MAIN_W : (zc > 0 ? GAR_W : ANN_W);
    rail(w - .1, 1.15, zc); rail(w - .1, 2.42, zc);
  }
  for (const z of [ANN_Z - ANN_W / 2 + .07, -3.03, 3.03, GAR_Z + GAR_W / 2 - .07]) post(z);

  // A front-facing gable over each volume; the middle one is tallest.
  const roof = (zc, w, backX, rise) => {
    const run = w / 2 + .26, ang = Math.atan2(rise, run), slope = Math.hypot(run, rise) + .1;
    const cx = (FX + backX) / 2, dX = FX - backX + .5;
    for (const s of [1, -1]) S.box(dX, .17, slope, cx, eave + .05 + rise / 2, zc + s * run / 2, COL.roof, { l: L_STONE, r: [s * ang, 0, 0], uvs: .85 });
    S.box(dX + .2, .12, .2, cx, eave + .05 + rise + .07, zc, COL.roofD, { l: L_STONE, uvs: .9 });
    S.tri([FX, eave, zc - w / 2], [FX, eave + rise, zc], [FX, eave, zc + w / 2], COL.plaster, L_PLASTER, .9, { uvs: .5 });
    S.tri([backX, eave, zc + w / 2], [backX, eave + rise, zc], [backX, eave, zc - w / 2], COL.plaster, L_PLASTER, .9, { uvs: .5 });
    for (const s of [1, -1]) S.box(.09, .14, slope - .12, FX + .21, eave + .05 + rise / 2, zc + s * run / 2, trim, { l: L_WOOD, r: [s * ang, 0, 0], uvs: .8 });
  };
  roof(0, MAIN_W, back, 1.45);
  roof(GAR_Z, GAR_W, FX - GAR_D, .85);
  roof(ANN_Z, ANN_W, FX - ANN_D, .8);

  // Main house: door, two lit windows, attic light and chimney.
  S.box(.06, 1.42, .94, FX - .02, baseY + .71, 0, trim, { l: L_WOOD, uvs: 1, jit: .02 });
  for (const z of [-.5, .5]) S.box(.1, 1.5, .1, FX + .02, baseY + .75, z, trimL, { l: L_WOOD });
  S.box(.1, .12, 1.12, FX + .02, baseY + 1.48, 0, trimL, { l: L_WOOD });
  S.sph(.045, FX + .05, baseY + .62, .3, COL.ironL, { l: L_PLASTER, w: 6, h: 4, smooth: false, jit: 0 });
  S.box(.62, .14, 1.3, FX + .38, .07, 0, COL.stone, { l: L_STONE, uvs: 1 });
  for (const z of [-1.75, 1.75]) {
    S.box(.1, .9, .82, FX + .02, 1.72, z, trim, { l: L_WOOD, uvs: .8 });
    S.box(.03, .66, .58, FX + .08, 1.72, z, COL.window, { l: L_PLASTER, emis: .85, jit: 0 });
    S.box(.06, .06, .64, FX + .1, 1.72, z, trim, { l: L_WOOD });
    S.box(.06, .7, .06, FX + .1, 1.72, z, trim, { l: L_WOOD });
    S.box(.22, .09, .92, FX + .13, 1.27, z, trimL, { l: L_WOOD });
  }
  S.box(.05, .36, .44, FX + .02, eave + .52, 0, COL.window, { l: L_PLASTER, emis: .7, jit: 0 });
  S.box(.06, .42, .08, FX + .05, eave + .52, 0, trim, { l: L_WOOD });
  S.box(.06, .08, .5, FX + .05, eave + .52, 0, trim, { l: L_WOOD });
  S.box(.55, 1.7, .55, FX - 3.4, 3.4, -1.8, COL.stoneD, { l: L_STONE, uvs: .7 });
  S.box(.68, .12, .68, FX - 3.4, 4.31, -1.8, COL.stone, { l: L_STONE, uvs: .8 });
  S.box(.34, .16, .34, FX - 3.4, 4.44, -1.8, COL.stoneD, { l: L_STONE, uvs: 1 });

  // Garage: sliding door with ribs, two lit panes and a lamp.
  S.box(.06, 1.84, 2.76, FX - .02, baseY + .92, GAR_Z, C(0x241c14), { l: L_WOOD, uvs: 1 });
  S.box(.06, 1.7, 2.6, FX + .03, baseY + .85, GAR_Z, C(0x7b5a37), { l: L_WOOD, uvs: .9 });
  for (let i = 0; i < 5; i++) S.box(.03, .05, 2.55, FX + .07, baseY + .24 + i * .34, GAR_Z, C(0x5b4126), { l: L_WOOD, uvs: 1 });
  for (const z of [GAR_Z - 1.36, GAR_Z + 1.36]) S.box(.1, 1.92, .12, FX + .02, baseY + .96, z, trim, { l: L_WOOD });
  S.box(.1, .12, 2.86, FX + .02, baseY + 1.94, GAR_Z, trim, { l: L_WOOD });
  for (const z of [GAR_Z - .62, GAR_Z + .62]) S.box(.03, .24, .44, FX + .06, baseY + 1.52, z, COL.window, { l: L_PLASTER, emis: .55, jit: 0 });
  S.box(.05, .3, .36, FX + .02, eave + .4, GAR_Z, COL.window, { l: L_PLASTER, emis: .6, jit: 0 });
  S.box(.16, .2, .16, FX + .14, 2.32, GAR_Z, COL.iron, { l: L_PLASTER, uvs: .8 });

  // Annex: a tall window, its own little door and attic light.
  S.box(.1, .95, 1.0, FX + .02, 1.7, ANN_Z, trim, { l: L_WOOD, uvs: .8 });
  S.box(.03, .7, .74, FX + .08, 1.7, ANN_Z, COL.window, { l: L_PLASTER, emis: .8, jit: 0 });
  S.box(.06, .06, .8, FX + .1, 1.7, ANN_Z, trim, { l: L_WOOD });
  S.box(.06, .76, .06, FX + .1, 1.7, ANN_Z, trim, { l: L_WOOD });
  S.box(.22, .09, 1.1, FX + .13, 1.22, ANN_Z, trimL, { l: L_WOOD });
  S.box(.06, 1.34, .74, FX - .02, baseY + .67, -5.75, trim, { l: L_WOOD, uvs: .9 });
  for (const z of [-6.14, -5.36]) S.box(.1, 1.42, .1, FX + .02, baseY + .71, z, trimL, { l: L_WOOD });
  S.box(.1, .12, .88, FX + .02, baseY + 1.4, -5.75, trimL, { l: L_WOOD });
  S.sph(.04, FX + .05, baseY + .6, -5.44, COL.ironL, { l: L_PLASTER, w: 6, h: 4, smooth: false, jit: 0 });
  S.box(.58, .12, 1.0, FX + .34, .06, -5.75, COL.stone, { l: L_STONE, uvs: 1 });
  S.box(.05, .3, .36, FX + .02, eave + .38, ANN_Z, COL.window, { l: L_PLASTER, emis: .6, jit: 0 });

  WORLD.group.add(worldMesh(S, true, 6));
  spriteGlow(FX + .26, 1.72, .78, .95, .8, 0xffb060, .5);
  for (const z of [-1.75, 1.75]) spriteGlow(FX + .16, 1.72, z, 1.25, .85, 0xffb060, .26);
  spriteGlow(FX + .12, eave + .52, 0, .6, .5, 0xffb060, .16);
  spriteGlow(FX + .26, 2.32, GAR_Z, 1.0, .8, 0xffb060, .38);
  spriteGlow(FX + .14, 1.82, GAR_Z, 1.3, .5, 0xffb060, .16);
  spriteGlow(FX + .16, 1.7, ANN_Z, 1.25, .9, 0xffb060, .26);
  spriteGlow(FX + .16, eave + .42, -5.75, .6, .5, 0xffb060, .14);
  const doorLight = new THREE.PointLight(0xffa850, 5.5, 8, 2);
  doorLight.position.set(FX + .55, 1.85, .78); WORLD.group.add(doorLight); WORLD.door = doorLight;
}

function buildWoods() {
  const S = new Soup();
  const tree = (x, z, h, w) => {
    const lean = wrand(-.12, .12);
    S.seg([x, 0, z], [x + lean, h * .6, z + lean * .6], .16 * w, .1 * w, COL.woodD, { n: 5, l: L_WOOD, uvs: .9 });
    const n = 2 + (WRNG() < .55 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const r = wrand(.55, .95) * w * (1 - i * .16);
      S.ico(r, x + wrand(-.3, .3) * w, h * .55 + i * .34 * w, z + wrand(-.3, .3) * w,
        i === 0 ? COL.leafD : (WRNG() < .5 ? COL.leaf : COL.leafL),
        { sc: [1, wrand(.78, 1.05), 1], l: L_LEAF, jit: .14, uvs: .8 });
    }
  };
  // Two deep rows along each long side of the lawn: a backdrop behind the
  // fence and a foreground band just below the near edge.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 2; row++) {
      const z = side * (LAWN_Z + 2.3 + row * 2.7);
      const tall = side < 0;
      for (let x = -LAWN_X - 9.5; x <= LAWN_X + 6; x += wrand(1.9, 2.8)) {
        tree(x + wrand(-.7, .7), z + wrand(-.6, .6),
          tall ? wrand(3.4, 5.0) : wrand(2.6, 3.8), wrand(.85, 1.2));
      }
    }
  }
  // Fill the corners behind the house and beyond the street.
  for (let row = 0; row < 2; row++) {
    const x = -(LAWN_X + 9.0 + row * 2.8);
    for (let z = -LAWN_Z - 4; z <= LAWN_Z + 4; z += wrand(2.0, 2.9)) tree(x + wrand(-.6, .6), z + wrand(-.6, .6), wrand(3.2, 4.6), wrand(.9, 1.2));
  }
  for (let row = 0; row < 2; row++) {
    const x = LAWN_X + 10.35 + row * 2.8;
    for (let z = -LAWN_Z - 4; z <= LAWN_Z + 4; z += wrand(2.2, 3.1)) tree(x + wrand(-.6, .6), z + wrand(-.6, .6), wrand(3.0, 4.4), wrand(.9, 1.2));
  }
  const mesh = worldMesh(S, true, 8);
  // The woods belong to the green lawns; Egypt clears them away.
  mesh.userData.egyptHide = true;
  WORLD.woods = mesh;
  WORLD.group.add(mesh);
}

function buildStreet() {
  const S = new Soup(), sx = LAWN_X + .4, L = LAWN_D + 4.4, zc = 0;
  S.box(1.15, .16, L, sx, .08, zc, COL.stoneL, { l: L_STONE, uvs: 1.3 });
  S.box(.24, .24, L, sx + .69, .12, zc, COL.stone, { l: L_STONE, uvs: 1.1 });
  S.box(7.9, .09, L + .2, sx + 4.67, .045, zc, COL.asphalt, { l: L_STONE, uvs: .28 });
  for (let z = -L / 2 + .15; z < L / 2 - .1; z += 1.2) S.box(1.1, .012, .035, sx, .163, z, COL.stoneD, { l: L_STONE, uvs: 1, jit: 0 });
  S.box(.07, .012, L, sx + 1.13, .094, zc, C(0xb8ae8e), { l: L_STONE, jit: 0 });
  for (let z = -L / 2 + .1; z < L / 2 - .1; z += 1.7) S.box(.11, .014, .82, sx + 3.4, .094, z, COL.line, { l: L_STONE, jit: 0 });
  for (let i = 0; i < 18; i++) S.ico(wrand(.14, .34), wrand(sx + 1.2, sx + 8.1), .1, wrand(-L / 2 + .4, L / 2 - .4), mulC(COL.asphalt, wrand(.9, 1.3)), { sc: [1, .05, 1], l: L_STONE, jit: .1 });
  const lx = sx + 5.45, lz = -L / 2 + 1.4;
  S.cyl(.2, .24, lx, .12, lz, COL.stoneD, { n: 8, l: L_STONE, uvs: .7 });
  S.cyl(.09, 3.2, lx, 1.6, lz, COL.iron, { n: 8, l: L_PLASTER, uvs: .8 });
  S.seg([lx, 3.22, lz], [lx - .78, 3.22, lz], .05, .05, COL.iron, { n: 6, l: L_PLASTER });
  S.box(.48, .15, .3, lx - .84, 3.2, lz, COL.iron, { l: L_PLASTER, uvs: .8 });
  S.box(.38, .06, .2, lx - .84, 3.11, lz, COL.window, { l: L_PLASTER, emis: 1.2, jit: 0 });
  S.box(.5, .05, .32, lx - .84, 3.28, lz, COL.ironL, { l: L_PLASTER, uvs: 1 });
  const mesh = worldMesh(S, true, 8);
  mesh.userData.egyptHide = true;
  WORLD.streetMesh = mesh;
  WORLD.group.add(mesh);
  WORLD.streetGlow = spriteGlow(lx - .84, 3.02, lz, 2.4, 2.0, 0xffb060, .55);
  const lamp = new THREE.PointLight(0xffb060, 7, 16, 2);
  lamp.position.set(lx - .84, 2.9, lz); WORLD.group.add(lamp); WORLD.lamp = lamp;
}

function buildFence() {
  const S = new Soup(), zf = -(LAWN_Z + .21), half = LAWN_W / 2 + .15;
  for (let x = -half + .25; x <= half - .2; x += 1.1) S.box(.09, .62, .09, x, .31, zf, COL.woodD, { l: L_WOOD, uvs: .9 });
  S.box(half * 2 - .5, .06, .07, 0, .46, zf, COL.wood, { l: L_WOOD, uvs: .7 });
  S.box(half * 2 - .5, .06, .07, 0, .22, zf, COL.wood, { l: L_WOOD, uvs: .7 });
  for (let i = 0; i < 22; i++) tuft(S, wrand(-half, half), wrand(zf + .06, zf + .2), mixC(COL.leaf, COL.leafL, WRNG()));
  const mesh = worldMesh(S, true, 8);
  mesh.userData.egyptHide = true;
  WORLD.fence = mesh;
  WORLD.group.add(mesh);
}

function buildGround() {
  const S = new Soup();
  const X0 = -33, X1 = 34, Z0 = -18, Z1 = 18, C = 2;
  const base = mixC(COL.grassB, COL.earthD, .72);
  // Finite top surface: the yard sits on a tray, not an endless plain.
  for (let x = X0; x < X1; x += C) for (let z = Z0; z < Z1; z += C) {
    const n = pfbm(x * .27 + 7.3, z * .27 + 2.1, 8, 11, 3);
    S.quad([x, 0, z], [x, 0, z + C], [x + C, 0, z + C], [x + C, 0, z], mulC(base, .66 + .3 * n), L_GRASS, .97, { uvs: .22, jit: .05 });
  }
  // The meadow itself (grass, daisies; glowing mushrooms at night) is its
  // own mesh, so the two levels can swap the ground dressing cleanly.
  // Thick, layered sides and a chamfered underside: a model tray.
  const quadOut = (a, b, c, d, out, col, layer, rough) => {
    const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2];
    const bx = c[0] - a[0], by = c[1] - a[1], bz = c[2] - a[2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (nx * out[0] + ny * out[1] + nz * out[2] >= 0) S.quad(a, b, c, d, col, layer, rough);
    else S.quad(a, d, c, b, col, layer, rough);
  };
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  const inset = (p, y, d) => [p[0] + (p[0] < cx ? d : -d), y, p[1] + (p[1] < cz ? d : -d)];
  const sides = [
    { ox: 0, oz: 1, a: [X0, Z1], b: [X1, Z1] },
    { ox: 1, oz: 0, a: [X1, Z1], b: [X1, Z0] },
    { ox: 0, oz: -1, a: [X1, Z0], b: [X0, Z0] },
    { ox: -1, oz: 0, a: [X0, Z0], b: [X0, Z1] },
  ];
  const bands = [
    { y0: 0, y1: -.4, col: mulC(COL.earthD, 1.1), layer: L_EARTH },
    { y0: -.4, y1: -1.5, col: COL.earth, layer: L_EARTH },
    { y0: -1.5, y1: -2.6, col: mixC(COL.stoneD, COL.earthD, .30), layer: L_STONE },
  ];
  sides.forEach((sd, si) => {
    for (let bi = 0; bi < bands.length; bi++) {
      const w = bands[bi], col = mulC(w.col, .9 + .2 * h2(si, bi, 73));
      quadOut([sd.a[0], w.y0, sd.a[1]], [sd.b[0], w.y0, sd.b[1]],
        [sd.b[0], w.y1, sd.b[1]], [sd.a[0], w.y1, sd.a[1]], [sd.ox, 0, sd.oz], col, w.layer, .99);
    }
    // chamfered bottom edge, inset on both axes so the corners meet
    const y0 = -2.6, y1 = -3.15, d = .55;
    quadOut([sd.a[0], y0, sd.a[1]], [sd.b[0], y0, sd.b[1]],
      inset(sd.b, y1, d), inset(sd.a, y1, d),
      [sd.ox, .5, sd.oz], mulC(COL.stoneD, .85), L_STONE, 1);
  });
  S.quad([X0 + .55, -3.15, Z0 + .55], [X1 - .55, -3.15, Z0 + .55],
    [X1 - .55, -3.15, Z1 - .55], [X0 + .55, -3.15, Z1 - .55], mulC(COL.stoneD, .5), L_STONE, 1);

  WORLD.group.add(worldMesh(S, false, 7));
}

// The meadow dressing around the lawn.  Day: tufts and daisies.  Night: the
// same clearing, but every flower has become a little glowing mushroom.
const GROUND_BOX = { x0: -33, x1: 34, z0: -18, z1: 18 };
const MUSH_CAPS = [0x7fe6d0, 0xbfa0ff, 0xffb060, 0x8fc0ff].map(h => C(h));
const MUSH_GLOW = [0x5fffd8, 0xa88cff, 0xffb45a, 0x7fb0ff];
function meadowFree(x, z) {
  if (Math.abs(x) < LAWN_X + .55 && Math.abs(z) < LAWN_Z + .55) return false;
  if (x > LAWN_X + .55 && x < LAWN_X + 9) return false;
  return true;
}
function buildMeadowDay() {
  const S = new Soup(), { x0, x1, z0, z1 } = GROUND_BOX;
  for (let i = 0; i < 420; i++) {
    const x = wrand(x0 + 1, x1 - 1), z = wrand(z0 + 1, z1 - 1);
    if (!meadowFree(x, z)) continue;
    if (WRNG() < .3) daisy(S, x, z);
    else tuft(S, x, z, mixC(COL.leaf, COL.leafL, .35 + WRNG() * .65));
  }
  // A few loose clumps of taller grass for depth.
  for (let i = 0; i < 58; i++) {
    const x = wrand(x0 + 1, x1 - 1), z = wrand(z0 + 1, z1 - 1);
    if (!meadowFree(x, z)) continue;
    for (let k = 0; k < 4; k++) tuft(S, x + wrand(-.22, .22), z + wrand(-.22, .22), mixC(COL.leafD, COL.leaf, WRNG()));
  }
  // Daisies tucked along the near lawn border.
  for (let i = 0; i < 24; i++) daisy(S, wrand(-LAWN_X + .5, LAWN_X - .5), wrand(-LAWN_Z + .25, -LAWN_Z + .42));
  const m = worldMesh(S, false, 8);
  WORLD.meadowDay = m;
  WORLD.group.add(m);
}
function nightShroom(S, x, z, cap, r) {
  const h = wrand(.16, .34), lean = wrand(-.08, .08), lz = wrand(-.06, .06);
  S.seg([x, 0, z], [x + lean, h, z + lz], .024 * (r / .12), .014 * (r / .12), COL.mushStem, { n: 5, l: L_PLASTER, uvs: .8 });
  S.sph(r, x + lean, h + r * .3, z + lz, cap, { sc: [1.25, .62, 1.25], l: L_PLASTER, smooth: true, emis: .38, jit: .04, uvs: .8 });
  // a couple of pale flecks on the cap
  const a = WRNG() * TAU, d = r * .45;
  S.ico(r * .17, x + lean + Math.cos(a) * d, h + r * .68, z + lz + Math.sin(a) * d, COL.mushSpot, { l: L_PLASTER, emis: .2, jit: 0 });
  return h + r * .4;
}
function buildMeadowNight() {
  const S = new Soup(), gl = new THREE.Group(), { x0, x1, z0, z1 } = GROUND_BOX;
  const gm = {};
  WORLD.glowList = [];
  const glowAt = (x, y, z, hex, sc, op, phase = undefined, soft = undefined) => {
    const key = hex + '|' + op + '|' + (soft ? 'h' : 'g');
    let m = gm[key];
    if (!m) { m = gm[key] = (soft ? MAT.halo : MAT.glow).clone(); m.color.setHex(hex); m.opacity = op; }
    const s = new THREE.Sprite(m);
    s.position.set(x, y, z); s.scale.set(sc, sc, 1); s.renderOrder = 4;
    gl.add(s);
    WORLD.glowList.push({ s, base: sc, ph: phase === undefined ? WRNG() * TAU : phase });
    return s;
  };
  // Three layers per cap: a wide soft halo, a close warm bloom, and a tight
  // core.  Fewer caps, each carrying a bigger, softer light.
  const bloomAt = (x, y, z, hex, sc, phase = undefined) => {
    glowAt(x, y, z, hex, sc * 3.6, .11, phase, true);
    glowAt(x, y, z, hex, sc * 2.0, .2, phase, false);
    glowAt(x, y, z, hex, sc * .95, .52, phase, false);
  };
  let made = 0;
  for (let i = 0; i < 120 && made < 62; i++) {
    const x = wrand(x0 + 1, x1 - 1), z = wrand(z0 + 1, z1 - 1);
    if (!meadowFree(x, z)) continue;
    const ci = Math.floor(WRNG() * MUSH_CAPS.length), cap = MUSH_CAPS[ci], hex = MUSH_GLOW[ci];
    const n = 1 + (WRNG() < .42 ? 1 : 0) + (WRNG() < .18 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const mx = x + wrand(-.3, .3), mz = z + wrand(-.3, .3), r = wrand(.11, .2);
      const h = nightShroom(S, mx, mz, cap, r);
      if (k === 0 && WRNG() < .8) bloomAt(mx, h, mz, hex, wrand(.55, .9));
    }
    made++;
  }
  // A few caps along the lawn border, right where the flowers used to be.
  for (let i = 0; i < 10; i++) {
    const x = wrand(-LAWN_X + .45, LAWN_X - .45), z = wrand(-LAWN_Z + .22, -LAWN_Z + .44);
    const ci = i % MUSH_CAPS.length, r = wrand(.1, .16);
    const h = nightShroom(S, x, z, MUSH_CAPS[ci], r);
    if (i % 2 === 0) bloomAt(x, h, z, MUSH_GLOW[ci], wrand(.6, .85));
  }
  // Just a sprinkle of caps on the lawn: decoration and little pools of light,
  // not a carpet.
  for (let r = 0; r < LAWN.rows; r++) for (let c = 0; c < LAWN.cols; c++) {
    if (WRNG() >= .065) continue;
    const sx = WRNG() < .5 ? -1 : 1;
    const x = cellX(c) + sx * wrand(.45, .82), z = cellZ(r) + wrand(-.8, .8);
    if (Math.abs(x) > LAWN_X - .25 || Math.abs(z) > LAWN_Z - .25) continue;
    const ci = Math.floor(WRNG() * MUSH_CAPS.length), r0 = wrand(.1, .17);
    const h = nightShroom(S, x, z, MUSH_CAPS[ci], r0);
    if (WRNG() < .85) bloomAt(x, h, z, MUSH_GLOW[ci], wrand(.5, .8));
  }
  // Lazy fireflies drifting over the clearing.
  for (let i = 0; i < 14; i++) {
    const x = wrand(x0 + 1, x1 - 1), z = wrand(z0 + 1, z1 - 1);
    if (!meadowFree(x, z)) continue;
    glowAt(x, wrand(.5, 1.6), z, i % 3 ? 0xffd27a : 0xa8ff9a, wrand(.22, .42), .34);
  }
  const mesh = worldMesh(S, false, 8);
  mesh.userData.noSplit = true;
  const g = new THREE.Group();
  g.add(mesh, gl);
  g.visible = false;
  WORLD.meadowNight = g;
  WORLD.group.add(g);
}

// The desert lawn: a sheet of wind-combed sand over the whole tray, tiled
// sand where the grass used to be, and a horizon of pyramids, obelisks,
// palms and cacti.  It is its own group so the other two lawns stay intact.
function buildEgypt() {
  const S = new Soup(), gl = new THREE.Group(), { x0, x1, z0, z1 } = GROUND_BOX;
  // The sand sheet covers the grass and the street whenever Egypt is up.
  for (let x = x0; x < x1; x += 3) for (let z = z0; z < z1; z += 3) {
    const n = pfbm(x * .17 + 3, z * .17 + 9, 7, 71, 3), k = .965 + .07 * h2(x, z, 73);
    S.quad([x, .014, z], [x, .014, z + 3], [x + 3, .014, z + 3], [x + 3, .014, z],
      mulC(mixC(COL.sand, COL.sandL, .25 + n * .6), k), L_GRASS, .97, { uvs: .16, jit: .05 });
    if (WRNG() < .42) {
      const rx = x + wrand(.4, 2.4), rz = z + wrand(.4, 2.4);
      S.box(wrand(1.2, 2.4), .008, .05, rx, .022, rz, mulC(COL.sandD, .9 + WRNG() * .2),
        { l: L_GRASS, r: [0, wrand(-.5, .5), 0], uvs: .5, jit: .04 });
    }
  }
  // Fine sand tiles mark the ten lanes and eighteen columns.
  for (let r = 0; r < LAWN.rows; r++) for (let c = 0; c < LAWN.cols; c++) {
    const x = cellX(c), z = cellZ(r), h = LAWN.cell / 2 - .035;
    const col = mixC((r + c) % 2 ? COL.sandL : COL.sand, COL.sandD, h2(c, r, 79) * .18);
    S.quad([x - h, .019, z - h], [x - h, .019, z + h], [x + h, .019, z + h], [x + h, .019, z - h],
      mulC(col, .97 + .06 * h2(c, r, 81)), L_GRASS, .95, { uvs: .32, jit: .02 });
  }
  // Soft dunes outside the lawn, half-buried boulders and dry shrubs.
  for (let i = 0; i < 30; i++) {
    const x = wrand(x0 + 1, x1 - 1), z = wrand(z0 + 1, z1 - 1);
    if (!meadowFree(x, z)) continue;
    const r = wrand(.6, 1.8);
    S.ico(r, x, -.15, z, mixC(COL.sand, COL.sandD, WRNG() * .5),
      { sc: [1.7, .3, 1.25], l: L_GRASS, r: [0, WRNG() * TAU, 0], jit: .08, uvs: .25 });
  }
  for (let i = 0; i < 16; i++) {
    const x = wrand(x0 + 1, x1 - 1), z = wrand(z0 + 1, z1 - 1);
    if (!meadowFree(x, z)) continue;
    const r = wrand(.16, .4);
    S.ico(r, x, r * .32, z, mixC(COL.stoneD, COL.sandD, WRNG()),
      { sc: [1, .7, 1], l: L_STONE, r: [0, WRNG() * TAU, 0], jit: .12, uvs: .8 });
  }
  for (let i = 0; i < 26; i++) {
    const x = wrand(x0 + 1, x1 - 1), z = wrand(z0 + 1, z1 - 1);
    if (!meadowFree(x, z)) continue;
    for (let k = 0; k < 3; k++) {
      const a = WRNG() * TAU, h = wrand(.1, .26);
      S.tri([x, 0, z], [x + Math.cos(a) * .1, h, z + Math.sin(a) * .1],
        [x + Math.cos(a + .5) * .03, h * .5, z + Math.sin(a + .5) * .03],
        mixC(COL.leafD, COL.sandD, .35), L_LEAF, .95, { dbl: true, uvs: .5 });
    }
  }
  // Palms: a leaning segmented trunk and a fan of long leaves.
  const palm = (px, pz, h) => {
    const lean = wrand(-.5, .5), lz = wrand(-.35, .35);
    let ax = px, az = pz, ay = 0;
    for (let i = 0; i < 5; i++) {
      const t = (i + 1) / 5, nx = px + lean * t * t, nz = pz + lz * t * t, ny = h * t;
      S.seg([ax, ay, az], [nx, ny, nz], .13 - i * .016, .11 - i * .016, mixC(COL.woodD, COL.sandD, .35), { n: 6, l: L_WOOD, uvs: .9 });
      ax = nx; az = nz; ay = ny;
    }
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + WRNG() * .2, len = wrand(1.0, 1.6);
      const ex = ax + Math.cos(a) * len, ez = az + Math.sin(a) * len, ey = ay + wrand(.1, .5);
      S.tri([ax, ay, az], [ex, ey - .2, ez], [ax + Math.cos(a + .32) * len * .55, ey + .12, az + Math.sin(a + .32) * len * .55],
        mixC(COL.leafD, COL.leaf, WRNG()), L_LEAF, .9, { dbl: true, uvs: .7 });
      S.tri([ax, ay, az], [ax + Math.cos(a - .32) * len * .55, ey + .12, az + Math.sin(a - .32) * len * .55], [ex, ey - .2, ez],
        mixC(COL.leaf, COL.leafL, WRNG() * .6), L_LEAF, .9, { dbl: true, uvs: .7 });
    }
  };
  // Cacti: a fat green column with a couple of elbows.
  const cactus = (px, pz, h) => {
    S.cyl(.19, h, px, h / 2, pz, COL.leafD, { n: 6, l: L_LEAF, uvs: .7, rt: .82 });
    for (const sd of [-1, 1]) {
      const y = h * (sd > 0 ? .62 : .45), ax = px + sd * .28, az = pz + wrand(-.06, .06);
      S.seg([px, y, pz], [ax, y + .18, az], .11, .1, COL.leafD, { n: 5, l: L_LEAF, uvs: .7 });
      S.cyl(.1, .34, ax, y + .34, az, mixC(COL.leafD, COL.leaf, .25), { n: 5, l: L_LEAF, uvs: .7 });
    }
  };
  // Pyramids: four broad faces and a gold cap, weathered at the base.
  const pyramid = (px, pz, base, h) => {
    const apex = [px, h, pz], c = [
      [px - base / 2, 0, pz - base / 2], [px + base / 2, 0, pz - base / 2],
      [px + base / 2, 0, pz + base / 2], [px - base / 2, 0, pz + base / 2],
    ];
    for (let i = 0; i < 4; i++) {
      const a = c[i], b = c[(i + 1) % 4];
      S.tri([a[0], 0, a[1]], [b[0], 0, b[1]], apex,
        i % 2 ? mulC(COL.sand, .68) : mulC(COL.sandL, .92), L_STONE, .94, { dbl: true, uvs: .055 });
    }
    // A small gilded cap where the casing has worn away.
    S.cone(base * .17, h * .15, px, h - h * .075, pz, COL.gold,
      { n: 4, rt: 0, l: L_STONE, uvs: .45, r: [0, HPI / 2, 0], jit: .02 });
    // A slot doorway on the sunward face.
    S.box(base * .13, h * .2, .06, px - base * .12, h * .1, pz + base * .46, C(0x2b1d12), { l: L_STONE, jit: 0, uvs: 1 });
  };
  // Obelisks: a tapered square shaft, gold cap and a strip of faience text.
  const obelisk = (px, pz, h) => {
    S.cyl(.42, h, px, h / 2, pz, COL.sandD, { n: 4, rt: .55, l: L_STONE, uvs: .7 });
    S.cone(.3, .45, px, h + .22, pz, COL.gold, { n: 4, l: L_STONE, uvs: .8, r: [0, HPI / 2, 0] });
    for (const sd of [-1, 1]) {
      S.box(.16, h * .62, .035, px + sd * .31, h * .48, pz + .01, COL.tealD,
        { l: L_STONE, r: [0, 0, 0], uvs: 1, jit: 0 });
      for (let i = 0; i < 4; i++) S.box(.07, .055, .045, px + sd * .31, h * (.28 + i * .1), pz + .02, COL.gold, { l: L_STONE, jit: 0 });
    }
  };
  const brazier = (px, pz) => {
    S.cyl(.23, .55, px, .28, pz, COL.stoneD, { n: 6, l: L_STONE, uvs: .7 });
    S.cyl(.34, .18, px, .62, pz, COL.sandD, { n: 8, l: L_STONE, uvs: .8 });
    S.cyl(.28, .05, px, .71, pz, C(0x3a1c10), { n: 8, l: L_STONE, jit: 0 });
    const m = MAT.glow.clone();
    m.color.setHex(0xffb050); m.opacity = .62;
    const sp = new THREE.Sprite(m);
    sp.position.set(px, .92, pz); sp.scale.set(1.6, 1.6, 1); sp.renderOrder = 4;
    gl.add(sp); WORLD.egyptGlows.push({ s: sp, base: 1.6, ph: WRNG() * TAU });
  };
  pyramid(25.5, -10.5, 6.2, 5.8);
  pyramid(27.5, 10.5, 7.0, 6.4);
  pyramid(-29.5, -11, 5.4, 4.4);
  pyramid(23.2, -15.5, 4.0, 3.5);
  obelisk(-20.6, -11.5, 3.6);
  obelisk(-20.6, 11.5, 3.6);
  obelisk(20.9, 11.5, 3.2);
  for (const [x, z] of [[22.5, -15.2], [25, 15.4], [-22, -15.6], [-25.5, 14.4], [27.4, 2.6], [-26, 6.8]]) palm(x, z, wrand(3.4, 4.7));
  for (const [x, z] of [[21.5, -6.4], [21.8, 5.2], [-21.8, -3.2], [-21.4, 7.6], [27.5, -8.2]]) cactus(x, z, wrand(1.0, 1.6));
  brazier(-19.8, -8.4); brazier(-19.8, 8.4); brazier(19.9, -8.4); brazier(19.9, 8.4);
  const mesh = worldMesh(S, true, 8);
  mesh.userData.noSplit = true;
  gl.add(mesh);
  gl.visible = false;
  WORLD.egyptGroup = gl;
  WORLD.group.add(gl);
}

// The backyard pool: blue tiles under a gently swaying transparent surface,
// foam lane ropes between the water lanes, and a stone coping around it.
function buildPool() {
  const S = new Soup(), W = new Soup();
  const rows = POOL_WATER_ROWS;
  const z0 = cellZ(rows[0]) - LAWN.cell / 2;
  const z1 = cellZ(rows[rows.length - 1]) + LAWN.cell / 2;
  const half = LAWN.cell / 2;
  for (const r of rows) {
    for (let c = 0; c < LAWN.cols; c++) {
      const x = cellX(c), z = cellZ(r);
      const k = (r + c) % 2 ? 0.1 : 0;
      S.quad([x - half, 0.022, z - half], [x - half, 0.022, z + half],
        [x + half, 0.022, z + half], [x + half, 0.022, z - half],
        mixC(COL.waterD, COL.water, 0.4 + k + h2(c, r, 7) * 0.14), L_STONE, 0.26, { uvs: 0.5, jit: 0.02 });
      W.quad([x - half, 0.078, z - half], [x - half, 0.078, z + half],
        [x + half, 0.078, z + half], [x + half, 0.078, z - half],
        mixC(COL.water, COL.waterL, 0.16 + h2(c, r, 9) * 0.22), L_STONE, 0.12,
        { uvs: 0.5, sway: 0.55, jit: 0 });
    }
  }
  // Foam lane ropes between the four water lanes.
  for (let i = 1; i < rows.length; i++) {
    const z = (cellZ(rows[i - 1]) + cellZ(rows[i])) / 2;
    for (let x = -LAWN_W / 2 + 0.6; x < LAWN_W / 2 - 0.4; x += 1.55) {
      S.box(0.62, 0.045, 0.07, x, 0.1, z, COL.foam, { l: L_PLASTER, rough: 0.45, jit: 0.03 });
    }
  }
  // Stone coping on all four sides.
  S.box(LAWN_W + 0.5, 0.16, 0.34, 0, 0.08, z0 - 0.17, COL.stoneL, { l: L_STONE, uvs: 1 });
  S.box(LAWN_W + 0.5, 0.16, 0.34, 0, 0.08, z1 + 0.17, COL.stoneL, { l: L_STONE, uvs: 1 });
  S.box(0.34, 0.16, z1 - z0 + 0.68, -LAWN_W / 2 - 0.17, 0.08, (z0 + z1) / 2, COL.stoneL, { l: L_STONE, uvs: 1 });
  S.box(0.34, 0.16, z1 - z0 + 0.68, LAWN_W / 2 + 0.17, 0.08, (z0 + z1) / 2, COL.stoneL, { l: L_STONE, uvs: 1 });
  S.box(LAWN_W + 0.2, 0.035, 0.05, 0, 0.17, z0 + 0.02, COL.stoneD, { l: L_STONE, uvs: 1, jit: 0 });
  S.box(LAWN_W + 0.2, 0.035, 0.05, 0, 0.17, z1 - 0.02, COL.stoneD, { l: L_STONE, uvs: 1, jit: 0 });

  const mesh = worldMesh(S, true, 8);
  mesh.userData.noSplit = true;
  const waterMat = MAT.world.clone();
  waterMat.transparent = true;
  waterMat.opacity = 0.72;
  waterMat.depthWrite = false;
  waterMat.metalness = 0.08;
  waterMat.onBeforeCompile = MAT.world.onBeforeCompile;
  waterMat.customProgramCacheKey = MAT.world.customProgramCacheKey;
  const water = new THREE.Mesh(W.build(), waterMat);
  water.castShadow = false;
  water.receiveShadow = true;
  water.userData.noSplit = true;
  const group = new THREE.Group();
  group.add(mesh, water);
  group.visible = false;
  WORLD.poolGroup = group;
  WORLD.group.add(group);
}

export function initWorld() {
  WORLD.group = new THREE.Group();
  R.scene.add(WORLD.group);
  buildGround();
  buildLawn();
  buildHouse();
  buildWoods();
  buildStreet();
  buildFence();
  buildMeadowDay();
  buildMeadowNight();
  buildEgypt();
  buildPool();
  initLights();
  initSunGeo();
  initWorldShatter();
}

function initLights() {
  const L: any = WORLD.lights = {};
  L.hemi = new THREE.HemisphereLight(0x9fc4d8, 0x4a3a26, 1.16);
  R.scene.add(L.hemi);
  L.sun = new THREE.DirectionalLight(0xffd2a0, 2.7);
  L.sun.position.set(18, 28, 14); L.sun.castShadow = true;
  L.sun.shadow.mapSize.set(3072, 3072);
  const sc = L.sun.shadow.camera;
  sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 100;
  L.sun.shadow.bias = -.0004; L.sun.shadow.normalBias = .03;
  L.sun.target.position.set(0, 0, 0);
  R.scene.add(L.sun); R.scene.add(L.sun.target);
  L.fill = new THREE.DirectionalLight(0x7fa8cc, .58);
  L.fill.position.set(-10, 9, -7); R.scene.add(L.fill);
  L.warm = new THREE.DirectionalLight(0xff9a50, .2);
  L.warm.position.set(4, 4, 12); R.scene.add(L.warm);
}

// Day is warm and high; night is a cool moonlit blue with the lamps doing
// the near work.  The meadow swaps between daisies and glowing mushrooms.
const DAY_CLEAR = new THREE.Color(.032, .055, .046);
const NIGHT_CLEAR = new THREE.Color(.009, .014, .030);
const EGYPT_CLEAR = new THREE.Color(.052, .030, .014);
// Swap the dressing around the lawn: day grass, night mushrooms or desert
// sand, with the green woods, fence and street cleared for Egypt.
export function applyLevelVisibility() {
  const lv = WORLD.level | 0, trans = !!WORLD.trans;
  if (WORLD.meadowDay) WORLD.meadowDay.visible = (lv === 0 || lv === 3) && !trans;
  if (WORLD.meadowNight) WORLD.meadowNight.visible = lv === 1 && !trans;
  if (WORLD.egyptGroup) WORLD.egyptGroup.visible = lv === 2 && !trans;
  if (WORLD.poolGroup) WORLD.poolGroup.visible = lv === 3 && !trans;
  const green = lv !== 2;
  if (WORLD.woods) WORLD.woods.visible = green;
  if (WORLD.streetMesh) WORLD.streetMesh.visible = green;
  if (WORLD.streetGlow) WORLD.streetGlow.visible = green;
  if (WORLD.fence) WORLD.fence.visible = green;
}
export function setLevelLook(level, instant) {
  level = clamp(level | 0, 0, LEVEL_COUNT - 1);
  WORLD.level = level;
  WORLD.night = level === 1;
  WORLD.egypt = level === 2;
  WORLD.pool = level === 3;
  const L = WORLD.lights;
  if (L.hemi) {
    if (level === 1) {
      L.hemi.color.setHex(0x587db8); L.hemi.groundColor.setHex(0x242b3c); L.hemi.intensity = .95;
      L.sun.color.setHex(0xb2cdf8); L.sun.intensity = 1.25; L.sun.position.set(-14, 26, -12);
      L.fill.color.setHex(0x3a5f96); L.fill.intensity = .4; L.fill.position.set(12, 7, 9);
      L.warm.color.setHex(0xff9a50); L.warm.intensity = .05;
    } else if (level === 2) {
      L.hemi.color.setHex(0xffe4b8); L.hemi.groundColor.setHex(0x6a4a2a); L.hemi.intensity = 1.26;
      L.sun.color.setHex(0xffdca0); L.sun.intensity = 3.05; L.sun.position.set(16, 30, 16);
      L.fill.color.setHex(0x9a7a8a); L.fill.intensity = .3; L.fill.position.set(-12, 8, -8);
      L.warm.color.setHex(0xffa050); L.warm.intensity = .2;
    } else {
      L.hemi.color.setHex(0x9fc4d8); L.hemi.groundColor.setHex(0x4a3a26); L.hemi.intensity = 1.16;
      L.sun.color.setHex(0xffd2a0); L.sun.intensity = 2.7; L.sun.position.set(18, 28, 14);
      L.fill.color.setHex(0x7fa8cc); L.fill.intensity = .58; L.fill.position.set(-10, 9, -7);
      L.warm.color.setHex(0xff9a50); L.warm.intensity = .2;
    }
  }
  R.renderer.setClearColor(level === 1 ? NIGHT_CLEAR : (level === 2 ? EGYPT_CLEAR : DAY_CLEAR), 1);
  // Tint the baked terrain colours: moonlit blue, or sun-baked sand; the MC
  // plants keep their own materials and stay readable.
  if (MAT.world && MAT.world.color) MAT.world.color.setHex(level === 1 ? 0xc0cce6 : (level === 2 ? 0xffe4ba : 0xffffff));
  // A faint self-glow keeps the zombies and the MC plants readable against
  // the moonlit ground instead of turning into black silhouettes.
  const lift = level === 1 ? 0x121a26 : 0x000000;
  if (MAT.inst && MAT.inst.emissive) MAT.inst.emissive.setHex(lift);
  if (typeof MC_ASSET !== 'undefined' && MC_ASSET) {
    if (MC_ASSET.headMat.emissive) MC_ASSET.headMat.emissive.setHex(level === 1 ? 0x0b0f16 : 0x000000);
    if (MC_ASSET.blockMat.emissive) MC_ASSET.blockMat.emissive.setHex(level === 1 ? 0x0d1116 : 0x000000);
  }
  applyLevelVisibility();
}
// Kept for the older night/day callers and the #night test hooks.
export function setNightLook(night, instant) { setLevelLook(night ? 1 : 0, instant); }


// ---------- the terrain break-up between levels ----------
// Like Cinderwatch, the whole diorama is split into chunks at init.  A level
// change drops every chunk into the dark, swaps the light and ground dressing,
// then raises a fresh set and seats it with dust and a little shake.
function initWorldShatter() {
  const pieces = [], group = new THREE.Group(), meshes = [];
  group.visible = false;
  R.scene.add(group);
  WORLD.group.traverse(o => { if (o.isMesh && !o.userData.noSplit) meshes.push(o); });
  for (const mesh of meshes) {
    const isDayMeadow = mesh === WORLD.meadowDay;
    const g = mesh.geometry, A = g.attributes;
    if (!A.position || !A.normal || !A.uv || !A.aSurf) continue;
    const pos = A.position.array, nrm = A.normal.array, col = A.color ? A.color.array : null;
    const uv = A.uv.array, surf = A.aSurf.array;
    const cs = mesh.userData.chunkSize || 6;
    let minX = 1e9, minZ = 1e9;
    for (let i = 0; i < pos.length; i += 3) { if (pos[i] < minX) minX = pos[i]; if (pos[i + 2] < minZ) minZ = pos[i + 2]; }
    const buckets = new Map();
    for (let i = 0; i < pos.length; i += 9) {
      const cx = (pos[i] + pos[i + 3] + pos[i + 6]) / 3, cz = (pos[i + 2] + pos[i + 5] + pos[i + 8]) / 3;
      const ix = Math.floor((cx - minX) / cs), iz = Math.floor((cz - minZ) / cs);
      const key = ix + ',' + iz;
      let b = buckets.get(key);
      if (!b) { b = { ix, iz, P: [], N: [], C: [], U: [], S: [] }; buckets.set(key, b); }
      for (let k = 0; k < 9; k++) { b.P.push(pos[i + k]); b.N.push(nrm[i + k]); if (col) b.C.push(col[i + k]); }
      for (let v = 0; v < 3; v++) {
        const vi = i / 3 + v;
        b.U.push(uv[vi * 2], uv[vi * 2 + 1]);
        for (let s = 0; s < 4; s++) b.S.push(surf[vi * 4 + s]);
      }
    }
    for (const b of buckets.values()) {
      const ox = minX + (b.ix + .5) * cs, oz = minZ + (b.iz + .5) * cs;
      for (let i = 0; i < b.P.length; i += 3) { b.P[i] -= ox; b.P[i + 2] -= oz; }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
      bg.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
      if (col) bg.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2));
      bg.setAttribute('aSurf', new THREE.Float32BufferAttribute(b.S, 4));
      bg.computeBoundingSphere();
      const pm = new THREE.Mesh(bg, mesh.material);
      pm.castShadow = false; pm.receiveShadow = true; pm.visible = false;
      pm.position.set(ox, 0, oz);
      group.add(pm);
      pieces.push({ mesh: pm, cx: ox, cy: 0, cz: oz, spin: new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)), delay: 0, dusted: false, set: false, dayMeadow: isDayMeadow, egyptHide: !!mesh.userData.egyptHide });
    }
  }
  WORLD.split = { group, pieces, meshes, ready: true };
}
export function worldCrumble() {
  const S = WORLD.split;
  if (!S) return;
  WORLD.trans = { phase: 'crumble', t: 0 };
  WORLD.group.visible = false;
  S.group.visible = true;
  for (const p of S.pieces) {
    p.delay = rr(0, .7) + Math.hypot(p.cx, p.cz) * .038;
    p.mesh.visible = true;
    p.mesh.position.set(p.cx, p.cy, p.cz);
    p.mesh.rotation.set(0, 0, 0);
    p.dusted = false; p.set = false;
  }
  // A puff of dust around the rim as the lawn lets go.
  for (let i = 0; i < 46; i++) {
    const x = rr(-LAWN_X, LAWN_X), z = rr(-LAWN_Z, LAWN_Z);
    fxBurst(x, .12, z, 2, COL.earthD, 1.3, .08, .55, { grav: 2.2 });
  }
}
export function worldRise() {
  const S = WORLD.split;
  if (!S) return;
  WORLD.trans = { phase: 'rise', t: 0 };
  WORLD.group.visible = false;
  S.group.visible = true;
  for (const p of S.pieces) {
    p.delay = rr(.05, .25) + Math.hypot(p.cx, p.cz) * .03;
    p.mesh.visible = false;
    p.mesh.position.set(p.cx, -34, p.cz);
    p.mesh.rotation.set(p.spin.x * .5, p.spin.y * .4, p.spin.z * .5);
    p.set = false;
  }
}
// Returns 'crumbleDone' / 'riseDone' exactly once at the end of a phase.
export function updateWorldTransition(dt) {
  const T = WORLD.trans, S = WORLD.split;
  if (!T || !S) return null;
  T.t += dt;
  if (T.phase === 'crumble') {
    let done = true;
    for (const p of S.pieces) {
      if (p.dayMeadow && (WORLD.night || WORLD.egypt)) { p.mesh.visible = false; continue; }
      if (p.egyptHide && WORLD.egypt) { p.mesh.visible = false; continue; }
      const u = T.t - p.delay;
      if (u < 0) { done = false; continue; }
      const y = p.cy - 7 * u * u - u * 1.4;
      p.mesh.position.set(p.cx, y, p.cz);
      p.mesh.rotation.set(p.spin.x * u * .5, p.spin.y * u * .25, p.spin.z * u * .5);
      if (!p.dusted) {
        p.dusted = true;
        fxBurst(p.cx, .16, p.cz, 3, COL.earthD, 1.5, .085, .55, { grav: 3 });
        if (rnd() < .05) G.shake = Math.max(G.shake, .16);
      }
      if (y > -60) done = false; else p.mesh.visible = false;
    }
    if (done || T.t > 5.8) {
      for (const p of S.pieces) p.mesh.visible = false;
      S.group.visible = false;
      return 'crumbleDone';
    }
  } else if (T.phase === 'rise') {
    let done = true;
    for (const p of S.pieces) {
      if (p.dayMeadow && (WORLD.night || WORLD.egypt)) { p.mesh.visible = false; continue; }
      if (p.egyptHide && WORLD.egypt) { p.mesh.visible = false; continue; }
      const u = (T.t - p.delay) / 1.2;
      if (u < 0) { done = false; continue; }
      p.mesh.visible = true;
      if (u >= 1) {
        p.mesh.position.set(p.cx, p.cy, p.cz);
        p.mesh.rotation.set(0, 0, 0);
        if (!p.set) {
          p.set = true;
          fxBurst(p.cx, .2, p.cz, 5, COL.stoneL, 1.6, .08, .5, { grav: 2.5 });
          if (rnd() < .2) G.shake = Math.max(G.shake, .16);
          if (rnd() < .12) sfx('hammer');
        }
        continue;
      }
      done = false;
      const e = easeOut(u), k = 1 - e;
      p.mesh.position.set(p.cx, p.cy - 34 * k, p.cz);
      p.mesh.rotation.set(p.spin.x * k * .7, p.spin.y * k * .5, p.spin.z * k * .7);
    }
    if (done || T.t > 5.0) {
      for (const p of S.pieces) p.mesh.visible = false;
      S.group.visible = false;
      WORLD.trans = null;
      WORLD.group.visible = true;
      applyLevelVisibility();
      return 'riseDone';
    }
  }
  return null;
}
export function abortWorldTransition() {
  WORLD.trans = null;
  if (WORLD.split) {
    for (const p of WORLD.split.pieces) p.mesh.visible = false;
    WORLD.split.group.visible = false;
  }
  if (WORLD.group) WORLD.group.visible = true;
  applyLevelVisibility();
}
