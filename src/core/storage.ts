import { BEST_KEY } from './config';

export function loadBest(level: number): number {
  try {
    return +localStorage.getItem(BEST_KEY(level))! || 0;
  } catch {
    return 0;
  }
}

export function saveBest(level: number, best: number): void {
  try {
    localStorage.setItem(BEST_KEY(level), '' + best);
  } catch {
    /* storage can be unavailable on file:// or in private mode */
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem('lawnwatch.muted') === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem('lawnwatch.muted', muted ? '1' : '0');
  } catch {
    /* ignore */
  }
}
