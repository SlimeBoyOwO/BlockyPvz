import * as THREE from 'three';
import type { Crater } from '../core/types';
import { LAWN } from '../core/config';
import { TAU } from '../core/math';
import { plantSurfaceY } from '../core/roof';
import { isWaterRow } from '../content/levels';
import { C } from './palette';
import { Soup, L_EARTH, L_PLASTER, L_STONE } from './gfx';
import { MAT } from './state';
import { pool } from './pool-water';

function rnd(seed: number, i: number): number {
  const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

const LAND_PIT = C(0x1c140e);
const LAND_DEEP = C(0x0e0a06);
const LAND_CLOD = C(0x5a4330);
const LAND_CLOD_D = C(0x3e2d20);
const LAND_STONE = C(0x7c7565);

/** Blasted earth tile: dark stepped pit with cracks and scattered clods. */
function addLandTile(S: Soup, x: number, y: number, z: number, seed: number) {
  S.box(LAWN.cell + .02, .05, LAWN.cell + .02, x, y + .015, z, LAND_PIT, { l: L_EARTH, rough: .98, uvs: .55, jit: .03 });
  S.box(1.58, .04, 1.58, x, y + .03, z, C(0x140e0a), { l: L_EARTH, rough: 1, uvs: .5, jit: .03 });
  S.box(1.1, .035, 1.1, x, y + .045, z, LAND_DEEP, { l: L_EARTH, rough: 1, uvs: .4, jit: .02, r: [0, .18, 0] });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + rnd(seed, i) * .7;
    const len = .5 + rnd(seed, i + 10) * .4;
    const r = .26 + len * .5;
    S.box(.07, .018, len, x + Math.cos(a) * r * .5, y + .062, z + Math.sin(a) * r * .5,
      LAND_DEEP, { l: L_EARTH, uvs: .4, jit: 0, r: [0, a, 0] });
  }
  for (let i = 0; i < 5; i++) {
    const a = rnd(seed, i + 20) * TAU;
    const rad = .32 + rnd(seed, i + 30) * .5;
    const s = .07 + rnd(seed, i + 40) * .09;
    const c = i % 3 === 0 ? LAND_STONE : i % 3 === 1 ? LAND_CLOD : LAND_CLOD_D;
    S.box(s * 1.3, s * .7, s * 1.1, x + Math.cos(a) * rad, y + .05 + s * .35, z + Math.sin(a) * rad,
      c, { l: i % 3 === 0 ? L_STONE : L_EARTH, rough: .95, uvs: .8, jit: .08, r: [0, a, (rnd(seed, i + 50) - .5) * .5] });
  }
}

const WATER_DEEP = C(0x061d31);
const WATER_NAVY = C(0x0a3552);
const WATER_MID = C(0x166287);
const WATER_BRIGHT = C(0x2c9fc0);
const WATER_LIGHT = C(0x6fd1dd);
const WATER_FOAM = C(0xcfedf0);

/** Flooded pool tile: dark whirlpool floor with concentric ripples and foam. */
function addWaterTile(S: Soup, x: number, y: number, z: number, seed: number) {
  S.box(LAWN.cell + .02, .04, LAWN.cell + .02, x, y + .005, z, WATER_DEEP, { l: L_PLASTER, rough: .35, uvs: .45, jit: .02 });
  const rings: [number, number, number[], number][] = [
    [1.7, .12, WATER_MID, .016],
    [1.36, -.15, WATER_BRIGHT, .022],
    [1.04, .2, WATER_NAVY, .028],
    [.72, -.24, WATER_BRIGHT, .034],
    [.44, .3, WATER_LIGHT, .040],
    [.2, -.35, WATER_DEEP, .046],
  ];
  for (const [sz, rot, col, dy] of rings) {
    S.box(sz, .012, sz, x, y + dy, z, col, { l: L_PLASTER, rough: .3, uvs: .5, jit: .02, r: [0, rot, 0] });
  }
  for (let i = 0; i < 6; i++) {
    const a = rnd(seed, i + 60) * TAU;
    const rad = .45 + rnd(seed, i + 70) * .42;
    const s = .05 + rnd(seed, i + 80) * .06;
    S.box(s * 1.5, s * .5, s * 1.2, x + Math.cos(a) * rad, y + .055 + rnd(seed, i + 90) * .03, z + Math.sin(a) * rad,
      i % 2 ? WATER_FOAM : WATER_LIGHT, { l: L_PLASTER, rough: .25, uvs: .6, jit: .04, r: [0, a, 0] });
  }
}

