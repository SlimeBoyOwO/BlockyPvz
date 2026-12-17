import * as THREE from 'three';
import { LAWN, maxWaveFor } from '../core/config';
import { clamp, TAU } from '../core/math';
import { frnd, frr } from '../core/rng';
import { G } from '../sim/state';
import { R, MAT } from './state';
import { WORLD } from './world';
import { MC_ASSET } from './mcbuild';
import {
  makeAmbientMotes, scaleMotes, refreshMotes, smooth,
  SEED_FRAG, GLOW_FRAG, SOFT_FRAG, type MoteSys,
} from './ambient-kit';
import { poolAmbience } from './ambience-pool';
import { rainAmbience } from './ambience-rain';
import { leavesAmbience } from './ambience-leaves';

// Per-world ambience: a gentle particle field plus a light progression that
// walks from the opening mood of a world to its closing one as the waves
// advance (wave 0 -> final wave).  Day (dandelion seeds, morning -> sunset)
// and night (fireflies, night -> dawn) also change light; the wind worlds
// (Egypt, Harbor, West) and pool keep their fixed lighting.

interface LightProfile {
  hemi: THREE.Color; ground: THREE.Color; hemiI: number;
  sun: THREE.Color; sunI: number; sunPos: THREE.Vector3;
  fill: THREE.Color; fillI: number; fillPos: THREE.Vector3;
  warm: THREE.Color; warmI: number;
  clear: THREE.Color;
  vignette: number;
  worldTint: THREE.Color;
  instEmissive: THREE.Color; headEmissive: THREE.Color; blockEmissive: THREE.Color;
  lampMul: number; doorMul: number;
}

function profile(o: {
  hemi: number; ground: number; hemiI: number;
  sun: number; sunI: number; sunPos: [number, number, number];
  fill: number; fillI: number; fillPos: [number, number, number];
  warm: number; warmI: number;
  clear: [number, number, number];
  vignette: number;
  worldTint: number;
  instEmissive: number; headEmissive: number; blockEmissive: number;
  lampMul: number; doorMul: number;
}): LightProfile {
  return {
    hemi: new THREE.Color(o.hemi), ground: new THREE.Color(o.ground), hemiI: o.hemiI,
    sun: new THREE.Color(o.sun), sunI: o.sunI, sunPos: new THREE.Vector3(...o.sunPos),
    fill: new THREE.Color(o.fill), fillI: o.fillI, fillPos: new THREE.Vector3(...o.fillPos),
    warm: new THREE.Color(o.warm), warmI: o.warmI,
    clear: new THREE.Color(o.clear[0], o.clear[1], o.clear[2]),
    vignette: o.vignette,
    worldTint: new THREE.Color(o.worldTint),
    instEmissive: new THREE.Color(o.instEmissive),
    headEmissive: new THREE.Color(o.headEmissive),
    blockEmissive: new THREE.Color(o.blockEmissive),
    lampMul: o.lampMul,
    doorMul: o.doorMul,
  };
}

// p=0 matches the existing setLevelLook(0) values exactly; p=1 is sunset.
const DAY_START = profile({
  hemi: 0xc2def1, ground: 0x64513a, hemiI: 1.28,
  sun: 0xffe1b5, sunI: 2.55, sunPos: [14, 24, 15],
  fill: 0x91b6d4, fillI: .52, fillPos: [-10, 9, -7],
  warm: 0xff9a50, warmI: .16,
  clear: [.065, .116, .13],
  vignette: .3,
  worldTint: 0xffffff,
  instEmissive: 0x000000, headEmissive: 0x000000, blockEmissive: 0x000000,
  lampMul: 1, doorMul: 1,
});
const DAY_SUNSET = profile({
  hemi: 0xffa382, ground: 0x5a3328, hemiI: 1.02,
  sun: 0xff8a4a, sunI: 2.15, sunPos: [21, 8, 13],
  fill: 0x7d6cb8, fillI: .62, fillPos: [-10, 9, -7],
  warm: 0xff5f2a, warmI: .44,
  clear: [.148, .072, .096],
  vignette: .4,
  worldTint: 0xffd6c2,
  instEmissive: 0x0a0402, headEmissive: 0x000000, blockEmissive: 0x000000,
  lampMul: 1.15, doorMul: 1.1,
});

