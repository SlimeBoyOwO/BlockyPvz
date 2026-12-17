import { Ambience, makeAmbientMotes, MoteSys, SEED_FRAG, scaleMotes, refreshMotes, smooth } from './ambient-kit';
import { frr, frnd } from '../core/rng';
import { TAU } from '../core/math';

// Daytime pool ambience: ten fluffy white dandelion seeds drifting on a slow
// breeze across the lawn and pool water.
const SEED_COUNT = 10;
const MIN_X = -26, MAX_X = 26;
const MIN_Z = -14, MAX_Z = 14;
const MIN_Y = 0.4, MAX_Y = 5.4;

interface Seed {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  phase: number; flutter: number;
  size: number; life: number; max: number; tone: number;
}

let sys: MoteSys | null = null;
const seeds: Seed[] = [];

function spawnSeed(s: Seed, initial: boolean) {
  s.x = initial ? frr(MIN_X + 2, MAX_X - 2) : frr(MIN_X, 10);
  s.y = frr(MIN_Y + 0.4, MAX_Y - 0.5);
  s.z = frr(MIN_Z + 1, MAX_Z - 1);
  s.vx = frr(0.35, 0.9);
  s.vy = frr(-0.06, 0.12);
  s.vz = frr(-0.18, 0.18);
  s.phase = frnd() * TAU;
  s.flutter = frr(0.6, 1.4);
  s.size = frr(0.17, 0.34);
  s.max = frr(11, 20);
  s.life = initial ? frr(s.max * 0.35, s.max) : s.max;
  s.tone = frr(0, 1);
}

export const poolAmbience: Ambience = {
  init() {
    if (sys) return;
    sys = makeAmbientMotes(SEED_COUNT, false, SEED_FRAG);
    for (let i = 0; i < SEED_COUNT; i++) {
      const s = {} as Seed;
      spawnSeed(s, true);
      seeds.push(s);
    }
  },

  update(dt: number, time: number) {
    if (!sys) return;
    const S = sys;
    scaleMotes(S);
    S.pts.visible = true;
    for (let i = 0; i < SEED_COUNT; i++) {
      const s = seeds[i];
      s.life -= dt;
      if (
        s.life <= 0 || s.x > MAX_X || s.z < MIN_Z || s.z > MAX_Z ||
        s.y < MIN_Y - 0.3 || s.y > MAX_Y + 0.3
      ) {
        spawnSeed(s, false);
      }
      s.x += (s.vx + 0.3 * Math.sin(time * s.flutter + s.phase)) * dt;
      s.y += (s.vy + 0.2 * Math.sin(time * s.flutter * 1.25 + s.phase * 1.7)) * dt;
      s.z += (s.vz + 0.26 * Math.cos(time * s.flutter * 0.8 + s.phase)) * dt;
      if (s.y < MIN_Y) { s.y = MIN_Y; s.vy = Math.abs(s.vy) * 0.4 + 0.04; }
      if (s.y > MAX_Y) { s.y = MAX_Y; s.vy = -Math.abs(s.vy) * 0.4 - 0.04; }

      const age = s.max - s.life;
      const a = smooth(0, 1.6, age) * smooth(0, 2.2, s.life) * 0.82;
      const k = i * 3;
      S.pos[k] = s.x;
      S.pos[k + 1] = s.y;
      S.pos[k + 2] = s.z;
      // Soft white fluff with a faint cream tint; no warm/sunset shift.
      S.col[k] = 1.0;
      S.col[k + 1] = 0.99 - 0.025 * s.tone;
      S.col[k + 2] = 0.95 - 0.04 * s.tone;
      S.alpha[i] = a;
      S.size[i] = s.size * (0.85 + 0.15 * s.tone);
    }
    refreshMotes(S, SEED_COUNT);
  },

  hide() {
    if (!sys) return;
    sys.pts.visible = false;
  },
};
