import * as THREE from 'three';
import { R } from './state';

// Shared toolkit for per-world ambience modules (day/night/wind + the
// standalone pool, rain and roof-leaf effects).  Each effect implements the
// Ambience contract: init() once after the scene exists, update(dt, time)
// while its level is active, hide() when another level is showing.

export interface Ambience {
  init(): void;
  update(dt: number, time: number): void;
  hide(): void;
}

export interface MoteSys {
  pts: THREE.Points;
  geo: THREE.BufferGeometry;
  mat: THREE.ShaderMaterial;
  pos: Float32Array;
  col: Float32Array;
  alpha: Float32Array;
  size: Float32Array;
  cap: number;
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const MOTE_VERT = `attribute vec3 aColor; attribute float aAlpha; attribute float aSize;
uniform float uScale; varying vec3 vC; varying float vA;
void main(){ vC = aColor; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(1.0, aSize * uScale); gl_Position = projectionMatrix * mv; }`;

// Soft dandelion seed: bright core, fuzzy halo and faint radial filaments.
export const SEED_FRAG = `varying vec3 vC; varying float vA;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  if (d > 0.5) discard;
  float core = smoothstep(0.16, 0.0, d);
  float halo = smoothstep(0.5, 0.08, d) * 0.5;
  float ang = atan(p.y, p.x);
  float rays = pow(0.5 + 0.5 * cos(ang * 10.0), 3.0) * smoothstep(0.12, 0.3, d) * smoothstep(0.5, 0.25, d);
  float a = (core * 0.9 + halo + rays * 0.55) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vC + core * 0.25, a);
}`;

// Warm firefly glow.
export const GLOW_FRAG = `varying vec3 vC; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a = a * a * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vC, a);
}`;

// Plain soft round speck for dust, spray and other small particles.
export const SOFT_FRAG = `varying vec3 vC; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vC, a);
}`;

export function makeAmbientMotes(cap: number, additive: boolean, frag: string): MoteSys {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(cap * 3), col = new Float32Array(cap * 3);
  const alpha = new Float32Array(cap), size = new Float32Array(cap);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 36 } },
    vertexShader: MOTE_VERT,
    fragmentShader: frag,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    toneMapped: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 4;
  pts.visible = false;
  R.scene!.add(pts);
  return { pts, geo, mat, pos, col, alpha, size, cap };
}

export function scaleMotes(sys: MoteSys) {
  sys.mat.uniforms.uScale.value = (R.dh / Math.max(1, R.viewH)) * 0.55;
}

export function refreshMotes(sys: MoteSys, count = sys.cap) {
  sys.geo.setDrawRange(0, count);
  for (const name of ['position', 'aColor', 'aAlpha', 'aSize']) {
    (sys.geo.attributes as Record<string, THREE.BufferAttribute>)[name].needsUpdate = true;
  }
}
