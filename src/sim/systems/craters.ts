import type { SimContext } from '../../core/types';
import { swapRemove } from '../../core/math';

export function updateCraters(ctx: SimContext): void {
  const state = ctx.state;
  for (let i = state.craters.length - 1; i >= 0; i--) {
    if (state.craters[i].until - state.t <= 0) swapRemove(state.craters, i);
  }
}