// p=0 matches the existing setLevelLook(1) values exactly; p=1 is dawn.
const NIGHT_START = profile({
  hemi: 0x587db8, ground: 0x242b3c, hemiI: .95,
  sun: 0xb2cdf8, sunI: 1.25, sunPos: [-14, 26, -12],
  fill: 0x3a5f96, fillI: .4, fillPos: [12, 7, 9],
  warm: 0xff9a50, warmI: .05,
  clear: [.009, .014, .03],
  vignette: .5,
  worldTint: 0xc0cce6,
  instEmissive: 0x121a26, headEmissive: 0x0b0f16, blockEmissive: 0x0d1116,
  lampMul: 1, doorMul: 1,
});
const NIGHT_DAWN = profile({
  hemi: 0xffb9a6, ground: 0x4a4058, hemiI: 1.12,
  sun: 0xffb07a, sunI: 1.85, sunPos: [18, 13, 10],
  fill: 0x9aa6e0, fillI: .55, fillPos: [12, 7, 9],
  warm: 0xff8a70, warmI: .3,
  clear: [.115, .088, .145],
  vignette: .36,
  worldTint: 0xffe6dc,
  instEmissive: 0x0a0708, headEmissive: 0x080606, blockEmissive: 0x090707,
  lampMul: .35, doorMul: .4,
});

export const ATMOS = {
  p: 0,
  target: 0,
  level: -1,
  time: 0,
  seeds: 0,
  fireflies: 0,
  wind: 0,
  tumbleweeds: 0,
  lampMul: 1,
  doorMul: 1,
};

// ---------- day / night particles ----------

const SEED_COUNT = 10;
const FLY_COUNT = 8;

interface Seed {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  phase: number; flutter: number;
  size: number; life: number; max: number; tone: number;
}
interface Fly {
  ax: number; ay: number; az: number;
  rx: number; ry: number; rz: number;
  s1: number; s2: number; s3: number;
  p1: number; p2: number; p3: number;
  blink: number; size: number; tone: number;
}

let seedSys: MoteSys | null = null;
let flySys: MoteSys | null = null;
const seeds: Seed[] = [];
const flies: Fly[] = [];

function spawnSeed(s: Seed, initial: boolean) {
  s.x = frr(-LAWN.halfW - 8, LAWN.halfW + 8);
  s.y = initial ? frr(0.4, 5.4) : frr(0.5, 2.4);
  s.z = frr(-LAWN.halfD - 4, LAWN.halfD + 4);
  s.vx = frr(0.4, 1.0);
  s.vy = frr(-0.07, 0.14);
  s.vz = frr(-0.2, 0.2);
  s.phase = frnd() * TAU;
  s.flutter = frr(0.6, 1.5);
  s.size = frr(0.17, 0.34);
  s.max = frr(9, 16);
  s.life = s.max;
  s.tone = frr(0, 1);
}

function spawnFly(f: Fly) {
  f.ax = frr(-LAWN.halfW - 2, LAWN.halfW + 2);
  f.ay = frr(0.45, 2.4);
  f.az = frr(-LAWN.halfD - 2, LAWN.halfD + 2);
  f.rx = frr(0.7, 2.2);
  f.ry = frr(0.25, 0.7);
  f.rz = frr(0.7, 2.2);
  f.s1 = frr(0.25, 0.7);
  f.s2 = frr(0.35, 0.9);
  f.s3 = frr(0.25, 0.6);
  f.p1 = frnd() * TAU; f.p2 = frnd() * TAU; f.p3 = frnd() * TAU;
  f.blink = frr(0.9, 2.2);
  f.size = frr(0.24, 0.46);
  f.tone = frr(0, 1);
}

// ---------- wind particles (Egypt, Harbor, West) ----------

interface WindDot {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  phase: number; wobF: number; wob: number;
  size: number; life: number; max: number; tone: number;
}

