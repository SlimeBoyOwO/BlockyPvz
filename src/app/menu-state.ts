import { reactive } from 'vue';
import { HASH, SKIP_MENU } from '../core/hash';
import { loadBest } from '../core/storage';
import { AU } from '../platform/audio';
import { G } from '../sim/state';
import { newGame } from './actions';

const last = (() => {
  try { return +localStorage.getItem('lawnwatch.lastLevel')! || 0; } catch { return 0; }
})();

export const menuState = reactive({
  open: !SKIP_MENU,
  level: HASH.egypt ? 2 : HASH.night ? 1 : HASH.pool ? 3 : last,
  best: [loadBest(0), loadBest(1), loadBest(2), loadBest(3)],
  muted: AU.muted,
});

export function refreshMenu() {
  menuState.best = [loadBest(0), loadBest(1), loadBest(2), loadBest(3)];
  menuState.muted = AU.muted;
}

function hud() {
  const el = document.getElementById('hud');
  if (el) el.style.display = menuState.open ? 'none' : '';
}

export function showMenu() {
  menuState.open = true;
  refreshMenu();
  G.paused = true;
  hud();
}

export function hideMenu() {
  menuState.open = false;
  G.paused = false;
  hud();
}

export function startLevel(level: number) {
  menuState.level = level;
  try { localStorage.setItem('lawnwatch.lastLevel', '' + level); } catch { /* ignore */ }
  hideMenu();
  newGame(level);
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
