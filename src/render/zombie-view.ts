import * as THREE from 'three';
import type { Zombie } from '../core/types';
import { sat, TAU } from '../core/math';
import { R, MAT } from './state';
import { COL, C } from './palette';
import { Soup, L_PLASTER, L_WOOD, fxPart } from './gfx';
import { makeBlob } from './scenery';
import { buildMCModel } from './mcbuild';

export class PartBatch {
  static all: PartBatch[] = [];
  cap: number;
  n = 0;
  mesh: THREE.InstancedMesh;
  flash: THREE.InstancedBufferAttribute;

  constructor(build: (S: Soup) => void, cap: number, o: { shadow?: boolean } = {}) {
    const S = new Soup();
    build(S);
    const geo = S.build();
    this.cap = cap;
    this.n = 0;
    const m = (this.mesh = new THREE.InstancedMesh(geo, MAT.inst, cap));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.flash = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    this.flash.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aFlash', this.flash);
    m.frustumCulled = false;
    m.castShadow = o.shadow !== false;
    m.receiveShadow = true;
    m.count = 0;
    R.scene!.add(m);
    PartBatch.all.push(this);
  }

  put(mat: THREE.Matrix4, flash = 0, tint: number[] | null = null) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    mat.toArray(this.mesh.instanceMatrix.array, i * 16);
    const c = this.mesh.instanceColor!.array as Float32Array;
    if (tint) { c[i * 3] = tint[0]; c[i * 3 + 1] = tint[1]; c[i * 3 + 2] = tint[2]; }
    else { c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 1; }
    this.flash.array[i] = flash;
  }

  end() {
    const m = this.mesh;
    m.count = this.n;
    m.visible = this.n > 0;
    if (this.n) {
      for (const a of [m.instanceMatrix, m.instanceColor!, this.flash]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.n * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }
}

export function beginParts() { for (const b of PartBatch.all) b.n = 0; }
export function endParts() { for (const b of PartBatch.all) b.end(); }

const _rq = new THREE.Quaternion(), _re = new THREE.Euler();
const _rv = new THREE.Vector3(), _rs = new THREE.Vector3(), _rm = new THREE.Matrix4();
const _M: THREE.Matrix4[] = [];
for (let i = 0; i < 20; i++) _M.push(new THREE.Matrix4());

function xf(out: THREE.Matrix4, parent: THREE.Matrix4 | null, px: number, py: number, pz: number, rx: number, ry: number, rz: number, sx = 1, sy = 1, sz = 1) {
  _rq.setFromEuler(_re.set(rx, ry, rz, 'XYZ'));
  _rm.compose(_rv.set(px, py, pz), _rq, _rs.set(sx, sy, sz));
  if (parent) out.multiplyMatrices(parent, _rm);
  else out.copy(_rm);
  return out;
}

export const ZKIT: Record<string, any> = {};

export function initZKits() {
  const skin = COL.skin, skinD = COL.skinD, skinL = COL.skinL;
  const coat = COL.shirt, coatD = COL.shirtD, shirt = COL.shirtL;
  const tr = COL.trouser, trD = COL.trouserD;
  ZKIT.pelvis = new PartBatch(S => {
    S.box(0.34, 0.17, 0.23, 0, 0, 0, tr, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.35, 0.05, 0.24, 0, 0.095, 0, trD, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.12, 0.12, 0.16, 0, -0.07, 0, trD, { l: L_PLASTER, uvs: 0.7 });
    for (const s of [-1, 1]) S.box(0.11, 0.13, 0.13, s * 0.145, -0.035, 0, trD, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.05, 0.04, 0.02, 0, 0.07, 0.12, COL.line, { l: L_PLASTER, jit: 0 });
  }, 160, { shadow: true });
  ZKIT.torso = new PartBatch(S => {
    S.box(0.42, 0.5, 0.26, 0, 0.27, 0, coat, { l: L_PLASTER, uvs: 0.55 });
    S.box(0.44, 0.07, 0.27, 0, 0.05, 0, coatD, { l: L_PLASTER, uvs: 0.6 });
    S.box(0.14, 0.36, 0.02, 0, 0.28, 0.136, shirt, { l: L_PLASTER, uvs: 0.8, jit: 0.03 });
    S.box(0.045, 0.27, 0.02, 0, 0.275, 0.148, COL.tie, { l: L_PLASTER, jit: 0 });
    S.box(0.08, 0.055, 0.025, 0, 0.43, 0.146, COL.tie, { l: L_PLASTER, jit: 0 });
    for (const s of [-1, 1]) {
      S.box(0.1, 0.22, 0.03, s * 0.12, 0.37, 0.138, coatD, { l: L_PLASTER, r: [0, 0, -s * 0.3], jit: 0.05 });
      S.sph(0.075, s * 0.225, 0.47, 0, coatD, { l: L_PLASTER, w: 6, h: 4, smooth: false });
      S.box(0.08, 0.1, 0.025, s * 0.135, 0.19, 0.141, coatD, { l: L_PLASTER, jit: 0.05 });
    }
    S.box(0.2, 0.05, 0.026, 0, 0.52, 0.132, shirt, { l: L_PLASTER, jit: 0.04 });
  }, 160, { shadow: true });
  ZKIT.head = new PartBatch(S => {
    S.ico(0.19, 0, 0.18, 0, skin, { sc: [1, 1.12, 0.97], l: L_PLASTER, d: 1, smooth: false, uvs: 1 });
    S.box(0.19, 0.09, 0.17, 0, 0.06, 0.02, skinD, { l: L_PLASTER, uvs: 0.9 });
    for (const s of [-1, 1]) {
      S.sph(0.055, s * 0.165, 0.175, 0.01, skinD, { l: L_PLASTER, w: 5, h: 4, smooth: false, jit: 0.05 });
      S.ico(0.064, s * 0.075, 0.215, 0.158, COL.eye, { sc: [1, 1.02, 0.4], l: L_PLASTER, d: 1, smooth: false, jit: 0, uvs: 1 });
      S.ico(0.03, s * 0.073, 0.21, 0.192, COL.pupil, { sc: [1, 1.15, 0.4], l: L_PLASTER, d: 1, smooth: false, jit: 0 });
      S.box(0.075, 0.02, 0.02, s * 0.075, 0.268, 0.168, COL.hair, { l: L_PLASTER, r: [0, 0, s * 0.24], jit: 0 });
    }
    S.box(0.05, 0.07, 0.05, 0, 0.155, 0.185, skinD, { l: L_PLASTER, jit: 0.05 });
    S.box(0.105, 0.028, 0.02, 0, 0.092, 0.176, COL.mouth, { l: L_PLASTER, jit: 0 });
    S.box(0.075, 0.014, 0.012, 0, 0.099, 0.184, COL.eye, { l: L_PLASTER, jit: 0 });
    for (const [x, y, a] of [[-0.1, 0.315, 0.35], [-0.03, 0.335, -0.15], [0.05, 0.33, 0.45], [0.12, 0.305, -0.4]]) {
      S.box(0.055, 0.09, 0.07, x, y, -0.02, COL.hair, { l: L_PLASTER, r: [0, 0, a], jit: 0.08 });
    }
    S.box(0.15, 0.04, 0.12, 0, 0.315, -0.055, COL.hair, { l: L_PLASTER, r: [0, 0, -0.12], jit: 0.06 });
  }, 160, { shadow: true });
  ZKIT.uArm = new PartBatch(S => {
    S.box(0.12, 0.26, 0.12, 0, -0.13, 0, coat, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.125, 0.04, 0.125, 0, -0.255, 0, coatD, { l: L_PLASTER, uvs: 0.7 });
    S.sph(0.06, 0, -0.27, 0.005, skin, { l: L_PLASTER, w: 6, h: 4, smooth: false });
  }, 192, { shadow: false });
  ZKIT.lArm = new PartBatch(S => {
    S.box(0.085, 0.22, 0.085, 0, -0.11, 0, coat, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.09, 0.035, 0.09, 0, -0.218, 0, coatD, { l: L_PLASTER, uvs: 0.7 });
    S.sph(0.06, 0, -0.24, 0.01, skinL, { l: L_PLASTER, w: 6, h: 4, smooth: false });
    for (const x of [-0.026, 0, 0.026]) S.box(0.018, 0.07, 0.02, x, -0.278, 0.018, skinD, { l: L_PLASTER, jit: 0.04 });
  }, 192, { shadow: false });
  ZKIT.uLeg = new PartBatch(S => {
    S.box(0.13, 0.33, 0.13, 0, -0.165, 0, tr, { l: L_PLASTER, uvs: 0.7 });
  }, 192, { shadow: false });
  ZKIT.lLeg = new PartBatch(S => {
    S.box(0.105, 0.29, 0.105, 0, -0.145, 0, trD, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.14, 0.09, 0.25, 0, -0.315, 0.045, COL.shoe, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.14, 0.04, 0.07, 0, -0.34, -0.055, COL.shoe, { l: L_PLASTER, jit: 0.04 });
  }, 192, { shadow: false });
}

export function initSkeletonKit() {
  const bone = COL.bone, bd = COL.boneD, o = () => ({ l: L_PLASTER, jit: 0.05 });
  ZKIT.skelPelvis = new PartBatch(S => {
    S.box(0.26, 0.1, 0.15, 0, 0, 0, bd, o());
    S.box(0.08, 0.14, 0.08, 0, 0.09, -0.01, bone, o());
    for (const s of [-1, 1]) S.box(0.09, 0.12, 0.1, s * 0.14, -0.02, 0, bd, o());
  }, 160, { shadow: true });
  ZKIT.skelTorso = new PartBatch(S => {
    S.box(0.07, 0.44, 0.07, 0, 0.21, -0.03, bd, o());
    for (const y of [0.15, 0.24, 0.33]) S.box(0.31 - (0.34 - y) * 0.25, 0.055, 0.21, 0, y, 0.01, bone, o());
    S.box(0.39, 0.07, 0.12, 0, 0.43, 0, bone, o());
    S.box(0.06, 0.26, 0.03, 0, 0.24, 0.11, bone, o());
  }, 160, { shadow: true });
  ZKIT.skelHead = new PartBatch(S => {
    S.sph(0.15, 0, 0.17, 0, bone, { sc: [1, 0.95, 1.08], l: L_PLASTER, w: 7, h: 5, smooth: false });
    S.box(0.17, 0.08, 0.14, 0, 0.04, 0.035, bd, o());
    for (const s of [-1, 1]) S.box(0.066, 0.062, 0.05, s * 0.058, 0.185, 0.132, COL.pupil, { jit: 0 });
    S.box(0.03, 0.04, 0.04, 0, 0.12, 0.152, COL.pupil, { jit: 0 });
    for (let t = -2; t <= 2; t++) S.box(0.022, 0.04, 0.02, t * 0.032, 0.005, 0.1, bone, { jit: 0 });
  }, 160, { shadow: true });
  ZKIT.skelUArm = new PartBatch(S => {
    S.box(0.062, 0.27, 0.062, 0, -0.135, 0, bone, o());
    S.box(0.085, 0.06, 0.085, 0, -0.28, 0, bd, o());
  }, 192, { shadow: false });
  ZKIT.skelLArm = new PartBatch(S => {
    S.box(0.052, 0.27, 0.052, 0, -0.135, 0, bone, o());
    S.box(0.08, 0.08, 0.08, 0, -0.3, 0, bd, o());
  }, 192, { shadow: false });
  ZKIT.skelULeg = new PartBatch(S => {
    S.box(0.076, 0.33, 0.076, 0, -0.165, 0, bone, o());
    S.box(0.09, 0.06, 0.09, 0, -0.34, 0, bd, o());
  }, 192, { shadow: false });
  ZKIT.skelLLeg = new PartBatch(S => {
    S.box(0.062, 0.33, 0.062, 0, -0.165, 0, bone, o());
    S.box(0.09, 0.05, 0.19, 0, -0.35, 0.05, bd, o());
  }, 192, { shadow: false });
}

export function initMummyKit() {
  const lin = COL.linen, ld = COL.linenD, ldd = COL.linenDD;
  const o = () => ({ l: L_PLASTER, jit: 0.05, uvs: 0.7 });
  const M: Record<string, any> = (ZKIT.m = {});
  M.pelvis = new PartBatch(S => {
    S.box(0.34, 0.17, 0.23, 0, 0, 0, lin, o());
    S.box(0.35, 0.05, 0.24, 0, 0.095, 0, ldd, o());
    S.box(0.35, 0.032, 0.235, 0, 0.02, 0, ld, { l: L_PLASTER, r: [0, 0, 0.1], jit: 0.04, uvs: 0.7 });
    S.box(0.12, 0.12, 0.16, 0, -0.07, 0, ld, o());
    for (const s of [-1, 1]) S.box(0.11, 0.13, 0.13, s * 0.145, -0.035, 0, ldd, o());
  }, 160, { shadow: true });
  M.torso = new PartBatch(S => {
    S.box(0.42, 0.5, 0.26, 0, 0.27, 0, lin, o());
    S.box(0.44, 0.07, 0.27, 0, 0.05, 0, ldd, o());
    for (const [y, a] of [[0.16, 0.09], [0.27, -0.06], [0.38, 0.08]]) {
      S.box(0.43, 0.035, 0.265, 0, y, 0, ld, { l: L_PLASTER, r: [0, 0, a], jit: 0.04, uvs: 0.6 });
    }
    S.box(0.14, 0.1, 0.025, 0, 0.36, 0.14, COL.gold, { l: L_PLASTER, jit: 0 });
    S.box(0.07, 0.05, 0.02, 0, 0.36, 0.155, COL.teal, { l: L_PLASTER, jit: 0 });
    S.box(0.2, 0.045, 0.03, 0, 0.5, 0.135, COL.goldD, { l: L_PLASTER, jit: 0.02 });
    for (const s of [-1, 1]) {
      S.sph(0.075, s * 0.225, 0.47, 0, ld, { l: L_PLASTER, w: 6, h: 4, smooth: false });
      S.box(0.1, 0.22, 0.03, s * 0.12, 0.37, 0.138, ld, { l: L_PLASTER, r: [0, 0, -s * 0.3], jit: 0.05 });
    }
  }, 160, { shadow: true });
  M.head = new PartBatch(S => {
    S.ico(0.19, 0, 0.18, 0, lin, { sc: [1, 1.12, 0.97], l: L_PLASTER, d: 1, smooth: false, uvs: 1 });
    S.box(0.19, 0.09, 0.17, 0, 0.06, 0.02, ld, { l: L_PLASTER, uvs: 0.9 });
    for (const s of [-1, 1]) {
      S.ico(0.06, s * 0.075, 0.215, 0.158, COL.pupil, { sc: [1, 1.02, 0.4], l: L_PLASTER, d: 1, smooth: false, jit: 0 });
      S.ico(0.028, s * 0.073, 0.21, 0.19, COL.ember, { sc: [1, 1.2, 0.4], l: L_PLASTER, d: 1, smooth: false, jit: 0, emis: 1.2 });
      S.box(0.075, 0.02, 0.02, s * 0.075, 0.268, 0.168, COL.pupil, { l: L_PLASTER, r: [0, 0, s * 0.24], jit: 0 });
    }
    S.box(0.05, 0.07, 0.05, 0, 0.155, 0.185, ld, { l: L_PLASTER, jit: 0.05 });
    S.box(0.105, 0.028, 0.02, 0, 0.092, 0.176, COL.mouth, { l: L_PLASTER, jit: 0 });
    S.box(0.3, 0.028, 0.205, 0, 0.285, 0.01, ldd, { l: L_PLASTER, r: [0, 0, 0.13], jit: 0.03 });
    S.box(0.29, 0.024, 0.21, 0, 0.105, 0.02, ld, { l: L_PLASTER, r: [0, 0, -0.08], jit: 0.03 });
    S.box(0.04, 0.19, 0.02, 0.17, 0.12, 0.08, lin, { l: L_PLASTER, r: [0, 0, 0.22], jit: 0.05 });
  }, 160, { shadow: true });
  M.uArm = new PartBatch(S => {
    S.box(0.12, 0.26, 0.12, 0, -0.13, 0, lin, o());
    S.box(0.125, 0.035, 0.125, 0, -0.09, 0, ld, { l: L_PLASTER, jit: 0.04 });
    S.box(0.125, 0.03, 0.125, 0, -0.19, 0, ldd, { l: L_PLASTER, jit: 0.04 });
    S.sph(0.06, 0, -0.27, 0.005, ld, { l: L_PLASTER, w: 6, h: 4, smooth: false });
  }, 192, { shadow: false });
  M.lArm = new PartBatch(S => {
    S.box(0.085, 0.22, 0.085, 0, -0.11, 0, lin, o());
    S.box(0.09, 0.03, 0.09, 0, -0.06, 0, ld, { l: L_PLASTER, jit: 0.04 });
    S.box(0.09, 0.03, 0.09, 0, -0.16, 0, ldd, { l: L_PLASTER, jit: 0.04 });
    S.sph(0.06, 0, -0.24, 0.01, ld, { l: L_PLASTER, w: 6, h: 4, smooth: false });
    for (const x of [-0.026, 0, 0.026]) S.box(0.018, 0.07, 0.02, x, -0.278, 0.018, ldd, { l: L_PLASTER, jit: 0.04 });
  }, 192, { shadow: false });
  M.uLeg = new PartBatch(S => {
    S.box(0.13, 0.33, 0.13, 0, -0.165, 0, lin, o());
    S.box(0.135, 0.032, 0.135, 0, -0.12, 0, ld, { l: L_PLASTER, jit: 0.04 });
    S.box(0.135, 0.03, 0.135, 0, -0.25, 0, ldd, { l: L_PLASTER, jit: 0.04 });
  }, 192, { shadow: false });
  M.lLeg = new PartBatch(S => {
    S.box(0.105, 0.29, 0.105, 0, -0.145, 0, lin, o());
    S.box(0.11, 0.03, 0.11, 0, -0.2, 0, ld, { l: L_PLASTER, jit: 0.04 });
    S.box(0.14, 0.09, 0.25, 0, -0.315, 0.045, ldd, o());
    S.box(0.14, 0.04, 0.07, 0, -0.34, -0.055, ldd, { l: L_PLASTER, jit: 0.04 });
  }, 192, { shadow: false });
}

export const ARMOR: Record<string, any> = {};
export const ARMOR_E: Record<string, any> = {};
export const ARMOR_DEF: Record<string, { model: string; hp?: number; scale: number; color?: number[] }> = {
  cone: { model: '路障', hp: 370, scale: 0.82, color: C(0xa1592a) },
  bucket: { model: '铁桶', hp: 1100, scale: 0.82, color: C(0x9da2a4) },
  hair: { model: '撑杆跳僵尸头发', scale: 0.82 },
  pole: { model: '撑杆跳僵尸撑杆', scale: 0.82 },
  torch: { model: '火把', scale: 0.82 },
  torchOut: { model: '熄灭的火把', scale: 0.82 },
  paper: { model: '报纸', scale: 0.9, color: C(0xd8cfb0) },
  door: { model: '铁栅栏', scale: 0.8, color: C(0x8c969c) },
  helmet: { model: '橄榄球僵尸头盔', scale: 0.82, color: C(0xe8e4d8) },
  vest: { model: '橄榄球僵尸背心', scale: 0.82, color: C(0xe8e4d8) },
};

export function initArmorKits() {
  for (const key in ARMOR_DEF) {
    const def = ARMOR_DEF[key];
    try {
      const m = buildMCModel(def.model, {});
      if (m) ARMOR[key] = m;
    } catch (e) {
      console.warn('armor model failed', def.model, e);
    }
  }
  const door = ARMOR.door;
  if (door) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x7c8794, roughness: 0.55, metalness: 0.35 });
    const bar = (w: number, h: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mat);
      m.position.set(x, y, -0.235);
      m.castShadow = false;
      m.receiveShadow = true;
      door.group.add(m);
    };
    for (const y of [-1.32, -0.75, -0.18, 0.39, 0.72]) bar(1.62, 0.055, 0, y);
    for (const x of [-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78]) bar(0.045, 2.1, x, -0.35);
  }
  {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.78, metalness: 0 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x9a342c, roughness: 0.75, metalness: 0 });
    for (const s of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.27), mat);
      pad.position.set(s * 0.22, 0.4, 0.01);
      pad.castShadow = true;
      pad.receiveShadow = true;
      g.add(pad);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.28), trim);
      edge.position.set(s * 0.22, 0.465, 0.01);
      edge.castShadow = false;
      g.add(edge);
    }
    ARMOR.pads = { group: g };
  }
  {
    const g = new THREE.Group();
    const S = new Soup();
    S.box(0.3, 0.26, 0.3, 0, 0.19, 0.01, COL.dog, { l: L_PLASTER, uvs: 0.6 });
    S.box(0.15, 0.12, 0.27, 0, 0.12, 0.27, COL.dogD, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.08, 0.06, 0.06, 0, 0.14, 0.42, COL.pupil, { jit: 0 });
    S.box(0.19, 0.06, 0.2, 0, 0.055, 0.24, COL.dogD, { l: L_PLASTER, uvs: 0.8 });
    for (const s of [-1, 1]) {
      S.box(0.065, 0.045, 0.025, s * 0.07, 0.225, 0.165, COL.eye, { jit: 0 });
      S.box(0.035, 0.035, 0.03, s * 0.07, 0.215, 0.178, COL.pupil, { jit: 0 });
      S.box(0.08, 0.23, 0.08, s * 0.155, 0.215, -0.01, COL.dogD, { r: [0.12, 0, s * 0.3], l: L_PLASTER, jit: 0.04 });
      S.box(0.03, 0.05, 0.03, s * 0.05, 0.055, 0.4, COL.white, { r: [0, 0, s * 0.18], jit: 0 });
    }
    S.box(0.31, 0.055, 0.31, 0, 0.045, 0.01, COL.cherryD, { l: L_PLASTER, jit: 0 });
    const m = new THREE.Mesh(S.build(), MAT.world);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    ARMOR.dogHead = { group: g };
  }
  {
    const hg = new THREE.Group();
    const HS = new Soup();
    HS.cone(0.29, 0.55, 0, 0.22, -0.03, COL.robe, { n: 8, l: L_PLASTER, jit: 0.03 });
    HS.cyl(0.3, 0.07, 0, -0.04, -0.01, COL.robeD, { n: 8, l: L_PLASTER, jit: 0.02 });
    HS.box(0.19, 0.17, 0.025, 0, 0.17, 0.235, COL.pupil, { l: L_PLASTER, jit: 0 });
    for (const s of [-1, 1]) HS.box(0.045, 0.03, 0.02, s * 0.055, 0.19, 0.25, COL.necro, { emis: 1.4, jit: 0 });
    const hm = new THREE.Mesh(HS.build(), MAT.world);
    hm.castShadow = hm.receiveShadow = true;
    hg.add(hm);
    ARMOR.necroHood = { group: hg };

    const rg = new THREE.Group();
    const RS = new Soup();
    RS.cyl(0.34, 1.02, 0, -0.12, 0, COL.robe, { n: 8, rt: 0.52, l: L_PLASTER, uvs: 0.5 });
    RS.cyl(0.35, 0.055, 0, -0.6, 0, COL.robeD, { n: 8, rt: 0.98, l: L_PLASTER, jit: 0.02 });
    RS.cyl(0.27, 0.16, 0, 0.42, 0, COL.robeD, { n: 8, rt: 0.58, l: L_PLASTER, jit: 0.03 });
    for (const x of [-0.1, 0, 0.1]) RS.box(0.035, 0.1, 0.02, x, 0.02, 0.255, COL.necro, { emis: 0.9, jit: 0 });
    const rm = new THREE.Mesh(RS.build(), MAT.world);
    rm.castShadow = rm.receiveShadow = true;
    rg.add(rm);
    ARMOR.necroRobe = { group: rg };

    const sg = new THREE.Group();
    const SS = new Soup();
    SS.seg([0, 0.02, 0], [0, 1.94, 0], 0.028, 0.018, COL.woodD, { n: 5, l: L_WOOD });
    SS.sph(0.1, 0, 2.02, 0, COL.bone, { l: L_PLASTER, w: 6, h: 4, smooth: false, sc: [1, 1.1, 1] });
    for (const s of [-1, 1]) {
      SS.cone(0.035, 0.12, s * 0.07, 2.12, 0, COL.boneD, { n: 4, l: L_PLASTER, rz: s * -0.35 } as any);
      SS.box(0.05, 0.035, 0.02, s * 0.04, 2.03, 0.085, COL.necro, { emis: 1.5, jit: 0 });
    }
    SS.cyl(0.07, 0.05, 0, 1.78, 0, COL.robeD, { n: 6, l: L_PLASTER });
    const sm = new THREE.Mesh(SS.build(), MAT.world);
    sm.castShadow = sm.receiveShadow = true;
    sg.add(sm);
    const glow = new THREE.Sprite(MAT.glow.clone());
    glow.material.color.setHex(0x7ef29a);
    glow.material.opacity = 0.5;
    glow.position.set(0, 2.1, 0);
    glow.scale.set(0.8, 0.8, 1);
    glow.renderOrder = 4;
    sg.add(glow);
    ARMOR.necroStaff = { group: sg };
  }
  const tintArmor = (key: string, hex: number, mix: number) => {
    const src = ARMOR[key];
    if (!src || !src.group) return;
    const g = src.group.clone(true);
    const mats = new Map();
    const geos = new Map();
    const dest = new THREE.Color(hex), dl = [dest.r, dest.g, dest.b];
    g.traverse((o: any) => {
      if (!o.isMesh) return;
      let geo = geos.get(o.geometry);
      if (!geo) {
        geo = o.geometry.clone();
        const c = geo.attributes.color;
        if (c) for (let i = 0; i < c.count; i++) {
          c.setXYZ(i,
            c.getX(i) + (dl[0] - c.getX(i)) * mix,
            c.getY(i) + (dl[1] - c.getY(i)) * mix,
            c.getZ(i) + (dl[2] - c.getZ(i)) * mix);
        }
        geos.set(o.geometry, geo);
      }
      o.geometry = geo;
      let m = mats.get(o.material);
      if (!m) {
        m = o.material.clone();
        if (m.color) m.color.setHex(0xffffff);
        mats.set(o.material, m);
      }
      o.material = m;
    });
    ARMOR_E[key] = { group: g };
  };
  tintArmor('cone', 0xffd27a, 0.42);
  tintArmor('bucket', 0xffda6e, 0.42);
  tintArmor('hair', 0xffc46a, 0.55);
  tintArmor('pole', 0xffc46a, 0.42);
  tintArmor('dogHead', 0xffc65a, 0.55);
  tintArmor('necroHood', 0xffcf7a, 0.72);
  tintArmor('necroRobe', 0xffcf7a, 0.72);
  tintArmor('necroStaff', 0xffcf7a, 0.5);
}

