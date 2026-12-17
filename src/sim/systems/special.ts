import type { GameState, SimContext } from '../../core/types';
import { SPECIAL_EVENTS } from '../../content/special';

/** Find the special wave event armed for this world/wave/difficulty, if any. */
export function specialEventFor(level: number, wave: number, difficulty: GameState['difficulty']) {
  const ev = SPECIAL_EVENTS.find(e => e.level === level && e.wave === wave);
  return ev && ev.count(difficulty) > 0 ? ev : null;
}

/** Spawn the armed event's zombies and raise its warning banner event. */
export function startSpecialEvent(ctx: SimContext): void {
  const state = ctx.state;
  const ev = specialEventFor(state.level, state.wave, state.difficulty);
  if (!ev) return;
  const count = ev.count(state.difficulty);
  ev.trigger(ctx, count);
  ctx.emit({ type: 'special:start', id: ev.id, title: ev.title, count });
}
