import { LAWN } from '../core/config';
import { h2, pfbm, TAU } from '../core/math';
import { makeRng, type Rng } from '../core/rng';
import { Soup, L_EARTH, L_GRASS, L_LEAF, L_PLASTER, L_STONE, L_WOOD } from './gfx';
import { C, COL, mixC, mulC } from './palette';

const IVORY = C(0xe5dfc4), TEAL = C(0x487f76), TERRA = C(0xb56e54);
const PAVERS = [0xb5a68e, 0x9b9c8c, 0xc5b093, 0xa49e8c].map(hex => C(hex));
const FLOWERS = [0xe2a758, 0xdb788b, 0xa19ad1, 0xf5e6b7].map(hex => C(hex));
const GREENS = [0x426f49, 0x618f54, 0x81a65b, 0xa0ad61].map(hex => C(hex));
const TILES = [0x9d5440, 0xab5c47, 0xb86a50, 0xc37a5c].map(hex => C(hex));
const PINE = [0x315849, 0x42755a, 0x568961].map(hex => C(hex));

type Ground = { x0: number; x1: number; z0: number; z1: number };

function flower(s: Soup, rng: Rng, x: number, y: number, z: number, height: number, color: number[]) {
  const dx = rng.range(-.09, .09), dz = rng.range(-.09, .09);
  const tip = [x + dx, y + height, z + dz];
  s.seg([x, y, z], tip, .021, .014, COL.leaf, { n: 4, l: L_LEAF });
  for (const side of [-1, 1]) {
    s.ico(.1, x + side * .073, y + height * .43, z, GREENS[1],
      { d: 0, sc: [1.3, .28, .59], r: [0, side * .6, side * .45], l: L_LEAF });
  }
  const size = rng.range(.08, .125);
  const phase = rng() * TAU;
  for (let i = 0; i < 5; i++) {
    const a = phase + i * TAU / 5;
    s.ico(size, tip[0] + Math.cos(a) * size, tip[1], tip[2] + Math.sin(a) * size, color,
      { d: 0, sc: [1, .42, .7], r: [0, -a, 0], l: L_PLASTER });
  }
  s.ico(size * .53, tip[0], tip[1] + size * .28, tip[2], color === FLOWERS[0] ? COL.center : COL.petal,
    { d: 0, l: L_PLASTER });
}

function shrub(s: Soup, rng: Rng, x: number, y: number, z: number, size: number) {
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4 + rng.range(-.4, .4);
    s.ico(size * rng.range(.55, .84), x + Math.cos(a) * size * .49, y + size * rng.range(.32, .56),
      z + Math.sin(a) * size * .45, rng.pick(GREENS),
      { d: 0, sc: [1, .76, 1], r: [0, a, 0], l: L_LEAF, jit: .07, uvs: .6 });
  }
}

/** This daylight skin sits on the existing roof slabs, using their exact slopes. */
export function addDayRoof(s: Soup, cx: number, width: number, zc: number, eave: number, run: number, rise: number) {
  const angle = Math.atan2(rise, run), slope = Math.hypot(run, rise);
  const rows = Math.ceil(slope / .52), cols = Math.ceil(width / .52);
  const dx = width / cols, dz = slope / rows;
  for (const side of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      const along = (row + .5) * dz;
      const lift = .099 + (row % 2) * .016;
      for (let col = 0; col <= cols; col++) {
        // Stagger alternate courses and crop the end tiles at the bargeboards.
        const start = (col - (row % 2) * .5) * dx;
        const lo = Math.max(0, start), hi = Math.min(width, start + dx);
        if (hi - lo < .035) continue;
        const x = cx - width / 2 + (lo + hi) / 2;
        const y = eave + rise - Math.sin(angle) * along + Math.cos(angle) * lift;
        const z = zc + side * (Math.cos(angle) * along + Math.sin(angle) * lift);
        s.box(hi - lo - .026, .064, dz + .018, x, y, z,
          TILES[Math.floor(h2(row, col * side, zc * 100) * TILES.length)],
          { l: L_PLASTER, r: [side * angle, 0, 0], jit: .045 });
      }
    }
    // Fascia and gutter along the low edge.
    s.box(width, .135, .09, cx, eave + .015, zc + side * (run + .085), IVORY, { l: L_WOOD });
  }
  for (let i = 0; i < cols; i++) {
    s.cyl(.15, dx - .018, cx - width / 2 + (i + .5) * dx, eave + rise + .13, zc,
      TERRA, { n: 6, l: L_PLASTER, r: [0, 0, Math.PI / 2] });
  }
}