interface WindCfg {
  count: number; additive: boolean;
  maxX: number; minX: number; minZ: number; maxZ: number; minY: number; maxY: number;
  vxMin: number; vxMax: number;
  vy: number; wob: number;
  sizeMin: number; sizeMax: number;
  alpha: number;
  r: number; g: number; b: number;
  fadeIn: number; fadeOut: number;
  initial: boolean;
}

interface WindField {
  sys: MoteSys;
  dots: WindDot[];
  cfg: WindCfg;
}

const windFields: WindField[] = [];

function makeWind(cfg: WindCfg): WindField {
  const sys = makeAmbientMotes(cfg.count, cfg.additive, SOFT_FRAG);
  const dots: WindDot[] = [];
  for (let i = 0; i < cfg.count; i++) {
    const d: WindDot = {
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      phase: 0, wobF: 1, wob: 0, size: 0.1, life: 0, max: 1, tone: 0,
    };
    spawnWindDot(d, cfg, true);
    dots.push(d);
  }
  const f = { sys, dots, cfg };
  windFields.push(f);
  return f;
}

function spawnWindDot(d: WindDot, cfg: WindCfg, initial: boolean) {
  d.x = initial ? frr(cfg.minX, cfg.maxX) : frr(cfg.maxX - 4, cfg.maxX + 3);
  d.y = frr(cfg.minY, cfg.maxY);
  d.z = frr(cfg.minZ, cfg.maxZ);
  d.vx = frr(cfg.vxMin, cfg.vxMax);
  d.vy = frr(-0.18, 0.18);
  d.vz = frr(-0.35, 0.35);
  d.phase = frnd() * TAU;
  d.wobF = frr(1.2, 3.4);
  d.wob = frr(0.35, 1.0);
  d.size = frr(cfg.sizeMin, cfg.sizeMax);
  d.max = frr(cfg.fadeIn + cfg.fadeOut + 1.4, cfg.fadeIn + cfg.fadeOut + 3.6);
  d.life = initial ? frr(0.2, d.max) : d.max;
  d.tone = frr(0, 1);
}

function updateWind(f: WindField, dt: number, time: number) {
  const { sys, dots, cfg } = f;
  sys.pts.visible = true;
  scaleMotes(sys);
  let drawn = 0;
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    d.life -= dt;
    if (d.life <= 0 || d.x < cfg.minX - 2) {
      spawnWindDot(d, cfg, false);
      if (d.x < cfg.minX - 6) d.x = cfg.maxX;
    }
    const gust = Math.sin(time * d.wobF + d.phase);
    d.x += (d.vx + gust * d.wob * 1.4) * dt;
    d.y += (d.vy + Math.cos(time * d.wobF * 0.9 + d.phase * 1.3) * d.wob * 0.55 + cfg.vy) * dt;
    d.z += (d.vz + Math.sin(time * d.wobF * 0.7 + d.phase * 1.7) * d.wob * 0.7) * dt;
    if (d.y < cfg.minY) { d.y = cfg.minY; d.vy = Math.abs(d.vy) * 0.5 + 0.04; }
    if (d.y > cfg.maxY) { d.y = cfg.maxY; d.vy = -Math.abs(d.vy) * 0.5; }
    const age = d.max - d.life;
    const a = smooth(0, cfg.fadeIn, age) * smooth(0, cfg.fadeOut, d.life) * cfg.alpha * (0.72 + 0.28 * d.tone);
    const k = i * 3;
    sys.pos[k] = d.x; sys.pos[k + 1] = d.y; sys.pos[k + 2] = d.z;
    const shade = 0.82 + 0.3 * d.tone;
    sys.col[k] = cfg.r * shade;
    sys.col[k + 1] = cfg.g * shade;
    sys.col[k + 2] = cfg.b * shade;
    sys.alpha[i] = a;
    sys.size[i] = d.size * (0.8 + 0.4 * d.tone);
    drawn++;
  }
  refreshMotes(sys, drawn);
}

// Level-specific wind fields are created in initAtmosphere.
let egyptSand: WindField | null = null;
let egyptDust: WindField | null = null;
let harborSpray: WindField | null = null;
let harborMist: WindField | null = null;
let westDust: WindField | null = null;
let westHaze: WindField | null = null;

// ---------- West tumbleweeds ----------

