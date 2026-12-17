import type { Plant, SimContext, Zombie } from '../core/types';
import { cellZ } from '../core/config';

const instant = new Set(['cherry', 'jalapeno', 'squash', 'doom', 'icebomb', 'ice', 'kelp', 'blover']);
export function protectedPlant(p: Plant) {
  const top = p.rider || p;
  return instant.has(top.kind) || (top.kind === 'potato' && top.armed);
}

// Check the whole step in the landing lane, even for fast cannon shots.
export function advanceJump(ctx: SimContext, z: Zombie, nextX: number): boolean {
  let wall: Plant | undefined;
  for (const p of ctx.state.plants) {
    if (p.dead || p.kind !== 'tallnut' || p.row !== z.row) continue;
    if (p.x <= z.x + .08 && p.x + .52 >= nextX && (!wall || p.x > wall.x)) wall = p;
  }
  if (!wall) { z.x = nextX; return false; }
  z.x = wall.x + .52;
  z.z = cellZ(z.row);
  z.y = 0;
  z.flight = undefined;
  z.vaultT = 0;
  z.vaulted = true;
  ctx.sfx('clank');
  return true;
}
