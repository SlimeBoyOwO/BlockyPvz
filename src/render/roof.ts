import { LAWN, cellX, cellZ } from '../core/config';
import { roofColY, ROOF_RAMP_WIDTH } from '../core/roof';
import { makeRng } from '../core/rng';
import { Soup, L_PLASTER, L_STONE, L_WOOD, L_LEAF, L_EARTH } from './gfx';
import { C, mixC, mulC } from './palette';

const SHINGLES = [0xa4473a, 0xb85543, 0xc4654e, 0x8f3b33, 0x9c4a3d, 0xd17358, 0xb04c3f].map(h => C(h));
const UNDER = C(0x4f2823), MOSS = C(0x78854a);
const WALL_CREAM = C(0xdcc5a0), WALL_SHADE = C(0xb8976e), TRIM = C(0xf0e2c4), FASCIA = C(0x7d553a);
const STONE_L = C(0xd9cdb4), STONE_M = C(0xc9baa0), STONE_CAP = C(0xd6c8ae);
const BRICK = [0x9f5a45, 0xb3684e, 0x86483a].map(h => C(h));
const IRON = C(0x3f4348), COPPER = C(0x4f958b), COPPER_D = C(0x3b746d), GUTTER = C(0x528e86);
const GLASS = C(0x7fb3c4), GLASS_D = C(0x5c7f96), GLASS_L = C(0x93bdd0);
const CLAY = C(0xb5623f), CLAY_L = C(0xcf7c54), SHUTTER = C(0x4e6e5a), SHUTTER_D = C(0x3c5746);
const SOOT = C(0x35302d), MORTAR = C(0xc9bca4);

const HALF_W = LAWN.halfW, HALF_D = LAWN.halfD, CELL = LAWN.cell;
const ROOF_LEFT = -HALF_W - 4.4;
const ROOF_RIGHT = HALF_W + ROOF_RAMP_WIDTH;
const TILE_BACK = -HALF_D - 2.05;
const TILE_FRONT = HALF_D + 0.9;
const TILE_DEPTH = TILE_FRONT - TILE_BACK;
const TILE_ZC = (TILE_FRONT + TILE_BACK) / 2;
const BODY_LEFT = ROOF_LEFT - 0.15;
const BODY_RIGHT = ROOF_RIGHT + 0.15;
const BODY_BACK = -HALF_D - 2.4;
const BODY_FRONT = HALF_D + 1.25;
const BODY_W = BODY_RIGHT - BODY_LEFT;
const BODY_D = BODY_FRONT - BODY_BACK;
const BODY_CX = (BODY_LEFT + BODY_RIGHT) / 2;
const BODY_CZ = (BODY_FRONT + BODY_BACK) / 2;

type TileCol = { x0: number; x1: number; top: number; key: number };

function roofColumns(): TileCol[] {
  const cols: TileCol[] = [];
  cols.push({ x0: ROOF_LEFT, x1: -HALF_W, top: roofColY(0), key: -1 });
  for (let c = 0; c < LAWN.cols; c++) {
    const cx = cellX(c);
    cols.push({ x0: cx - CELL / 2, x1: cx + CELL / 2, top: roofColY(c), key: c });
  }
  return cols;
}

/** Overlapping staggered shingle tabs over one part of the roof deck. */
function addTileField(s: Soup, rand: (a: number, b: number) => number,
  x0: number, x1: number, top: number, z0: number, z1: number, rKey: number, key: number) {
  const w = x1 - x0, d = z1 - z0;
  const courseN = Math.max(2, Math.round(w));
  const tabsN = (rKey & 1) ? 4 : 3;
  const courseW = w / courseN, tabD = d / tabsN;
  for (let i = 0; i < courseN; i++) {
    const xc = x0 + (i + 0.5) * courseW;
    const base = SHINGLES[(((rKey + 2) * 3 + (key + 2) * 2 + i * 2) % SHINGLES.length + SHINGLES.length) % SHINGLES.length];
    for (let j = 0; j < tabsN; j++) {
      const zc = z0 + (j + 0.5) * tabD;
      let col = mulC(base, rand(0.9, 1.05));
      if (rand(0, 1) < 0.05) col = mixC(col, MOSS, rand(0.22, 0.45));
      s.box(courseW - 0.03, 0.052, tabD - 0.022, xc, top - 0.025 + (i ? 0.006 : 0), zc, col,
        { l: L_STONE, uvs: 1.05, rough: 0.86, jit: 0.03 });
    }
  }
}

