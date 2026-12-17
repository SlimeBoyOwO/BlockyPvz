import type { SimContext } from '../core/types';
import { EventBus } from '../core/events';
import { simRng } from '../core/rng';
import type { FxPort } from './ports';
import { G } from './state';
import {
  anyZombieAhead as _any, firstTargetAhead as _first, bonkTarget as _bonk,
  zombieInRowNear as _near, graveAt as _graveAt, craterAt as _craterAt,
} from './targeting';
import {
  hitZombie, hurtPlant as _hurtPlant, killPlant as _killPlant,
  charmZombie, extinguishTorch, startZombieDeath, breakArmor,
  blastAt, freezeCell,
} from './combat';
import {
  spawnZombie, makeGrave, makeCrater, throwBone, spawnSun,
  spawnGraves, collectSun, hurtGrave as _hurtGrave, killGrave as _killGrave,
} from './spawn';
import { firePea, fireStar, fireLob, throwBasketball } from './projectiles';
import { swapRemove } from '../core/math';

export interface SimRuntime extends SimContext {
  spawnGraves(): void;
  collectSun(s: Parameters<typeof collectSun>[1]): void;
  clearAll(): void;
}

export function createContext(fx: FxPort, sfx: (name: string) => void, events = new EventBus()): SimRuntime {
  const ctx: SimRuntime = {
    state: G,
    rng: simRng,
    events,
    fx,
    sfx,

    anyZombieAhead: (row, x, range) => _any(G, row, x, range),
    firstTargetAhead: (row, x, lim) => _first(G, row, x, lim),
    bonkTarget: (p, reach) => _bonk(G, p, reach),
    zombieInRowNear: (p, rad) => _near(G, p, rad),

    firePea: (p, back, ice, spore, row) => firePea(ctx, p, back, ice, spore, row),
    fireStar: (p, angle) => fireStar(ctx, p, angle),
    fireLob: (p, target, butter) => fireLob(ctx, p, target, butter),
    spawnSun: (x, y, z, sky, val) => spawnSun(ctx, x, y, z, sky, val),
    blastAt: (x, z, radius, dmg, col, hot) => blastAt(ctx, x, z, radius, dmg, col, hot),
    freezeCell: (x, row, dur) => freezeCell(ctx, x, row, dur),

    hitZombie: (z, dmg, pierce, o) => hitZombie(ctx, z, dmg, pierce, o),
    hurtGrave: (g, dmg) => _hurtGrave(ctx, g, dmg),
    hurtPlant: (p, dmg, by) => _hurtPlant(ctx, p, dmg, by),
    killPlant: p => _killPlant(ctx, p),
    killGrave: g => _killGrave(ctx, g),
    charmZombie: (z, p) => charmZombie(ctx, z, p),
    extinguishTorch: z => extinguishTorch(ctx, z),
    startZombieDeath: z => startZombieDeath(ctx, z),
    despawnZombie: z => {
      const i = G.zombies.indexOf(z);
      if (i < 0) return;
      z.dead = true;
      swapRemove(G.zombies, i);
    },
    breakArmor: z => breakArmor(ctx, z),

    spawnZombie: (row, o) => spawnZombie(ctx, row, o),
    makeGrave: (row, col, o) => makeGrave(ctx, row, col, o),
    makeCrater: (row, col, dur, size) => makeCrater(ctx, row, col, dur, size),
    graveAt: (row, col) => _graveAt(G, row, col),
    craterAt: (row, col) => _craterAt(G, row, col),
    throwBone: (z, row, col) => throwBone(ctx, z, row, col),
    throwBasketball: (z, target) => throwBasketball(ctx, z, target),

    emit: e => events.emit(e),

    spawnGraves: () => spawnGraves(ctx),
    collectSun: s => collectSun(ctx, s),
    clearAll() {
      G.plants.length = 0;
      G.zombies.length = 0;
      G.peas.length = 0;
      G.lobs.length = 0;
      G.balls.length = 0;
      G.suns.length = 0;
      G.queue.length = 0;
      G.graves.length = 0;
      G.craters.length = 0;
      G.bones.length = 0;
      for (const row of G.grid) row.fill(null);
    },
  };
  return ctx;
}
