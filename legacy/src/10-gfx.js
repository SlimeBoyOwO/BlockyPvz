
const L_GRASS = 0, L_EARTH = 1, L_WOOD = 2, L_PLASTER = 3, L_STONE = 4, L_LEAF = 5;
const TEX_LAYERS = 6, TEX_N = 64;
const ZERO3 = [0, 0, 0], WHITE = [1, 1, 1];

function makeDetailTextures() {
  const N = TEX_N, data = new Uint8Array(N * N * 4 * TEX_LAYERS);
  const put = (l, x, y, r, g, b, h) => {
    const i = ((l * N + y) * N + x) * 4;
    data[i] = clamp(r * 127.5, 0, 255); data[i + 1] = clamp(g * 127.5, 0, 255); data[i + 2] = clamp(b * 127.5, 0, 255); data[i + 3] = clamp(h * 255, 0, 255);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    {
      const n = pfbm(x / 9, y / 9, 8, 1, 3), fine = pfbm(x / 2.6, y / 2.6, 32, 3, 2), sp = h2(x, y, 5);
      let m = .74 + .4 * n + (fine - .5) * .26, h = .35 + .4 * n;
      if (sp > .975) { m += .18; h += .3; } else if (sp < .02) { m -= .16; h -= .14; }
      put(L_GRASS, x, y, m * 1.02, m, m * .96, h);
    }
    {
      const n = pfbm(x / 7, y / 7, 10, 11, 3), sp = h2(x, y, 13);
      let m = .7 + .35 * n, h = .3 + .5 * n;
      if (sp > .972) { m += .15; h += .15; } else if (sp < .028) { m -= .13; h -= .1; }
      put(L_EARTH, x, y, m, m * .96, m * .9, h);
    }
    {
      const row = Math.floor(y / 12), lx = x % 12, grain = pfbm(x * .34, y / 6, 24, 21, 3), g2 = pfbm(x / 4, y / 4, 16, 23, 2);
      let m = .78 + .2 * h2(row, 0, 24) + (grain - .5) * .26 + (g2 - .5) * .1, h = .4 + grain * .3;
      if (y % 12 === 0 || lx === 0) { m = .46; h = .1; }
      else if (y % 12 === 1 || lx === 1) m += .07;
      const knot = dist2(lx, y % 48, 6, 25); if (knot < 6) m -= .2 * (1 - knot / 6);
      put(L_WOOD, x, y, m * 1.03, m, m * .94, h);
    }
    {
      const n = pfbm(x / 8, y / 8, 10, 31, 3), cr = pfbm(x / 13 + 4, y / 13, 5, 33, 2), sp = h2(x, y, 35);
      let m = .84 + .2 * n, h = .45 + .2 * n;
      if (Math.abs(cr - .5) < .018) { m -= .22; h -= .3; }
      if (sp > .985) { m += .08; }
      put(L_PLASTER, x, y, m, m * .99, m * .96, h);
    }
    {
      const row = Math.floor(y / 16), ox = (row & 1) ? 8 : 0, bx = Math.floor((x + ox) / 16), lx = (x + ox) % 16, ly = y % 16;
      const id = h2(bx % 4, row, 41), n = pnoise2(x / 2, y / 2, 32, 32, 43) - .5;
      let m = .8 + .26 * id + n * .12, h = .66 + .18 * id + n * .1;
      if (lx === 0 || ly === 0) { m = .46 + n * .08; h = .1; } else if (lx === 1 || ly === 1) m += .06; else if (lx === 15 || ly === 15) m -= .06;
      put(L_STONE, x, y, m * .99, m, m * 1.02, h);
    }
    {
      const n = pfbm(x / 5, y / 5, 14, 51, 3), vein = Math.abs(Math.sin((x * 1.7 + y * .45) * PI / 16)), sp = h2(x, y, 53);
      let m = .8 + .26 * n + (vein > .93 ? .14 : 0), h = .35 + .25 * n + (vein > .93 ? .2 : 0);
      if (sp < .03) m -= .12;
      put(L_LEAF, x, y, m * .98, m, m * .9, h);
    }
  }
  const mk = linear => {
    const t = new THREE.DataArrayTexture(data, N, N, TEX_LAYERS);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
  };
  return { albedo: mk(false), height: mk(true) };
}