export function addDayFacade(s: Soup, front: number, windowZs: number[], drivewayZ: number) {
  const rng = makeRng(0xDA1);
  for (const z of windowZs) {
    const annex = z < -3, width = annex ? 1.08 : .94;
    const y = annex ? 1.13 : 1.18;
    for (const side of [-1, 1]) {
      const sz = z + side * (width / 2 + .09);
      s.box(.1, .73, .23, front + .065, 1.71, sz, TEAL, { l: L_WOOD, uvs: .8 });
      for (let j = 0; j < 5; j++) s.box(.03, .032, .2, front + .125, 1.43 + j * .13, sz, mulC(TEAL, 1.23), { l: L_WOOD });
    }
    s.box(.34, .18, width, front + .2, y, z, TERRA, { l: L_PLASTER });
    s.box(.37, .054, width + .06, front + .2, y + .083, z, mulC(TERRA, 1.22), { l: L_PLASTER });
    s.box(.27, .024, width - .09, front + .205, y + .112, z, COL.earth, { l: L_EARTH });
    for (let i = 0; i < 4; i++) flower(s, rng, front + .25, y + .125, z + (i - 1.5) * .21,
      rng.range(.14, .23), FLOWERS[i % 2 ? 1 : 3]);
  }

  // A shallow striped awning above the front door, with actual brackets and valance.
  for (let i = 0; i < 7; i++) {
    const z = (i - 3) * .205, color = i % 2 ? IVORY : TEAL;
    s.box(.65, .055, .204, front + .28, 2.11, z, color, { l: L_PLASTER, r: [0, 0, -.21] });
    s.box(.045, .105, .204, front + .59, 2.01, z, color, { l: L_PLASTER });
  }
  for (const z of [-.56, .56]) {
    s.seg([front + .01, 1.8, z], [front + .47, 2.05, z], .038, .038, COL.woodD, { n: 4, l: L_WOOD });
  }

  // Segmented sill across the garage threshold.
  for (let i = 0; i < 7; i++) {
    s.box(.24, .05, .36, front + .165, .321, drivewayZ + (i - 3) * .39, PAVERS[i % 4], { l: L_STONE });
  }
  // Lantern with a backplate and a small metal cap beneath the eaves.
  const lz = .97, ly = 1.76;
  s.box(.06, .36, .16, front + .035, ly, lz, COL.iron, { l: L_PLASTER });
  s.box(.19, .045, .052, front + .12, ly + .15, lz, COL.iron, { l: L_PLASTER });
  s.box(.136, .17, .135, front + .18, ly, lz, C(0xf1cf8b), { l: L_PLASTER, rough: .42 });
  for (const dy of [-.1, .1]) s.box(.17, .045, .17, front + .18, ly + dy, lz, COL.iron, { l: L_PLASTER });
  for (const dz of [-.063, .063]) s.box(.15, .17, .022, front + .18, ly, lz + dz, COL.iron, { l: L_PLASTER });
  // A doorstep pot and two lower pots, inset from the lawn edge.
  for (const [z, size] of [[.97, .16], [-.93, .16], [6.12, .17]]) {
    const px = front + .205;
    s.cyl(size * .72, size * 1.25, px, .32 + size * .625, z, TERRA, { n: 7, rt: 1.35, l: L_PLASTER });
    s.cyl(size, .045, px, .325 + size * 1.25, z, mulC(TERRA, 1.22), { n: 7, l: L_PLASTER });
    flower(s, rng, px, .347 + size * 1.25, z, .33, FLOWERS[z > 1 ? 0 : 1]);
  }
}

function orchardTree(s: Soup, rng: Rng, x: number, z: number, h: number, w: number, flowering: boolean) {
  const fork = [x - .12, h * .46, z + .08];
  const top = [x + .13, h * .86, z - .09];
  s.seg([x, .004, z], fork, .24 * w, .15 * w, COL.woodD, { n: 6, l: L_WOOD });
  s.seg(fork, top, .155 * w, .075 * w, COL.wood, { n: 5, l: L_WOOD });
  const crown = flowering ? C(0xbc7385) : GREENS[1];
  s.ico(w, top[0], h * .88, top[2], crown, { d: 1, sc: [1, .88, 1], l: L_LEAF, jit: .09 });
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + rng.range(-.45, .45), reach = w * rng.range(.63, 1.01);
    const end = [x + Math.cos(a) * reach, h * rng.range(.61, .79), z + Math.sin(a) * reach];
    s.seg(fork, end, .105 * w, .04 * w, COL.wood, { n: 5, l: L_WOOD });
    const c = flowering ? mixC(crown, FLOWERS[3], rng.range(.08, .46)) : GREENS[i % GREENS.length];
    s.ico(w * rng.range(.52, .79), end[0], end[1] + w * .19, end[2], c,
      { d: 1, sc: [1, .81, .98], r: [0, a, 0], l: L_LEAF, jit: .11 });
  }
}