interface Weed {
  g: THREE.Group;
  x: number; z: number;
  speed: number;
  scale: number;
  phase: number;
  rotX: number;
  rotZ: number;
  y: number;
}
const WEED_COUNT = 3;
const weeds: Weed[] = [];
let weedGeo: THREE.CylinderGeometry | null = null;
let weedMat: THREE.MeshStandardMaterial | null = null;

function makeTumbleweed(index: number, initial: boolean): Weed {
  const g = new THREE.Group();
  if (!weedGeo) weedGeo = new THREE.CylinderGeometry(0.016, 0.013, 1, 4);
  if (!weedMat) weedMat = new THREE.MeshStandardMaterial({ color: 0x9a7a45, roughness: 1, metalness: 0 });
  for (let i = 0; i < 15; i++) {
    const m = new THREE.Mesh(weedGeo, weedMat);
    const dir = new THREE.Vector3(frnd() * 2 - 1, frnd() * 2 - 1, frnd() * 2 - 1);
    if (dir.lengthSq() < 1e-4) dir.set(0, 1, 0);
    dir.normalize();
    const len = frr(0.55, 1.0);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    m.position.copy(dir).multiplyScalar(frr(0.02, 0.16));
    m.castShadow = false;
    m.receiveShadow = false;
    g.add(m);
  }
  g.visible = false;
  R.scene!.add(g);
  const scale = frr(0.95, 1.35);
  const w: Weed = {
    g,
    x: initial ? frr(-18, 26) : 27,
    z: frr(-8.5, 8.5),
    speed: frr(2.3, 3.5),
    scale,
    phase: frnd() * TAU,
    rotX: frnd() * TAU,
    rotZ: frnd() * TAU,
    y: 0.42 * scale,
  };
  if (initial && index === 0) w.x = -6;
  return w;
}

function updateWeeds(dt: number, time: number) {
  let shown = 0;
  for (const w of weeds) {
    w.x -= w.speed * dt;
    w.z += Math.sin(time * 0.6 + w.phase) * 0.35 * dt;
    const rad = 0.42 * w.scale;
    const hop = Math.abs(Math.sin(time * 1.7 + w.phase)) * 0.14;
    w.y = rad + hop;
    w.rotZ += (w.speed / rad) * dt;
    w.rotX += 0.55 * dt;
    if (w.x < -27) {
      w.x = frr(25, 28);
      w.z = frr(-8.5, 8.5);
      w.speed = frr(2.3, 3.5);
      w.scale = frr(0.95, 1.35);
    }
    w.g.visible = true;
    w.g.position.set(w.x, w.y, w.z);
    w.g.rotation.set(w.rotX, 0, w.rotZ);
    w.g.scale.setScalar(w.scale);
    shown++;
  }
  ATMOS.tumbleweeds = shown;
}

function hideWeeds() {
  for (const w of weeds) w.g.visible = false;
  ATMOS.tumbleweeds = 0;
}

function hideWind() {
  for (const f of windFields) f.sys.pts.visible = false;
  hideWeeds();
  ATMOS.wind = 0;
}

// ---------- light progression ----------

const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _v1 = new THREE.Vector3();
const _lerpC = (out: THREE.Color, a: THREE.Color, b: THREE.Color, t: number) => out.copy(a).lerp(b, t);
const _lerpV = (out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, t: number) => out.copy(a).lerp(b, t);

