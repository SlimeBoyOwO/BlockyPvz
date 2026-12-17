import * as THREE from 'three';
import {
  type Ambience,
  type MoteSys,
  makeAmbientMotes,
  refreshMotes,
  scaleMotes,
  SOFT_FRAG,
} from './ambient-kit';
import { frnd, frr } from '../core/rng';
import { R } from './state';
import { cellRow } from '../core/config';
import { isWaterRow } from '../content/levels';

// Night Pool rain: sparse cool cyan-blue streaks falling with a slight -x
// wind, small ground splashes and ripple rings on the pond.  Pure cosmetic;
// no sim state touched.

const DROPS = 32;
const SPLASH_CAP = 12;
const RIPPLE_CAP = 18;
const NIGHT_POOL = 6;

const X_MIN = -20;
const X_MAX = 20;
const Z_MIN = -12;
const Z_MAX = 12;
const GROUND = 0.05;
const WATER_Y = 0.085;
const SPAWN_Y_MIN = 9;
const SPAWN_Y_MAX = 12;
const FALL_MIN = 14;
const FALL_MAX = 20;

// Thin vertical streak with a slight diagonal tilt and faded ends.
const RAIN_FRAG = `varying vec3 vC; varying float vA;
void main(){
  vec2 p = gl_PointCoord;
  float cx = 0.5 + (0.5 - p.y) * 0.12;
  float dx = abs(p.x - cx);
  float line = smoothstep(0.052, 0.0, dx);
  float ends = smoothstep(0.0, 0.16, p.y) * smoothstep(1.0, 0.84, p.y);
  float a = line * ends * vA;
  if (a < 0.008) discard;
  gl_FragColor = vec4(vC, a);
}`;

let rain: MoteSys | null = null;
let splash: MoteSys | null = null;

// Drop velocities (position lives directly in rain.pos).
const vx = new Float32Array(DROPS);
const vy = new Float32Array(DROPS);

// Splash specks: life, max life and vertical velocity (position/alpha in sys).
const splashLife = new Float32Array(SPLASH_CAP);
const splashMax = new Float32Array(SPLASH_CAP);
const splashVy = new Float32Array(SPLASH_CAP);
let splashCursor = 0;

// Pond ripples: pooled flat ring meshes that expand and fade.
interface Ripple {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
  maxScale: number;
  active: boolean;
}
const ripples: Ripple[] = [];
let rippleCursor = 0;
let ringGeo: THREE.RingGeometry | null = null;

function emitSplash(x: number, z: number, n: number, strength: number) {
  const sys = splash;
  if (!sys) return;
  for (let s = 0; s < n; s++) {
    const k = splashCursor;
    splashCursor = (splashCursor + 1) % SPLASH_CAP;
    const p = sys.pos;
    const i3 = k * 3;
    p[i3] = x + frr(-0.14, 0.14);
    p[i3 + 1] = GROUND;
    p[i3 + 2] = z + frr(-0.14, 0.14);
    const life = frr(0.2, 0.34);
    splashLife[k] = life;
    splashMax[k] = life;
    splashVy[k] = frr(0.7, 1.5) * strength;
    sys.alpha[k] = 0.42;
  }
}

function emitRipple(x: number, z: number, big: boolean) {
  if (!ringGeo) return;
  // Prefer a free slot, otherwise recycle the oldest cursor slot.
  let slot: Ripple | null = null;
  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[(rippleCursor + i) % ripples.length];
    if (!r.active) { slot = r; rippleCursor = (rippleCursor + i + 1) % ripples.length; break; }
  }
  if (!slot) {
    slot = ripples[rippleCursor];
    rippleCursor = (rippleCursor + 1) % ripples.length;
  }
  if (!slot) return;
  slot.active = true;
  slot.age = 0;
  slot.life = frr(0.65, 0.98);
  slot.maxScale = big ? frr(0.85, 1.35) : frr(0.55, 1.0);
  slot.mesh.position.set(x, WATER_Y, z);
  slot.mesh.scale.set(0.08, 0.08, 1);
  slot.mesh.visible = true;
  slot.mat.opacity = 0;
}

function spawnDrop(i: number, fromTop: boolean) {
  const sys = rain;
  if (!sys) return;
  const p = sys.pos;
  const i3 = i * 3;
  // Respawns start slightly right of the west edge so wind drift keeps the
  // full board covered.
  p[i3] = fromTop ? frr(-18, X_MAX) : frr(X_MIN, X_MAX);
  p[i3 + 1] = fromTop ? frr(SPAWN_Y_MIN, SPAWN_Y_MAX) : frr(GROUND, SPAWN_Y_MAX);
  p[i3 + 2] = frr(Z_MIN, Z_MAX);
  const speed = frr(FALL_MIN, FALL_MAX);
  vy[i] = speed;
  vx[i] = speed * frr(0.1, 0.16);
}

