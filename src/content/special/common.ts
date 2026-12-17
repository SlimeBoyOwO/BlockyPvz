import { LAWN, cellX, cellZ } from '../../core/config';
import type { GameState, SimContext, Zombie, ZombieEntry } from '../../core/types';

/** Zombie-side half of the lawn: columns 9..17, closest to the road. */
export const BACK_HALF_COL = Math.ceil(LAWN.cols / 2);

export interface BackCell { row: number; col: number; }

/** Hard/Lunatic share a pair of counts; easier modes never run events. */
export function specialScale(difficulty: GameState['difficulty'], hard: number, lunatic: number): number {
  return difficulty === 'hard' ? hard : difficulty === 'lunatic' ? lunatic : 0;
}

/** Hard sends 5 special zombies, Lunatic sends 10, easier modes none. */
export function specialCount(difficulty: GameState['difficulty']): number {
  return specialScale(difficulty, 5, 10);
}

export interface PickCellOptions {
  /** Rows to draw from; defaults to every row. */
  rows?: number[];
  /** Columns to draw from; defaults to the right (zombie-side) half. */
  cols?: number[];
  /** Avoid planted and grave cells when enough free cells exist. */
  freeOnly?: boolean;
}

/**
 * Pick distinct cells, normally from the right half of the lawn. With freeOnly
 * the selection avoids planted and grave cells when enough free cells exist.
 */
export function pickCells(ctx: SimContext, count: number, o: PickCellOptions = {}): BackCell[] {
  const rows = o.rows ?? Array.from({ length: LAWN.rows }, (_, i) => i);
  const cols = o.cols ?? Array.from({ length: LAWN.cols - BACK_HALF_COL }, (_, i) => BACK_HALF_COL + i);
  const freeOnly = o.freeOnly !== false;
  const free: BackCell[] = [];
  const all: BackCell[] = [];
  for (const row of rows) {
    if (row < 0 || row >= LAWN.rows) continue;
    for (const col of cols) {
      if (col < 0 || col >= LAWN.cols) continue;
      const cell = { row, col };
      all.push(cell);
      if (ctx.state.grid[row][col]) continue;
      if (ctx.state.graves.some(g => !g.dead && g.row === row && g.col === col)) continue;
      free.push(cell);
    }
  }
  const pool = freeOnly && free.length >= count ? free : all;
  for (let i = 0; i < count && i < pool.length; i++) {
    const j = i + Math.floor(ctx.rng() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function pickBackHalfCells(ctx: SimContext, count: number, freeOnly = true): BackCell[] {
  return pickCells(ctx, count, { freeOnly });
}

export function cellCenter(cell: BackCell): { x: number; z: number } {
  return { x: cellX(cell.col), z: cellZ(cell.row) };
}

/** Place a freshly spawned zombie at the start of its entrance path. */
export function startEntry(z: Zombie, entry: ZombieEntry): void {
  z.x = entry.x0;
  z.y = entry.y0;
  z.z = entry.z0;
  z.entry = entry;
}