const SH = { uTime: { value: 0 }, uTexA: { value: null }, uTexH: { value: null }, uBump: { value: .05 } };
const MAT = {};

function litMaterial(kind) {
  const inst = kind === 'inst';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  mat.customProgramCacheKey = () => 'lawnwatch-' + kind;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = SH.uTime; sh.uniforms.uTexA = SH.uTexA; sh.uniforms.uTexH = SH.uTexH; sh.uniforms.uBump = SH.uBump;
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

const GEO_CACHE = {};
function baseGeo(key, make) {
  let e = GEO_CACHE[key];
  if (!e) { let g = make(); if (g.index) g = g.toNonIndexed(); e = GEO_CACHE[key] = { pos: g.attributes.position.array, nrm: g.attributes.normal.array }; }
  return e;
}
const gBox = () => baseGeo('box', () => new THREE.BoxGeometry(1, 1, 1));
const gCyl = (n = 8, rt = 1) => baseGeo('cyl' + n + '_' + rt, () => new THREE.CylinderGeometry(rt, 1, 1, n, 1));
const gIco = (d = 1) => baseGeo('ico' + d, () => new THREE.IcosahedronGeometry(1, d));
const gSph = (w = 8, h = 6) => baseGeo('sph' + w + '_' + h, () => new THREE.SphereGeometry(1, w, h));

const _sv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _sn = new THREE.Vector3(), _snv = new THREE.Vector3();
const _sq = new THREE.Quaternion(), _se = new THREE.Euler(), _sa = new THREE.Vector3(), _sb = new THREE.Vector3();

class Soup {
  constructor() { this.P = []; this.N = []; this.K = []; this.U = []; this.S = []; }
  get verts() { return this.P.length / 3; }
  v(x, y, z, nx, ny, nz, r, g, b, u, w, layer, rough, sway = 0, emis = 0) {
    this.P.push(x, y, z); this.N.push(nx, ny, nz); this.K.push(r, g, b); this.U.push(u, w); this.S.push(layer, rough, sway, emis);
  }
  tri(a, b, c, col, layer, rough, o = {}) {
    _sa.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _sb.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _sn.crossVectors(_sa, _sb);
    const len = _sn.length(); if (len < 1e-10) return; _sn.multiplyScalar(1 / len);
    const ax = Math.abs(_sn.x), ay = Math.abs(_sn.y), az = Math.abs(_sn.z), mode = (ay >= ax && ay >= az) ? 0 : (ax >= az ? 1 : 2);
    const uvs = o.uvs === undefined ? .45 : o.uvs, sway = o.sway || 0, emis = o.emis || 0;
    const lay = layer === undefined ? L_PLASTER : layer, rgh = rough === undefined ? .9 : rough, start = this.P.length;
    for (const p of [a, b, c]) {
      const u = mode === 0 ? p[0] : (mode === 1 ? p[2] : p[0]), w = mode === 0 ? p[2] : p[1];
      const cc = p.length > 3 ? p[3] : col;
      this.v(p[0], p[1], p[2], _sn.x, _sn.y, _sn.z, cc[0], cc[1], cc[2], u * uvs, w * uvs, lay, rgh, sway, emis);
    }
    if (o.dbl) this._double(start);
  }
  quad(a, b, c, d, col, layer, rough, o) { this.tri(a, b, c, col, layer, rough, o); this.tri(a, c, d, col, layer, rough, o); }
  add(src, o = {}) {
    const sp = src.pos, sn = src.nrm, n = sp.length;
    let sx = 1, sy = 1, sz = 1; const s = o.s;
    if (s !== undefined) { if (typeof s === 'number') sx = sy = sz = s; else { sx = s[0]; sy = s[1]; sz = s[2]; } }
    const q = _sq; if (o.q) q.copy(o.q); else if (o.r) q.setFromEuler(_se.set(o.r[0], o.r[1], o.r[2], o.ro || 'XYZ')); else q.identity();
    const p = o.p || ZERO3, c = o.c || WHITE;
    const k = 1 + (rnd() * 2 - 1) * (o.jit === undefined ? .05 : o.jit);
    const cr = c[0] * k, cg = c[1] * k, cb = c[2] * k;
    const lay = o.l === undefined ? L_PLASTER : o.l, rough = o.rough === undefined ? .9 : o.rough;
    const sway = o.sway || 0, emis = o.emis || 0, uvs = o.uvs === undefined ? .45 : o.uvs;
    const uo = Math.floor(rnd() * 64) / 16, vo = Math.floor(rnd() * 64) / 16, smooth = !!o.smooth, start = this.P.length;
    for (let i = 0; i < n; i += 9) {
      for (let j = 0; j < 3; j++) _sv[j].set(sp[i + j * 3] * sx, sp[i + j * 3 + 1] * sy, sp[i + j * 3 + 2] * sz).applyQuaternion(q);
      _sa.subVectors(_sv[1], _sv[0]); _sb.subVectors(_sv[2], _sv[0]); _sn.crossVectors(_sa, _sb);
      const len = _sn.length(); if (len < 1e-12) continue; _sn.multiplyScalar(1 / len);
      const ax = Math.abs(_sn.x), ay = Math.abs(_sn.y), az = Math.abs(_sn.z), mode = (ay >= ax && ay >= az) ? 0 : (ax >= az ? 1 : 2);
      for (let j = 0; j < 3; j++) {
        const v = _sv[j];
        const u = mode === 0 ? v.x : (mode === 1 ? v.z : v.x), w = mode === 0 ? v.z : v.y;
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
  _double(start) {
    const P = this.P, N = this.N, K = this.K, U = this.U, S = this.S, end = P.length;
    for (let i = start; i < end; i += 9) {
      for (const j of [0, 2, 1]) {
        const a = i + j * 3, vi = a / 3;
        P.push(P[a], P[a + 1], P[a + 2]); N.push(-N[a], -N[a + 1], -N[a + 2]); K.push(K[a], K[a + 1], K[a + 2]);
        U.push(U[vi * 2], U[vi * 2 + 1]); S.push(S[vi * 4], S[vi * 4 + 1], S[vi * 4 + 2], S[vi * 4 + 3]);
      }
    }
  }
  box(w, h, d, x, y, z, c, o = {}) { return this.add(gBox(), Object.assign({}, o, { s: [w, h, d], p: [x, y, z], c })); }
  cyl(r, h, x, y, z, c, o = {}) { return this.add(gCyl(o.n || 8, o.rt === undefined ? 1 : o.rt), Object.assign({}, o, { s: [r, h, r], p: [x, y, z], c })); }
  cone(r, h, x, y, z, c, o = {}) { return this.add(gCyl(o.n || 6, 0), Object.assign({}, o, { s: [r, h, r], p: [x, y, z], c })); }
  ico(r, x, y, z, c, o = {}) { const s = o.sc ? [r * o.sc[0], r * o.sc[1], r * o.sc[2]] : r; return this.add(gIco(o.d === undefined ? 1 : o.d), Object.assign({}, o, { s, p: [x, y, z], c })); }
  sph(r, x, y, z, c, o = {}) { const s = o.sc ? [r * o.sc[0], r * o.sc[1], r * o.sc[2]] : r; if (o.smooth === undefined) o = Object.assign({}, o, { smooth: true }); return this.add(gSph(o.w || 8, o.h || 6), Object.assign({}, o, { s, p: [x, y, z], c })); }
  seg(a, b, r0, r1, c, o = {}) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const L = Math.hypot(dx, dy, dz); if (L < 1e-6) return this;
    dx /= L; dy /= L; dz /= L;
    let ux = 0, uy = 1, uz = 0; if (Math.abs(dy) > .92) { ux = 1; uy = 0; uz = 0; }
    let cx = dy * uz - dz * uy, cy = dz * ux - dx * uz, cz = dx * uy - dy * ux;
    const cl = Math.hypot(cx, cy, cz) || 1; cx /= cl; cy /= cl; cz /= cl;
    const vx = dy * cz - dz * cy, vy = dz * cx - dx * cz, vz = dx * cy - dy * cx;
    const n = o.n || 8, A = [], B = [];
    for (let i = 0; i < n; i++) {
      const q = i / n * TAU, ca = Math.cos(q), sa = Math.sin(q);
      const ox = cx * ca + vx * sa, oy = cy * ca + vy * sa, oz = cz * ca + vz * sa;
      A.push([a[0] + ox * r0, a[1] + oy * r0, a[2] + oz * r0]);
      B.push([b[0] + ox * r1, b[1] + oy * r1, b[2] + oz * r1]);
    }
    const qo = { uvs: o.uvs, sway: o.sway || 0, emis: o.emis || 0 };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(A[i], B[i], B[j], A[j], c, o.l, o.rough, qo); }
    for (let i = 1; i < n - 1; i++) { this.tri(a, A[i], A[i + 1], c, o.l, o.rough, qo); this.tri(b, B[i + 1], B[i], c, o.l, o.rough, qo); }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.K), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.U), 2));
    g.setAttribute('aSurf', new THREE.BufferAttribute(new Float32Array(this.S), 4));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