// side: 0 = +X, 1 = -X, 2 = +Z, 3 = -Z
function addLandRim(S: Soup, x: number, y: number, z: number, side: number, seed: number) {
  const alongX = side < 2;
  const nx = side === 0 ? 1 : side === 1 ? -1 : 0;
  const nz = side === 2 ? 1 : side === 3 ? -1 : 0;
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * .62 + (rnd(seed, i) - .5) * .18;
    const dist = .94 + (rnd(seed, i + 5) - .5) * .06;
    const px = x + nx * dist + (alongX ? 0 : off);
    const pz = z + nz * dist + (alongX ? off : 0);
    const w = alongX ? .5 + rnd(seed, i + 8) * .16 : .26 + rnd(seed, i + 8) * .1;
    const d = alongX ? .26 + rnd(seed, i + 8) * .1 : .5 + rnd(seed, i + 8) * .16;
    const h = .12 + rnd(seed, i + 11) * .15;
    const stone = i === 1;
    const col = stone ? LAND_STONE : i % 2 ? LAND_CLOD : LAND_CLOD_D;
    S.box(w, h, d, px, y + .02 + h * .5, pz, col,
      { l: stone ? L_STONE : L_EARTH, rough: .96, uvs: .8, jit: .08, r: [0, (rnd(seed, i + 14) - .5) * .4, 0] });
  }
}

function addWaterRim(S: Soup, x: number, y: number, z: number, side: number, seed: number) {
  const alongX = side < 2;
  const nx = side === 0 ? 1 : side === 1 ? -1 : 0;
  const nz = side === 2 ? 1 : side === 3 ? -1 : 0;
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * .62 + (rnd(seed, i) - .5) * .18;
    const dist = .94 + (rnd(seed, i + 5) - .5) * .06;
    const px = x + nx * dist + (alongX ? 0 : off);
    const pz = z + nz * dist + (alongX ? off : 0);
    const w = alongX ? .46 + rnd(seed, i + 8) * .16 : .24 + rnd(seed, i + 8) * .1;
    const d = alongX ? .24 + rnd(seed, i + 8) * .1 : .46 + rnd(seed, i + 8) * .16;
    const h = .07 + rnd(seed, i + 11) * .1;
    const col = i === 1 ? WATER_BRIGHT : i % 2 ? WATER_MID : WATER_NAVY;
    S.box(w, h, d, px, y + .01 + h * .5, pz, col,
      { l: L_PLASTER, rough: .3, uvs: .55, jit: .05, r: [0, (rnd(seed, i + 14) - .5) * .4, 0] });
    if (i !== 2) {
      const fw = alongX ? w * .55 : w * 1.3;
      const fd = alongX ? d * 1.3 : d * .55;
      S.box(fw, .025, fd, px, y + .01 + h + .01, pz, WATER_FOAM,
        { l: L_PLASTER, rough: .25, uvs: .7, jit: .04, r: [0, (rnd(seed, i + 14) - .5) * .4, 0] });
    }
  }
}

/** Builds one standalone crater model (water and land cells use different tiles). */
export function buildCraterMesh(c: Crater, level: number): THREE.Mesh {
  const S = new Soup();
  const size = Math.max(1, c.size ?? 1);
  const half = Math.floor(size / 2);
  const inBounds = (row: number, col: number) => row >= 0 && row < LAWN.rows && col >= 0 && col < LAWN.cols;
  const inside = (dr: number, dc: number) => Math.abs(dr) <= half && Math.abs(dc) <= half;
  const sides: [number, number, number][] = [[-1, 0, 3], [1, 0, 2], [0, -1, 1], [0, 1, 0]];
  for (let dr = -half; dr <= half; dr++) {
    for (let dc = -half; dc <= half; dc++) {
      const row = c.row + dr, col = c.col + dc;
      if (!inBounds(row, col)) continue;
      const x = dc * LAWN.cell, z = dr * LAWN.cell;
      const water = isWaterRow(level, row);
      const y = water ? pool.level + .018 : plantSurfaceY(level, col) + .012;
      const seed = (row * 31 + col * 17 + c.id * 7) | 0;
      if (water) addWaterTile(S, x, y, z, seed);
      else addLandTile(S, x, y, z, seed);
      for (const [edr, edc, side] of sides) {
        const nr = dr + edr, nc = dc + edc;
        if (inside(nr, nc) && inBounds(c.row + nr, c.col + nc)) continue;
        const rseed = seed + nr * 13 + nc * 29;
        if (water) addWaterRim(S, x, y, z, side, rseed);
        else addLandRim(S, x, y, z, side, rseed);
      }
    }
  }
  const mesh = new THREE.Mesh(S.build(), MAT.world);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}