const _am = new THREE.Matrix4(), _aOff = new THREE.Matrix4().makeTranslation(0, 0.39, 0);
const _aSc = new THREE.Matrix4().makeScale(0.82, 0.82, 0.82);
const _handA = new THREE.Matrix4();
const _handOff = new THREE.Matrix4().makeTranslation(0.02, -0.24, 0.02)
  .multiply(new THREE.Matrix4().makeRotationX(1.32))
  .multiply(new THREE.Matrix4().makeTranslation(0, 0.2, 0));
const _paperOff = new THREE.Matrix4().makeTranslation(0, 0.38, 0.9)
  .multiply(new THREE.Matrix4().makeScale(0.72, 0.72, 0.72));
const _doorOff = new THREE.Matrix4().makeTranslation(0, 1.02, 0.9)
  .multiply(new THREE.Matrix4().makeScale(0.66, 0.66, 0.66));
const _helmetOff = new THREE.Matrix4().makeTranslation(0, 0.18, 0.02)
  .multiply(new THREE.Matrix4().makeScale(0.35, 0.35, 0.35));
const _vestOff = new THREE.Matrix4();
const _dogHeadOff = new THREE.Matrix4().makeTranslation(0, 0, 0.01);
const _hoodOff = new THREE.Matrix4();
const _robeOff = new THREE.Matrix4();
const _staffOff = new THREE.Matrix4().makeTranslation(0.54, 0, 0.06)
  .multiply(new THREE.Matrix4().makeRotationZ(-0.06));