const COL = {
  grass: C(0x6f9c3e), grassB: C(0x628c36), grassD: C(0x46672a),
  earth: C(0x5a4330), earthD: C(0x3e2d20),
  stone: C(0x8d897b), stoneD: C(0x615e54), stoneL: C(0xb2ac99),
  plaster: C(0xd6c6a0), plasterD: C(0xb3a17e),
  wood: C(0x6d4c30), woodD: C(0x4a3220), woodL: C(0x8e6842),
  roof: C(0x5b4a41), roofD: C(0x3f322c), roofL: C(0x755e50),
  asphalt: C(0x42454a), asphaltD: C(0x33363a), line: C(0xd6b45a),
  iron: C(0x3c4047), ironL: C(0x6c727c),
  stem: C(0x5a8a34), leaf: C(0x4f7c2e), leafD: C(0x3a5e22), leafL: C(0x74a544),
  peaHead: C(0x86c84a), peaDark: C(0x558d2c), pea: C(0x9ad65a),
  ice: C(0x9fe0ff), iceDeep: C(0x5fb8e8), cherry: C(0xd8323a), cherryD: C(0x8f1d22),
  potato: C(0xc08c52), potatoD: C(0x8a5f33),
  petal: C(0xe9b43c), petalL: C(0xf4ce60), center: C(0x7b4f28), centerL: C(0x94653a),
  sun: C(0xffcf4a), sunHot: C(0xffeda0),
  window: C(0xffbb62), windowGlow: 0xffa850,
  skin: C(0x9fb08a), skinD: C(0x76875f), skinL: C(0xb9c6a2), mouth: C(0x3a1a18),
  shirt: C(0x5c4a3c), shirtD: C(0x46372c), shirtL: C(0xd8d0b8),
  trouser: C(0x3c4660), trouserD: C(0x2b3448),
  shoe: C(0x2a2420), tie: C(0xb0282a), eye: C(0xe8e2c8), pupil: C(0x15130f), hair: C(0x5b5040),
  white: C(0xf2ead6),
  bone: C(0xe6ddc4), boneD: C(0xb4aa8e),
  dog: C(0x8a7058), dogD: C(0x5e4a3a),
  robe: C(0x3a2e4e), robeD: C(0x241b33),
  mushStem: C(0xd8d0b8), mushSpot: C(0xfff4e0), spore: C(0xc8a0ff), fume: C(0xb48ce0),
  charm: C(0xff7ad8), doom: C(0x8a4ad0), necro: C(0x7ef29a),
  // Ancient Egypt: sun-bleached linen, warm sand, gold trim and the deep
  // turquoise of faience.  The mummy rig and the desert diorama both draw
  // from this little palette.
  linen: C(0xd9c9a2), linenD: C(0xb7a47a), linenDD: C(0x8c7a55),
  sand: C(0xd8b878), sandL: C(0xf0d9a0), sandD: C(0xa9854f),
  gold: C(0xe8b04a), goldD: C(0xa87a22), teal: C(0x3e8e8a), tealD: C(0x26605e),
  ember: C(0xffb050),
  kernel: C(0xf2c94c), butter: C(0xffe08a), cabbage: C(0x7fb84a), melon: C(0x5e9b3a),
};

function radialTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, inner); grd.addColorStop(.45, outer); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

function initMaterials() {
  const d = makeDetailTextures();
  SH.uTexA.value = d.albedo; SH.uTexH.value = d.height;
  MAT.world = litMaterial('world');
  MAT.inst = litMaterial('inst');
  MAT.blobTex = radialTexture('rgba(255,255,255,0.78)', 'rgba(255,255,255,0.35)');
  MAT.blob = new THREE.MeshBasicMaterial({ map: MAT.blobTex, color: 0x000000, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  MAT.glowTex = radialTexture('rgba(255,240,190,1)', 'rgba(255,170,70,0.55)');
  MAT.glow = new THREE.SpriteMaterial({ map: MAT.glowTex, color: 0xffc060, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  MAT.haloTex = radialTexture('rgba(255,255,255,0.52)', 'rgba(255,255,255,0.13)');
  MAT.halo = new THREE.SpriteMaterial({ map: MAT.haloTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  MAT.sun = new THREE.MeshBasicMaterial({ vertexColors: true });
  MAT.pea = new THREE.MeshStandardMaterial({ color: 0x8fd04c, roughness: .38, emissive: 0x1d4410, emissiveIntensity: .5 });
  MAT.icePea = new THREE.MeshStandardMaterial({ color: 0x9fe0ff, roughness: .26, emissive: 0x1a5a7a, emissiveIntensity: .7 });
  MAT.spore = new THREE.MeshStandardMaterial({ color: 0xd0b4ff, roughness: .5, emissive: 0x5b2a8a, emissiveIntensity: .9 });
}

function makeFX(cap, blending) {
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
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5;
  R.scene.add(pts);
  return { geo: g, mat: m, pos, col: colA, alpha, size, cap };
}
const FX = { dust: null, spark: null, list: [] };
function initFX() { FX.dust = makeFX(300, THREE.NormalBlending); FX.spark = makeFX(220, THREE.AdditiveBlending); }
function fxPart(x, y, z, vx, vy, vz, r, g, b, size, life, o = {}) {
  if (FX.list.length > 480) return;
  FX.list.push({ x, y, z, vx, vy, vz, r, g, b, size, life, max: life, grav: o.grav === undefined ? 7 : o.grav, drag: o.drag === undefined ? 1.2 : o.drag, s: o.glow ? 1 : 0 });
}
function fxBurst(x, y, z, n, col, speed, size, life, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, u = rr(.2, 1), sp = speed * rr(.4, 1);
    fxPart(x, y, z, Math.cos(a) * sp * u, rr(.4, 1.3) * speed, Math.sin(a) * sp * u, col[0], col[1], col[2], rr(size * .7, size * 1.3), rr(life * .6, life), o);
  }
}
function updateFX(dt) {
  const sys = [FX.dust, FX.spark], cnt = [0, 0];
  for (let i = FX.list.length - 1; i >= 0; i--) {
    const p = FX.list[i]; p.life -= dt;
    if (p.life <= 0) { swapRemove(FX.list, i); continue; }
    p.vy -= p.grav * dt; const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vz *= dr;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < .02) { p.y = .02; p.vy = 0; p.vx *= .7; p.vz *= .7; }
    const S = sys[p.s], k = cnt[p.s]; if (k >= S.cap) continue;
    S.pos[k * 3] = p.x; S.pos[k * 3 + 1] = p.y; S.pos[k * 3 + 2] = p.z;
    const lum = p.s === 1 ? 2.1 : 1;
    S.col[k * 3] = p.r * lum; S.col[k * 3 + 1] = p.g * lum; S.col[k * 3 + 2] = p.b * lum;
    const f = sat(p.life / p.max);
    S.alpha[k] = f * (p.s === 1 ? .9 : .8); S.size[k] = p.size * (.7 + .3 * f);
    cnt[p.s]++;
  }
  for (let si = 0; si < 2; si++) {
    const S = sys[si]; S.geo.setDrawRange(0, cnt[si]);
    for (const a of ['position', 'aColor', 'aAlpha', 'aSize']) S.geo.attributes[a].needsUpdate = true;
  }
}
