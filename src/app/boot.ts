import { initRenderer, resizeRenderer, renderFrame } from '../render/post';
import { initMaterials, initFX, fxPart, fxBurst } from '../render/gfx';
import { R, SH } from '../render/state';
import { initPlantTemplates } from '../render/plant-models';
import { initZKits, initSkeletonKit, initMummyKit, initArmorKits } from '../render/zombie-view';
import { setIconBootstrap } from '../render/mcbuild';
import { initPlantIcons, PLANT_ICON } from '../render/icons';
import { initWorld, setLevelLook, WORLD } from '../render/world';
import { GameView } from '../render/views';
import { createContext } from '../sim/context';
import type { SimRuntime } from '../sim/context';
import { setRuntime } from './runtime';
import { G } from '../sim/state';
import { PLANT } from '../content/plants';
import { LEVELS, nextLevel } from '../content/levels';
import { ZOMBIE_TYPES, zombieTypeForWave } from '../content/zombies';
import { MAX_WAVE, LAWN } from '../core/config';
import { HASH } from '../core/hash';
import { loadBest } from '../core/storage';
import { clamp } from '../core/math';
import { CAM, applyCamera, camPan, camZoomAt, camZoomBy, camOrbit, camReset } from '../render/camera';
import { UI } from '../ui/hud';
import { initHighlight, pickCell } from '../ui/highlight';
import { audioInit, AU, sfx } from '../platform/audio';
import { newGame, startLevelTransition, tryPlant, toggleShovel, shovelAt, selectSeed, collectSunAt } from './actions';
import { gameStep } from './game';
import { lawnDefended } from '../sim/rules';
import { HOOKS } from './hooks';
import { menuState, hideMenu, showMenu, startLevel } from './menu-state';

let started = false;

function makeFxPort() {
  return {
    part(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, g: number, b: number, size: number, life: number, o?: any) {
      fxPart(x, y, z, vx, vy, vz, r, g, b, size, life, o);
    },
    burst(x: number, y: number, z: number, n: number, col: number[], speed: number, size: number, life: number, o?: any) {
      fxBurst(x, y, z, n, col, speed, size, life, o);
    },
    shake(amount: number) {
      G.shake = Math.max(G.shake, amount);
    },
  };
}

