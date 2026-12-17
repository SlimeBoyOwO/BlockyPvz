import type { SpecialEventDef } from '../../core/types';
import { LAWN, cellZ } from '../../core/config';
import { COL } from '../../core/palette';
import { HARBOR } from '../levels/harbor';
import { specialScale } from './common';

function shuffle<T>(list: T[], rng: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Harbor wave 10 (HARD / LUNATIC): ALL ABOARD!
 * Rope-swinging pirate boarders leap across the sea onto the ship.
 */
const allAboard: SpecialEventDef = {
  id: 'all-aboard',
  level: 4,
  wave: 10,
  title: 'ALL ABOARD!',
  count: d => specialScale(d, 15, 30),
  trigger(ctx, count) {
    // Like the wave generator, most pirates come from the open-sea lanes
    // (rows without a boarding bridge), with a few crossing the bridges.
    const openRows: number[] = [];
    for (let r = 0; r < LAWN.rows; r++) {
      if (!HARBOR.rows.includes(r)) openRows.push(r);
    }
    const deckRows = [...HARBOR.rows];

    // Tickets in blocks of five: four open-sea rows (each once per block) and
    // one boarding row, then shuffled so the squad is spread across lanes.
    const rowOrder: number[] = [];
    let openBag: number[] = [];
    let deckBag: number[] = [];
    for (let i = 0; i < count; i++) {
      if (i % 5 === 4) {
        if (!deckBag.length) deckBag = shuffle([...deckRows], ctx.rng);
        rowOrder.push(deckBag.pop()!);
      } else {
        if (!openBag.length) openBag = shuffle([...openRows], ctx.rng);
        rowOrder.push(openBag.pop()!);
      }
    }
    shuffle(rowOrder, ctx.rng);

    const perRow = new Map<number, number>();
    let launched = false;
    for (let i = 0; i < rowOrder.length; i++) {
      const row = rowOrder[i];
      const slot = perRow.get(row) ?? 0;
      perRow.set(row, slot + 1);
      const zombie = ctx.spawnZombie(row, { type: 'pirate' });
      if (!zombie) continue;
      // Stagger the rope swing within each lane. Max slot is 5 (lunatic open
      // rows) -> vaultT 2.25s -> a ~1.36, still airborne and far below the
      // a > 2.5 misstep fall threshold, so every pirate lands on deck.
      zombie.vaultT = slot * 0.45;
      const foam = i % 2 === 0 ? COL.foam : COL.waterL;
      ctx.fx.burst(LAWN.halfW + 1, -4.18, cellZ(row), 2, foam, 2.3, 0.11, 0.45, { grav: 4 });
      launched = true;
    }
    if (!launched) return;
    ctx.fx.shake(0.1);
    ctx.sfx('vault');
  },
};

export default allAboard;
