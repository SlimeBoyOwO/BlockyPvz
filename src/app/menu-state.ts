import { reactive } from 'vue';
import { HASH, SKIP_MENU } from '../core/hash';
import { loadBest } from '../core/storage';
import { LEVELS } from '../content/levels';
import { AU } from '../platform/audio';
import { G } from '../sim/state';
import { resetRun } from './actions';
import { worldRise } from '../render/world';
import { audioInit, sfx } from '../platform/audio';
import { autoFullscreenForMobile } from '../platform/fullscreen';

const last = (() => {
  try { return +localStorage.getItem('lawnwatch.lastLevel')! || 0; } catch { return 0; }
})();

export const menuState = reactive({
  open: !SKIP_MENU,
  almanac: false,
  difficulty: G.difficulty,
  level: HASH.egypt ? 2 : HASH.night ? 1 : HASH.poolnight ? 6 : HASH.pool ? 3 : HASH.harbor ? 4 : HASH.west ? 5 : HASH.roof ? 7 : HASH.music ? 8 : last,
  best: LEVELS.map(level => loadBest(level.id)),
  muted: AU.muted,
  sandbox: !!HASH.sandbox,
});

export function toggleSandbox() {
  menuState.sandbox = !menuState.sandbox;
}

export function refreshMenu() {
  menuState.best = LEVELS.map(level => loadBest(level.id));
  menuState.muted = AU.muted;
}

function hud() {
  const el = document.getElementById('hud');
  if (el) el.style.display = menuState.open ? 'none' : '';
}

export function showMenu() {
  menuState.open = true;
  menuState.almanac = false;
  refreshMenu();
  G.paused = true;
  hud();
}

export function hideMenu() {
  menuState.open = false;
  menuState.almanac = false;
  G.paused = false;
  hud();
  autoFullscreenForMobile();
}

export function openAlmanac() {
  menuState.almanac = true;
}

export function closeAlmanac() {
  menuState.almanac = false;
}

export function startLevel(level: number) {
  menuState.level = level;
  try { localStorage.setItem('lawnwatch.lastLevel', '' + level); } catch { /* ignore */ }
  hideMenu();
  G.difficulty = menuState.difficulty;
  audioInit();
  resetRun(level, false, false);
  G.sandbox = !!menuState.sandbox;
  G.noCool = false;
  G.paused = false;
  G.state = 'transition';
  G.phase = 'rise';
  G.phaseT = 0;
  worldRise();
  sfx('rise');
}

export function toggleMute() {
  AU.toggle();
  menuState.muted = AU.muted;
}

// The menu is visible from the first frame; the game behind it stays paused.
export function initMenuState() {
  if (menuState.open) {
    G.paused = true;
    hud();
  }
}
