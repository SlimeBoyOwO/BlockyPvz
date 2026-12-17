import { G } from '../sim/state';
import { LAWN } from '../core/config';
import { frr } from '../core/rng';
import { COL } from '../core/palette';
import { LEVELS } from '../content/levels';
import { levelRise } from '../content/text';
import { SH } from '../render/state';
import { WORLD, setLevelLook, worldRise, updateWorldTransition } from '../render/world';
import { updateFX, fxPart } from '../render/gfx';
import { updateAtmosphere, ATMOS } from '../render/atmosphere';
import { sfx } from '../platform/audio';
import { HOOKS } from './hooks';
import { SIM, VIEW } from './runtime';
import { resetRun, spawnRoofPots } from './actions';
import { updateSim } from '../sim/systems/update';
import { beginLawnCamera, updateLawnCamera } from '../render/camera';

export function updateGame(dt: number) {
  G.t += dt;
  SH.uTime.value = G.t;
  updateAtmosphere(dt);

  if (G.phase === 'ready') {
    const stage = Math.floor(G.phaseT / .62);
    G.phaseT += dt;
    updateLawnCamera(G.phaseT / (3 * .62));
    const next = Math.floor(G.phaseT / .62);
    if (next >= 3) { G.phase = 'play'; G.state = 'play'; }
    else if (next !== stage) sfx(next === 1 ? 'set' : 'plantGo');
    updateFX(dt);
    return;
  }
  if (G.phase === 'crumble' || G.phase === 'rise') {
    G.phaseT += dt;
    const ev = updateWorldTransition(dt);
    if (G.phase === 'crumble' && ev === 'crumbleDone') {
      resetRun(G.toLevel, false, false);
      setLevelLook(G.level, true);
      G.state = 'transition';
      G.phase = 'rise';
      G.phaseT = 0;
      worldRise();
      HOOKS.banner(levelRise(G.level), 3.0, true);
      sfx('rise');
    } else if (G.phase === 'rise' && ev === 'riseDone') {
      G.phase = 'ready';
      G.phaseT = 0;
      beginLawnCamera();
      sfx('ready');
      G.waveNext = 8;
      spawnRoofPots();
      if (LEVELS[G.level]?.graves ?? G.level >= 1) SIM.spawnGraves();
      HOOKS.clearBanner();
    }
    updateFX(dt);
    return;
  }

  if (G.state === 'play') updateSim(SIM, dt);
  else G.shake = Math.max(0, G.shake - dt * 1.4);

  const lampBase = LEVELS[G.level]?.lamp ?? 7;
  const doorBase = LEVELS[G.level]?.door ?? 5.5;
  if (WORLD.lamp) {
    WORLD.lamp.intensity = G.state === 'play'
      ? lampBase * (0.94 + 0.06 * Math.sin(G.t * 17.3) * Math.sin(G.t * 3.1)) * ATMOS.lampMul
      : Math.max(0.35, WORLD.lamp.intensity * 0.96);
  }
  if (WORLD.door) {
    WORLD.door.intensity = G.state === 'play'
      ? doorBase * (0.92 + 0.08 * Math.sin(G.t * 11.7 + 1)) * ATMOS.doorMul
      : Math.max(0.25, WORLD.door.intensity * 0.96);
  }
  if (WORLD.night && (WORLD as any).glowList) {
    for (const g of (WORLD as any).glowList) {
      const k = 1 + 0.1 * Math.sin(G.t * 1.8 + g.ph);
      g.s.scale.set(g.base * k, g.base * k, 1);
    }
  }
  if (WORLD.egypt && (WORLD as any).egyptGlows) {
    for (const g of (WORLD as any).egyptGlows) {
      const k = 0.9 + 0.14 * Math.sin(G.t * 8.7 + g.ph) * Math.sin(G.t * 2.3 + g.ph * 0.7);
      g.s.scale.set(g.base * k, g.base * k, 1);
      g.s.material.opacity = 0.5 + 0.18 * k;
    }
    G.sandT = (G.sandT || 0) - dt;
    if (G.sandT <= 0) {
      G.sandT = frr(0.06, 0.16);
      fxPart(
        LAWN.halfW + frr(-2, 6), frr(0.1, 1.3), frr(-LAWN.halfD - 2, LAWN.halfD + 2),
        frr(-3.6, -1.8), frr(0.02, 0.25), frr(-0.2, 0.2),
        COL.sandL[0], COL.sandL[1], COL.sandL[2], frr(0.035, 0.075), frr(0.7, 1.5),
        { grav: 0.08, drag: 0.05 },
      );
    }
  }
  updateFX(dt);
}

export function gameStep(dt: number) {
  updateGame(dt);
  VIEW.sync(G, dt);
}

