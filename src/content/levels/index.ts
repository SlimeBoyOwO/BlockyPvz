import type { LevelDef } from '../../core/types';
import day from './day';
import night from './night';
import egypt from './egypt';
import pool from './pool';

export const LEVELS: LevelDef[] = [day, night, egypt, pool];
export const LEVEL_COUNT = LEVELS.length;

export function nextLevel(level: number): number {
  return ((level | 0) + 1) % LEVEL_COUNT;
}

export function levelName(level: number): string {
  return LEVELS[((level | 0) % LEVEL_COUNT + LEVEL_COUNT) % LEVEL_COUNT].name;
}

export function isWaterRow(level: number, row: number): boolean {
  return !!LEVELS[level]?.waterRows?.includes(row);
}

export function waveLabel(level: number, wave: number): string {
  if (!wave) return 'READY';
  return (level === 1 ? 'NIGHT ' : level === 2 ? 'EGYPT ' : level === 3 ? 'POOL ' : 'WAVE ') + wave;
}