export function attachArmor(z: Zombie, key: string): THREE.Object3D | null {
  const tpl = (z && z.mummy && ARMOR_E[key]) || ARMOR[key];
  if (!tpl) return null;
  const g = tpl.group.clone(true);
  g.matrixAutoUpdate = false;
  g.visible = true;
  R.scene!.add(g);
  return g;
}

export interface ZombieView {
  shadow: THREE.Mesh;
  attachments: THREE.Object3D[];
  byKey: Record<string, THREE.Object3D>;
  armorGroup?: THREE.Object3D;
  torchGroup?: THREE.Object3D;
  torchOutGroup?: THREE.Object3D;
  poleGroup?: THREE.Object3D;
  emberT: number;
}

export function createZombieView(z: Zombie): ZombieView {
  const shadow = makeBlob(1.12, 0.56);
  shadow.position.set(z.x, 0.027, z.z);
  const ss = z.def.render.shadowScale;
  if (ss) shadow.scale.set(ss, ss, ss);
  R.scene!.add(shadow);
  const view: ZombieView = { shadow, attachments: [], byKey: {}, emberT: z.emberT };
  for (const a of z.def.render.attachments || []) {
    const g = attachArmor(z, a.key);
    if (!g) continue;
    g.userData.slot = a.slot || 'head';
    if (a.visible === false) g.visible = false;
    view.attachments.push(g);
    view.byKey[a.key] = g;
  }
  view.armorGroup = view.byKey.cone || view.byKey.bucket || view.byKey.paper || view.byKey.door || view.byKey.helmet;
  view.torchGroup = view.byKey.torch;
  view.torchOutGroup = view.byKey.torchOut;
  view.poleGroup = view.byKey.pole;
  if (view.torchGroup) {
    const gl = new THREE.Sprite(MAT.glow.clone());
    gl.material.color.setHex(0xffa044);
    gl.material.opacity = 0.55;
    gl.position.set(0.44, 0.42, 0.25);
    gl.scale.set(0.95, 0.95, 1);
    gl.renderOrder = 4;
    view.torchGroup.add(gl);
  }
  return view;
}

