import * as THREE from 'three';
import { clamp } from '../core/math';
import { R, SH } from './state';

const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const GLSL_BAYER = `
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a){ return bayer4(0.5 * a) * 0.25 + bayer2(a); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
`;

function fsMat(frag: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    vertexShader: FS_VERT, fragmentShader: frag, uniforms,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
}

export function initRenderer() {
  const canvas = document.getElementById('gl') as HTMLCanvasElement;
  const r = (R.renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance',
  }));
  r.setPixelRatio(1);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.NoToneMapping;
  r.setClearColor(new THREE.Color(0.032, 0.055, 0.046), 1);
  r.info.autoReset = false;
  R.scene = new THREE.Scene();
  R.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, 120);
  R.scene.add(R.cam);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  R.fsScene = new THREE.Scene();
  R.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  R.fsMesh = new THREE.Mesh(g, null as unknown as THREE.Material);
  R.fsMesh.frustumCulled = false;
  R.fsScene.add(R.fsMesh);

  const M = R.mats;
  M.comp = fsMat(`
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor;
uniform vec4 uGrade;
uniform vec3 uLift;
uniform vec2 uDither;
${GLSL_BAYER}
vec3 filmic(vec3 x){ x = max(x, 0.0); return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main(){
  vec3 c = texture2D(tColor, vUv).rgb * uGrade.x;
  vec2 q = (vUv - 0.5) * vec2(1.0, 0.92);
  float vig = smoothstep(0.92, 0.26, length(q) * 1.18);
  c *= mix(1.0 - uGrade.z, 1.0, vig);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uGrade.y);
  c *= mix(vec3(0.94, 1.0, 1.05), vec3(1.05, 1.0, 0.93), smoothstep(0.12, 0.8, l));
  c = filmic(c);
  c += uLift * (1.0 - smoothstep(0.0, 0.28, l)) * mix(0.6, 1.0, vig);
  c = pow(c, vec3(1.0 / 2.2));
  float b = bayer8(gl_FragCoord.xy + uDither);
  c = floor(c * uGrade.w + b) / uGrade.w;
  gl_FragColor = vec4(c, 1.0);
}`, {
    tColor: { value: null },
    uGrade: { value: new THREE.Vector4(1.04, 0.96, 0.5, 32) },
    uLift: { value: new THREE.Vector3(0.009, 0.014, 0.016) },
    uDither: { value: new THREE.Vector2() },
  });

  M.up = fsMat(`
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform float uSeed; uniform float uGrain;
${GLSL_BAYER}
void main(){
  vec3 c = texture2D(tColor, vUv).rgb;
  float g = hash12(gl_FragCoord.xy + uSeed) - 0.5;
  c += g * uGrain * (0.35 + 0.65 * (1.0 - dot(c, vec3(0.333))));
  gl_FragColor = vec4(c, 1.0);
}`, { tColor: { value: null }, uSeed: { value: 0 }, uGrain: { value: 0.028 } });
}

export function resizeRenderer() {
  const r = R.renderer!;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const dw = Math.max(8, Math.floor(window.innerWidth * dpr));
  const dh = Math.max(8, Math.floor(window.innerHeight * dpr));
  R.dw = dw; R.dh = dh; R.dpr = dpr; R.cssW = dw / dpr; R.cssH = dh / dpr;
  r.setSize(dw, dh, false);
  const texel = Math.max(2, Math.sqrt((dw * dh) / 760000), Math.min(dw, dh) / 600);
  let ih = Math.round(dh / texel);
  ih = Math.max(ih, Math.min(dh, 240));
  let iw = Math.max(8, Math.round((dw * ih) / dh));
  if (iw > 1500) { ih = Math.round((ih * 1500) / iw); iw = 1500; }
  R.iw = iw; R.ih = ih;
  for (const k in R.rt) R.rt[k].dispose();
  const mk = (w: number, h: number, type: THREE.TextureDataType, filter: THREE.MagnificationTextureFilter, depth: boolean) =>
    new THREE.WebGLRenderTarget(w, h, {
      type, format: THREE.RGBAFormat, minFilter: filter, magFilter: filter,
      depthBuffer: !!depth, stencilBuffer: false, generateMipmaps: false,
    });
  const HF = THREE.HalfFloatType, NE = THREE.NearestFilter;
  R.rt.scene = mk(iw, ih, HF, NE, true);
  R.rt.final = mk(iw, ih, THREE.UnsignedByteType, NE, false);
  const hud = document.getElementById('hud') as HTMLCanvasElement;
  hud.width = dw;
  hud.height = dh;
}

function fsPass(mat: THREE.Material, target: THREE.WebGLRenderTarget | null) {
  R.fsMesh!.material = mat;
  R.renderer!.setRenderTarget(target);
  R.renderer!.render(R.fsScene!, R.fsCam!);
}

export function renderFrame() {
  const r = R.renderer!, M = R.mats, T = R.rt, cam = R.cam!;
  r.info.reset();
  r.setRenderTarget(T.scene);
  r.render(R.scene!, cam);
  let u = M.comp.uniforms;
  u.tColor.value = T.scene.texture;
  u.uDither.value.set(0, 0);
  fsPass(M.comp, T.final);
  u = M.up.uniforms;
  u.tColor.value = T.final.texture;
  u.uSeed.value = ((SH.uTime.value * 60) % 1000) * 7.13;
  fsPass(M.up, null);
}

export { clamp };
