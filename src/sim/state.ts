import { tracks } from './carts';
import type { GameState } from '../core/types';
import { LAWN, FOG_RETURN_TIME } from '../core/config';

export function makeState(): GameState {
  return {
    t: 0,
    state: 'play',
    paused: false,
    sun: 150,
    wave: 0,
    best: 0,
    kills: 0,
    plants: [],
    barrels: [],
    zombies: [],
    peas: [],
    lobs: [],
    balls: [],
    suns: [],
    queue: [],
    cartRows: [],
    grid: Array.from({ length: LAWN.rows }, () => new Array(LAWN.cols).fill(null)),
    graves: [],
    craters: [],
    bones: [],
    cardPage: 0,
    cool: {},
    selected: null,
    shovel: false,
    waveNext: 20,
    skyNext: 5,
    shake: 0,
    difficulty: 'normal', waveBudget: 0,
    waveTotal: 0,
    waveKilled: 0,
    level: 0,
    phase: 'play',
    phaseT: 0,
    toLevel: 0,
    nextId: 1,
    sandT: 0,
    fogClear: 0,
    fogReturn: FOG_RETURN_TIME,
    sandbox: false,
    noCool: false,
  };
}

export const G: GameState = makeState();

export function resetState(level: number): void {
  for (const row of G.grid) row.fill(null);
  G.plants.length = 0;
  G.barrels.length = 0;
  G.zombies.length = 0;
  G.peas.length = 0;
  G.lobs.length = 0;
  G.balls.length = 0;
  G.suns.length = 0;
  G.queue.length = 0;
  G.graves.length = 0;
  G.craters.length = 0;
  G.bones.length = 0;
  G.t = 0;
  G.level = level;
  G.cartRows = level === 5 ? tracks.map(t => t.start) : [];
  G.state = 'play';
  G.phase = 'play';
  G.phaseT = 0;
  G.savedSun = undefined;
  G.noCool = false;
  G.sun = 150;
  G.wave = 0;
  G.kills = 0;
  G.selected = null;
  G.shovel = false;
  G.waveNext = 20;
  G.skyNext = level === 1 ? 14 : 5;
  G.shake = 0;
  G.waveBudget = 0;
  G.waveTotal = 0;
  G.waveKilled = 0;
  G.cardPage = level >= 0 && level <= 7 ? level : 0;
  G.paused = false;
  G.sandT = 0;
  G.fogClear = 0;
  G.fogReturn = FOG_RETURN_TIME;
}

export const nextId = () => G.nextId++;