export function disposeZombieView(view: ZombieView) {
  R.scene!.remove(view.shadow);
  view.shadow.material.dispose();
  for (const g of view.attachments) {
    R.scene!.remove(g);
    g.traverse((o: any) => { if (o.isSprite) o.material.dispose(); });
  }
  view.attachments.length = 0;
}

function rigSkeleton(z: Zombie) {
  const s = z.scale || 1, ph = z.ph, fl = z.flash || 0, tint = z.tint || null;
  const eat = sat(z.eat || 0), fall = z.fall || 0, mv = 1 - eat;
  const sw = Math.sin(ph) * 0.55 * mv, cw = Math.cos(ph);
  const bob = -Math.abs(Math.sin(ph)) * 0.03 * mv;
  const M0 = xf(_M[0], null, z.x, z.y - fall * 0.06, z.z, 0, z.yaw, fall * 1.42, s, s, s);
  const M1 = xf(_M[1], M0, 0, 0.71 + bob, 0, 0, 0, 0);
  ZKIT.skelPelvis.put(M1, fl, tint);
  const M2 = xf(_M[2], M1, 0, 0.04, 0, 0.05 + eat * 0.16 + Math.sin(ph * 0.5) * 0.05 * mv, Math.sin(ph * 0.5) * 0.05 * mv, eat ? Math.sin(z.t * 13) * 0.04 : Math.sin(ph) * 0.05);
  ZKIT.skelTorso.put(M2, fl, tint);
  const M3 = xf(_M[3], M2, 0, 0.5, 0, eat ? 0.32 + Math.sin(z.t * 11) * 0.1 : 0.06 + Math.sin(ph * 0.5) * 0.08, Math.sin(ph * 0.5) * 0.16 * mv, eat ? 0.05 : Math.sin(ph) * 0.06);
  ZKIT.skelHead.put(M3, fl, tint);
  const reach = eat ? -1.52 + Math.sin(z.t * 12) * 0.16 : -1.32 + Math.sin(ph) * 0.1 * mv;
  for (const sd of [1, -1]) {
    const i = sd > 0 ? 4 : 6;
    const M4 = xf(_M[i], M2, sd * 0.235, 0.44, 0, reach, 0, sd * 0.05);
    ZKIT.skelUArm.put(M4, fl, tint);
    const M5 = xf(_M[i + 1], M4, 0, -0.27, 0, -0.22 - eat * 0.1, 0, 0);
    ZKIT.skelLArm.put(M5, fl, tint);
  }
  const kL = Math.max(0, cw) * 0.85 * mv, kR = Math.max(0, -cw) * 0.85 * mv;
  const M10 = xf(_M[10], M1, 0.11, 0, 0, -sw, 0, 0), M11 = xf(_M[11], M10, 0, -0.33, 0, kL, 0, 0);
  const M12 = xf(_M[12], M1, -0.11, 0, 0, sw, 0, 0), M13 = xf(_M[13], M12, 0, -0.33, 0, kR, 0, 0);
  ZKIT.skelULeg.put(M10, fl, tint);
  ZKIT.skelLLeg.put(M11, fl, tint);
  ZKIT.skelULeg.put(M12, fl, tint);
  ZKIT.skelLLeg.put(M13, fl, tint);
}

