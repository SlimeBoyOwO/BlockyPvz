import type { LevelDef } from '../../core/types';
import day from './day';
import night from './night';
import egypt from './egypt';
import pool from './pool';
import west from './west';
import harbor from './harbor';
import poolnight from './poolnight';
import roof from './roof';
import music from './music';

export const LEVELS: LevelDef[] = [day, night, egypt, pool, harbor, west, poolnight, roof, music];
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
  return (level ? levelName(level) : 'WAVE') + ' ' + wave;
}

/** Open sea is missing terrain, not a pool lane. */
export function isOpenSea(level: number, row: number, col: number): boolean {
  const deck = LEVELS[level]?.boarding;
  return !!deck && col >= deck.homeCols && !deck.rows.includes(row);
}
