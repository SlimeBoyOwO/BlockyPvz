import type { SimContext, Plant, Zombie, Grave, Pea, Lob } from '../core/types';
import { LAWN, PEA_CAP } from '../core/config';
import { swapRemove } from '../core/math';
import { COL } from '../core/palette';
import { nextId } from './state';
import { hitZombie } from './combat';

export function firePea(ctx: SimContext, p: Plant, back = 0, ice = false, spore = false): Pea | null {
  if (ctx.state.peas.length >= PEA_CAP) return null;
  const q: Pea = {
    id: nextId(),
    x: p.x + (p.mouthX || 0.48) - back,
    y: p.mouthY || 0.92,
    z: p.z,
    row: p.row,
    trail: 0,
    spd: spore ? 15 : 18,
    dmg: p.def.dmg || 20,
    ice: !!ice,
    spore: !!spore,
  };
  ctx.state.peas.push(q);
  return q;
}

export function updatePeas(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  for (let i = state.peas.length - 1; i >= 0; i--) {
    const q = state.peas[i], x0 = q.x;
    q.x += q.spd * dt;
    q.trail -= dt;
    if (q.trail <= 0) {
      q.trail = 0.045;
      const c = q.spore ? COL.spore : q.ice ? COL.ice : COL.pea;
      ctx.fx.part(q.x - 0.12, q.y, q.z, 0, 0.06, 0, c[0], c[1], c[2], 0.05, 0.18, { glow: true, grav: 0 });
    }
    let hit: Zombie | Grave | null = null;
    let bx = 1e9;
    let hitIsGrave = false;
    for (const z of state.zombies) {
      if (z.dead || z.dying || z.charmed || z.row !== q.row) continue;
      if (z.x > x0 - 0.38 && z.x < q.x + 0.62 && z.x < bx) { bx = z.x; hit = z; hitIsGrave = false; }
    }
    for (const gv of state.graves) {
      if (gv.dead || gv.row !== q.row) continue;
      if (gv.x > x0 - 0.38 && gv.x < q.x + 0.62 && gv.x < bx) { bx = gv.x; hit = gv; hitIsGrave = true; }
    }
    if (hit) {
      if (hitIsGrave) {
        ctx.hurtGrave(hit as Grave, q.dmg);
        ctx.fx.burst(q.x, q.y, q.z, 5, COL.stoneL, 1.5, 0.055, 0.35, { grav: 5 });
        ctx.sfx('clank');
      } else {
        const z = hit as Zombie;
        hitZombie(ctx, z, q.dmg);
        if (q.ice) {
          z.slow = Math.max(z.slow || 0, 5);
          ctx.extinguishTorch(z);
          ctx.fx.burst(q.x, q.y, q.z, 6, COL.ice, 1.6, 0.06, 0.4, { glow: true, grav: 4 });
          ctx.sfx('chill');
        } else {
          ctx.fx.burst(q.x, q.y, q.z, 5, COL.pea, 1.5, 0.055, 0.35, { grav: 5 });
        }
        ctx.sfx('hit');
      }
      swapRemove(state.peas, i);
      continue;
    }
    if (q.x > LAWN.halfW + 6) swapRemove(state.peas, i);
  }
}

export function clearPeas(ctx: SimContext): void {
  ctx.state.peas.length = 0;
}

export function fireLob(ctx: SimContext, p: Plant, target: Zombie | Grave, butterOverride?: boolean): Lob | null {
  const def = p.def;
  const butter = butterOverride === undefined ? !!(def.butter && ctx.rng() < def.butter) : !!butterOverride;
  const proj = butter ? 'butter' : def.proj || 'kernel';
  const tx = target.x + 0.1;
  const tz = target.z === undefined ? p.z : target.z;
  const b: Lob = {
    id: nextId(),
    row: p.row,
    x0: p.x + 0.22,
    y0: Math.max(1.05, (p.baseY || 0) + 0.75),
    z0: p.z,
    x1: tx, z1: tz,
    t: 0, dur: ctx.rng.range(0.64, 0.8), spin: ctx.rng.range(7, 12),
    dmg: butter ? (def.butterDmg || def.dmg || 0) : (def.dmg || 0),
    proj, butter,
    splash: def.splash || 0,
    splashDmg: def.splashDmg || 0,
    stun: def.stun || 0,
  };
  ctx.state.lobs.push(b);
  return b;
}

export function lobImpact(ctx: SimContext, b: Lob): void {
  const splash = b.splash || 0;
  for (const z of ctx.state.zombies) {
    if (z.dead || z.dying || z.charmed) continue;
    const direct = z.row === b.row && Math.abs(z.x - b.x1) < 1.1;
    const d = Math.hypot(z.x - b.x1, z.z - b.z1);
    if (!direct && !(splash && d <= splash)) continue;
    hitZombie(ctx, z, direct ? b.dmg : b.splashDmg, false, { bypassDoor: true });
    if (b.butter && direct && !z.dying) z.stun = Math.max(z.stun || 0, b.stun);
    if (!direct) ctx.fx.burst(z.x, 0.9, z.z, 4, COL.melon, 1.4, 0.06, 0.4, { grav: 6 });
  }
  for (const gv of ctx.state.graves) {
    if (gv.dead) continue;
    const direct = gv.row === b.row && Math.abs(gv.x - b.x1) < 1.1;
    const d = Math.hypot(gv.x - b.x1, gv.z - b.z1);
    if (direct) ctx.hurtGrave(gv, b.dmg);
    else if (splash && d <= splash) ctx.hurtGrave(gv, b.splashDmg);
  }
  const col = b.butter ? COL.butter : b.proj === 'melon' ? COL.melon : b.proj === 'cabbage' ? COL.cabbage : COL.kernel;
  ctx.fx.burst(b.x1, 0.55, b.z1, b.splash ? 18 : 9, col, b.splash ? 3.0 : 1.8, 0.08, 0.55, { grav: 6 });
  if (b.splash) ctx.fx.burst(b.x1, 0.35, b.z1, 8, COL.earthD, 2.0, 0.09, 0.5, { grav: 6 });
  ctx.fx.shake(b.splash ? 0.14 : 0.04);
  ctx.sfx(b.butter ? 'butter' : 'splat');
}

export function updateLobs(ctx: SimContext, dt: number): void {
  const state = ctx.state;
  for (let i = state.lobs.length - 1; i >= 0; i--) {
    const b = state.lobs[i];
    b.t = Math.min(1, b.t + dt / b.dur);
    if (b.t < 1) continue;
    swapRemove(state.lobs, i);
    if (state.state === 'play') lobImpact(ctx, b);
  }
}

export function clearLobs(ctx: SimContext): void {
  ctx.state.lobs.length = 0;
}
