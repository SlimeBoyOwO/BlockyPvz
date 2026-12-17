import * as THREE from 'three';
import { clamp, pfbm, pnoise2, h2, dist2, TAU, sat, swapRemove } from '../core/math';
import { frnd, frr } from '../core/rng';
import { R, SH, MAT } from './state';
import { COL } from './palette';

export const L_GRASS = 0, L_EARTH = 1, L_WOOD = 2, L_PLASTER = 3, L_STONE = 4, L_LEAF = 5;
export const TEX_LAYERS = 6, TEX_N = 64;
const ZERO3 = [0, 0, 0], WHITE = [1, 1, 1];

function makeDetailTextures() {
  const N = TEX_N, data = new Uint8Array(N * N * 4 * TEX_LAYERS);
  const put = (l: number, x: number, y: number, r: number, g: number, b: number, h: number) => {
    const i = ((l * N + y) * N + x) * 4;
    data[i] = clamp(r * 127.5, 0, 255);
    data[i + 1] = clamp(g * 127.5, 0, 255);
    data[i + 2] = clamp(b * 127.5, 0, 255);
    data[i + 3] = clamp(h * 255, 0, 255);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    {
      const n = pfbm(x / 9, y / 9, 8, 1, 3), fine = pfbm(x / 2.6, y / 2.6, 32, 3, 2), sp = h2(x, y, 5);
      let m = 0.74 + 0.4 * n + (fine - 0.5) * 0.26, h = 0.35 + 0.4 * n;
      if (sp > 0.975) { m += 0.18; h += 0.3; } else if (sp < 0.02) { m -= 0.16; h -= 0.14; }
      put(L_GRASS, x, y, m * 1.02, m, m * 0.96, h);
    }
    {
      const n = pfbm(x / 7, y / 7, 10, 11, 3), sp = h2(x, y, 13);
      let m = 0.7 + 0.35 * n, h = 0.3 + 0.5 * n;
      if (sp > 0.972) { m += 0.15; h += 0.15; } else if (sp < 0.028) { m -= 0.13; h -= 0.1; }
      put(L_EARTH, x, y, m, m * 0.96, m * 0.9, h);
    }
    {
      const row = Math.floor(y / 12), lx = x % 12, grain = pfbm(x * 0.34, y / 6, 24, 21, 3), g2 = pfbm(x / 4, y / 4, 16, 23, 2);
      let m = 0.78 + 0.2 * h2(row, 0, 24) + (grain - 0.5) * 0.26 + (g2 - 0.5) * 0.1, h = 0.4 + grain * 0.3;
      if (y % 12 === 0 || lx === 0) { m = 0.46; h = 0.1; } else if (y % 12 === 1 || lx === 1) m += 0.07;
      const knot = dist2(lx, y % 48, 6, 25);
      if (knot < 6) m -= 0.2 * (1 - knot / 6);
      put(L_WOOD, x, y, m * 1.03, m, m * 0.94, h);
    }
    {
      const n = pfbm(x / 8, y / 8, 10, 31, 3), cr = pfbm(x / 13 + 4, y / 13, 5, 33, 2), sp = h2(x, y, 35);
      let m = 0.84 + 0.2 * n, h = 0.45 + 0.2 * n;
      if (Math.abs(cr - 0.5) < 0.018) { m -= 0.22; h -= 0.3; }
      if (sp > 0.985) m += 0.08;
      put(L_PLASTER, x, y, m, m * 0.99, m * 0.96, h);
    }
    {
      const row = Math.floor(y / 16), ox = row & 1 ? 8 : 0, bx = Math.floor((x + ox) / 16), lx = (x + ox) % 16, ly = y % 16;
      const id = h2(bx % 4, row, 41), n = pnoise2(x / 2, y / 2, 32, 32, 43) - 0.5;
      let m = 0.8 + 0.26 * id + n * 0.12, h = 0.66 + 0.18 * id + n * 0.1;
      if (lx === 0 || ly === 0) { m = 0.46 + n * 0.08; h = 0.1; } else if (lx === 1 || ly === 1) m += 0.06; else if (lx === 15 || ly === 15) m -= 0.06;
      put(L_STONE, x, y, m * 0.99, m, m * 1.02, h);
    }
    {
      const n = pfbm(x / 5, y / 5, 14, 51, 3);
      const vein = Math.abs(Math.sin(((x * 1.7 + y * 0.45) * Math.PI) / 16)), sp = h2(x, y, 53);
      let m = 0.8 + 0.26 * n + (vein > 0.93 ? 0.14 : 0), h = 0.35 + 0.25 * n + (vein > 0.93 ? 0.2 : 0);
      if (sp < 0.03) m -= 0.12;
      put(L_LEAF, x, y, m * 0.98, m, m * 0.9, h);
    }
  }
  const mk = (linear: boolean) => {
    const t = new THREE.DataArrayTexture(data, N, N, TEX_LAYERS);
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { albedo: mk(false), height: mk(true) };
}


function litMaterial(kind: string) {
  const inst = kind === 'inst';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  mat.customProgramCacheKey = () => 'lawnwatch-' + kind;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = SH.uTime;
    sh.uniforms.uTexA = SH.uTexA;
    sh.uniforms.uTexH = SH.uTexH;
    sh.uniforms.uBump = SH.uBump;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aSurf; varying vec4 vSurf; varying vec2 vTuv; uniform float uTime;
${inst ? 'attribute float aFlash; varying float vFlash;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSurf = aSurf; vTuv = uv;
${inst ? 'vFlash = aFlash;' : ''}
if (aSurf.z > 0.0) {
  float ph = uTime * 1.7 + position.x * 2.2 + position.z * 1.6;
  transformed.x += sin(ph) * 0.04 * aSurf.z;
  transformed.z += cos(ph * 0.9) * 0.028 * aSurf.z;
  transformed.y += sin(ph * 1.6) * 0.012 * aSurf.z;
}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uTexA; uniform sampler2DArray uTexH; uniform float uBump;
varying vec4 vSurf; varying vec2 vTuv;
${inst ? 'varying float vFlash;' : ''}
vec3 lwBump(vec3 P, vec3 N, float dx, float dy, float sc) {
  vec3 dPdx = dFdx(P), dPdy = dFdy(P);
  vec3 R1 = cross(dPdy, N), R2 = cross(N, dPdx);
  float det = dot(dPdx, R1);
  vec3 grad = sign(det) * (dx * R1 + dy * R2);
  return normalize(abs(det) * N - sc * grad);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float lwL = floor(vSurf.x + 0.5);
vec4 lwT = texture(uTexA, vec3(vTuv, lwL));
diffuseColor.rgb *= lwT.rgb * 2.0;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(vSurf.y * (1.2 - 0.35 * lwT.a), 0.05, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
float lwH0 = texture(uTexH, vec3(vTuv, lwL)).a;
{
  vec2 ddx = dFdx(vTuv), ddy = dFdy(vTuv);
  float hx = texture(uTexH, vec3(vTuv + ddx, lwL)).a - lwH0;
  float hy = texture(uTexH, vec3(vTuv + ddy, lwL)).a - lwH0;
  normal = lwBump(-vViewPosition, normal, hx, hy, uBump);
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vSurf.w * 5.0;
${inst ? 'totalEmissiveRadiance += diffuseColor.rgb * vFlash * 1.2;' : ''}`);
  };
  return mat;
}

const GEO_CACHE: Record<string, { pos: Float32Array; nrm: Float32Array }> = {};
function baseGeo(key: string, make: () => THREE.BufferGeometry) {
  let e = GEO_CACHE[key];
  if (!e) {
    let g = make();
    if (g.index) g = g.toNonIndexed();
    e = GEO_CACHE[key] = { pos: g.attributes.position.array as Float32Array, nrm: g.attributes.normal.array as Float32Array };
  }
  return e;
}
const gBox = () => baseGeo('box', () => new THREE.BoxGeometry(1, 1, 1));
const gCyl = (n = 8, rt = 1) => baseGeo('cyl' + n + '_' + rt, () => new THREE.CylinderGeometry(rt, 1, 1, n, 1));
const gIco = (d = 1) => baseGeo('ico' + d, () => new THREE.IcosahedronGeometry(1, d));
const gSph = (w = 8, h = 6) => baseGeo('sph' + w + '_' + h, () => new THREE.SphereGeometry(1, w, h));

const _sv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const _sn = new THREE.Vector3(), _snv = new THREE.Vector3();
const _sq = new THREE.Quaternion(), _se = new THREE.Euler();
const _sa = new THREE.Vector3(), _sb = new THREE.Vector3();

export interface SoupOpts {
  l?: number; rough?: number; s?: number | number[]; p?: number[]; c?: number[];
  q?: THREE.Quaternion; r?: number[]; ro?: string; jit?: number; uvs?: number;
  sway?: number; emis?: number; dbl?: boolean; smooth?: boolean; n?: number; rt?: number;
  d?: number; w?: number; h?: number; sc?: number[]; glow?: boolean; grav?: number; drag?: number;
}

export class Soup {
  P: number[] = [];
  N: number[] = [];
  K: number[] = [];
  U: number[] = [];
  S: number[] = [];

  get verts() { return this.P.length / 3; }

  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number, u: number, w: number, layer: number, rough: number, sway = 0, emis = 0) {
    this.P.push(x, y, z);
    this.N.push(nx, ny, nz);
    this.K.push(r, g, b);
    this.U.push(u, w);
    this.S.push(layer, rough, sway, emis);
  }

  tri(a: number[], b: number[], c: number[], col: number[], layer?: number, rough?: number, o: SoupOpts = {}) {
    _sa.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    _sb.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    _sn.crossVectors(_sa, _sb);
    const len = _sn.length();
    if (len < 1e-10) return;
    _sn.multiplyScalar(1 / len);
    const ax = Math.abs(_sn.x), ay = Math.abs(_sn.y), az = Math.abs(_sn.z);
    const mode = ay >= ax && ay >= az ? 0 : ax >= az ? 1 : 2;
    const uvs = o.uvs === undefined ? 0.45 : o.uvs;
    const sway = o.sway || 0, emis = o.emis || 0;
    const lay = layer === undefined ? L_PLASTER : layer;
    const rgh = rough === undefined ? 0.9 : rough;
    const start = this.P.length;
    for (const p of [a, b, c]) {
      const u = mode === 0 ? p[0] : mode === 1 ? p[2] : p[0];
      const w = mode === 0 ? p[2] : p[1];
      const cc = p.length > 3 ? (p[3] as unknown as number[]) : col;
      this.v(p[0], p[1], p[2], _sn.x, _sn.y, _sn.z, cc[0], cc[1], cc[2], u * uvs, w * uvs, lay, rgh, sway, emis);
    }
    if (o.dbl) this._double(start);
  }

  quad(a: number[], b: number[], c: number[], d: number[], col: number[], layer?: number, rough?: number, o?: SoupOpts) {
    this.tri(a, b, c, col, layer, rough, o);
    this.tri(a, c, d, col, layer, rough, o);
  }

  add(src: { pos: Float32Array; nrm: Float32Array }, o: SoupOpts = {}) {
    const sp = src.pos, sn = src.nrm, n = sp.length;
    let sx = 1, sy = 1, sz = 1;
    const s = o.s;
    if (s !== undefined) {
      if (typeof s === 'number') sx = sy = sz = s;
      else { sx = s[0]; sy = s[1]; sz = s[2]; }
    }
    const q = _sq;
    if (o.q) q.copy(o.q);
    else if (o.r) q.setFromEuler(_se.set(o.r[0], o.r[1], o.r[2], (o.ro as THREE.EulerOrder) || 'XYZ'));
    else q.identity();
    const p = o.p || ZERO3, c = o.c || WHITE;
    const k = 1 + (frnd() * 2 - 1) * (o.jit === undefined ? 0.05 : o.jit);
    const cr = c[0] * k, cg = c[1] * k, cb = c[2] * k;
    const lay = o.l === undefined ? L_PLASTER : o.l;
    const rough = o.rough === undefined ? 0.9 : o.rough;
    const sway = o.sway || 0, emis = o.emis || 0, uvs = o.uvs === undefined ? 0.45 : o.uvs;
    const uo = Math.floor(frnd() * 64) / 16, vo = Math.floor(frnd() * 64) / 16;
    const smooth = !!o.smooth, start = this.P.length;
    for (let i = 0; i < n; i += 9) {
      for (let j = 0; j < 3; j++) _sv[j].set(sp[i + j * 3] * sx, sp[i + j * 3 + 1] * sy, sp[i + j * 3 + 2] * sz).applyQuaternion(q);
      _sa.subVectors(_sv[1], _sv[0]);
      _sb.subVectors(_sv[2], _sv[0]);
      _sn.crossVectors(_sa, _sb);
      const len = _sn.length();
      if (len < 1e-12) continue;
      _sn.multiplyScalar(1 / len);
      const ax = Math.abs(_sn.x), ay = Math.abs(_sn.y), az = Math.abs(_sn.z);
      const mode = ay >= ax && ay >= az ? 0 : ax >= az ? 1 : 2;
      for (let j = 0; j < 3; j++) {
        const v = _sv[j];
        const u = mode === 0 ? v.x : mode === 1 ? v.z : v.x;
        const w = mode === 0 ? v.z : v.y;
        this.U.push(u * uvs + uo, w * uvs + vo);
        this.K.push(cr, cg, cb);
        this.S.push(lay, rough, sway, emis);
        if (smooth) _snv.set(sn[i + j * 3], sn[i + j * 3 + 1], sn[i + j * 3 + 2]).applyQuaternion(q).normalize();
        else _snv.copy(_sn).applyQuaternion(q);
        this.N.push(_snv.x, _snv.y, _snv.z);
        this.P.push(v.x + p[0], v.y + p[1], v.z + p[2]);
      }
    }
    if (o.dbl) this._double(start);
    return this;
  }

  _double(start: number) {
    const P = this.P, N = this.N, K = this.K, U = this.U, S = this.S, end = P.length;
    for (let i = start; i < end; i += 9) {
      for (const j of [0, 2, 1]) {
        const a = i + j * 3, vi = a / 3;
        P.push(P[a], P[a + 1], P[a + 2]);
        N.push(-N[a], -N[a + 1], -N[a + 2]);
        K.push(K[a], K[a + 1], K[a + 2]);
        U.push(U[vi * 2], U[vi * 2 + 1]);
        S.push(S[vi * 4], S[vi * 4 + 1], S[vi * 4 + 2], S[vi * 4 + 3]);
      }
    }
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, c: number[], o: SoupOpts = {}) {
    return this.add(gBox(), Object.assign({}, o, { s: [w, h, d], p: [x, y, z], c }));
  }
  cyl(r: number, h: number, x: number, y: number, z: number, c: number[], o: SoupOpts = {}) {
    return this.add(gCyl(o.n || 8, o.rt === undefined ? 1 : o.rt), Object.assign({}, o, { s: [r, h, r], p: [x, y, z], c }));
  }
  cone(r: number, h: number, x: number, y: number, z: number, c: number[], o: SoupOpts = {}) {
    return this.add(gCyl(o.n || 6, 0), Object.assign({}, o, { s: [r, h, r], p: [x, y, z], c }));
  }
  ico(r: number, x: number, y: number, z: number, c: number[], o: SoupOpts = {}) {
    const s = o.sc ? [r * o.sc[0], r * o.sc[1], r * o.sc[2]] : r;
    return this.add(gIco(o.d === undefined ? 1 : o.d), Object.assign({}, o, { s, p: [x, y, z], c }));
  }
  sph(r: number, x: number, y: number, z: number, c: number[], o: SoupOpts = {}) {
    const s = o.sc ? [r * o.sc[0], r * o.sc[1], r * o.sc[2]] : r;
    if (o.smooth === undefined) o = Object.assign({}, o, { smooth: true });
    return this.add(gSph(o.w || 8, o.h || 6), Object.assign({}, o, { s, p: [x, y, z], c }));
  }
  seg(a: number[], b: number[], r0: number, r1: number, c: number[], o: SoupOpts = {}) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const L = Math.hypot(dx, dy, dz);
    if (L < 1e-6) return this;
    dx /= L; dy /= L; dz /= L;
    let ux = 0, uy = 1, uz = 0;
    if (Math.abs(dy) > 0.92) { ux = 1; uy = 0; uz = 0; }
    let cx = dy * uz - dz * uy, cy = dz * ux - dx * uz, cz = dx * uy - dy * ux;
    const cl = Math.hypot(cx, cy, cz) || 1;
    cx /= cl; cy /= cl; cz /= cl;
    const vx = dy * cz - dz * cy, vy = dz * cx - dx * cz, vz = dx * cy - dy * cx;
    const n = o.n || 8, A: number[][] = [], B: number[][] = [];
    for (let i = 0; i < n; i++) {
      const q = (i / n) * TAU, ca = Math.cos(q), sa = Math.sin(q);
      const ox = cx * ca + vx * sa, oy = cy * ca + vy * sa, oz = cz * ca + vz * sa;
      A.push([a[0] + ox * r0, a[1] + oy * r0, a[2] + oz * r0]);
      B.push([b[0] + ox * r1, b[1] + oy * r1, b[2] + oz * r1]);
    }
    const qo = { uvs: o.uvs, sway: o.sway || 0, emis: o.emis || 0 };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.quad(A[i], B[i], B[j], A[j], c, o.l, o.rough, qo);
    }
    for (let i = 1; i < n - 1; i++) {
      this.tri(a, A[i], A[i + 1], c, o.l, o.rough, qo);
      this.tri(b, B[i + 1], B[i], c, o.l, o.rough, qo);
    }
    return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.K), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.U), 2));
    g.setAttribute('aSurf', new THREE.BufferAttribute(new Float32Array(this.S), 4));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

function radialTexture(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.45, outer);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

export function initMaterials() {
  const d = makeDetailTextures();
  SH.uTexA.value = d.albedo;
  SH.uTexH.value = d.height;
  MAT.world = litMaterial('world');
  MAT.inst = litMaterial('inst');
  MAT.blobTex = radialTexture('rgba(255,255,255,0.78)', 'rgba(255,255,255,0.35)');
  MAT.blob = new THREE.MeshBasicMaterial({
    map: MAT.blobTex, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  MAT.glowTex = radialTexture('rgba(255,240,190,1)', 'rgba(255,170,70,0.55)');
  MAT.glow = new THREE.SpriteMaterial({ map: MAT.glowTex, color: 0xffc060, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  MAT.haloTex = radialTexture('rgba(255,255,255,0.52)', 'rgba(255,255,255,0.13)');
  MAT.halo = new THREE.SpriteMaterial({ map: MAT.haloTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  MAT.sun = new THREE.MeshBasicMaterial({ vertexColors: true });
  MAT.pea = new THREE.MeshStandardMaterial({ color: 0x8fd04c, roughness: 0.38, emissive: 0x1d4410, emissiveIntensity: 0.5 });
  MAT.icePea = new THREE.MeshStandardMaterial({ color: 0x9fe0ff, roughness: 0.26, emissive: 0x1a5a7a, emissiveIntensity: 0.7 });
  MAT.spore = new THREE.MeshStandardMaterial({ color: 0xd0b4ff, roughness: 0.5, emissive: 0x5b2a8a, emissiveIntensity: 0.9 });
}

interface FxSys {
  geo: THREE.BufferGeometry;
  mat: THREE.ShaderMaterial;
  pos: Float32Array;
  col: Float32Array;
  alpha: Float32Array;
  size: Float32Array;
  cap: number;
}

function makeFX(cap: number, blending: THREE.Blending): FxSys {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(cap * 3), colA = new Float32Array(cap * 3), alpha = new Float32Array(cap), size = new Float32Array(cap);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aColor', new THREE.BufferAttribute(colA, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 40 } },
    vertexShader: `attribute vec3 aColor; attribute float aAlpha; attribute float aSize; uniform float uScale; varying vec3 vC; varying float vA;
void main(){ vC = aColor; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.0, aSize * uScale); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA;
void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.06, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }`,
    transparent: true, depthWrite: false, blending,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  R.scene!.add(pts);
  return { geo: g, mat: m, pos, col: colA, alpha, size, cap };
}

export const FX: { dust: FxSys | null; spark: FxSys | null; list: any[] } = { dust: null, spark: null, list: [] };

export function initFX() {
  FX.dust = makeFX(520, THREE.NormalBlending);
  FX.spark = makeFX(420, THREE.AdditiveBlending);
}

export function fxPart(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, g: number, b: number, size: number, life: number, o: { grav?: number; drag?: number; glow?: boolean } = {}) {
  if (FX.list.length > 950) return;
  FX.list.push({
    x, y, z, vx, vy, vz, r, g, b, size, life, max: life,
    grav: o.grav === undefined ? 7 : o.grav,
    drag: o.drag === undefined ? 1.2 : o.drag,
    s: o.glow ? 1 : 0,
  });
}

export function fxBurst(x: number, y: number, z: number, n: number, col: number[], speed: number, size: number, life: number, o: { grav?: number; drag?: number; glow?: boolean } = {}) {
  for (let i = 0; i < n; i++) {
    const a = frnd() * TAU, u = frr(0.2, 1), sp = speed * frr(0.4, 1);
    fxPart(
      x, y, z,
      Math.cos(a) * sp * u, frr(0.4, 1.3) * speed, Math.sin(a) * sp * u,
      col[0], col[1], col[2], frr(size * 0.7, size * 1.3), frr(life * 0.6, life), o,
    );
  }
}

export function updateFX(dt: number) {
  const sys = [FX.dust!, FX.spark!], cnt = [0, 0];
  for (let i = FX.list.length - 1; i >= 0; i--) {
    const p = FX.list[i];
    p.life -= dt;
    if (p.life <= 0) { swapRemove(FX.list, i); continue; }
    p.vy -= p.grav * dt;
    const dr = Math.max(0, 1 - p.drag * dt);
    p.vx *= dr;
    p.vz *= dr;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.y < 0.02) { p.y = 0.02; p.vy = 0; p.vx *= 0.7; p.vz *= 0.7; }
    const S = sys[p.s], k = cnt[p.s];
    if (k >= S.cap) continue;
    S.pos[k * 3] = p.x;
    S.pos[k * 3 + 1] = p.y;
    S.pos[k * 3 + 2] = p.z;
    const lum = p.s === 1 ? 2.1 : 1;
    S.col[k * 3] = p.r * lum;
    S.col[k * 3 + 1] = p.g * lum;
    S.col[k * 3 + 2] = p.b * lum;
    const f = sat(p.life / p.max);
    S.alpha[k] = f * (p.s === 1 ? 0.9 : 0.8);
    S.size[k] = p.size * (0.7 + 0.3 * f);
    cnt[p.s]++;
  }
  for (let si = 0; si < 2; si++) {
    const S = sys[si];
    S.geo.setDrawRange(0, cnt[si]);
    for (const a of ['position', 'aColor', 'aAlpha', 'aSize']) (S.geo.attributes as any)[a].needsUpdate = true;
  }
}
