import type { SimContext } from '../../core/types';
import { LAWN, MAX_WAVE } from '../../core/config';
import { LEVELS } from '../../content/levels';
import { saveBest } from '../../core/storage';

export function startWave(ctx: SimContext): void {
  const state = ctx.state;
  if (state.wave >= MAX_WAVE) return;
  state.wave++;
  if (state.wave > state.best) { state.best = state.wave; saveBest(state.level, state.best); }
  const level = LEVELS[state.level] || LEVELS[0];
  const n = state.wave;
  const count = 2 + Math.floor(n * 1.05);
  const hpMul = 1 + 0.1 * (n - 1);
  const spdMul = 1 + 0.012 * (n - 1);
  const intro = level.intro(n);
  for (let i = 0; i < count; i++) {
    state.queue.push({
      at: state.t + 1 + i * 2.0,
      row: Math.floor(ctx.rng() * LAWN.rows),
      type: i === 0 && intro ? intro : level.roster(n, ctx.rng),
      hpMul, spdMul,
    });
  }
  state.waveTotal = count;
  state.waveKilled = 0;
  state.waveNext = Math.max(15, 28 - n * 0.55);
  ctx.sfx('horn');
  ctx.emit({ type: 'wave:start', wave: n });
}

