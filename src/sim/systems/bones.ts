import type { SimContext } from '../../core/types';
import { swapRemove, lerp } from '../../core/math';
import { COL } from '../../core/palette';

export function bonePosition(b: { x0: number; y0: number; z0: number; x1: number; z1: number; t: number }) {
  return {
    x: lerp(b.x0, b.x1, b.t),
    y: lerp(b.y0, 0.1, b.t) + Math.sin(b.t * Math.PI) * 3.1,
    z: lerp(b.z0, b.z1, b.t),
  };
}

export function updateBones(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  for (let i = state.bones.length - 1; i >= 0; i--) {
    const b = state.bones[i];
    b.t = Math.min(1, b.t + dt / b.dur);
    if (b.t < 1) continue;
    swapRemove(state.bones, i);
    if (state.state !== 'play') continue;
    // A bone that lands on a plant, a grave or a crater raises nothing.
    const gv = ctx.makeGrave(b.row, b.col, { rise: 0.65, quiet: true });
    ctx.fx.burst(b.x1, 0.18, b.z1, gv ? 12 : 7, gv ? COL.bone : COL.earthD, gv ? 2.3 : 1.6, 0.09, 0.65, { grav: 7 });
    ctx.fx.shake(gv ? 0.16 : 0.05);
    ctx.sfx(gv ? 'rise' : 'bone');
  }
}
