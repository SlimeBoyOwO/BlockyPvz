import { G, resetState } from '../sim/state';
import { LAWN } from '../core/config';
import { loadBest } from '../core/storage';
import { COL } from '../core/palette';
import { sfx } from '../platform/audio';
import { PLANT } from '../content/plants';
import { LEVELS, isWaterRow } from '../content/levels';
import { WORLD, setLevelLook, abortWorldTransition, worldCrumble, applyLevelVisibility } from '../render/world';
import { HOOKS } from './hooks';
import { SIM, VIEW } from './runtime';
import { createPlant } from '../sim/systems/plants';
import { graveAt, craterAt } from '../sim/targeting';
import { clearHover } from '../ui/highlight';

export function resetRun(level = G.level | 0, spawnStones = true) {
  abortWorldTransition();
  VIEW.reset();
  SIM.clearAll();
  resetState(level);
  setLevelLook(level, true);
  applyLevelVisibility();
  G.best = loadBest(level);
  for (const k in PLANT) G.cool[k] = 0;
  if (WORLD.lamp) WORLD.lamp.intensity = level === 1 ? 9 : level === 2 ? 0 : 7;
  if (WORLD.door) WORLD.door.intensity = level === 1 ? 7 : level === 2 ? 4 : 5.5;
  HOOKS.resetUI();
  if (spawnStones && (LEVELS[level]?.graves ?? level >= 1)) SIM.spawnGraves();
}

export function newGame(level = G.level | 0) {
  if (WORLD.trans) abortWorldTransition();
  resetRun(level, false);
  if (LEVELS[level]?.graves ?? level >= 1) SIM.spawnGraves();
  G.paused = false;
  VIEW.sync(G, 0);
}

export function startLevelTransition(to: number) {
  if (G.state === 'transition' || to === G.level) return;
  if (WORLD.trans) return;
  G.toLevel = to;
  G.state = 'transition';
  G.phase = 'crumble';
  G.phaseT = 0;
  G.selected = null;
  G.shovel = false;
  G.paused = false;
  G.waveNext = 9999;
  VIEW.reset();
  SIM.clearAll();
  for (const row of G.grid) row.fill(null);
  if (SIM) {
    G.plants.length = 0;
    G.zombies.length = 0;
    G.peas.length = 0;
    G.suns.length = 0;
    G.queue.length = 0;
  }
  HOOKS.clearBanner();
  HOOKS.clearHover();
  HOOKS.resetUI();
  worldCrumble();
  G.shake = 1.15;
  sfx('crumble');
}

export function selectSeed(kind: string) {
  if (G.state !== 'play') return;
  G.selected = G.selected === kind ? null : kind;
  if (G.selected) G.shovel = false;
  sfx('ui');
  HOOKS.clearHover();
}

export function toggleShovel() {
  if (G.state !== 'play') return;
  G.shovel = !G.shovel;
  if (G.shovel) G.selected = null;
  sfx('ui');
  HOOKS.clearHover();
}

export function shovelAt(row: number, col: number): boolean {
  if (G.state !== 'play') return false;
  const p = G.grid[row][col];
  if (!p || p.dead) {
    HOOKS.deny();
    return false;
  }
  // A plant on a lily pad is dug up first; the pad stays behind.
  const top = p.rider || p;
  SIM.killPlant(top);
  SIM.fx.burst(top.x, 0.22, top.z, 10, COL.earthD, 2.1, 0.1, 0.65, { grav: 7 });
  sfx('dig');
  return true;
}

export function tryPlant(row: number, col: number): boolean {
  if (G.state !== 'play' || !G.selected) return false;
  if (row < 0 || row >= LAWN.rows || col < 0 || col >= LAWN.cols) return false;
  const kind = G.selected, def = PLANT[kind];
  if (!def) return false;
  const cell = G.grid[row][col];
  const pad = cell && cell.kind === 'lily' ? cell : null;
  if (cell && (kind === 'lily' || !pad || pad.rider)) {
    HOOKS.deny();
    return false;
  }
  // Open water only takes a lily pad; other plants need one underneath.
  if (isWaterRow(G.level, row) ? (kind !== 'lily' && !pad) : kind === 'lily') {
    HOOKS.deny();
    return false;
  }
  const gv = graveAt(G, row, col), cr = craterAt(G, row, col);
  if (kind === 'gravebuster') {
    if (!gv) { HOOKS.deny(); return false; }
  } else if (gv || cr) {
    HOOKS.deny();
    return false;
  }
  if (G.sun < def.cost || G.cool[kind] > 0) {
    HOOKS.deny();
    return false;
  }
  G.sun -= def.cost;
  G.cool[kind] = def.cd;
  const p = createPlant(SIM, kind, row, col);
  if (pad) {
    p.pad = pad;
    pad.rider = p;
    G.grid[row][col] = pad;
  }
  G.selected = null;
  clearHover();
  sfx('select');
  return true;
}

export function collectSunAt(s: Parameters<typeof SIM.collectSun>[0]) {
  SIM.collectSun(s);
}
