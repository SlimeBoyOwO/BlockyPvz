import { G, resetState } from '../sim/state';
import { LAWN } from '../core/config';
import { loadBest } from '../core/storage';
import { COL } from '../core/palette';
import { sfx } from '../platform/audio';
import { dayMusic } from '../platform/day-music';
import { PLANT, canOccupy } from '../content/plants';
import { bareRail } from '../sim/carts';
import { LEVELS, isOpenSea, isWaterRow } from '../content/levels';
import { roofColHeight } from '../core/roof';
import { WORLD, setLevelLook, abortWorldTransition, worldCrumble, applyLevelVisibility } from '../render/world';
import { HOOKS } from './hooks';
import { SIM, VIEW } from './runtime';
import { createPlant } from '../sim/systems/plants';
import { graveAt, craterAt } from '../sim/targeting';
import { clearHover } from '../ui/highlight';
import { camReset } from '../render/camera';

/** The first six roof columns come pre-planted with free flower pots. */
export function spawnRoofPots() {
  if (G.level !== 7) return;
  for (let r = 0; r < LAWN.rows; r++)
    for (let c = 0; c < 6; c++)
      if (!G.grid[r][c]) createPlant(SIM, 'flowerpot', r, c, true);
}

export function resetRun(level = G.level | 0, spawnStones = true, placePots = true) {
  dayMusic('stop');
  abortWorldTransition();
  VIEW.reset();
  SIM.clearAll();
  resetState(level);
  setLevelLook(level, true);
  applyLevelVisibility();
  G.best = loadBest(level);
  for (const k in PLANT) G.cool[k] = 0;
  if (placePots) spawnRoofPots();
  if (WORLD.lamp) WORLD.lamp.intensity = level === 1 ? 9 : level === 2 ? 0 : 7;
  if (WORLD.door) WORLD.door.intensity = level === 1 ? 7 : level === 2 ? 4 : 5.5;
  HOOKS.resetUI();
  if (spawnStones && (LEVELS[level]?.graves ?? level >= 1)) SIM.spawnGraves();
}

export function newGame(level = G.level | 0, resetCamera = true) {
  if (resetCamera) camReset();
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
  // Digging a plant out of a flower pot leaves the pot behind (handled by killPlant).
  const shelled = top.shellHp ? top : p.shellHp ? p : null;
  if (shelled) {
    shelled.shellHp = 0;
    shelled.shellMax = 0;
    SIM.fx.burst(shelled.x, 0.55, shelled.z, 12, COL.leafL, 2.2, 0.1, 0.6, { grav: 6 });
    sfx('dig');
    if (G.paused) VIEW.sync(G, 0);
    return true;
  }
  SIM.killPlant(top);
  SIM.fx.burst(top.x, roofColHeight(G.level, top.col) + 0.22, top.z, 10, COL.earthD, 2.1, 0.1, 0.65, { grav: 7 });
  sfx('dig');
  if (G.paused) VIEW.sync(G, 0);
  return true;
}

export function tryPlant(row: number, col: number): boolean {
  if (G.state !== 'play' || !G.selected) return false;
  if (row < 0 || row >= LAWN.rows || col < 0 || col >= LAWN.cols) return false;
  if (isOpenSea(G.level, row, col) || bareRail(G, row, col)) { HOOKS.deny(); return false; }
  const kind = G.selected, def = PLANT[kind];
  if (!def) return false;
  const cell = G.grid[row][col];
  const carrier = cell && (cell.kind === 'lily' || cell.kind === 'flowerpot') ? cell : null;
  if (!canOccupy(kind, isWaterRow(G.level, row), cell, G.level)) {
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
  if (G.sun < def.cost || (!G.noCool && G.cool[kind] > 0)) {
    HOOKS.deny();
    return false;
  }
  if (G.savedSun === undefined) G.sun -= def.cost;
  if (!G.noCool) G.cool[kind] = def.cd;
  const top = carrier?.rider || cell;
  if (kind === 'pumpkin') {
    // A shell is not a separate entity: it wraps the plant already in the cell.
    // On water the rider is the plant zombies bite, so the shell lives on it.
    const shelled = top!;
    shelled.shellHp = shelled.shellMax = def.hp;
    shelled.pulse = 1;
    SIM.fx.burst(shelled.x, 0.4, shelled.z, 10, COL.leafL, 1.7, 0.09, 0.5, { grav: 4 });
  } else if (kind === 'stack' && top?.kind === 'stack') {
    top.stacks = (top.stacks ?? 1) + 1;
    top.pulse = 1;
    SIM.fx.burst(top.x, 1, top.z, 9, COL.leaf, 1.6, .08, .45, { grav: 3 });
  } else {
    const p = createPlant(SIM, kind, row, col, kind === 'flowerpot');
    if (carrier) {
      p.pad = carrier;
      carrier.rider = p;
      G.grid[row][col] = carrier;
    }
  }
  G.selected = null;
  clearHover();
  sfx('select');
  if (G.paused) VIEW.sync(G, 0);
  return true;
}

export function collectSunAt(s: Parameters<typeof SIM.collectSun>[0]) {
  SIM.collectSun(s);
  if (G.paused) VIEW.sync(G, 0);
}
