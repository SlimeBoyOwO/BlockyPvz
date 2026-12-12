import type { SimContext } from '../../core/types';
import { MAX_WAVE } from '../../core/config';
import { updatePlants } from './plants';
import { updateZombies } from './zombies';
import { updatePeas } from '../projectiles';
import { updateLobs } from '../projectiles';
import { updateSuns, spawnSkySun, nextSkyDelay } from './suns';
import { updateGraves } from './graves';
import { updateCraters } from './craters';
import { updateBones } from './bones';
import { startWave } from './waves';
import { lawnDefended } from '../rules';

export function updateSim(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  state.t += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.4);
  if (state.state !== 'play') return;

  for (const k in state.cool) state.cool[k] = Math.max(0, state.cool[k] - dt);

  state.skyNext -= dt;
  if (state.skyNext <= 0) {
    state.skyNext = nextSkyDelay(ctx);
    spawnSkySun(ctx);
  }

  state.waveNext -= dt;
  if (state.waveNext <= 0 && state.wave < MAX_WAVE) startWave(ctx);
  while (state.queue.length && state.queue[0].at <= state.t) {
    const q = state.queue.shift()!;
    ctx.spawnZombie(q.row, { hpMul: q.hpMul, spdMul: q.spdMul, type: q.type });
  }

  updatePlants(ctx, dt);
  updateZombies(ctx, dt);
  updatePeas(ctx, dt);
  updateLobs(ctx, dt);
  updateSuns(ctx, dt);
  updateGraves(ctx, dt);
  updateCraters(ctx);
  updateBones(ctx, dt);

  if (state.wave >= MAX_WAVE && !state.queue.length && !state.zombies.length) lawnDefended(ctx);
}
