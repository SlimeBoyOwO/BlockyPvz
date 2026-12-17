import * as THREE from 'three';
import { MC_DATA } from './mcdata';

let iconHook: (() => void) | null = null;
export function setIconBootstrap(fn: () => void) { iconHook = fn; }

// Rebuilds the Minecraft / BDEngine item-display models from MC_DATA.
// Every part is a box: item-display scale is applied to a 1x1x1 block (the
// head skins are packed in a texture atlas, the other blocks are tinted).
// Usable outside the game: tools/build.py inlines this file in studio.html.

const MC_DIM = {
  PAPER: [1, 1, 1 / 16],
  REDSTONE: [1, 1, 1 / 16],
  LIME_CARPET: [1, 1, 1 / 16],
  IRON_DOOR: [1, 1, 3 / 16],
  STICK: [.5, .5, 1],
  BONE: [.5, .5, 1],
  GOLD_NUGGET: [.42, .42, .42],
};

// Skin layout: [x, y, w, h] inside a 64x16 head cell.
const MC_FACE_UV = {
  px: [0, 8, 8, 16],     // east / right side
  nx: [16, 8, 24, 16],   // west / left side
  py: [8, 0, 16, 8],     // top
  ny: [16, 0, 24, 8],    // bottom
  pz: [24, 8, 32, 16],   // back
  nz: [8, 8, 16, 16],    // face
};
const MC_HAT_DX = 32;

export let MC_ASSET: any = null;
function mcAssets(THREE) {
  if (MC_ASSET) return MC_ASSET;
  const D = MC_DATA;

  const noise = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const im = g.createImageData(32, 32);
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const grid = [];
    for (let i = 0; i < 6 * 6; i++) grid.push(.9 + rnd() * .14);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const gx = x / 32 * 5, gy = y / 32 * 5;
        const fx = Math.min(4, Math.floor(gx)), fy = Math.min(4, Math.floor(gy));
        const tx = gx - fx, ty = gy - fy;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = grid[fy * 6 + fx], b = grid[fy * 6 + fx + 1];
        const c1 = grid[(fy + 1) * 6 + fx], d = grid[(fy + 1) * 6 + fx + 1];
        const v = (a + (b - a) * sx) + ((c1 + (d - c1) * sx) - (a + (b - a) * sx)) * sy;
        const n = Math.round(Math.max(0, Math.min(255, v * 255)));
        const i = (y * 32 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = n; im.data[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.NoColorSpace;
    return t;
  })();

  const atlas = new THREE.TextureLoader().load(D.atlas, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.flipY = false;
    tex.needsUpdate = true;
    // The game can now bake its seed-packet icons (studio.html has no hook).
    iconHook?.();
  });
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.magFilter = atlas.minFilter = THREE.NearestFilter;
  atlas.generateMipmaps = false;
  atlas.flipY = false;

  MC_ASSET = {
    noise,
    atlas,
    blockMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, map: noise }),
    headMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, map: atlas, alphaTest: .5 }),
  };
  return MC_ASSET;
}

function mcColor(hex) {
  // Vertex colours are consumed in linear space; the hex values are sRGB.
  const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  return [f((hex >> 16) & 255), f((hex >> 8) & 255), f(hex & 255)];
}

// Box geometry with a texture rect per face.  rects use top-left pixel
// coordinates in a texture with flipY = false, so v grows downwards.
function mcBox(THREE, w, h, d, rects, color, uvOff = null) {
  const x = w / 2, y = h / 2, z = d / 2;
  const P = [], N = [], U = [], C = [], I = [];
  // TL, TR, BR, BL as seen from outside, then indexed CCW.
  const faces = [
    ['px', [[x, y, z], [x, y, -z], [x, -y, -z], [x, -y, z]], [1, 0, 0]],
    ['nx', [[-x, y, -z], [-x, y, z], [-x, -y, z], [-x, -y, -z]], [-1, 0, 0]],
    ['py', [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]], [0, 1, 0]],
    ['ny', [[-x, -y, z], [x, -y, z], [x, -y, -z], [-x, -y, -z]], [0, -1, 0]],
    ['pz', [[-x, y, z], [x, y, z], [x, -y, z], [-x, -y, z]], [0, 0, 1]],
    ['nz', [[x, y, -z], [-x, y, -z], [-x, -y, -z], [x, -y, -z]], [0, 0, -1]],
  ];
  for (const [key, quad, n] of faces) {
    const r = (rects as any)[key as string];
    const u0 = r[0], v0 = r[1], u1 = r[2], v1 = r[3];
    const base = P.length / 3;
    const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (let i = 0; i < 4; i++) {
      const p = quad[i], uv = uvs[i];
      P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]);
      U.push(uv[0] + (uvOff ? uvOff[0] : 0), uv[1] + (uvOff ? uvOff[1] : 0));
      C.push(color[0], color[1], color[2]);
    }
    I.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}