export function boot() {
  if (started) return;
  started = true;
  initRenderer();
  resizeRenderer();
  initMaterials();
  initFX();
  setIconBootstrap(initPlantIcons);
  initPlantTemplates();
  initZKits();
  initSkeletonKit();
  initMummyKit();
  initArmorKits();
  initWorld();
  const view = new GameView();
  view.init();
  initHighlight();
  UI.init();

  const sim = createContext(makeFxPort(), sfx);
  setRuntime(sim, view);

  for (const k in PLANT) G.cool[k] = 0;
  G.best = loadBest(0);
  sim.events.on('wave:start', e => HOOKS.bannerForWave(G.level, e.wave));
  sim.events.on('sun:collected', e => HOOKS.sunFly(e.x, e.y, e.z, e.value));

  const level = HASH.egypt ? 2 : HASH.night ? 1 : HASH.pool ? 3 : 0;
  newGame(level);

  if (R.dw < R.dh * 0.85) {
    CAM.elev = (54 * Math.PI) / 180;
    CAM.zoom = 1.05;
  }
  if (menuState.open) {
    G.paused = true;
    const hud = document.getElementById('hud');
    if (hud) hud.style.display = 'none';
  } else {
    G.paused = false;
  }

  window.addEventListener('resize', resizeRenderer);
  window.addEventListener('orientationchange', () => setTimeout(resizeRenderer, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeRenderer);
  R.renderer!.domElement.addEventListener('webglcontextlost', e => e.preventDefault());

  installTestApi(sim, view);
  if (menuState.open) showMenu();

  if (HASH.ff) {
    const n = Math.round(+HASH.ff * 30);
    for (let i = 0; i < n; i++) gameStep(1 / 30);
  }

  const ld = document.getElementById('load');
  if (ld) ld.remove();
  applyCamera();
  let last = 0;
  function frame(now: number) {
    requestAnimationFrame(frame);
    if (!last) last = now;
    const raw = (now - last) / 1000;
    if (raw < 0.01) return;
    last = now;
    const rdt = clamp(raw, 0.004, 0.05);
    R.frameDt = rdt;
    UI.camKeys(rdt);
    if (!G.paused) gameStep(rdt);
    if (!PLANT_ICON.ready) initPlantIcons();
    applyCamera();
    renderFrame();
    UI.draw(G.paused ? 0 : rdt);
  }
  requestAnimationFrame(frame);
}

function installTestApi(sim: SimRuntime, view: GameView) {
  (window as any).__pvz = {
    G, R, CAM, UI, LAWN, PLANT, MAX_WAVE, LEVELS, nextLevel, WORLD, PLANT_ICON,
    ZOMBIE_TYPES, zombieTypeForWave: (w: number, l: number) => zombieTypeForWave(w, l, sim.rng),
    step: gameStep,
    tick(n = 1, dt = 1 / 30) {
      for (let i = 0; i < n; i++) gameStep(dt);
      applyCamera();
    },
    speed(n: number) { for (let i = 0; i < n; i++) gameStep(1 / 30); },
    newGame,
    startLevelTransition,
    startNight() { startLevelTransition(1); },
    startDay() { startLevelTransition(0); },
    startEgypt() { startLevelTransition(2); },
    startPool() { startLevelTransition(3); },
    setNightLook(level: any, instant: any) { setLevelLook(level ? 1 : 0, instant); },
    setLevelLook,
    applyCamera,
    camPan, camZoomAt, camZoomBy, camOrbit, camReset,
    pickCell,
    tryPlant,
    toggleShovel,
    shovelAt,
    selectSeed,
    plantAt(row: number, col: number, kind: string) {
      G.sun += 999;
      G.selected = kind;
      G.cool[kind] = 0;
      return tryPlant(row, col);
    },
    spawnZombie(row: number, o: any = {}) { return sim.spawnZombie(row, o); },
    spawnSun(x: number, y: number, z: number, sky: boolean, val = 25) { return sim.spawnSun(x, y, z, sky, val); },
    spawnGraves() { sim.spawnGraves(); },
    clearGraves() { for (const g of G.graves) g.dead = true; G.graves.length = 0; },
    clearBones() { G.bones.length = 0; },
    clearCraters() { G.craters.length = 0; },
    clearLobs() { G.lobs.length = 0; },
    clearPeas() { G.peas.length = 0; },
    graveAt(row: number, col: number) { return sim.graveAt(row, col); },
    craterAt(row: number, col: number) { return sim.craterAt(row, col); },
    makeGrave(row: number, col: number, o: any = {}) { return sim.makeGrave(row, col, o); },
    hurtGrave(g: any, dmg: number) { sim.hurtGrave(g, dmg); },
    makeCrater(row: number, col: number, dur: number) { return sim.makeCrater(row, col, dur); },
    throwBone(z: any, row?: number, col?: number) { return sim.throwBone(z, row, col); },
    hitZombie(z: any, dmg: number, pierce = false, o: any = {}) { sim.hitZombie(z, dmg, pierce, o); },
    charmZombie(z: any, p: any) { sim.charmZombie(z, p); },
    freezeCell(x: number, row: number, dur: number) { return sim.freezeCell(x, row, dur); },
    fireLob(p: any, target: any, butter?: boolean) { return sim.fireLob(p, target, butter); },
    firstTargetAhead(row: number, x: number, lim?: number) { return sim.firstTargetAhead(row, x, lim); },
    bonkTarget(p: any, reach: number) { return sim.bonkTarget(p, reach); },
    lawnDefended() { lawnDefended(sim); },
    collectAll() { for (const s of [...G.suns]) collectSunAt(s); },
    killAll() { for (const z of [...G.zombies]) sim.startZombieDeath(z); },
    menu: { show: showMenu, hide: hideMenu, start: startLevel, state: menuState },
    view: {
      plant(p: any) { return view.plants.get(p.id); },
      zombie(z: any) { return view.zombies.get(z.id); },
      sun(s: any) { return view.suns.get(s.id); },
    },
    audioInit,
    sfx,
    AU,
  };
}

export { gameStep };
