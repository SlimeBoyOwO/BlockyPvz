import type { LevelDef } from '../../core/types';
import day from './day';
import night from './night';
import egypt from './egypt';

export const LEVELS: LevelDef[] = [day, night, egypt];
export const LEVEL_COUNT = LEVELS.length;

export function nextLevel(level: number): number {
  return ((level | 0) + 1) % LEVEL_COUNT;
}

export function levelName(level: number): string {
  return LEVELS[((level | 0) % LEVEL_COUNT + LEVEL_COUNT) % LEVEL_COUNT].name;
}

export function waveLabel(level: number, wave: number): string {
  if (!wave) return 'READY';
  return (level === 1 ? 'NIGHT ' : level === 2 ? 'EGYPT ' : 'WAVE ') + wave;
}
