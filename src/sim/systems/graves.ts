import type { SimContext } from '../../core/types';

export function updateGraves(ctx: SimContext, dt: number): void {
  for (const gv of ctx.state.graves) {
    gv.t += dt;
    gv.flash = Math.max(0, gv.flash - dt * 5);
    if (gv.rise > 0) {
      gv.rise = Math.max(0, gv.rise - dt);
      if (gv.rise <= 0) gv.rise = 0;
    }
  }
}
