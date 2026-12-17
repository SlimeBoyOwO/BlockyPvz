import { LAWN, cellX, cellCol } from '../../core/config';
import { roofHeightAt } from '../../core/roof';
import { COL } from '../../core/palette';
import type { PlantDef, Zombie } from '../../core/types';

export const kelp: PlantDef = {
  id: 'kelp', name: 'KELP', model: 'kelp', kind: 'custom', page: 3,
  cost: 25, cd: 30, hp: 300,
  behavior: {
    update(ctx, p) {
      let target: Zombie | null = null;
      let distance = LAWN.cell * 1.5;
      for (const z of ctx.state.zombies) {
        if (z.row !== p.row || z.burrowing || z.dead || z.dying || z.submerged || z.charmed) continue;
        // Three tiles wide: its own tile plus one on either side.
        if (Math.abs(cellCol(z.x) - p.col) > 1) continue;
        const d = Math.abs(z.x - p.x);
        if (d < distance) { target = z; distance = d; }
      }
      if (!target) return;
      ctx.hitZombie(target, target.hp + target.armor, true);
      ctx.fx.burst(target.x, .25, p.z, 20, COL.waterL, 2.8, .09, .65, { grav: 7 });
      ctx.fx.burst(p.x, .2, p.z, 10, COL.foam, 1.7, .06, .4, { grav: 6 });
      ctx.sfx('splat');
      ctx.killPlant(p);
    },
  },
};

export const jalapeno: PlantDef = {
  id: 'jalapeno', name: 'JALAPENO', model: 'jalapeno', kind: 'bomb', page: 3,
  cost: 125, cd: 50, hp: 300, fuse: 1, dmg: 1800,
  behavior: {
    update(ctx, p, dt) {
      p.fuse -= dt;
      if (p.fuse > 0) return;
      for (const c of ctx.state.craters) if (c.ice && c.row === p.row) c.until = ctx.state.t;
      for (const z of ctx.state.zombies) {
        // Jalapeno's row of fire also hits submerged divers (without surfacing them).
        if (z.row !== p.row || z.burrowing || z.dead || z.dying || z.charmed) continue;
        z.slow = z.freeze = z.thawSlow = 0;
        ctx.hitZombie(z, p.def.dmg!, true);
      }
      for (let col = 0; col < LAWN.cols; col++) {
        const x = cellX(col);
        const fy = roofHeightAt(ctx.state.level, x);
        ctx.fx.burst(x, fy + .45, p.z, 8, COL.ember, 2.4, .14, .6, { glow: true, grav: 2 });
        ctx.fx.burst(x, fy + .5, p.z, 16, COL.ember, 3.4, .16, .8, { glow: true, grav: 1.8, drag: 1.4 });
        ctx.fx.burst(x, fy + .35, p.z, 10, COL.white, 2.8, .11, .55, { glow: true, grav: 1.0, drag: 1.6 });
        ctx.fx.burst(x, fy + .55, p.z, 8, COL.earthD, 1.9, .38, 1.25, { grav: -.5, drag: 1.1 });
        for (const dx of [-.65, 0, .65]) {
          ctx.fx.part(x + dx, fy + .15, p.z, 0, dx ? 2 : 3, 0, 1, dx ? .19 : .56, .02, .36, .5, { glow: true, grav: 1 });
        }
      }
      ctx.fx.shake(.35);
      ctx.sfx('boom');
      ctx.killPlant(p);
    },
  },
};

export const torchwood: PlantDef = {
  id: 'torchwood', name: 'TORCHWOOD', model: 'torchwood', kind: 'custom', page: 3,
  cost: 175, cd: 7.5, hp: 300,
  behavior: {
    update(ctx, p, dt) {
      p.fire -= dt;
      if (p.fire > 0) return;
      p.fire = .15;
      ctx.fx.part(p.x + Math.sin(p.t * 9) * .22, 1.45 + (p.baseY || 0), p.z,
        0, .8, 0, 1, .38, .02, .075, .42, { glow: true, grav: 0 });
    },
  },
};
