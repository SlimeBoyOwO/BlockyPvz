import type { GameState, PlantDef, Zombie } from '../../core/types';
import { cellCol } from '../../core/config';
import { roofHeightAt } from '../../core/roof';
import { COL } from '../../core/palette';
import { wall } from './behaviors';

/** Half-width of the umbrella leaf's 5x5 protection zone. */
export const UMBRELLA_RADIUS = 2;

/** True when a living umbrella leaf covers this cell (its 5x5 neighbourhood). */
export function umbrellaProtects(state: GameState, row: number, col: number): boolean {
  for (const p of state.plants) {
    if (p.dead || p.kind !== 'umbrella') continue;
    if (Math.abs(p.row - row) <= UMBRELLA_RADIUS && Math.abs(p.col - col) <= UMBRELLA_RADIUS) return true;
  }
  return false;
}

/** Snap open every umbrella leaf that covers this cell. */
export function triggerUmbrella(state: GameState, row: number, col: number): boolean {
  let hit = false;
  for (const p of state.plants) {
    if (p.dead || p.kind !== 'umbrella') continue;
    if (Math.abs(p.row - row) > UMBRELLA_RADIUS || Math.abs(p.col - col) > UMBRELLA_RADIUS) continue;
    p.openAt = p.t;
    p.recoil = Math.max(p.recoil, 0.9);
    p.pulse = Math.max(p.pulse, 0.8);
    p.wobble = Math.max(p.wobble, 0.7);
    hit = true;
  }
  return hit;
}

export function isAirborneZombie(z: Zombie): boolean {
  if (z.type === 'bungee') return true;
  if (z.type === 'gull') return true;
  if (z.type === 'balloon' && z.armor > 0) return true;
  if ((z.y || 0) > 0.06) return true;
  if (z.flight) return true;
  if (z.vaultT > 0 && !z.vaulted) return true;
  if (z.pogoPrep !== undefined) return true;
  return false;
}

/** Fans away every airborne zombie inside its 5x5 zone and deflects basketballs. */
export const umbrella: PlantDef = {
  id: 'umbrella',
  name: 'UMBRELLA LEAF',
  cost: 100,
  cd: 7.5,
  hp: 300,
  page: 7,
  model: 'umbrella',
  kind: 'custom',
  behavior: {
    update(ctx, p) {
      for (const z of ctx.state.zombies) {
        if (z.dead || z.dying || z.charmed) continue;
        if (!isAirborneZombie(z)) continue;
        const target = z.bungee?.target;
        const zr = target ? target.row : z.row;
        const zc = target ? target.col : cellCol(z.x);
        if (Math.abs(zr - p.row) > UMBRELLA_RADIUS || Math.abs(zc - p.col) > UMBRELLA_RADIUS) continue;
        p.recoil = 1;
        p.pulse = 1;
        p.wobble = 1;
        p.openAt = p.t;
        const fy = roofHeightAt(ctx.state.level, z.x) + Math.max(0.75, z.y || 0);
        ctx.fx.burst(z.x, fy, z.z, 16, COL.leafL, 3.4, 0.11, 0.7, { grav: -0.5 });
        ctx.fx.burst(z.x, fy + 0.15, z.z, 10, COL.white, 2.6, 0.09, 0.55, { glow: true, grav: -0.2 });
        z.deathImpulse = 4;
        ctx.startZombieDeath(z);
        ctx.sfx('vault');
      }
    },
  },
};

/** Any zombie that bites it is shuffled into an adjacent lane. */
export const garlic: PlantDef = {
  id: 'garlic',
  name: 'GARLIC',
  cost: 50,
  cd: 7.5,
  hp: 400,
  page: 7,
  model: 'garlic',
  kind: 'wall',
  behavior: wall(),
};

/** Roof tiles only accept plants in a flower pot. */
export const flowerpot: PlantDef = {
  id: 'flowerpot',
  name: 'FLOWER POT',
  cost: 25,
  cd: 5,
  hp: 300,
  page: 7,
  model: 'flowerpot',
  kind: 'wall',
  behavior: wall(),
};