function fir(s: Soup, x: number, z: number, h: number, w: number) {
  s.cyl(w * .13, h * .38, x, h * .19, z, COL.woodD, { n: 5, l: L_WOOD });
  for (let i = 0; i < 3; i++) s.cyl(w * (1 - i * .22), h * .46, x, h * (.44 + i * .18), z, PINE[i],
    { n: 7, rt: .06, l: L_LEAF, r: [0, i * .44, 0], jit: .05 });
}

export function addDayLandscape(s: Soup, ground: Ground, street: Soup) {
  const rng = makeRng(0xD10A), X = LAWN.halfW, Z = LAWN.halfD;
  const { x0, x1, z0, z1 } = ground;
  const lawnEdgeX = X + .25, lawnEdgeZ = Z + .25;
  // Grass apron only. Keep the checkerboard, water lanes and planting plane untouched.
  for (const [xa, xb, za, zb] of [
    [x0, -lawnEdgeX, -lawnEdgeZ, lawnEdgeZ], [lawnEdgeX, x1, -lawnEdgeZ, lawnEdgeZ],
    [x0, x1, z0, -lawnEdgeZ], [x0, x1, lawnEdgeZ, z1],
  ]) {
    for (let x = xa; x < xb; x += 2) for (let z = za; z < zb; z += 2) {
      const xx = Math.min(x + 2, xb), zz = Math.min(z + 2, zb), y = .008;
      const n = pfbm(x * .19, z * .23, 13, 40, 3);
      s.quad([x, y, z], [x, y, zz], [xx, y, zz], [xx, y, z],
        mixC(GREENS[0], GREENS[2], .08 + .47 * n), L_GRASS, .96, { uvs: .34 });
    }
  }

  // Segmented caps sit over the existing curb without crossing into the grid.
  for (const side of [-1, 1]) {
    for (let c = 0; c < LAWN.cols; c++) {
      s.box(LAWN.cell - .05, .045, .14, (c + .5) * LAWN.cell - X, .16, side * (Z + .084),
        PAVERS[c % PAVERS.length], { l: L_STONE, uvs: .6 });
    }
  }

  // Taller tree silhouettes frame the far side. The near side stays low so
  // even a shallow camera angle keeps the front battle lanes in view.
  for (let i = -11; i <= 12; i++) {
    const x = i * 2.65 + rng.range(-.4, .4), z = z0 + rng.range(1.15, 2.0);
    fir(s, x, z, rng.range(3.3, 5.2), rng.range(.86, 1.3));
  }
  for (let i = -8; i <= 5; i++) {
    if (i === 0) continue; // Keep the gate and its stepping stones open.
    const x = i * 3.15 + rng.range(-.45, .45);
    orchardTree(s, rng, x, -Z - rng.range(2.45, 3.45), rng.range(2.35, 3.65), rng.range(.9, 1.24), i === -6 || i === 4);
  }
  for (const [x, z, h, w] of [[-27, 3, 3.8, 1.23], [-25, 9, 4.1, 1.42], [-29, 13, 3, 1.09], [30, 5, 3.7, 1.21], [30.8, 12, 3.3, 1.1]]) {
    orchardTree(s, rng, x, z, h, w, x === -25 || z === 12);
  }

  // A painted picket fence with chamfered tips and capped gateposts.
  const fenceZ = -Z - .53;
  const half = X - .15, gate = 1.3;
  for (const side of [-1, 1]) {
    const length = half - gate, cx = side * (gate + length / 2);
    for (const y of [.3, .69]) s.box(length, .095, .095, cx, y, fenceZ - .045, mulC(IVORY, .82), { l: L_WOOD });
    for (let x = gate + .24; x < half; x += .44) {
      const px = side * x, h = rng.range(.81, .91);
      s.box(.185, h, .105, px, h / 2, fenceZ + .028, mulC(IVORY, rng.range(.86, 1.03)), { l: L_WOOD });
      s.box(.13, .13, .094, px, h, fenceZ + .028, IVORY, { l: L_WOOD, r: [0, 0, Math.PI / 4] });
    }
    for (const x of [gate, (gate + half) / 2, half]) {
      s.box(.26, 1.02, .25, side * x, .51, fenceZ, IVORY, { l: L_WOOD });
      s.box(.34, .09, .33, side * x, 1.02, fenceZ, mulC(IVORY, 1.08), { l: L_PLASTER });
    }
  }
  for (let i = -6; i <= 6; i++) {
    const z = -Z - 1.0 - Math.abs(i) * .04;
    for (const side of [-1, 1]) shrub(s, rng, (2.2 + (i + 6) * 1.16) * side, .012, z, rng.range(.35, .59));
  }
  for (let i = 0; i < 3; i++) s.box(1.15, .063, .42, .08 * i, .035, fenceZ - i * .55, PAVERS[i], { l: L_STONE });

  // Terracotta flower beds and a quiet flagstone walk along the foreground.
  const pathZ = Z + 2.45;
  for (let i = -18; i < 18; i++) for (let row = 0; row < 2; row++) {
    const x = i * 1.01 + row * .48, z = pathZ + (row - .5) * .58 + Math.sin(x * .19) * .25;
    s.box(rng.range(.88, .97), rng.range(.06, .085), rng.range(.49, .55), x, .045, z,
      rng.pick(PAVERS), { l: L_STONE, uvs: .53, r: [0, rng.range(-.08, .08), 0] });
  }
  for (const [x, length, palette] of [[-15, 4.2, 0], [-8.1, 3.7, 2], [-1.85, 3.8, 1], [5.1, 4.4, 0], [12.8, 5.3, 2]]) {
    const z = Z + 1.02, depth = 1.05;
    s.box(length, .15, depth, x, .082, z, COL.earthD, { l: L_EARTH });
    const n = Math.ceil(length / .43), step = length / n;
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      s.box(step - .022, .17, .14, x - length / 2 + (i + .5) * step, .09, z + side * depth / 2,
        mulC(TERRA, rng.range(.77, 1.12)), { l: L_PLASTER, r: [0, rng.range(-.035, .035), 0] });
    }
    for (const side of [-1, 1]) s.box(.14, .17, depth + .14, x + side * length / 2, .09, z, TERRA, { l: L_PLASTER });
    for (let i = 0; i < n; i++) {
      const fx = x - length / 2 + (i + .5) * step;
      if (i % 3 === 0) shrub(s, rng, fx, .145, z - .14, .25);
      flower(s, rng, fx, .155, z + rng.range(-.31, .31), rng.range(.2, .46), FLOWERS[i % 4 ? palette : 3]);
    }
  }

  const benchX = -5.1, benchZ = Z + 3.75, wood = COL.woodL;
  for (const off of [-.77, .77]) {
    for (const dz of [-.23, .24]) s.box(.12, .55, .12, benchX + off, .28, benchZ + dz, COL.iron, { l: L_PLASTER });
    s.box(.1, .62, .1, benchX + off, .81, benchZ + .27, COL.iron, { l: L_PLASTER, r: [.12, 0, 0] });
  }
  for (let i = 0; i < 3; i++) {
    s.box(2.02, .08, .176, benchX, .58, benchZ + (i - 1) * .19, wood, { l: L_WOOD });
    s.box(2.02, .123, .073, benchX, .73 + i * .15, benchZ + .28 + i * .018, wood, { l: L_WOOD });
  }
  for (let i = 0; i < 24; i++) {
    const x = rng.range(-24, 18), z = rng.range(Z + 4.2, z1 - .8);
    if (i % 3 === 0) shrub(s, rng, x, .008, z, rng.range(.27, .56));
    else flower(s, rng, x, .008, z, rng.range(.17, .37), rng.pick(FLOWERS));
  }

  // Low clusters leave openings onto the path and break up the tray outline.
  for (const [cx, cz] of [[-21, 8.5], [-28, -6], [-16, 15], [-11, 16], [-1, 15.5], [8, 16], [16, 15], [29, -8], [29.5, -.5], [30, 8]]) {
    for (let i = -2; i <= 2; i++) {
      const x = cx + i * .84, z = cz + rng.range(-.55, .55);
      shrub(s, rng, x, .008, z, rng.range(.5, .9));
      if (i % 2) s.ico(.39, x + .42, .13, z - .44, COL.stone, { d: 0, sc: [1.2, .71, 1], l: L_STONE });
    }
  }

  addStreetDetails(street, X, Z);
}

function addStreetDetails(s: Soup, X: number, Z: number) {
  // Grates sit in the asphalt beside the raised curb.
  const curb = X + 1.61;
  for (const z of [-Z - .92, Z + .92]) {
    s.box(.2, .022, .64, curb, .104, z, COL.iron, { l: L_PLASTER });
    for (let i = 0; i < 5; i++) s.box(.16, .012, .051, curb, .12, z + (i - 2) * .112, COL.ironL, { l: L_PLASTER });
  }
  const mx = X + .77, mz = Z + 1.55;
  s.box(.12, .89, .12, mx, .54, mz, COL.woodD, { l: L_WOOD });
  s.box(.55, .26, .36, mx, 1.03, mz, TEAL, { l: L_PLASTER });
  s.cyl(.18, .55, mx, 1.15, mz, TEAL, { n: 8, l: L_PLASTER, r: [0, 0, Math.PI / 2] });
  s.box(.03, .062, .15, mx + .289, 1.16, mz, COL.iron, { l: L_PLASTER });
  s.box(.055, .17, .04, mx + .1, 1.21, mz + .19, TERRA, { l: L_PLASTER });
  s.box(.14, .065, .04, mx + .06, 1.29, mz + .19, TERRA, { l: L_PLASTER });
}
