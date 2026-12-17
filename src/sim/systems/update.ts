import { updateBarrels } from '../../content/zombies/harbor';
import type { SimContext } from '../../core/types';
import { LAWN, maxWaveFor, FOG_RETURN_TIME } from '../../core/config';
import { updatePlants } from './plants';
import { updateZombies } from './zombies';
import { updatePeas } from '../projectiles';
import { updateLobs } from '../projectiles';
import { updateBalls } from '../projectiles';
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

  if (state.level === 6) {
    if (state.fogClear > 0) {
      state.fogClear = Math.max(0, state.fogClear - dt);
      state.fogReturn = 0;
    } else if (state.fogReturn < FOG_RETURN_TIME) {
      state.fogReturn = Math.min(FOG_RETURN_TIME, state.fogReturn + dt);
    }
  }

  for (const k in state.cool) state.cool[k] = Math.max(0, state.cool[k] - dt);

  state.skyNext -= dt;
  if (state.skyNext <= 0) {
    state.skyNext = nextSkyDelay(ctx);
    spawnSkySun(ctx);
  }

  state.waveNext -= dt;
  if (state.waveNext <= 0 && state.wave < maxWaveFor(state.level)) startWave(ctx);
  while (state.queue.length && state.queue[0].at <= state.t) {
    const q = state.queue[0];
    const size = q.formationSize ?? 1;
    state.queue.shift();
    for (let j = 0; j < size; j++) {
      ctx.spawnZombie(q.row + j, { type: q.type, x: size > 1 ? LAWN.halfW + 2.2 : undefined });
    }
  }

  updatePlants(ctx, dt);
  updateZombies(ctx, dt);
  updateBarrels(ctx);
  updatePeas(ctx, dt);
  updateLobs(ctx, dt);
  updateBalls(ctx, dt);
  updateSuns(ctx, dt);
  updateGraves(ctx, dt);
  updateCraters(ctx);
  updateBones(ctx, dt);

  if (state.wave >= maxWaveFor(state.level) && !state.queue.length && !state.zombies.length) lawnDefended(ctx);
}