function applyProfile(a: LightProfile, b: LightProfile, t: number) {
  const L = WORLD.lights;
  if (!L || !L.hemi) return;
  L.hemi.color.copy(_lerpC(_c1, a.hemi, b.hemi, t));
  L.hemi.groundColor.copy(_lerpC(_c1, a.ground, b.ground, t));
  L.hemi.intensity = a.hemiI + (b.hemiI - a.hemiI) * t;
  L.sun.color.copy(_lerpC(_c1, a.sun, b.sun, t));
  L.sun.intensity = a.sunI + (b.sunI - a.sunI) * t;
  L.sun.position.copy(_lerpV(_v1, a.sunPos, b.sunPos, t));
  L.fill.color.copy(_lerpC(_c1, a.fill, b.fill, t));
  L.fill.intensity = a.fillI + (b.fillI - a.fillI) * t;
  L.fill.position.copy(_lerpV(_v1, a.fillPos, b.fillPos, t));
  L.warm.color.copy(_lerpC(_c1, a.warm, b.warm, t));
  L.warm.intensity = a.warmI + (b.warmI - a.warmI) * t;
  if (R.renderer) R.renderer.setClearColor(_lerpC(_c2, a.clear, b.clear, t), 1);
  const comp = R.mats.comp;
  if (comp && comp.uniforms.uGrade) comp.uniforms.uGrade.value.z = a.vignette + (b.vignette - a.vignette) * t;
  if (MAT.world && MAT.world.color) MAT.world.color.copy(_lerpC(_c1, a.worldTint, b.worldTint, t));
  if (MAT.inst && MAT.inst.emissive) MAT.inst.emissive.copy(_lerpC(_c1, a.instEmissive, b.instEmissive, t));
  if (typeof MC_ASSET !== 'undefined' && MC_ASSET) {
    if (MC_ASSET.headMat.emissive) MC_ASSET.headMat.emissive.copy(_lerpC(_c1, a.headEmissive, b.headEmissive, t));
    if (MC_ASSET.blockMat.emissive) MC_ASSET.blockMat.emissive.copy(_lerpC(_c1, a.blockEmissive, b.blockEmissive, t));
  }
  ATMOS.lampMul = a.lampMul + (b.lampMul - a.lampMul) * t;
  ATMOS.doorMul = a.doorMul + (b.doorMul - a.doorMul) * t;
}

function waveProgress(): number {
  if (G.state === 'won') return 1;
  if (!G.wave) return 0;
  const inWave = G.waveTotal ? clamp(G.waveKilled / G.waveTotal, 0, 1) : 0;
  return clamp((G.wave - 1 + inWave) / maxWaveFor(G.level), 0, 1);
}

function updateSeeds(dt: number, p: number, time: number) {
  const S = seedSys!;
  S.pts.visible = true;
  scaleMotes(S);
  const maxX = LAWN.halfW + 8;
  const minZ = -LAWN.halfD - 4, maxZ = LAWN.halfD + 4;
  for (let i = 0; i < SEED_COUNT; i++) {
    const s = seeds[i];
    s.life -= dt;
    if (s.life <= 0 || s.x > maxX || s.z < minZ - 2 || s.z > maxZ + 2 || s.y > 7) spawnSeed(s, false);
    s.x += (s.vx + 0.35 * Math.sin(time * s.flutter + s.phase)) * dt;
    s.y += (s.vy + 0.22 * Math.sin(time * s.flutter * 1.3 + s.phase * 1.7)) * dt;
    s.z += (s.vz + 0.3 * Math.cos(time * s.flutter * 0.8 + s.phase)) * dt;
    if (s.y < 0.06) { s.y = 0.06; s.vy = Math.abs(s.vy) * 0.5 + 0.05; }
    const age = s.max - s.life;
    const a = smooth(0, 1.6, age) * smooth(0, 2.2, s.life) * 0.85;
    const k = i * 3;
    S.pos[k] = s.x; S.pos[k + 1] = s.y; S.pos[k + 2] = s.z;
    // White fluff warms toward gold as the afternoon settles.
    const warm = (0.15 + 0.55 * s.tone) * p;
    S.col[k] = 0.97 + 0.03 * warm;
    S.col[k + 1] = 0.96 - 0.12 * warm;
    S.col[k + 2] = 0.9 - 0.28 * warm;
    S.alpha[i] = a;
    S.size[i] = s.size * (0.85 + 0.15 * s.tone);
  }
  refreshMotes(S, SEED_COUNT);
}