function mcHeadRects(D, cell, hat) {
  const out = {};
  for (const k in MC_FACE_UV) {
    const r = MC_FACE_UV[k];
    const x0 = cell[0] + r[0] + (hat ? MC_HAT_DX : 0);
    const y0 = cell[1] + r[1];
    const x1 = cell[0] + r[2] + (hat ? MC_HAT_DX : 0);
    const y1 = cell[1] + r[3];
    out[k] = [x0, y0, x1, y1];
  }
  return out;
}

function mcNormRects(rects, D) {
  const o = {};
  for (const k in rects) {
    const r = rects[k];
    o[k] = [(r[0] + .01) / D.atlasW, (r[1] + .01) / D.atlasH, (r[2] - .01) / D.atlasW, (r[3] - .01) / D.atlasH];
  }
  return o;
}

const MC_MASKS = [];
function mcMask(D, idx) {
  if (!D.hmasks || !D.hmasks[idx]) return null;
  if (MC_MASKS[idx]) return MC_MASKS[idx];
  let m;
  try {
    const s = atob(D.hmasks[idx]);
    m = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) m[i] = s.charCodeAt(i);
  } catch (e) { return null; }
  MC_MASKS[idx] = m;
  return m;
}
function mcBit(mask, x, y) {
  if (x < 0 || x > 31 || y < 0 || y > 15) return 0;
  const k = y * 32 + x;
  return (mask[k >> 3] >> (7 - (k & 7))) & 1;
}