/** Terracotta brick chimney with iron bands, an open stone crown. */
function addChimney(s: Soup, cx: number, cz: number, baseY: number, rand: (a: number, b: number) => number) {
  const W = 1.8, Dp = 1.5;
  const y0 = baseY + 0.07;
  const rowH = 0.205, rows = 19;
  const stackH = rows * rowH + 0.12;
  // Lead flashing apron around the base.
  s.box(W + 0.6, 0.09, Dp + 0.6, cx, baseY + 0.045, cz, C(0x6c7678), { l: L_STONE, uvs: 0.8, jit: 0.03 });
  s.box(W + 0.4, 0.08, Dp + 0.4, cx, baseY + 0.10, cz, C(0x7d888a), { l: L_STONE, uvs: 0.8, jit: 0.02 });
  // Mortar core.
  s.box(W - 0.10, stackH, Dp - 0.10, cx, y0 + stackH / 2, cz, MORTAR, { l: L_PLASTER, uvs: 0.55, jit: 0.02 });

  const coreHalfX = (W - 0.10) / 2, coreHalfZ = (Dp - 0.10) / 2;
  for (let i = 0; i < rows; i++) {
    const ry = y0 + 0.12 + i * rowH;
    const sootRow = i >= rows - 3;
    // Front and back brick faces in running bond.
    for (const sz of [-1, 1]) {
      const zface = cz + sz * (coreHalfZ + 0.028);
      let x = -W / 2, k = 0;
      while (x < W / 2 - 0.01) {
        const remain = W / 2 - x;
        let bw = (i % 2 && k === 0) ? 0.195 : 0.39;
        if (bw > remain) bw = remain;
        if (remain - bw < 0.08) bw = remain;
        const shade = mulC(BRICK[(i * 3 + k * 5 + (sz > 0 ? 0 : 2)) % BRICK.length], rand(0.9, 1.08));
        const col = sootRow ? mixC(shade, SOOT, 0.28) : shade;
        s.box(bw - 0.014, rowH - 0.022, 0.085, cx + x + bw / 2, ry, zface, col,
          { l: L_STONE, uvs: 1.1, rough: 0.88, jit: 0.04 });
        x += bw; k++;
      }
    }
    // Side faces, alternated against the front bond.
    for (const sx of [-1, 1]) {
      const xface = cx + sx * (coreHalfX + 0.028);
      const odd = (i + (sx > 0 ? 1 : 0)) % 2;
      let z = cz - Dp / 2, k = 0;
      while (z < cz + Dp / 2 - 0.01) {
        const remain = (cz + Dp / 2) - z;
        let bw = (odd && k === 0) ? 0.195 : 0.39;
        if (bw > remain) bw = remain;
        if (remain - bw < 0.08) bw = remain;
        const shade = mulC(BRICK[(i * 2 + k * 3 + (sx > 0 ? 1 : 0)) % BRICK.length], rand(0.9, 1.08));
        const col = sootRow ? mixC(shade, SOOT, 0.28) : shade;
        s.box(0.085, rowH - 0.022, bw - 0.014, xface, ry, z + bw / 2, col,
          { l: L_STONE, uvs: 1.1, rough: 0.88, jit: 0.04 });
        z += bw; k++;
      }
    }
  }

  // Iron tie straps with rivets.
  for (const dy of [1.32, 3.12]) {
    const y = y0 + dy;
    s.box(W + 0.12, 0.09, Dp + 0.12, cx, y, cz, IRON, { l: L_STONE, uvs: 0.8 });
    for (const dx of [-0.68, 0, 0.68]) {
      s.box(0.055, 0.055, 0.05, cx + dx, y, cz + (Dp + 0.12) / 2 + 0.015, C(0x8a9295), { l: L_STONE });
    }
  }
  // Clean-out door on the front face.
  const doorY = y0 + 0.85;
  s.box(0.46, 0.56, 0.07, cx, doorY, cz + coreHalfZ + 0.11, IRON, { l: L_STONE });
  s.box(0.35, 0.45, 0.10, cx, doorY, cz + coreHalfZ + 0.12, C(0x2e3235), { l: L_STONE });
  s.box(0.065, 0.15, 0.06, cx + 0.11, doorY, cz + coreHalfZ + 0.18, C(0xa4aaac), { l: L_STONE });
  for (const hy of [-0.16, 0.16]) s.box(0.07, 0.10, 0.05, cx - 0.19, doorY + hy, cz + coreHalfZ + 0.17, C(0x7c8487), { l: L_STONE });

  // Corbeled brick shoulder and stone moulding.
  const capBase = y0 + stackH;
  s.box(W + 0.12, 0.16, Dp + 0.12, cx, capBase + 0.08, cz, mulC(BRICK[2], 0.92), { l: L_STONE, uvs: 0.95, jit: 0.03 });
  s.box(W + 0.28, 0.14, Dp + 0.28, cx, capBase + 0.22, cz, STONE_CAP, { l: L_STONE, uvs: 0.8, jit: 0.02 });

  // Open chimney crown: a hollow rim with a dark flue mouth visible from above.
  const rimH = 0.42, rimY = capBase + 0.29 + rimH / 2;
  const outW = W + 0.46, outD = Dp + 0.44;
  const holeW = 1.04, holeD = 0.84;
  const wallX = (outW - holeW) / 2, wallZ = (outD - holeD) / 2;
  for (const sx of [-1, 1]) {
    s.box(wallX, rimH, outD, cx + sx * (holeW / 2 + wallX / 2), rimY, cz, C(0xcfc0a4),
      { l: L_STONE, uvs: 0.8, jit: 0.03 });
  }
  for (const sz of [-1, 1]) {
    s.box(holeW, rimH, wallZ, cx, rimY, cz + sz * (holeD / 2 + wallZ / 2), C(0xdacdb4),
      { l: L_STONE, uvs: 0.8, jit: 0.02 });
  }
  // Terracotta coping ring around the mouth.
  const capTop = rimY + rimH / 2;
  for (const sx of [-1, 1]) {
    s.box(wallX - 0.06, 0.08, outD - 0.04, cx + sx * (holeW / 2 + wallX / 2), capTop + 0.03, cz, CLAY,
      { l: L_STONE, uvs: 0.85, jit: 0.03 });
  }
  for (const sz of [-1, 1]) {
    s.box(holeW + 0.06, 0.08, wallZ - 0.06, cx, capTop + 0.03, cz + sz * (holeD / 2 + wallZ / 2), CLAY_L,
      { l: L_STONE, uvs: 0.85, jit: 0.03 });
  }
  // Sooty inner shaft walls and a deep dark flue floor.
  const inY = rimY + 0.02;
  for (const sx of [-1, 1]) {
    s.box(0.05, rimH - 0.04, holeD - 0.04, cx + sx * (holeW / 2 - 0.028), inY, cz, SOOT, { l: L_STONE });
  }
  for (const sz of [-1, 1]) {
    s.box(holeW - 0.04, rimH - 0.04, 0.05, cx, inY, cz + sz * (holeD / 2 - 0.028), SOOT, { l: L_STONE });
  }
  s.box(holeW - 0.08, 0.06, holeD - 0.08, cx, capBase + 0.42, cz, C(0x14110f), { l: L_STONE });
  // Inner brick lintel ring just below the rim for depth.
  s.box(holeW + 0.07, 0.08, holeD + 0.07, cx, capBase + 0.40, cz, mulC(BRICK[2], 0.8), { l: L_STONE, uvs: 0.9 });
}