export function rigZombie(z: Zombie, view: ZombieView) {
  if (z.type === 'skeleton') { rigSkeleton(z); return; }
  const B = z.mummy ? ZKIT.m : ZKIT;
  const s = z.scale || 1, ph = z.ph, fl = z.flash || 0, tint = z.tint || null;
  const eat = sat(z.eat || 0), fall = z.fall || 0, mv = 1 - eat;
  const sw = Math.sin(ph) * 0.55 * mv, cw = Math.cos(ph);
  const bob = -Math.abs(Math.sin(ph)) * 0.03 * mv;
  const M0 = xf(_M[0], null, z.x, z.y - fall * 0.06, z.z, 0, z.yaw, fall * 1.42, s, s, s);
  const M1 = xf(_M[1], M0, 0, 0.71 + bob, 0, 0, 0, 0);
  B.pelvis.put(M1, fl, tint);
  const M2 = xf(_M[2], M1, 0, 0.04, 0, 0.05 + eat * 0.16 + Math.sin(ph * 0.5) * 0.05 * mv, Math.sin(ph * 0.5) * 0.05 * mv, eat ? Math.sin(z.t * 13) * 0.04 : Math.sin(ph) * 0.05);
  B.torso.put(M2, fl, tint);
  const M3 = xf(_M[3], M2, 0, 0.5, 0, eat ? 0.32 + Math.sin(z.t * 11) * 0.1 : 0.06 + Math.sin(ph * 0.5) * 0.08, Math.sin(ph * 0.5) * 0.16 * mv, eat ? 0.05 : Math.sin(ph) * 0.06);
  if (z.type !== 'dog' && z.type !== 'necro') B.head.put(M3, fl, tint);
  const reach = eat ? -1.52 + Math.sin(z.t * 12) * 0.16 : -1.32 + Math.sin(ph) * 0.1 * mv;
  for (const sd of [1, -1]) {
    const i = sd > 0 ? 4 : 6;
    const M4 = xf(_M[i], M2, sd * 0.235, 0.44, 0, reach, 0, sd * 0.05);
    B.uArm.put(M4, fl, tint);
    const M5 = xf(_M[i + 1], M4, 0, -0.27, 0, -0.22 - eat * 0.1, 0, 0);
    B.lArm.put(M5, fl, tint);
  }
  const kL = Math.max(0, cw) * 0.85 * mv, kR = Math.max(0, -cw) * 0.85 * mv;
  const M10 = xf(_M[10], M1, 0.11, 0, 0, -sw, 0, 0), M11 = xf(_M[11], M10, 0, -0.33, 0, kL, 0, 0);
  const M12 = xf(_M[12], M1, -0.11, 0, 0, sw, 0, 0), M13 = xf(_M[13], M12, 0, -0.33, 0, kR, 0, 0);
  B.uLeg.put(M10, fl, tint);
  B.lLeg.put(M11, fl, tint);
  B.uLeg.put(M12, fl, tint);
  B.lLeg.put(M13, fl, tint);
  if (view.attachments.length) {
    _am.copy(M3).multiply(_aOff).multiply(_aSc);
    _handA.copy(_M[5]).multiply(_handOff);
    for (const g of view.attachments) {
      const slot = g.userData.slot;
      if (slot === 'hand') g.matrix.copy(_handA);
      else if (slot === 'paper') g.matrix.copy(_M[2]).multiply(_paperOff);
      else if (slot === 'door') g.matrix.copy(_M[0]).multiply(_doorOff);
      else if (slot === 'helmet') g.matrix.copy(_M[3]).multiply(_helmetOff);
      else if (slot === 'vest') g.matrix.copy(_M[2]).multiply(_vestOff);
      else if (slot === 'doghead') g.matrix.copy(_M[3]).multiply(_dogHeadOff);
      else if (slot === 'necroHood') g.matrix.copy(_M[3]).multiply(_hoodOff);
      else if (slot === 'robe') g.matrix.copy(_M[2]).multiply(_robeOff);
      else if (slot === 'staff') g.matrix.copy(_M[0]).multiply(_staffOff);
      else g.matrix.copy(_am);
      g.matrixWorldNeedsUpdate = true;
    }
  }
}

