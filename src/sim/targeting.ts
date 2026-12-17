import type { GameState, Plant, Zombie, Grave, Crater, SimContext } from '../core/types';
import { LAWN } from '../core/config';

export function graveAt(state: GameState, row: number, col: number): Grave | null {
  for (const gv of state.graves) if (!gv.dead && gv.row === row && gv.col === col) return gv;
  return null;
}

export function craterAt(state: GameState, row: number, col: number): Crater | null {
  for (const c of state.craters) {
    if (c.until <= state.t) continue;
    const half = Math.floor((c.size ?? 1) / 2);
    if (Math.abs(row - c.row) <= half && Math.abs(col - c.col) <= half) return c;
  }
  return null;
}

export function anyZombieAhead(state: GameState, row: number, x: number, range?: number): boolean {
  const lim = range === undefined ? 1e9 : range;
  for (const z of state.zombies) {
    if (!z.burrowing && !z.dead && !z.dying && !z.charmed && !z.submerged && z.row === row && z.x > x + 0.2 && z.x < x + lim) return true;
  }
  for (const gv of state.graves) {
    if (!gv.dead && gv.row === row && gv.x > x + 0.2 && gv.x < x + lim) return true;
  }
  return false;
}

/** Pults prefer the nearest zombie ahead; a gravestone is a fallback. */
export function firstTargetAhead(state: GameState, row: number, x: number, lim = 1e9): Zombie | Grave | null {
  let best: Zombie | Grave | null = null;
  let bx = 1e9;
  for (const z of state.zombies) {
    if (z.burrowing || z.dead || z.dying || z.charmed || z.row !== row) continue;
    if (z.x > x + 0.25 && z.x < x + lim && z.x < bx) { bx = z.x; best = z; }
  }
  if (best) return best;
  for (const gv of state.graves) {
    if (gv.dead || gv.row !== row) continue;
    if (gv.x > x + 0.25 && gv.x < x + lim && gv.x < bx) { bx = gv.x; best = gv; }
  }
  return best;
}

export function bonkTarget(state: GameState, p: Plant, reach: number): Zombie | Grave | null {
  let best: Zombie | Grave | null = null;
  let bd = reach;
  for (const z of state.zombies) {
    if (z.burrowing || z.dead || z.dying || z.charmed || z.submerged || z.row !== p.row) continue;
    const d = Math.abs(z.x - p.x);
    if (d < bd) { bd = d; best = z; }
  }
  for (const gv of state.graves) {
    if (gv.dead || gv.row !== p.row) continue;
    const d = Math.abs(gv.x - p.x);
    if (d < bd) { bd = d; best = gv; }
  }
  return best;
}

export function zombieInRowNear(state: GameState, p: Plant, rad: number): boolean {
  for (const z of state.zombies) {
    if (z.burrowing || z.dead || z.dying || z.charmed || z.submerged || z.row !== p.row) continue;
    if (Math.abs(z.x - p.x) < rad) return true;
  }
  return false;
}

export function zombieInCell(state: GameState, row: number, x: number, width: number): boolean {
  for (const z of state.zombies) {
    if (z.burrowing || z.dead || z.dying || z.charmed || z.submerged || z.row !== row) continue;
    if (Math.abs(z.x - x) <= width) return true;
  }
  return false;
}

export function closestZombie(state: GameState, row: number, x: number, maxDist: number): Zombie | null {
  let best: Zombie | null = null;
  let bd = maxDist;
  for (const z of state.zombies) {
    if (z.burrowing || z.dead || z.dying || z.charmed || z.submerged || z.row !== row) continue;
    const d = Math.abs(z.x - x);
    if (d < bd) { bd = d; best = z; }
  }
  return best;
}
