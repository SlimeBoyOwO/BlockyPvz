import type { SimContext } from '../core/types';
import { maxWaveFor } from '../core/config';
import { saveBest } from '../core/storage';

export function houseBreached(ctx: SimContext): void {
  const state = ctx.state;
  if (state.state !== 'play') return;
  state.state = 'over';
  state.selected = null;
  state.shovel = false;
  state.shake = 1;
  if (state.wave > state.best) {
    state.best = state.wave;
    saveBest(state.level, state.best);
  }
  ctx.sfx('over');
  ctx.emit({ type: 'game:over', wave: state.wave });
}

export function lawnDefended(ctx: SimContext): void {
  const state = ctx.state;
  if (state.state !== 'play') return;
  state.state = 'won';
  state.selected = null;
  state.shovel = false;
  state.shake = 0.4;
  const total = maxWaveFor(state.level);
  if (total > state.best) {
    state.best = total;
    saveBest(state.level, state.best);
  }
  ctx.sfx('win');
  ctx.emit({ type: 'game:won' });
}