// 3D-Skin-Layers style hat: every opaque pixel of the hat skin becomes a small
// raised cube (one texel thick) instead of a flat transparent shell.  The
// voxels are merged into one geometry.  The pixel texture is sampled at the
// pixel centre on every face; the box normals shade the sides.
function mcHatVoxels(THREE, D, cell, w, h, d, mask) {
  const x = w / 2, y = h / 2, z = d / 2;
  const faces = [
    ['px', [[x, y, z], [x, y, -z], [x, -y, -z], [x, -y, z]], [1, 0, 0], w],
    ['nx', [[-x, y, -z], [-x, y, z], [-x, -y, z], [-x, -y, -z]], [-1, 0, 0], w],
    ['py', [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]], [0, 1, 0], h],
    ['ny', [[-x, -y, z], [x, -y, z], [x, -y, -z], [-x, -y, -z]], [0, -1, 0], h],
    ['pz', [[-x, y, z], [x, y, z], [x, -y, z], [-x, -y, z]], [0, 0, 1], d],
    ['nz', [[x, y, -z], [-x, y, -z], [-x, -y, -z], [x, -y, -z]], [0, 0, -1], d],
  ];
  const P = [], N = [], U = [], C = [], I = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const off = (p, n, t) => [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t];
  function quad(a, b, c, e, uv, wn) {
    if (dot(cross(sub(b, a), sub(c, a)), wn) < 0) { const t = b; b = e; e = t; }
    const base = P.length / 3;
    for (const p of [a, b, c, e]) {
      P.push(p[0], p[1], p[2]);
      N.push(wn[0], wn[1], wn[2]);
      U.push(uv[0], uv[1]);
      C.push(1, 1, 1);
    }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  for (const [key, q, n, dim] of faces) {
    const rect = MC_FACE_UV[key];
    const TL = q[0], TR = q[1], BR = q[2], BL = q[3];
    const at = (u, v) => [
      TL[0] + (TR[0] - TL[0]) * u + (BL[0] - TL[0]) * v,
      TL[1] + (TR[1] - TL[1]) * u + (BL[1] - TL[1]) * v,
      TL[2] + (TR[2] - TL[2]) * u + (BL[2] - TL[2]) * v,
    ];
    const gap = 0;                   // sit directly on the head: no air gap
    const thick = dim / 8;           // 1 px: the extruded pixel
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        if (!mcBit(mask, rect[0] + i, rect[1] + j)) continue;
        const q00 = at(i / 8, j / 8), q10 = at((i + 1) / 8, j / 8);
        const q11 = at((i + 1) / 8, (j + 1) / 8), q01 = at(i / 8, (j + 1) / 8);
        const uv = [(cell[0] + 32 + rect[0] + i + .5) / D.atlasW, (cell[1] + rect[1] + j + .5) / D.atlasH];
        const o00 = off(q00, n, gap + thick), o10 = off(q10, n, gap + thick);
        const o11 = off(q11, n, gap + thick), o01 = off(q01, n, gap + thick);
        quad(o00, o01, o11, o10, uv, n);
        // Side walls where the neighbouring hat pixel is empty or off the face.
        if (j === 0 || !mcBit(mask, rect[0] + i, rect[1] + j - 1)) {
          const a = off(q00, n, gap), b = off(q10, n, gap);
          quad(a, b, off(q10, n, gap + thick), off(q00, n, gap + thick), uv, norm(cross(n, sub(q10, q00))));
        }
        if (i === 7 || !mcBit(mask, rect[0] + i + 1, rect[1] + j)) {
          const a = off(q10, n, gap), b = off(q11, n, gap);
          quad(a, b, off(q11, n, gap + thick), off(q10, n, gap + thick), uv, norm(cross(n, sub(q11, q10))));
        }
        if (j === 7 || !mcBit(mask, rect[0] + i, rect[1] + j + 1)) {
          const a = off(q11, n, gap), b = off(q01, n, gap);
          quad(a, b, off(q01, n, gap + thick), off(q11, n, gap + thick), uv, norm(cross(n, sub(q01, q11))));
        }
        if (i === 0 || !mcBit(mask, rect[0] + i - 1, rect[1] + j)) {
          const a = off(q01, n, gap), b = off(q00, n, gap);
          quad(a, b, off(q00, n, gap + thick), off(q01, n, gap + thick), uv, norm(cross(n, sub(q00, q01))));
        }
      }
    }
  }
  if (!P.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeBoundingSphere();
  return g;
}

// Build one model.  opts:
//   scale     root scale (default 1)
//   headParts part indices put in a pivot group for animation
//   headPivot pivot position of that group in model units
function buildMCModel(name: string, opts: any = {}) {
  const parts = MC_DATA && MC_DATA.models && MC_DATA.models[name];
  if (!parts) return null;
  return buildMCModelParts(parts, opts);
}