function updateFlies(dt: number, p: number, time: number) {
  const S = flySys!;
  const fade = (1 - smooth(0.62, 0.98, p)) * smooth(0, 1.2, time);
  S.pts.visible = fade > 0.01;
  if (!S.pts.visible) return;
  scaleMotes(S);
  for (let i = 0; i < FLY_COUNT; i++) {
    const f = flies[i];
    const x = f.ax + Math.sin(time * f.s1 + f.p1) * f.rx + Math.sin(time * f.s3 * 1.7 + f.p2) * 0.25;
    const y = f.ay + Math.sin(time * f.s2 + f.p2) * f.ry;
    const z = f.az + Math.cos(time * f.s2 * 0.8 + f.p3) * f.rz;
    const pulse = Math.pow(Math.max(0, Math.sin(time * f.blink + f.p1)), 2.4);
    const a = (0.08 + 0.92 * pulse) * fade;
    const k = i * 3;
    S.pos[k] = x; S.pos[k + 1] = y; S.pos[k + 2] = z;
    S.col[k] = 1.9 + 0.5 * f.tone;
    S.col[k + 1] = 1.75 + 0.35 * f.tone;
    S.col[k + 2] = 0.55 + 0.35 * f.tone;
    S.alpha[i] = a;
    S.size[i] = f.size * (0.85 + 0.3 * pulse);
  }
  refreshMotes(S, FLY_COUNT);
}

export function initAtmosphere() {
  seedSys = makeAmbientMotes(SEED_COUNT, false, SEED_FRAG);
  flySys = makeAmbientMotes(FLY_COUNT, true, GLOW_FRAG);
  for (let i = 0; i < SEED_COUNT; i++) {
    const s = {} as Seed;
    spawnSeed(s, true);
    seeds.push(s);
  }
  for (let i = 0; i < FLY_COUNT; i++) {
    const f = {} as Fly;
    spawnFly(f);
    flies.push(f);
  }
  // Egypt: warm sand grains streaming on a fast dry wind plus slow dust wisps.
  egyptSand = makeWind({
    count: 34, additive: false, maxX: 29, minX: -29, minZ: -14, maxZ: 14, minY: 0.25, maxY: 4.6,
    vxMin: -8.5, vxMax: -4.5, vy: -0.05, wob: 0.45, sizeMin: 0.07, sizeMax: 0.17, alpha: 0.62,
    r: 0.95, g: 0.78, b: 0.5, fadeIn: 0.5, fadeOut: 0.7, initial: true,
  });
  egyptDust = makeWind({
    count: 8, additive: false, maxX: 30, minX: -30, minZ: -14, maxZ: 14, minY: 0.35, maxY: 2.2,
    vxMin: -3.6, vxMax: -1.8, vy: 0.02, wob: 0.35, sizeMin: 0.55, sizeMax: 1.15, alpha: 0.1,
    r: 0.86, g: 0.69, b: 0.45, fadeIn: 2.2, fadeOut: 2.6, initial: true,
  });
  // Harbor: salty spray flecks and pale mist sheets carried off the water.
  harborSpray = makeWind({
    count: 28, additive: false, maxX: 28, minX: -28, minZ: -14, maxZ: 14, minY: 0.4, maxY: 3.6,
    vxMin: -6.2, vxMax: -3.0, vy: -0.12, wob: 0.55, sizeMin: 0.1, sizeMax: 0.23, alpha: 0.6,
    r: 0.76, g: 0.91, b: 1.0, fadeIn: 0.4, fadeOut: 0.9, initial: true,
  });
  harborMist = makeWind({
    count: 6, additive: false, maxX: 29, minX: -29, minZ: -14, maxZ: 14, minY: 0.3, maxY: 1.9,
    vxMin: -3.2, vxMax: -1.6, vy: 0.02, wob: 0.3, sizeMin: 0.7, sizeMax: 1.4, alpha: 0.1,
    r: 0.78, g: 0.89, b: 0.96, fadeIn: 2.4, fadeOut: 2.8, initial: true,
  });
  // West: gritty dry dust and a faint low haze; tumbleweeds roll across below.
  westDust = makeWind({
    count: 20, additive: false, maxX: 29, minX: -29, minZ: -13, maxZ: 13, minY: 0.12, maxY: 2.4,
    vxMin: -9.5, vxMax: -5.0, vy: -0.08, wob: 0.5, sizeMin: 0.07, sizeMax: 0.16, alpha: 0.5,
    r: 0.8, g: 0.68, b: 0.5, fadeIn: 0.45, fadeOut: 0.7, initial: true,
  });
  westHaze = makeWind({
    count: 5, additive: false, maxX: 30, minX: -30, minZ: -13, maxZ: 13, minY: 0.25, maxY: 1.7,
    vxMin: -4.0, vxMax: -2.2, vy: 0.02, wob: 0.3, sizeMin: 0.5, sizeMax: 1.05, alpha: 0.065,
    r: 0.74, g: 0.62, b: 0.47, fadeIn: 2.2, fadeOut: 2.6, initial: true,
  });
  for (let i = 0; i < WEED_COUNT; i++) weeds.push(makeTumbleweed(i, true));

  poolAmbience.init();
  rainAmbience.init();
  leavesAmbience.init();
}