/** Wooden stave water tank on a braced timber platform with a patina copper roof. */
function addWaterTank(s: Soup, tx: number, ty: number, tz: number, rand: (a: number, b: number) => number) {
  const R = 0.98, legH = 1.85;
  // Platform deck.
  s.box(2.34, 0.12, 2.12, tx, ty + 0.10, tz, C(0x6b5038), { l: L_WOOD, uvs: 0.8, jit: 0.03 });
  s.box(2.46, 0.06, 2.24, tx, ty + 0.18, tz, C(0x8a6a49), { l: L_WOOD, uvs: 0.8, jit: 0.02 });
  // Legs, pads and braces.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lx = tx + sx * 0.92, lz = tz + sz * 0.82;
    s.box(0.24, 0.10, 0.24, lx, ty + 0.05, lz, C(0x3e3127), { l: L_WOOD });
    s.box(0.16, legH, 0.16, lx, ty + 0.10 + legH / 2, lz, C(0x4a3a2d), { l: L_WOOD, uvs: 0.8 });
    s.seg([lx, ty + 0.22, lz], [tx + sx * 0.32, ty + legH * 0.94, tz + sz * 0.30], 0.05, 0.045, C(0x5b4635), { n: 4, l: L_WOOD });
  }
  for (const sz of [-1, 1]) {
    const lz = tz + sz * 0.82;
    s.seg([tx - 0.90, ty + 0.26, lz], [tx + 0.90, ty + legH * 0.92, lz], 0.04, 0.04, C(0x5b4635), { n: 4, l: L_WOOD });
    s.seg([tx + 0.90, ty + 0.26, lz], [tx - 0.90, ty + legH * 0.92, lz], 0.04, 0.04, C(0x5b4635), { n: 4, l: L_WOOD });
  }
  const deckY = ty + 0.21;
  // Tank body and stave seams.
  s.cyl(R, 2.05, tx, deckY + 1.03, tz, C(0x9a6f4d), { n: 16, l: L_WOOD, uvs: 0.85, rt: 0.96, jit: 0.03 });
  s.cyl(R + 0.02, 0.10, tx, deckY + 0.08, tz, C(0x6d4c33), { n: 16, l: L_WOOD });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    s.box(0.045, 1.86, 0.045, tx + Math.sin(a) * R * 0.985, deckY + 1.04, tz + Math.cos(a) * R * 0.985,
      C(0x7b5539), { l: L_WOOD, r: [0, a, 0], jit: 0.03, uvs: 0.9 });
  }
  // Iron hoops with rivets.
  for (const y of [0.42, 1.05, 1.68]) {
    s.cyl(R + 0.035, 0.085, tx, deckY + y, tz, IRON, { n: 16, l: L_STONE });
    for (const dx of [-0.45, 0, 0.45]) s.box(0.05, 0.06, 0.05, tx + dx, deckY + y, tz + R + 0.04, C(0x7f888b), { l: L_STONE });
  }
  // Copper conical roof with raised ribs.
  const roofBase = deckY + 2.06;
  s.cyl(R + 0.08, 0.12, tx, roofBase + 0.02, tz, C(0x5f8e84), { n: 16, l: L_STONE });
  s.cone(R + 0.24, 0.95, tx, roofBase + 0.55, tz, COPPER, { n: 16, l: L_STONE, uvs: 0.8, jit: 0.03 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    s.seg([tx + Math.sin(a) * (R + 0.21), roofBase + 0.12, tz + Math.cos(a) * (R + 0.21)],
      [tx, roofBase + 1.0, tz], 0.032, 0.018, COPPER_D, { n: 4, l: L_STONE });
  }
  s.cyl(0.06, 0.36, tx, roofBase + 1.16, tz, IRON, { n: 6, l: L_STONE });
  s.ico(0.10, tx, roofBase + 1.38, tz, IRON, { l: L_STONE });
  s.box(0.07, 0.07, 0.62, tx, roofBase + 1.46, tz, IRON, { r: [0, 0.5, 0], l: L_STONE });
  s.cone(0.09, 0.22, tx + 0.26, roofBase + 1.46, tz - 0.15, IRON, { n: 4, r: [0, -0.4, -Math.PI / 2], l: L_STONE });
  // Spigot at the front foot of the tank.
  s.box(0.14, 0.14, 0.34, tx - 0.42, deckY + 0.58, tz + R + 0.06, C(0x5a6668), { l: L_STONE });
  s.cyl(0.10, 0.06, tx - 0.42, deckY + 0.58, tz + R + 0.24, C(0xc49a4a), { n: 8, r: [Math.PI / 2, 0, 0], l: L_STONE });
}

