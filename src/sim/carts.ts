import type { GameState } from '../core/types';
import { cellZ } from '../core/config';

export const tracks = [
  { col: 2, first: 0, last: 9, start: 4 },
  { col: 6, first: 0, last: 5, start: 2 },
  { col: 7, first: 5, last: 9, start: 7 },
];
export function bareRail(g: GameState, row: number, col: number) {
  return g.level === 5 && tracks.some((t,i) => t.col === col && row >= t.first && row <= t.last && g.cartRows[i] !== row);
}
export function moveCart(g: GameState, i: number, target: number) {
  if (g.level !== 5 || g.paused || g.state !== 'play') return;
  const {col,first,last} = tracks[i];
  const from = g.cartRows[i], row = Math.min(last, Math.max(first, target));
  if (row === from || g.grid[row][col]) return;
  const plant = g.grid[from][col];
  if (plant) {
    g.grid[from][col] = null;
    g.grid[row][col] = plant;
    plant.row = row;
    plant.z = cellZ(row);
  }
  g.cartRows[i] = row;
}