export const rainAmbience: Ambience = {
  init() {
    if (rain) return;
    rain = makeAmbientMotes(DROPS, true, RAIN_FRAG);
    splash = makeAmbientMotes(SPLASH_CAP, true, SOFT_FRAG);

    const rc = rain.col;
    const ra = rain.alpha;
    const rs = rain.size;
    for (let i = 0; i < DROPS; i++) {
      spawnDrop(i, false);
      const i3 = i * 3;
      const tone = frr(0, 1);
      // Cooler, more cyan-blue than the old pale grey-blue.
      rc[i3] = 0.34 + tone * 0.16;
      rc[i3 + 1] = 0.8 + tone * 0.12;
      rc[i3 + 2] = 1.0;
      ra[i] = frr(0.3, 0.5);
      rs[i] = frr(0.28, 0.52);
    }

    const sc = splash.col;
    const ss = splash.size;
    const sp = splash.pos;
    for (let i = 0; i < SPLASH_CAP; i++) {
      const i3 = i * 3;
      sc[i3] = 0.45;
      sc[i3 + 1] = 0.82;
      sc[i3 + 2] = 1.0;
      ss[i] = frr(0.07, 0.12);
      sp[i3 + 1] = -100;
      splash.alpha[i] = 0;
      splashLife[i] = 0;
    }

    // Pond ripple rings.
    ringGeo = new THREE.RingGeometry(0.86, 1.0, 24);
    for (let i = 0; i < RIPPLE_CAP; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xa6e4ff, transparent: true, opacity: 0, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      R.scene!.add(mesh);
      ripples.push({ mesh, mat, age: 0, life: 1, maxScale: 1, active: false });
    }

    refreshMotes(rain, DROPS);
    refreshMotes(splash, SPLASH_CAP);
  },

  update(dt: number, _time: number) {
    if (!rain || !splash) return;
    if (dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;

    scaleMotes(rain);
    scaleMotes(splash);
    rain.pts.visible = true;
    splash.pts.visible = true;

    // Advance existing splash specks.
    const sp = splash.pos;
    const sa = splash.alpha;
    for (let k = 0; k < SPLASH_CAP; k++) {
      const life = splashLife[k];
      const k3 = k * 3;
      if (life <= 0) {
        if (sa[k] !== 0) sa[k] = 0;
        continue;
      }
      const nl = life - dt;
      if (nl <= 0) {
        splashLife[k] = 0;
        sa[k] = 0;
        sp[k3 + 1] = -100;
        continue;
      }
      splashLife[k] = nl;
      splashVy[k] -= 7.5 * dt;
      sp[k3 + 1] += splashVy[k] * dt;
      sa[k] = (nl / splashMax[k]) * 0.42;
    }

    // Fall drops, respawn at the top on ground/out of bounds.
    const pos = rain.pos;
    for (let i = 0; i < DROPS; i++) {
      const i3 = i * 3;
      const x = pos[i3] - vx[i] * dt;
      const y = pos[i3 + 1] - vy[i] * dt;
      const z = pos[i3 + 2];
      if (y <= GROUND || x < X_MIN || x > X_MAX || z < Z_MIN || z > Z_MAX) {
        if (y <= GROUND && x >= X_MIN && x <= X_MAX && z >= Z_MIN && z <= Z_MAX) {
          const row = cellRow(z);
          if (isWaterRow(NIGHT_POOL, row) && Math.abs(x) <= 18) {
            if (frnd() < 0.68) emitRipple(x, z, frnd() < 0.28);
            emitSplash(x, z, 1, 0.8);
          } else if (frnd() < 0.55) {
            emitSplash(x, z, 1, 1);
          }
        }
        spawnDrop(i, true);
      } else {
        pos[i3] = x;
        pos[i3 + 1] = y;
      }
    }

    // Expand and fade pond ripples.
    for (const r of ripples) {
      if (!r.active) continue;
      r.age += dt;
      const k = r.age / r.life;
      if (k >= 1) {
        r.active = false;
        r.mesh.visible = false;
        r.mat.opacity = 0;
        continue;
      }
      const e = 1 - (1 - k) * (1 - k);
      const s = 0.08 + r.maxScale * e;
      r.mesh.scale.set(s, s, 1);
      const fade = 1 - k;
      r.mat.opacity = Math.min(1, k * 8) * fade * fade * 0.62;
    }

    refreshMotes(rain, DROPS);
    refreshMotes(splash, SPLASH_CAP);
  },

  hide() {
    if (rain) rain.pts.visible = false;
    if (splash) splash.pts.visible = false;
    for (const r of ripples) {
      r.active = false;
      r.mesh.visible = false;
      r.mat.opacity = 0;
    }
  },
};