/** Compact rooftop AC condenser with twin fan grilles and copper pipework. */
function addACUnit(s: Soup, ax: number, ay: number, az: number) {
  s.box(1.86, 0.10, 1.08, ax, ay + 0.05, az, C(0x9b968c), { l: L_STONE, uvs: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.box(0.16, 0.16, 0.16, ax + sx * 0.68, ay + 0.17, az + sz * 0.36, C(0x4b5254), { l: L_STONE });
  const by = ay + 0.24;
  s.box(1.52, 0.88, 0.84, ax, by + 0.44, az, C(0x8f9b9b), { l: L_STONE, uvs: 0.75, jit: 0.03 });
  s.box(1.60, 0.10, 0.92, ax, by + 0.93, az, C(0xb8c1be), { l: L_STONE, uvs: 0.7, jit: 0.025 });
  s.box(1.56, 0.08, 0.88, ax, by + 0.03, az, C(0x6d7779), { l: L_STONE });
  const fz = az + 0.44;
  s.box(1.34, 0.62, 0.05, ax, by + 0.42, fz, C(0x9aa6a5), { l: L_STONE, uvs: 0.8, jit: 0.02 });
  for (const d of [-1, 1]) {
    const fx = ax + d * 0.34, fy = by + 0.5;
    s.cyl(0.27, 0.05, fx, fy, fz + 0.04, C(0x343a3d), { n: 14, r: [Math.PI / 2, 0, 0], l: L_STONE });
    s.cyl(0.07, 0.07, fx, fy, fz + 0.055, C(0x8b9496), { n: 8, r: [Math.PI / 2, 0, 0], l: L_STONE });
    for (let k = -1; k <= 1; k++) s.box(0.52, 0.032, 0.035, fx, fy + k * 0.11, fz + 0.08, C(0x758083), { l: L_STONE });
  }
  for (let k = 0; k < 4; k++) s.box(0.95, 0.025, 0.07, ax, by + 0.99, az - 0.25 + k * 0.16, C(0x596264), { l: L_STONE });
  // Pipework into the roof and a status light.
  s.seg([ax + 0.72, by + 0.36, az - 0.1], [ax + 1.02, by + 0.36, az - 0.1], 0.07, 0.07, GUTTER, { n: 6, l: L_STONE });
  s.seg([ax + 1.02, by + 0.36, az - 0.1], [ax + 1.02, ay + 0.05, az - 0.34], 0.07, 0.07, GUTTER, { n: 6, l: L_STONE });
  s.box(0.24, 0.26, 0.10, ax - 0.56, by + 0.68, fz + 0.04, C(0x5d6668), { l: L_STONE });
  s.box(0.06, 0.06, 0.04, ax - 0.56, by + 0.73, fz + 0.10, C(0x6fd36a), { l: L_PLASTER, emis: 0.8, rough: 0.4 });
}

/** Glazed timber skylight on a flashed curb. */
function addSkylight(s: Soup, sx: number, sy: number, sz: number) {
  const wood = C(0x8a6a4a), woodD = C(0x6f5338);
  // Narrow enough to sit cleanly inside one roof column.
  s.box(1.86, 0.30, 1.52, sx, sy + 0.15, sz, wood, { l: L_WOOD, uvs: 0.8, jit: 0.03 });
  s.box(1.98, 0.09, 1.68, sx, sy + 0.32, sz, COPPER, { l: L_STONE, uvs: 0.8, jit: 0.03 });
  const gy = sy + 0.40;
  s.box(1.62, 0.24, 1.16, sx, gy + 0.10, sz, GLASS, { l: L_PLASTER, rough: 0.24, emis: 0.16, uvs: 0.6, jit: 0.02 });
  for (const mx of [-0.78, 0, 0.78]) s.box(0.11, 0.30, 1.22, sx + mx, gy + 0.13, sz, wood, { l: L_WOOD, uvs: 0.8, jit: 0.03 });
  for (const mz of [-0.56, 0.56]) s.box(1.72, 0.26, 0.12, sx, gy + 0.11, sz + mz, woodD, { l: L_WOOD, uvs: 0.8, jit: 0.03 });
  for (const mz of [-0.58, 0.58]) s.box(1.76, 0.07, 0.10, sx, gy + 0.27, sz + mz, COPPER_D, { l: L_STONE, uvs: 0.8 });
  for (const mx of [-0.84, 0.84]) s.box(0.10, 0.07, 1.24, sx + mx, gy + 0.27, sz, COPPER_D, { l: L_STONE, uvs: 0.8 });
  s.box(0.16, 0.05, 0.06, sx + 0.35, gy + 0.30, sz + 0.56, IRON, { l: L_STONE });
  s.box(0.10, 0.06, 0.08, sx - 0.35, gy + 0.30, sz + 0.56, IRON, { l: L_STONE });
}

/** Television aerial on a tripod beside a tilted satellite dish. */
function addAerial(s: Soup, ax: number, ay: number, az: number) {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    s.seg([ax, ay + 0.5, az], [ax + Math.sin(a) * 0.45, ay + 0.02, az + Math.cos(a) * 0.45], 0.04, 0.055, IRON, { n: 4, l: L_STONE });
  }
  s.cyl(0.05, 2.9, ax, ay + 1.5, az, IRON, { n: 6, l: L_STONE });
  s.box(0.07, 0.07, 1.7, ax, ay + 2.55, az, IRON, { l: L_STONE });
  for (let i = 0; i < 6; i++) {
    const z = az - 0.78 + i * 0.31, w = 1.25 - i * 0.13;
    s.box(w, 0.055, 0.065, ax, ay + 2.58, z, C(0xa6aeb0), { l: L_STONE, jit: 0.02 });
    s.box(0.09, 0.09, 0.09, ax, ay + 2.55, z, IRON, { l: L_STONE });
  }
  for (const d of [-1, 1]) s.seg([ax, ay + 1.55, az], [ax + d * 0.42, ay + 2.3, az], 0.03, 0.025, IRON, { n: 4, l: L_STONE });
  // Satellite dish.
  const dx = ax - 1.22, dz = az + 0.05;
  s.box(0.16, 0.08, 0.16, dx, ay + 0.04, dz, C(0x5d6668), { l: L_STONE });
  s.box(0.10, 1.35, 0.10, dx, ay + 0.68, dz, IRON, { l: L_STONE });
  const cy = ay + 1.42;
  s.box(0.12, 0.26, 0.16, dx, cy - 0.04, dz - 0.08, C(0x5a6369), { l: L_STONE });
  s.cyl(0.52, 0.10, dx, cy, dz + 0.08, C(0xd9d5c8), { n: 18, r: [1.12, 0, 0], rt: 0.7, l: L_STONE, jit: 0.02 });
  s.cyl(0.55, 0.05, dx, cy - 0.01, dz + 0.07, C(0xb8b4a8), { n: 18, r: [1.12, 0, 0], rt: 0.74, l: L_STONE });
  s.seg([dx, cy - 0.05, dz + 0.1], [dx, cy + 0.30, dz + 0.48], 0.03, 0.02, IRON, { n: 4, l: L_STONE });
  s.box(0.13, 0.13, 0.17, dx, cy + 0.32, dz + 0.50, C(0x3a4044), { l: L_STONE });
  s.seg([dx + 0.10, cy - 0.24, dz - 0.05], [dx + 0.18, ay + 0.16, dz - 0.06], 0.02, 0.02, C(0x2b2f31), { n: 4, l: L_STONE });
}

/** Brick trough planter with clipped shrubs and blossoms. */
function addPlanter(s: Soup, px: number, py: number, pz: number, rand: (a: number, b: number) => number) {
  for (const sx of [-0.45, 0.45]) for (const sz of [-0.26, 0.26]) s.box(0.14, 0.12, 0.14, px + sx, py + 0.06, pz + sz, C(0x6e4a36), { l: L_WOOD });
  s.box(1.20, 0.48, 0.72, px, py + 0.28, pz, C(0x9c5a45), { l: L_STONE, uvs: 0.95, jit: 0.05 });
  s.box(1.28, 0.10, 0.80, px, py + 0.55, pz, C(0xe7d7b9), { l: L_STONE, uvs: 0.85, jit: 0.02 });
  s.box(0.98, 0.12, 0.52, px, py + 0.65, pz, C(0x4c6d3f), { l: L_LEAF, uvs: 0.8 });
  for (let i = 0; i < 5; i++) {
    const lx = px - 0.42 + i * 0.21, lz = pz + rand(-0.13, 0.13);
    s.ico(0.16, lx, py + 0.80 + (i % 2) * 0.05, lz, i % 2 ? C(0x6c9e4e) : C(0x55893f),
      { sc: [1.1, 0.85, 1], l: L_LEAF, jit: 0.07, uvs: 0.7 });
    if (i % 2 === 0) s.ico(0.06, lx + 0.05, py + 0.94, lz + 0.04, i % 4 ? C(0xf2c84b) : C(0xe36a5a), { l: L_LEAF, jit: 0.03 });
  }
}

/** A weathered dormer window set into the front facade. */
function addWindow(s: Soup, x: number, FZ: number, yc: number, w: number, h: number, flowers: boolean, rand: (a: number, b: number) => number) {
  const yTop = yc + h / 2, yBot = yc - h / 2;
  // Recessed casing, glass and reflection band.
  s.box(w + 0.26, h + 0.26, 0.10, x, yc, FZ + 0.05, C(0xe4d2b2), { l: L_WOOD, uvs: 0.7, jit: 0.02 });
  s.box(w, h, 0.06, x, yc, FZ + 0.08, GLASS_D, { l: L_PLASTER, rough: 0.22, uvs: 0.7, emis: 0.05, jit: 0.02 });
  s.box(w - 0.14, h * 0.40, 0.025, x, yc + h * 0.24, FZ + 0.115, GLASS_L, { l: L_PLASTER, rough: 0.18, uvs: 0.6, emis: 0.07, jit: 0.02 });
  s.box(w * 0.32, 0.035, 0.03, x - w * 0.18, yc + h * 0.16, FZ + 0.132, C(0xcbe2ea), { l: L_PLASTER, rough: 0.15, emis: 0.1, r: [0, 0, 0.5] });
  // Sash bars.
  s.box(0.085, h, 0.06, x, yc, FZ + 0.15, TRIM, { l: L_WOOD, uvs: 0.8 });
  s.box(w, 0.075, 0.06, x, yc + h / 6, FZ + 0.15, TRIM, { l: L_WOOD, uvs: 0.8 });
  s.box(w, 0.075, 0.06, x, yc - h / 6, FZ + 0.15, TRIM, { l: L_WOOD, uvs: 0.8 });
  for (const sy of [-1, 1]) s.box(w + 0.04, 0.10, 0.08, x, yc + sy * h / 2, FZ + 0.145, TRIM, { l: L_WOOD, uvs: 0.8 });
  for (const sx of [-1, 1]) s.box(0.10, h, 0.08, x + sx * w / 2, yc, FZ + 0.145, TRIM, { l: L_WOOD, uvs: 0.8 });
  // Stone sill on brackets and a keystone lintel.
  s.box(w + 0.54, 0.13, 0.34, x, yBot - 0.16, FZ + 0.17, STONE_CAP, { l: L_STONE, uvs: 0.8, jit: 0.02 });
  for (const sx of [-1, 1]) s.box(0.16, 0.22, 0.24, x + sx * (w / 2 + 0.1), yBot - 0.31, FZ + 0.11, C(0xc9b89a), { l: L_STONE });
  s.box(w + 0.48, 0.16, 0.26, x, yTop + 0.19, FZ + 0.12, STONE_CAP, { l: L_STONE, uvs: 0.8, jit: 0.02 });
  s.box(0.26, 0.27, 0.30, x, yTop + 0.21, FZ + 0.14, C(0xe3d6bd), { l: L_STONE });
  // Louvred shutters.
  for (const sx of [-1, 1]) {
    const shx = x + sx * (w / 2 + 0.24);
    s.box(0.40, h, 0.07, shx, yc, FZ + 0.075, SHUTTER, { l: L_WOOD, uvs: 0.85, jit: 0.03 });
    for (const sy of [-1, 1]) s.box(0.07, h, 0.09, shx + sy * 0.165, yc, FZ + 0.085, SHUTTER_D, { l: L_WOOD, uvs: 0.85 });
    for (const yy of [yTop - 0.05, yc, yBot + 0.05]) s.box(0.42, 0.085, 0.085, shx, yy, FZ + 0.09, SHUTTER_D, { l: L_WOOD, uvs: 0.85 });
    for (let k = -2; k <= 2; k++) {
      if (k === 0) continue;
      s.box(0.30, 0.05, 0.045, shx, yc + k * h * 0.15, FZ + 0.112, SHUTTER_D, { l: L_WOOD, uvs: 0.85, r: [0.25, 0, 0] });
    }
    s.box(0.05, 0.12, 0.05, shx - sx * 0.15, yc + h * 0.28, FZ + 0.12, IRON, { l: L_STONE });
    s.box(0.05, 0.12, 0.05, shx - sx * 0.15, yc - h * 0.28, FZ + 0.12, IRON, { l: L_STONE });
  }
  if (flowers) {
    s.box(w + 0.06, 0.25, 0.30, x, yBot - 0.36, FZ + 0.31, C(0x7b5238), { l: L_WOOD, uvs: 0.9, jit: 0.03 });
    s.box(w - 0.14, 0.06, 0.22, x, yBot - 0.23, FZ + 0.31, C(0x4a3527), { l: L_EARTH, uvs: 0.8 });
    for (let i = 0; i < 6; i++) {
      const lx = x - w / 2 + 0.2 + i * (w - 0.4) / 5;
      s.ico(0.11, lx, yBot - 0.15 + rand(0, 0.04), FZ + 0.31 + rand(-0.06, 0.06),
        i % 2 ? C(0x6c9e4e) : C(0x55893f), { sc: [1.1, 0.8, 1], l: L_LEAF, jit: 0.08, uvs: 0.7 });
      if (i % 2 === 0) {
        const petal = [C(0xe36a5a), C(0xf2c84b), C(0xf3e6d0), C(0xd97fa0)][(i / 2 + Math.round(rand(0, 2))) % 4];
        s.ico(0.055, lx + rand(-0.07, 0.07), yBot - 0.04 + rand(0, 0.05), FZ + 0.34, petal, { l: L_LEAF, jit: 0.04 });
      }
    }
  }
}

/** Rooftop stage: a tiled roof high on the left with the chimney, stepping down to the right eave. */
function addNeighbourhood(s: Soup) {
  const rand = makeRng(731).range;
  const bark = C(0x70422c), grass = C(0x719449);
  s.box(68, 1.6, 49, 0, -5.8, -3, grass, { l: L_EARTH });
  // A flagstone walk, clipped hedges and a low picket fence.
  for (let i = -15; i <= 15; i++) {
    s.box(1.95, .1, 2.1, i * 2, -4.96, 13, i % 2 ? STONE_M : STONE_L, { l: L_STONE });
    if (Math.abs(i) > 1) {
      s.ico(1.26, i * 2, -4.42, 15.3, SHUTTER, { l: L_LEAF, jit: .13 });
      for (let j = 0; j < 4; j++) s.ico(.2, i * 2 + rand(-.85, .85), -3.35, 15.3 + rand(-.5, .5), j % 2 ? TRIM : CLAY_L, { d: 0 });
    }
  }
  for (const side of [-1, 1]) {
    for (const y of [-4.5, -3.8]) s.box(29, .16, .16, side * 16.5, y, 16.6, TRIM, { l: L_WOOD });
    for (let i = 2; i <= 31; i++) s.box(.54, 1.85, .16, side * i, -4.08, 16.72, TRIM, { l: L_WOOD });
  }
  // Branch forks and progressively lighter, smaller clusters above the canopy.
  for (const [x, z, scale] of [[-25.5, -3, 1], [-24, 9, .68], [26, 6, .78], [26, -11, .95], [-16, -16, .72], [6, -17, .66]]) {
    const fork = -5 + 6 * scale;
    s.seg([x, -5.2, z], [x, fork, z], scale, .57 * scale, bark, { l: L_WOOD });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, radius = (i < 6 ? 2.65 : 1.1) * scale;
      const bx = x + Math.cos(a) * radius, bz = z + Math.sin(a) * radius;
      const by = fork + (i < 6 ? 3 : 5.3) * scale + rand(-.5, .5);
      s.seg([x, fork - 1, z], [bx, by, bz], .4 * scale, .12, bark, { l: L_WOOD });
      for (let j = 0; j < 3; j++) {
        s.ico((2.55 - .57 * j) * scale, bx + rand(-.45, .45), by + j * scale, bz + rand(-.45, .45),
          C([0x397345, 0x76a442, 0xb0c849][j]), { sc: [1, .8, 1], l: L_LEAF, jit: .15 });
      }
    }
  }
  // Stagger the ridge lines of the houses across the alley.
  for (let i = -2; i <= 2; i++) {
    const x = i * 12, eave = rand(-1, 1.8), tile = i % 2 ? COPPER_D : SHINGLES[0];
    s.box(10.8, eave + 5, 9, x, (eave - 5) / 2, -21, WALL_CREAM, { l: L_PLASTER });
    for (const side of [-1, 1]) {
      for (let j = 0; j < 8; j++) s.box(11.5, .23, .82, x, eave + 2.4 - .32 * j, -21 + side * (.32 + .64 * j), tile, { r: [side * .464, 0, 0], l: L_STONE, jit: .06 });
      addWindow(s, x + side * 2.6, -16.5, eave - 1.6, 1.5, 1.65, true, rand);
    }
    s.box(11.7, .36, .46, x, eave + 2.56, -21, tile, { l: L_STONE });
    s.box(1, 3.6, 1, x + 3.4, eave + 1.8, -20, BRICK[0], { l: L_STONE });
    s.box(1.3, .28, 1.3, x + 3.4, eave + 3.6, -20, STONE_CAP);
  }
}