export function updateZombieView(view: ZombieView, z: Zombie, dt: number) {
  view.shadow.position.set(z.x, 0.027, z.z);
  if (z.dying) view.shadow.material.opacity = Math.max(0, 0.58 * (1 - z.dieT / 1.6));
  if (view.armorGroup) view.armorGroup.visible = z.armor > 0;
  if (view.torchGroup) view.torchGroup.visible = !z.torchOut;
  if (view.torchOutGroup) view.torchOutGroup.visible = z.torchOut;
  if (view.poleGroup && z.vaulted) view.poleGroup.visible = false;
  if (z.type === 'torch' && !z.torchOut && !z.freeze && !z.stun && view.torchGroup) {
    view.emberT -= dt;
    if (view.emberT <= 0) {
      view.emberT = 0.08 + Math.random() * 0.14;
      const m = view.torchGroup.matrix;
      const x = 0.44 * m.elements[0] + 0.62 * m.elements[4] + 0.25 * m.elements[8] + m.elements[12];
      const y = 0.44 * m.elements[1] + 0.62 * m.elements[5] + 0.25 * m.elements[9] + m.elements[13];
      const zz = 0.44 * m.elements[2] + 0.62 * m.elements[6] + 0.25 * m.elements[10] + m.elements[14];
      fxPart(x, y, zz, -0.1 + Math.random() * 0.2, 0.15 + Math.random() * 0.4, -0.1 + Math.random() * 0.2,
        COL.sun[0], COL.sun[1] * 0.6, 0.07, 0.05, 0.55, { glow: true, grav: -0.7 });
    }
  }
}
