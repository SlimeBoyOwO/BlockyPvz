import type { GameState, Grave, Crater, Zombie, Sun, Bone, SimContext } from '../core/types';
import { LAWN, cellX, cellZ, cellCol } from '../core/config';
import { isOpenSea, isWaterRow } from '../content/levels';
import { swapRemove, HPI, TAU } from '../core/math';
import { COL } from '../core/palette';
import { nextId } from './state';
import { graveAt, craterAt } from './targeting';
import { ZOMBIE_TYPES } from '../content/zombies';

export function makeGrave(
  ctx: SimContext,
  row: number,
  col: number,
  o: { rise?: number; quiet?: boolean } = {},
): Grave | null {
  const state = ctx.state;
  if (row < 0 || row >= LAWN.rows || col < 0 || col >= LAWN.cols) return null;
  if (graveAt(state, row, col) || state.grid[row][col] || craterAt(state, row, col)) return null;
  const rise = o.rise || 0;
  const gv: Grave = {
    id: nextId(),
    row, col,
    x: cellX(col), z: cellZ(row),
    hp: 1100, maxHp: 1100,
    flash: 0,
    t: ctx.rng() * 6,
    rise,
    dead: false,
    barY: state.level === 2 ? 1.3 : 1.95,
  };
  state.graves.push(gv);
  if (!o.quiet) {
    ctx.fx.burst(gv.x, 0.25, gv.z, 8, COL.earthD, 1.7, 0.09, 0.55, { grav: 7 });
    ctx.sfx('crumble');
  }
  ctx.emit({ type: 'grave:spawned', graveId: gv.id });
  return gv;
}

export function spawnGraves(ctx: SimContext): void {
  const state = ctx.state;
  const want = 4 + Math.floor(ctx.rng() * 3);
  const used = new Set<number>();
  let guard = 0;
  while (used.size < want && guard++ < 120) {
    const row = Math.floor(ctx.rng() * LAWN.rows);
    const col = 1 + Math.floor(ctx.rng() * (LAWN.cols - 2));
    const key = row * LAWN.cols + col;
    if (used.has(key)) continue;
    if (makeGrave(ctx, row, col, { quiet: true })) used.add(key);
  }
}

export function killGrave(ctx: SimContext, gv: Grave): void {
  if (!gv || gv.dead) return;
  gv.dead = true;
  const i = ctx.state.graves.indexOf(gv);
  if (i >= 0) swapRemove(ctx.state.graves, i);
  ctx.fx.burst(gv.x, 0.6, gv.z, 16, COL.stoneL, 2.7, 0.11, 0.85, { grav: 8 });
  ctx.fx.burst(gv.x, 0.2, gv.z, 8, COL.earthD, 1.7, 0.09, 0.6, { grav: 7 });
  ctx.sfx('crumble');
  ctx.emit({ type: 'grave:died', graveId: gv.id });
}

export function hurtGrave(ctx: SimContext, gv: Grave, dmg: number): void {
  if (!gv || gv.dead) return;
  gv.hp -= dmg;
  gv.flash = 1;
  if (gv.hp <= 0) killGrave(ctx, gv);
}

export function clearGraves(ctx: SimContext): void {
  for (const gv of ctx.state.graves) gv.dead = true;
  ctx.state.graves.length = 0;
}

export function makeCrater(ctx: SimContext, row: number, col: number, dur: number, size = 1): Crater {
  const span = Math.max(1, size | 0);
  const c: Crater = {
    id: nextId(), row, col, size: span > 1 ? span : undefined,
    x: cellX(col), z: cellZ(row), until: ctx.state.t + dur,
  };
  // A larger blast supersedes any older crater it covers.
  if (span > 1) {
    const half = Math.floor(span / 2);
    for (let i = ctx.state.craters.length - 1; i >= 0; i--) {
      const o = ctx.state.craters[i];
      const oh = Math.floor((o.size ?? 1) / 2);
      if (Math.abs(o.row - row) <= half + oh && Math.abs(o.col - col) <= half + oh) {
        swapRemove(ctx.state.craters, i);
      }
    }
  }
  ctx.state.craters.push(c);
  ctx.emit({ type: 'crater:spawned', craterId: c.id });
  return c;
}

export function clearCraters(ctx: SimContext): void {
  ctx.state.craters.length = 0;
}