export function addRoof(s: Soup) {
  addNeighbourhood(s);
  const rand = makeRng(0x700F).range;
  const FZ = BODY_FRONT;

  // ---------- House body under the roof ----------
  s.box(BODY_W, 5.0, BODY_D, BODY_CX, -2.5, BODY_CZ, WALL_CREAM, { l: L_PLASTER, uvs: 0.26, jit: 0.022 });
  // Stone foundation and cap ledge.
  s.box(BODY_W + 0.18, 1.35, 0.32, BODY_CX, -4.5, FZ + 0.02, C(0x9c9384), { l: L_STONE, uvs: 0.55, jit: 0.03 });
  s.box(BODY_W + 0.32, 0.16, 0.46, BODY_CX, -3.80, FZ + 0.06, C(0xd6c8b0), { l: L_STONE, uvs: 0.75, jit: 0.02 });
  // Cornice, frieze and dentils.
  s.box(BODY_W - 0.1, 0.28, 0.08, BODY_CX, -0.44, FZ + 0.03, C(0xe8d8ba), { l: L_WOOD, uvs: 0.7, jit: 0.02 });
  s.box(BODY_W + 0.2, 0.10, 0.30, BODY_CX, -0.25, FZ + 0.10, C(0xd7c4a3), { l: L_WOOD, uvs: 0.75, jit: 0.02 });
  s.box(BODY_W + 0.36, 0.20, 0.46, BODY_CX, -0.10, FZ + 0.14, TRIM, { l: L_WOOD, uvs: 0.75, jit: 0.02 });
  for (let x = BODY_LEFT + 0.45; x < BODY_RIGHT - 0.35; x += 0.42) {
    s.box(0.18, 0.14, 0.14, x, -0.36, FZ + 0.20, TRIM, { l: L_WOOD, uvs: 0.8, jit: 0.02 });
  }
  // Corner quoins.
  for (let i = 0; i < 9; i++) {
    const y = -3.68 + i * 0.39;
    const w = i % 2 ? 0.38 : 0.58;
    const col = i % 2 ? STONE_M : STONE_L;
    s.box(w, 0.33, 0.14, BODY_LEFT + w / 2, y, FZ + 0.05, col, { l: L_STONE, uvs: 0.8, jit: 0.02 });
    s.box(w, 0.33, 0.14, BODY_RIGHT - w / 2, y, FZ + 0.05, col, { l: L_STONE, uvs: 0.8, jit: 0.02 });
  }
  // Windows with shutters and window boxes.
  const winW = 1.72, winH = 1.58, winY = -1.86;
  const wx = [-14.75, -8.85, -2.95, 2.95, 8.85, 14.75].map(o => BODY_CX + o);
  for (let i = 0; i < wx.length; i++) addWindow(s, wx[i], FZ, winY, winW, winH, i !== 2 && i !== 3, rand);
  // Central wall lantern.
  {
    const lx = BODY_CX, ly = -1.42;
    s.box(0.42, 0.07, 0.07, lx, ly + 0.32, FZ + 0.18, IRON, { l: L_STONE });
    s.box(0.07, 0.16, 0.07, lx, ly + 0.40, FZ + 0.16, IRON, { l: L_STONE });
    s.box(0.10, 0.10, 0.10, lx, ly + 0.22, FZ + 0.36, IRON, { l: L_STONE });
    s.box(0.24, 0.32, 0.24, lx, ly, FZ + 0.36, C(0xffdf9c), { l: L_PLASTER, rough: 0.35, emis: 0.85 });
    for (const sx of [-1, 1]) s.box(0.035, 0.36, 0.25, lx + sx * 0.12, ly, FZ + 0.36, IRON, { l: L_STONE });
    s.box(0.31, 0.09, 0.31, lx, ly + 0.19, FZ + 0.36, IRON, { l: L_STONE });
    s.box(0.29, 0.07, 0.29, lx, ly - 0.18, FZ + 0.36, IRON, { l: L_STONE });
    s.box(0.06, 0.14, 0.06, lx, ly - 0.27, FZ + 0.36, IRON, { l: L_STONE });
  }
  // Copper downspouts at both ends of the facade.
  const lowEaveY = roofColY(0);
  const spouts: [number, number][] = [
    [BODY_LEFT + 0.55, lowEaveY - 0.175],
    [BODY_RIGHT - 0.62, lowEaveY - 0.175],
  ];
  for (const [sx, topY] of spouts) {
    const botY = -4.62, h = topY - botY;
    s.cyl(0.085, h, sx, (topY + botY) / 2, FZ + 0.17, GUTTER, { n: 8, l: L_STONE, uvs: 0.9 });
    s.box(0.27, 0.34, 0.25, sx, topY - 0.16, FZ + 0.17, GUTTER, { l: L_STONE, uvs: 0.9 });
    for (let y = topY - 0.9; y > botY + 0.4; y -= 1.15) s.box(0.25, 0.07, 0.13, sx, y, FZ + 0.135, IRON, { l: L_STONE });
    s.box(0.17, 0.16, 0.36, sx, botY + 0.02, FZ + 0.32, GUTTER, { l: L_STONE, r: [0.55, 0, 0] });
    // Short swan-neck into the eave gutter.
    s.seg([sx, topY - 0.02, FZ + 0.16], [sx, topY + 0.06, FZ - 0.34], 0.085, 0.085, GUTTER, { n: 6, l: L_STONE });
  }
  const rightGutterY = lowEaveY - 0.225;
  s.seg([BODY_RIGHT - 0.62, rightGutterY, FZ - 0.14], [ROOF_RIGHT + 0.18, rightGutterY, FZ - 0.32], 0.085, 0.085, GUTTER, { n: 6, l: L_STONE });

  // ---------- Tiled roof deck ----------
  const cols = roofColumns();
  const tileDepthRiser = TILE_DEPTH - 0.4;
  for (const col of cols) {
    const colW = col.x1 - col.x0, xc = (col.x0 + col.x1) / 2, top = col.top;
    // Deck slab and supporting plaster riser.
    s.box(colW - 0.02, 0.07, TILE_DEPTH, xc, top - 0.085, TILE_ZC, UNDER, { l: L_WOOD, uvs: 0.6, jit: 0.02 });
    const riserH = Math.max(0.10, top - 0.12);
    s.box(colW - 0.04, riserH, tileDepthRiser, xc, riserH / 2, TILE_ZC, WALL_CREAM, { l: L_PLASTER, uvs: 0.3, jit: 0.02 });
    s.box(colW - 0.02, 0.11, tileDepthRiser + 0.16, xc, top - 0.155, TILE_ZC, WALL_SHADE, { l: L_WOOD, uvs: 0.7, jit: 0.02 });
    s.box(colW - 0.02, 0.09, tileDepthRiser + 0.1, xc, 0.06, TILE_ZC, C(0xbfa987), { l: L_WOOD, uvs: 0.7, jit: 0.02 });

    // Shingle tabs: play grid, back verge and front eave strip.
    const tx0 = col.x0 + 0.015, tx1 = col.x1 - 0.015;
    for (let r = 0; r < LAWN.rows; r++) {
      const z = cellZ(r);
      addTileField(s, rand, tx0, tx1, top, z - CELL / 2, z + CELL / 2, r, col.key);
    }
    addTileField(s, rand, tx0, tx1, top, TILE_BACK, -HALF_D, -1, col.key);
    addTileField(s, rand, tx0, tx1, top, HALF_D, TILE_FRONT, 10, col.key);

    // Front and back eaves: soffit trim, fascia and patina copper gutter.
    for (const side of [-1, 1]) {
      const ze = side > 0 ? TILE_FRONT : TILE_BACK;
      s.box(colW - 0.02, 0.06, 0.16, xc, top - 0.045, ze + side * 0.05, TRIM, { l: L_WOOD, uvs: 0.85, jit: 0.02 });
      s.box(colW - 0.02, 0.26, 0.12, xc, top - 0.17, ze + side * 0.08, FASCIA, { l: L_WOOD, uvs: 0.85, jit: 0.03 });
      s.box(0.13, 0.11, 0.24, xc, top - 0.29, ze + side * 0.14, C(0x5a4636), { l: L_WOOD, uvs: 0.8 });
      s.cyl(0.085, colW - 0.02, xc, top - 0.225, ze + side * 0.22, GUTTER,
        { n: 8, r: [0, 0, Math.PI / 2], l: L_STONE, uvs: 0.9, jit: 0.03 });
    }
  }

  // ---------- Right-hand downslope beyond the planting grid ----------
  {
    const x0 = HALF_W, x1 = ROOF_RIGHT;
    const y0 = roofColY(LAWN.cols - 1), y1 = roofColY(0);
    const run = x1 - x0, drop = y0 - y1;
    const len = Math.hypot(run, drop);
    const ang = Math.atan2(drop, run);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const rot: [number, number, number] = [0, 0, -ang];
    const px = (along: number, off: number) => x0 + ca * along + sa * off;
    const py = (along: number, off: number) => y0 - sa * along + ca * off;
    // Sloped deck slab and staggered shingles.
    s.box(len, 0.075, TILE_DEPTH, px(len / 2, -0.0875), py(len / 2, -0.0875), TILE_ZC, UNDER,
      { r: rot, l: L_WOOD, uvs: 0.6, jit: 0.02 });
    const segs: [number, number, number][] = [[TILE_BACK, -HALF_D, -1]];
    for (let r = 0; r < LAWN.rows; r++) { const z = cellZ(r); segs.push([z - CELL / 2, z + CELL / 2, r]); }
    segs.push([HALF_D, TILE_FRONT, 10]);
    for (const [z0, z1, rKey] of segs) {
      const d = z1 - z0;
      const courses = 5;
      const tabsN = (rKey & 1) ? 4 : 3;
      const cw = len / courses, tabD = d / tabsN;
      for (let i = 0; i < courses; i++) {
        const along = (i + 0.5) * cw;
        const base = SHINGLES[(((rKey + 2) * 3 + LAWN.cols * 2 + i * 2) % SHINGLES.length + SHINGLES.length) % SHINGLES.length];
        for (let j = 0; j < tabsN; j++) {
          const zc = z0 + (j + 0.5) * tabD;
          let col = mulC(base, rand(0.9, 1.05));
          if (rand(0, 1) < 0.05) col = mixC(col, MOSS, rand(0.22, 0.45));
          const off = -0.025 + (i ? 0.006 : 0);
          s.box(cw - 0.03, 0.052, tabD - 0.022, px(along, off), py(along, off), zc, col,
            { r: rot, l: L_STONE, uvs: 1.05, rough: 0.86, jit: 0.03 });
        }
      }
    }
    // Gable infill under the slope, front and back.
    const depth = TILE_DEPTH - 0.4;
    const zF = TILE_ZC + depth / 2, zB = TILE_ZC - depth / 2;
    for (const zz of [zF, zB]) {
      s.quad([x0, 0, zz], [x1, 0, zz], [x1, y1 - 0.04, zz], [x0, y0 - 0.04, zz], WALL_CREAM, L_PLASTER, 0.9,
        { uvs: 0.3, jit: 0.02, dbl: true });
    }
    // Sloped front/back eaves with brackets and patina copper gutters.
    for (const side of [-1, 1]) {
      const ze = side > 0 ? TILE_FRONT : TILE_BACK;
      s.box(len + 0.04, 0.06, 0.16, px(len / 2, -0.045), py(len / 2, -0.045), ze + side * 0.05, TRIM,
        { r: rot, l: L_WOOD, uvs: 0.85, jit: 0.02 });
      s.box(len + 0.04, 0.26, 0.12, px(len / 2, -0.17), py(len / 2, -0.17), ze + side * 0.08, FASCIA,
        { r: rot, l: L_WOOD, uvs: 0.85, jit: 0.03 });
      for (let k = 0; k < 4; k++) {
        const along = (k + 0.5) * len / 4;
        s.box(0.13, 0.11, 0.24, px(along, -0.29), py(along, -0.29), ze + side * 0.14, C(0x5a4636),
          { r: rot, l: L_WOOD, uvs: 0.8 });
      }
      s.seg([px(0, -0.225), py(0, -0.225), ze + side * 0.22], [px(len, -0.225), py(len, -0.225), ze + side * 0.22],
        0.085, 0.085, GUTTER, { n: 8, l: L_STONE, uvs: 0.9 });
    }
  }

  // Finished trim on each stepped terrace edge.
  for (let i = 0; i < cols.length - 1; i++) {
    const a = cols[i], b = cols[i + 1];
    if (Math.abs(a.top - b.top) > 0.02) {
      const hi = Math.max(a.top, b.top);
      s.box(0.09, 0.24, TILE_DEPTH - 0.14, a.x1 + 0.01, hi - 0.14, TILE_ZC, FASCIA, { l: L_WOOD, uvs: 0.85, jit: 0.02 });
    }
  }

  const topL = roofColY(0), topR = roofColY(0);
  s.box(0.12, 0.26, TILE_DEPTH + 0.18, ROOF_LEFT - 0.06, topL - 0.17, TILE_ZC, FASCIA, { l: L_WOOD, uvs: 0.85, jit: 0.03 });
  s.box(0.16, 0.06, TILE_DEPTH + 0.18, ROOF_LEFT - 0.06, topL - 0.045, TILE_ZC, TRIM, { l: L_WOOD, uvs: 0.85, jit: 0.02 });
  s.cyl(0.092, TILE_DEPTH + 0.24, ROOF_LEFT - 0.21, topL - 0.225, TILE_ZC, GUTTER,
    { n: 8, r: [Math.PI / 2, 0, 0], l: L_STONE, uvs: 0.9, jit: 0.03 });
  for (let i = 0; i < 8; i++) {
    const z = TILE_BACK + 0.4 + i * (TILE_DEPTH - 0.8) / 7;
    s.box(0.13, 0.11, 0.24, ROOF_LEFT - 0.14, topL - 0.29, z, C(0x5a4636), { l: L_WOOD, uvs: 0.8 });
  }
  for (const ze of [TILE_BACK - 0.10, TILE_FRONT + 0.10]) {
    s.box(0.24, 0.24, 0.10, ROOF_LEFT - 0.21, topL - 0.225, ze, GUTTER, { l: L_STONE, uvs: 0.9 });
  }
  s.box(0.12, 0.26, TILE_DEPTH + 0.18, ROOF_RIGHT + 0.06, topR - 0.17, TILE_ZC, FASCIA, { l: L_WOOD, uvs: 0.85, jit: 0.03 });
  s.box(0.16, 0.06, TILE_DEPTH + 0.18, ROOF_RIGHT + 0.06, topR - 0.045, TILE_ZC, TRIM, { l: L_WOOD, uvs: 0.85, jit: 0.02 });
  s.cyl(0.092, TILE_DEPTH + 0.24, ROOF_RIGHT + 0.21, topR - 0.225, TILE_ZC, GUTTER,
    { n: 8, r: [Math.PI / 2, 0, 0], l: L_STONE, uvs: 0.9, jit: 0.03 });
  for (let i = 0; i < 8; i++) {
    const z = TILE_BACK + 0.4 + i * (TILE_DEPTH - 0.8) / 7;
    s.box(0.13, 0.11, 0.24, ROOF_RIGHT + 0.14, topR - 0.29, z, C(0x5a4636), { l: L_WOOD, uvs: 0.8 });
  }
  for (const ze of [TILE_BACK - 0.10, TILE_FRONT + 0.10]) {
    s.box(0.24, 0.24, 0.10, ROOF_RIGHT + 0.21, topR - 0.225, ze, GUTTER, { l: L_STONE, uvs: 0.9 });
  }

  // ---------- Rooftop fittings ----------
  // Chimney near the upper-left corner of the roof.
  addChimney(s, ROOF_LEFT + 1.7, TILE_BACK + 2.35, roofColY(0), rand);

  // Practical fittings along the back verge on the flat top.
  const backZ = -HALF_D - 1.12;
  addWaterTank(s, cellX(15), roofColY(15), -11.05, rand);
  addSkylight(s, cellX(13), roofColY(13), -11.12);
  addACUnit(s, cellX(12), roofColY(12), -11.10);
  addAerial(s, cellX(10) + 0.42, roofColY(10), -11.15);
  addPlanter(s, cellX(4), roofColY(4), backZ, rand);
  addPlanter(s, cellX(9), roofColY(9), backZ, rand);
  addPlanter(s, cellX(16), roofColY(16), backZ, rand);

  // Spare stack of ridge-worn tiles near the tank.
  {
    const stx = cellX(14), stz = -11.6, sty = roofColY(14);
    for (let i = 0; i < 5; i++) {
      s.box(0.62, 0.085, 0.42, stx + rand(-0.10, 0.10), sty + 0.06 + i * 0.092, stz + rand(-0.07, 0.07),
        SHINGLES[(i + 2) % SHINGLES.length], { l: L_STONE, uvs: 0.92, r: [0, rand(-0.24, 0.24), 0], jit: 0.04 });
    }
    s.box(0.62, 0.085, 0.42, stx + 0.52, sty + 0.30, stz + 0.06, SHINGLES[3],
      { l: L_STONE, uvs: 0.92, r: [0.08, 0.25, 1.12], jit: 0.04 });
    s.box(0.55, 0.085, 0.38, stx - 0.44, sty + 0.06, stz + 0.2, SHINGLES[4],
      { l: L_STONE, uvs: 0.92, r: [0, 0.32, 0], jit: 0.04 });
  }
  // Small lead vent stack on the downhill side.
  {
    const vx = cellX(17), vz = -HALF_D - 1.2, vy = roofColY(17);
    s.box(0.34, 0.10, 0.34, vx, vy + 0.05, vz, C(0x5c6668), { l: L_STONE });
    s.cyl(0.10, 0.78, vx, vy + 0.44, vz, C(0x5b6468), { n: 8, l: L_STONE, uvs: 0.85 });
    s.cyl(0.16, 0.06, vx, vy + 0.78, vz, IRON, { n: 8, l: L_STONE });
    s.cone(0.20, 0.22, vx, vy + 0.92, vz, C(0x4c5558), { n: 8, l: L_STONE, jit: 0.03 });
  }
  // Soft moss flecks tucked into the back and ridge seams.
  for (let i = 0; i < 14; i++) {
    const mx = rand(ROOF_LEFT + 0.5, HALF_W - 1);
    const mz = rand(TILE_BACK + 0.2, -HALF_D + 0.2);
    const tileCol = cols.find(c => mx >= c.x0 && mx < c.x1);
    if (!tileCol) continue;
    s.ico(0.13, mx, tileCol.top + 0.015, mz, MOSS, { sc: [1.5, 0.3, 1.0], l: L_LEAF, uvs: 0.65, jit: 0.1 });
  }
}
