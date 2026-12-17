import { advanceJump, protectedPlant } from '../../sim/plant-defense';
import { isOpenSea } from '../levels';
import type { ZombieDef, Zombie, SimContext, RollingBarrel } from '../../core/types';
import { LAWN, cellX, cellZ, cellCol } from '../../core/config';
import { COL } from '../../core/palette';

const mount = (key: string) => ({ body: 'walker' as const, attachments: [{ key, slot: 'mount' }] });

export const barrelhelm: ZombieDef = {
  id: 'barrelhelm', hp: 650, armor: 1600, spd: .72,
  render: { body: 'walker', attachments: [{ key: 'barrelhelm', slot: 'headLocal' }] }
};

export const giant: ZombieDef = {
  id: 'giant', hp: 3600, spd: .68,
  render: { body: 'walker', attachments: [
    { key: 'captain', slot: 'captain' }, { key: 'seaCoat', slot: 'coat' }, { key: 'shark', slot: 'shark' }
  ] },
  behavior: {
    init(ctx, z) {
      z.scale *= 2.12;
      z.carryingImp = ctx.state.level === 3 || ctx.state.level === 6;
    },
    updateBefore(ctx, z, dt) {
      if (!z.slam && z.carryingImp && z.hp <= z.maxHp / 2) z.throwTime ??= 0;
      if (z.throwTime !== undefined) {
        z.throwTime += dt;
        if (z.throwTime >= .52 && z.carryingImp) {
          const x = Math.max(cellX(0), Math.min(cellX(LAWN.cols - 1), z.x - 5 * LAWN.cell));
          if (!launch(ctx, z, z.row, x, 1.15)) return true;
          z.carryingImp = false;
          ctx.sfx('punch');
        }
        if (z.throwTime >= .98) z.throwTime = undefined;
        return true;
      }
      if (!z.slam) {
        for (const p of ctx.state.plants) {
          const d = z.x - p.x;
          if (!p.dead && !protectedPlant(p) && !p.rider && p.row === z.row && d >= -.1 && d <= 2.25 &&
              (!z.slam || p.x > z.slam.target.x)) z.slam = { target: p, time: 0 };
        }
      }
      const swing = z.slam;
      if (!swing) return;
      const before = swing.time;
      swing.time += dt;
      if (before + 1e-9 < .8 && swing.time + 1e-9 >= .8) {
        const p = swing.target;
        if (!p.dead && !protectedPlant(p) && p.row === z.row && Math.abs(z.x - p.x) <= 2.4) {
          if (!p.charges || --p.charges === 0) {
            p.crushed = true;
            ctx.killPlant(p);
          } else p.pulse = 1;
        }
        ctx.fx.shake(.26);
        ctx.fx.burst(p.x, .18, p.z, 18, COL.earth, 3.8, .12, .45, { grav: 9 });
        ctx.sfx('boom');
      }
      if (swing.time >= 1.6 - 1e-6) z.slam = undefined;
      return true;
    }
  }
};

export const pirate: ZombieDef = {
  id: 'pirate', hp: 250, spd: 1.1, render: mount('rope'),
  behavior: {
    init(ctx, z) { z.misstep = ctx.rng() < .1; z.x = 19; z.z = cellZ(z.row); },
    updateBefore(ctx, z, dt) {
      if (z.vaulted) return;
      z.vaultT += dt;
      const a = Math.min(3, z.vaultT / 1.65);
      if (z.misstep && a > 2.5) {
        z.x = 10 - (a - 2.5) * 5;
        z.y = .6 - 24 * (a - 2.5) ** 2;
        if (z.y < -4.3) {
          ctx.fx.burst(z.x, -4.2, z.z, 24, COL.ice, 4, .15, .7, { grav: 6 });
          ctx.startZombieDeath(z);
        }
      } else {
        if (advanceJump(ctx, z, 10 + 9 * Math.cos(a * Math.PI))) return true;
        z.y = (.6 + 2.6 * Math.cos(a * Math.PI) ** 2) * Math.min(1, a * 5, (3 - a) * 5);
        z.vaulted = a === 3;
      }
      return true;
    }
  }
};

export const gull: ZombieDef = {
  id: 'gull', hp: 220, spd: 1.25, render: mount('gull'),
  behavior: { updateBefore(_, z) { z.y = .52 + .12 * Math.sin(z.t * 4); } }
};