export function spawnZombie(
  ctx: SimContext,
  row: number,
  o: { type?: string; x?: number; hpMul?: number; spdMul?: number } = {},
): Zombie | null {
  const state = ctx.state;
  const type = o.type || 'basic';
  const crossesSea = type === 'pirate' || type === 'gull' || type === 'impcannon';
  if (!crossesSea && isOpenSea(state.level, row, o.x === undefined ? LAWN.cols : cellCol(o.x))) return null;
  if (state.level !== 4 && (crossesSea || type === 'barrel' || type === 'barrelhelm')) return null;
  if (type === 'giant' && ![3, 4, 5, 6, 7].includes(state.level)) return null;
  if (type === 'imp' && ![3, 4, 5, 6].includes(state.level)) return null;
  if (type === 'giant' && isWaterRow(state.level, row)) return null;
  if (state.level !== 5 && ['piano','flock','chick','miner','bull','carthelm','revolver'].includes(type)) return null;
  if (type === 'slab' && state.level !== 2) return null;
  if (type === 'brickhelm' && state.level !== 3) return null;
  if (state.level !== 6 && ['balloon','pogo','knight','joust'].includes(type)) return null;
  if (type === 'clown' && state.level !== 6 && state.level !== 7) return null;
  if (state.level !== 7 && ['ladder','bungee','basketball','gentleman'].includes(type)) return null;
  const def = ZOMBIE_TYPES[type] || ZOMBIE_TYPES.basic;
  if (def.lane && ((state.level !== 3 && state.level !== 6) ||
      isWaterRow(state.level, row) !== (def.lane === 'water'))) return null;
  const hpMul = o.hpMul || 1;
  const bucket = ZOMBIE_TYPES.bucket;
  const hp = type === 'icecar' ? bucket.hp * hpMul + bucket.armor! : def.hp * hpMul;
  const egypt = state.level === 2;
  const tint0: [number, number, number] = egypt
    ? [ctx.rng.range(0.99, 1.07), ctx.rng.range(0.9, 0.99), ctx.rng.range(0.74, 0.86)]
    : [ctx.rng.range(0.94, 1.03), ctx.rng.range(0.97, 1.05), ctx.rng.range(0.93, 1.02)];
  const z: Zombie = {
    id: nextId(),
    type, def, row, mummy: egypt,
    x: o.x === undefined ? LAWN.halfW + 2.2 + ctx.rng.range(0, 2.2) : o.x,
    z: cellZ(row) + ctx.rng.range(-0.4, 0.4),
    y: 0,
    hp, maxHp: hp,
    armor: def.armor || 0, armorMax: def.armor || 0,
    spd: 0.85 * 0.75 * def.spd * (o.spdMul || 1) * ctx.rng.range(0.92, 1.08),
    ph: ctx.rng() * 6, t: 0, flash: 0, eat: 0, fall: 0,
    dying: false, dead: false, dieT: 0,
    scale: 1.08 * ctx.rng.range(0.95, 1.06), yaw: -HPI,
    tint: tint0, tint0,
    freeze: 0, stun: 0, slow: 0, thawSlow: 0,
    vaulted: false, vaultT: 0, vaultFrom: 0, vaultTo: 0,
    groan: ctx.rng.range(1.5, 5), bite: 0,
    emberT: ctx.rng.range(0.2, 0.6), torchOut: false,
    raged: false, charmed: false, charmT: 0, lure: null,
    boneCd: ctx.rng.range(2.4, 4.2), throwT: 0,
    sumCd: ctx.rng.range(3.2, 5.0), sumCount: 0, riseT: 0,
  };
  state.zombies.push(z);
  z.def.behavior?.init?.(ctx, z);
  ctx.emit({ type: 'zombie:spawned', zombieId: z.id });
  return z;
}

/** Bones favour the six columns farthest from the house, but can fall anywhere. */
export function pickBoneCell(ctx: SimContext): { row: number; col: number } {
  const col = ctx.rng() < 0.68 ? LAWN.cols - 1 - Math.floor(ctx.rng() * 6) : Math.floor(ctx.rng() * LAWN.cols);
  return { row: Math.floor(ctx.rng() * LAWN.rows), col };
}

export function throwBone(ctx: SimContext, z: Zombie, row?: number, col?: number): Bone | null {
  if (!z || z.dead || z.dying) return null;
  if (row === undefined || col === undefined) {
    const c = pickBoneCell(ctx);
    row = c.row;
    col = c.col;
  }
  const b: Bone = {
    id: nextId(),
    x0: z.x + 0.28, y0: 1.18, z0: z.z + 0.04,
    x1: cellX(col), z1: cellZ(row), row, col,
    t: 0, dur: ctx.rng.range(1.05, 1.3), spin: ctx.rng.range(7, 12),
  };
  ctx.state.bones.push(b);
  z.throwT = 0.5;
  ctx.sfx('bone');
  ctx.emit({ type: 'bone:thrown', boneId: b.id });
  return b;
}

export function clearBones(ctx: SimContext): void {
  ctx.state.bones.length = 0;
}

export function spawnSun(ctx: SimContext, x: number, y: number, z: number, sky: boolean, val = 25): Sun {
  const state = ctx.state;
  const s: Sun = {
    id: nextId(),
    x, y, z,
    vy: sky ? -0.2 : 2.4,
    vx: sky ? 0 : ctx.rng.range(-0.65, 0.65),
    vz: sky ? 0 : ctx.rng.range(-0.45, 0.45),
    landed: false, sky,
    t: ctx.rng.range(0, 4),
    life: sky ? 21 : 18,
    val, auto: 0,
  };
  state.suns.push(s);
  ctx.emit({ type: 'sun:spawned', sunId: s.id });
  return s;
}

export function removeSun(ctx: SimContext, s: Sun): void {
  const i = ctx.state.suns.indexOf(s);
  if (i >= 0) swapRemove(ctx.state.suns, i);
}

export function collectSun(ctx: SimContext, s: Sun): void {
  if (ctx.state.state !== 'play') return;
  if (ctx.state.savedSun === undefined) ctx.state.sun += s.val;
  ctx.sfx('sun');
  ctx.fx.burst(s.x, s.y, s.z, 10, COL.sunHot, 1.8, 0.07, 0.5, { glow: true, grav: 1.5 });
  ctx.emit({ type: 'sun:collected', sunId: s.id, value: s.val, x: s.x, y: s.y, z: s.z });
  removeSun(ctx, s);
}

export function clearSuns(ctx: SimContext): void {
  ctx.state.suns.length = 0;
}

export { TAU };