export function updateAtmosphere(dt: number) {
  if (!seedSys || !flySys) return;
  const phase = G.phase;
  // During terrain transitions the diorama is dismantled; hide ambience and
  // leave the world's base look alone until the next world is seated.
  if (phase === 'crumble' || phase === 'rise') {
    seedSys.pts.visible = false;
    flySys.pts.visible = false;
    poolAmbience.hide();
    rainAmbience.hide();
    leavesAmbience.hide();
    hideWind();
    ATMOS.seeds = 0;
    ATMOS.fireflies = 0;
    ATMOS.lampMul = 1;
    ATMOS.doorMul = 1;
    return;
  }
  const level = G.level | 0;
  const target = waveProgress();
  ATMOS.target = target;
  if (ATMOS.level !== level || target < ATMOS.p) {
    ATMOS.level = level;
    ATMOS.p = target;
    ATMOS.time = 0;
  } else {
    ATMOS.time += dt;
    const k = 1 - Math.exp(-dt * 1.6);
    ATMOS.p += (target - ATMOS.p) * k;
    if (Math.abs(target - ATMOS.p) < 0.0005) ATMOS.p = target;
  }
  // Ease-in: the mood barely shifts in the early waves, then accelerates
  // toward the finale (slow start, fast finish).
  const p = Math.pow(ATMOS.p, 2.5);
  ATMOS.seeds = 0;
  ATMOS.fireflies = 0;
  ATMOS.wind = 0;
  ATMOS.tumbleweeds = 0;
  ATMOS.lampMul = 1;
  ATMOS.doorMul = 1;

  // Hide whichever optional ambience is not showing on this level; the active
  // one keeps its accumulated state (ripples etc.) between frames.
  if (level !== 0) seedSys.pts.visible = false;
  if (level !== 1) flySys.pts.visible = false;
  if (level !== 3) poolAmbience.hide();
  if (level !== 6) rainAmbience.hide();
  if (level !== 7) leavesAmbience.hide();
  if (level !== 2 && level !== 4 && level !== 5) hideWind();

  if (level === 0) {
    applyProfile(DAY_START, DAY_SUNSET, p);
    updateSeeds(dt, p, ATMOS.time);
    ATMOS.seeds = SEED_COUNT;
  } else if (level === 1) {
    applyProfile(NIGHT_START, NIGHT_DAWN, p);
    updateFlies(dt, p, ATMOS.time);
    if (flySys.pts.visible) ATMOS.fireflies = FLY_COUNT;
  } else if (level === 2) {
    updateWind(egyptSand!, dt, ATMOS.time);
    updateWind(egyptDust!, dt, ATMOS.time);
    ATMOS.wind = egyptSand!.dots.length + egyptDust!.dots.length;
  } else if (level === 3) {
    poolAmbience.update(dt, ATMOS.time);
  } else if (level === 4) {
    updateWind(harborSpray!, dt, ATMOS.time);
    updateWind(harborMist!, dt, ATMOS.time);
    ATMOS.wind = harborSpray!.dots.length + harborMist!.dots.length;
  } else if (level === 5) {
    updateWind(westDust!, dt, ATMOS.time);
    updateWind(westHaze!, dt, ATMOS.time);
    updateWeeds(dt, ATMOS.time);
    ATMOS.wind = westDust!.dots.length + westHaze!.dots.length;
  } else if (level === 6) {
    rainAmbience.update(dt, ATMOS.time);
  } else if (level === 7) {
    leavesAmbience.update(dt, ATMOS.time);
  }
}