export function launch(ctx: SimContext, source: Zombie, row: number, x: number, duration: number) {
  const sea = isOpenSea(ctx.state.level, row, cellCol(x));
  // Spawn over the source deck, then fly sideways into the gap.
  const b = ctx.spawnZombie(sea ? source.row : row, { type: 'imp', x });
  if (!b) return false;
  b.row = row;
  const height = source.type === 'giant' ? 3.6 : source.type === 'bull' ? 1.8 : 1;
  b.flight = { x, sea, height, from: source.x, z: source.z, duration, elapsed: 0 };
  b.x = source.x; b.z = source.z; b.y = height;
  return true;
}

export const imp: ZombieDef = {
  id: 'imp', hp: 100, spd: 1.5, render: mount('imp'),
  behavior: {
    init(_, z) { z.scale *= .65; },
    updateBefore(ctx, z, dt) {
      const f = z.flight;
      if (!f) return;
      const t = Math.min(1, (f.elapsed += dt) / f.duration);
      if (advanceJump(ctx, z, f.from + (f.x - f.from) * t)) return true;
      z.z = f.z + (cellZ(z.row) - f.z) * t;
      z.y = (1 - t) * ((f.height ?? 1) + 10 * t * f.duration) - (f.sea ? 4.5 * t ** 3 : 0);
      if (t === 1 && f.sea) {
        ctx.fx.burst(z.x, -4.25, z.z, 14, COL.ice, 3, .13, .5, { grav: 7 });
        ctx.startZombieDeath(z);
      }
      if (t === 1) z.flight = undefined;
      return true;
    }
  }
};

export const impcannon: ZombieDef = {
  id: 'impcannon', hp: 1150, spd: 0, render: mount('impcannon'),
  behavior: {
    init(_, z) { z.x = LAWN.halfW + 1.2; z.z = cellZ(z.row); z.sumCd = 5; },
    updateBefore(ctx, z, dt) {
      const cols = ctx.state.level === 4 ? 10 : 0;
      if (!cols) return true;
      if (z.t >= 120 && !z.volley) {
        const cells: number[] = [];
        for (let row = 0; row < LAWN.rows; row++) {
          // Keep the four columns nearest the home line clear of volley landings.
          for (let col = 4; col < cols; col++) cells.push(row * cols + col);
        }
        z.volley = Array.from({ length: 8 }, () => cells.splice(Math.floor(ctx.rng() * cells.length), 1)[0]);
      }
      if (z.volley?.length) {
        const pending = z.volley.length;
        while (z.volley.length) {
          const cell = z.volley[0];
          if (!launch(ctx, z, Math.floor(cell / cols), cellX(cell % cols), 1.55)) break;
          z.volley.shift();
        }
        if (pending === z.volley.length) return true;
        if (!z.volley.length) ctx.startZombieDeath(z);
      } else if ((z.sumCd -= dt) <= 0) {
        if (!launch(ctx, z, z.row, cellX(cols - 1 - Math.floor(ctx.rng() * 4)), 1.35)) return true;
        z.sumCd = 12;
      } else return true;
      ctx.fx.burst(z.x - 1, 1, z.z, 12, COL.ember, 2, .17, .45, { grav: 2 });
      ctx.sfx('boom');
      return true;
    }
  }
};

export const barrel: ZombieDef = {
  id: 'barrel', hp: 280, spd: .95, render: { body: 'walker' },
  behavior: {
    init(ctx, z) {
      ctx.state.barrels.push({ owner: z, row: z.row, x: z.x - .94, z: z.z, hp: 600 });
    }
  }
};

export function hitBarrel(ctx: SimContext, b: RollingBarrel, damage: number) {
  if (b.hp <= 0) return;
  b.hp -= damage;
  if (b.hp > 0) return;
  const list = ctx.state.barrels;
  list.splice(list.indexOf(b), 1);
  ctx.fx.burst(b.x, .55, b.z, 18, COL.earth, 3, .16, .6, { grav: 6 });
  for (const row of [b.row - 1, b.row + 1]) {
    if (row >= 0 && row < LAWN.rows) launch(ctx, b.owner, row, b.x, .65);
  }
}

export function updateBarrels(ctx: SimContext) {
  const list = ctx.state.barrels;
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i], z = b.owner;
    if (z.dead || z.dying || z.charmed) {
      hitBarrel(ctx, b, b.hp);
      continue;
    }
    b.x = z.x - .94;
    b.row = z.row;
    b.z = z.z;
  }
}