/** Build a model from an inline part list, in the same format as MC_DATA. */
function buildMCModelParts(parts: any[], opts: any = {}) {
  const D = MC_DATA;
  const A = mcAssets(THREE);
  const root = new THREE.Group();
  root.name = 'mc:' + name;
  const headParts = opts.headParts || null;
  const _q = new THREE.Quaternion();
  const _m4 = new THREE.Matrix4();

  // A player-head item is an 8x8x8 px cube -- 0.5 blocks, not a full block.
  // The dump was laid out with one-block heads, so shrink each head about its
  // bottom: the contact with the stem / ground stays where it was authored.
  const headShift = new Array(parts.length).fill(0);
  parts.forEach((part, i) => {
    if (part.t !== 'PLAYER_HEAD' || part.centered) return;
    _q.set(part.q[0], part.q[1], part.q[2], part.q[3]);
    _m4.makeRotationFromQuaternion(_q);
    const e = _m4.elements, s = part.s;
    const hy = (Math.abs(e[1]) * s[0] + Math.abs(e[5]) * s[1] + Math.abs(e[9]) * s[2]) / 2;
    headShift[i] = -hy * .5;
  });

  const pivot = (opts.headPivot || [0, 0, 0]).slice();
  if (headParts) {
    let best = -1, bv = -1;
    for (const idx of headParts) {
      const pt = parts[idx];
      if (!pt || pt.t !== 'PLAYER_HEAD' || !MC_DATA.cells[pt.h]) continue;
      const v = pt.s[0] * pt.s[1] * pt.s[2];
      if (v > bv) { bv = v; best = idx; }
    }
    if (best >= 0) pivot[1] += headShift[best];
  }
  const head = headParts ? new THREE.Group() : null;
  if (head) { head.name = 'mcHead'; head.position.set(pivot[0], pivot[1], pivot[2]); head.userData.base = pivot.slice(); root.add(head); }
  const meshes = [];

  parts.forEach((part, i) => {
    const isHead = part.t === 'PLAYER_HEAD';
    const dim = isHead ? [.5, .5, .5] : (MC_DIM[part.t] || [1, 1, 1]);
    const w = dim[0] * part.s[0], h = dim[1] * part.s[1], d = dim[2] * part.s[2];
    const py = part.p[1] + (isHead ? headShift[i] : 0);
    let rects, mat, color;
    if (isHead) {
      const cell = D.cells[part.h];
      if (!cell) return;
      mat = A.headMat;
      color = [1, 1, 1];
      rects = mcNormRects(mcHeadRects(D, cell, false), D);
    } else {
      mat = A.blockMat;
      const col = D.colors[part.t] === undefined ? 0x9aa0a0 : D.colors[part.t];
      const v = .97 + Math.random() * .06;
      const c = mcColor(col);
      color = [c[0] * v, c[1] * v, c[2] * v];
      const uvo = Math.random(), vvo = Math.random();
      rects = { px: [uvo, vvo, uvo + 1, vvo + 1], nx: [uvo + .37, vvo + .61, uvo + 1.37, vvo + 1.61], py: [uvo + .71, vvo + .23, uvo + 1.71, vvo + 1.23], ny: [uvo + .19, vvo + .83, uvo + 1.19, vvo + 1.83], pz: [uvo + .53, vvo + .11, uvo + 1.53, vvo + 1.11], nz: [uvo + .89, vvo + .47, uvo + 1.89, vvo + 1.47] };
    }
    const geo = mcBox(THREE, w, h, d, rects, color);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'mcPart' + i;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.position.set(part.p[0], py, part.p[2]);
    _q.set(part.q[0], part.q[1], part.q[2], part.q[3]);
    mesh.quaternion.copy(_q);
    const target = (headParts && headParts.indexOf(i) >= 0) ? head : root;
    if (target === head) mesh.position.set(part.p[0] - pivot[0], py - pivot[1], part.p[2] - pivot[2]);
    target.add(mesh);
    meshes.push(mesh);

    // Hat layer: extruded per-pixel voxels (3D Skin Layers).  Fall back to a
    // flat inflated cube if this head has no opacity mask.
    if (isHead) {
      const cell = D.cells[part.h];
      const mask = mcMask(D, part.h);
      let hg = mask ? mcHatVoxels(THREE, D, cell, w, h, d, mask) : null;
      if (!hg) {
        const hr = mcNormRects(mcHeadRects(D, cell, true), D);
        hg = mcBox(THREE, w * 1.0625, h * 1.0625, d * 1.0625, hr, [1, 1, 1]);
      }
      const hm = new THREE.Mesh(hg, mat);
      hm.castShadow = true;
      hm.position.copy(mesh.position);
      hm.quaternion.copy(_q);
      target.add(hm);
      meshes.push(hm);
    }
  });

  root.scale.setScalar(opts.scale || 1);
  const box = new THREE.Box3().setFromObject(root);
  return { name, group: root, head, meshes, box, size: box.getSize(new THREE.Vector3()), min: box.min.clone(), max: box.max.clone() };
}

export { buildMCModel, buildMCModelParts };
