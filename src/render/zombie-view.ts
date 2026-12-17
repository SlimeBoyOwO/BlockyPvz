import { buildMCModelParts } from './mcbuild';
import { MC_DATA } from './mcdata';
import * as THREE from 'three';
import type { Zombie } from '../core/types';
import { sat, HPI, TAU } from '../core/math';
import { R, MAT } from './state';
import { COL, C } from './palette';
import { Soup, L_PLASTER, L_WOOD, fxPart } from './gfx';
import { makeBlob } from './scenery';
import { buildMCModel } from './mcbuild';
import * as harborUnits from './harbor-units';
import { westParts, westAccessories } from './west-units';
import { poolAttachments, mechanicalDolphin, diverMask, diverPack, iceCrawler } from './pool-enemies';
import { balloon, pogoStick, clownBox, clownHat, knightHelm, warhorse } from './poolnight-units';
import * as roofUnits from './roof-units';
import { headTrim, captainHat, stageHead, stageJacket, sunCrest, solarStaff, SOLAR_TIP, pharaohMask, pharaohShell } from './zombie-models';
import { makeButterMesh } from './projectile-models';

export class PartBatch {
  static all: PartBatch[] = [];
  cap: number;
  n = 0;
  mesh: THREE.InstancedMesh;
  flash: THREE.InstancedBufferAttribute;
  private geo: THREE.BufferGeometry;
  private mat: THREE.Material;
  private shadow: boolean;

  constructor(build: ((S: Soup) => void) | THREE.Mesh, cap: number, o: { shadow?: boolean } = {}) {
    const S = new Soup();
    if (typeof build === 'function') build(S);
    const geo = typeof build === 'function' ? S.build() : build.geometry.clone().applyMatrix4(build.matrix);
    this.geo = geo;
    this.mat = typeof build === 'function' ? MAT.inst : build.material;
    this.shadow = o.shadow !== false;
    this.cap = cap;
    this.n = 0;
    // Start from the requested capacity; the batch grows on demand so there
    // is no practical cap on the number of visible zombies.
    const m = new THREE.InstancedMesh(geo, this.mat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.flash = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    this.flash.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aFlash', this.flash);
    m.frustumCulled = false;
    m.castShadow = this.shadow;
    m.receiveShadow = true;
    m.count = 0;
    this.mesh = m;
    R.scene!.add(m);
    PartBatch.all.push(this);
  }

  /** Double the instanced batch while preserving everything queued this frame. */
  private grow() {
    const old = this.mesh, oldFlash = this.flash, n = this.n;
    const cap = Math.max(16, this.cap * 2);
    const m = new THREE.InstancedMesh(this.geo, this.mat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.flash = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    this.flash.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aFlash', this.flash);
    (m.instanceMatrix.array as Float32Array).set((old.instanceMatrix.array as Float32Array).subarray(0, n * 16));
    (m.instanceColor.array as Float32Array).set((old.instanceColor!.array as Float32Array).subarray(0, n * 3));
    (this.flash.array as Float32Array).set((oldFlash.array as Float32Array).subarray(0, n));
    m.frustumCulled = false;
    m.castShadow = this.shadow;
    m.receiveShadow = true;
    m.count = 0;
    R.scene!.remove(old);
    old.dispose();
    this.cap = cap;
    this.mesh = m;
    R.scene!.add(m);
  }

  put(mat: THREE.Matrix4, flash = 0, tint: number[] | null = null) {
    if (this.n >= this.cap) this.grow();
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
const west = {} as Record<keyof typeof westParts, PartBatch>;

let SWIM_TPL: THREE.Group | null = null;
function buildSwimRing() {
  const g = new THREE.Group();
  const tube = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.13, 6, 18),
    new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.62 }),
  );
  tube.rotation.x = -HPI;
  tube.castShadow = tube.receiveShadow = true;
  g.add(tube);
  const band = new THREE.MeshStandardMaterial({ color: 0xfff0b0, roughness: 0.72 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.35;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.1), band);
    m.position.set(Math.cos(a) * 0.58, 0, Math.sin(a) * 0.58);
    m.rotation.y = -(a + HPI);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

export function initZKits() {
  if (!SWIM_TPL) SWIM_TPL = buildSwimRing();
  ZKIT.butter = new PartBatch(makeButterMesh(), 160);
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
      S.box(.134, .127, .137, s * .225, .47, 0, coatD, { l: L_PLASTER });
      S.box(0.08, 0.1, 0.025, s * 0.135, 0.19, 0.141, coatD, { l: L_PLASTER, jit: 0.05 });
    }
    S.box(0.2, 0.05, 0.026, 0, 0.52, 0.132, shirt, { l: L_PLASTER, jit: 0.04 });
  }, 160, { shadow: true });
  // Atlas faces look towards -Z. Rotate into the rig's +Z and center at the neck mount.
  const buildSkin = (h: number) => {
    const model = buildMCModelParts([{ t: 'PLAYER_HEAD', h, p: [0, 0, 0], s: [.72,.72,.72], q: [0,1,0,0] }]);
    return model.meshes.map((mesh: THREE.Mesh) => {
      mesh.position.y = .19;
      mesh.updateMatrix();
      const batch = new PartBatch(mesh, 160);
      mesh.geometry.dispose();
      return batch;
    });
  };
  ZKIT.skin = buildSkin(MC_DATA.zombieHead);
  for (const key of Object.keys(westParts) as (keyof typeof westParts)[]) {
    west[key] = new PartBatch(westParts[key], ['hoof','foot','boot'].includes(key) ? 384 : 192);
  }
  ZKIT.rolling = new PartBatch(harborUnits.barrel, 64);
  ZKIT.giantSkin = buildSkin(MC_DATA.giantHead);
  ZKIT.crewHead = new PartBatch(S => headTrim(S, false), 160);

  ZKIT.uArm = new PartBatch(S => {
    S.box(0.12, 0.26, 0.12, 0, -0.13, 0, coat, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.125, 0.04, 0.125, 0, -0.255, 0, coatD, { l: L_PLASTER, uvs: 0.7 });
    S.box(.11, .108, .11, 0, -0.27, 0.005, skin, { l: L_PLASTER });
  }, 192, { shadow: false });
  ZKIT.lArm = new PartBatch(S => {
    S.box(0.085, 0.22, 0.085, 0, -0.11, 0, coat, { l: L_PLASTER, uvs: 0.7 });
    S.box(0.09, 0.035, 0.09, 0, -0.218, 0, coatD, { l: L_PLASTER, uvs: 0.7 });
    S.box(.11, .108, .11, 0, -0.24, 0.01, skinL, { l: L_PLASTER });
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
      S.box(.134, .127, .137, s * .225, .47, 0, ld, { l: L_PLASTER });
      S.box(0.1, 0.22, 0.03, s * 0.12, 0.37, 0.138, ld, { l: L_PLASTER, r: [0, 0, -s * 0.3], jit: 0.05 });
    }
  }, 160, { shadow: true });
  M.head = new PartBatch(S => headTrim(S, true), 160);
  M.uArm = new PartBatch(S => {
    S.box(0.12, 0.26, 0.12, 0, -0.13, 0, lin, o());
    S.box(0.125, 0.035, 0.125, 0, -0.09, 0, ld, { l: L_PLASTER, jit: 0.04 });
    S.box(0.125, 0.03, 0.125, 0, -0.19, 0, ldd, { l: L_PLASTER, jit: 0.04 });
    S.box(.11, .108, .11, 0, -0.27, 0.005, ld, { l: L_PLASTER });
  }, 192, { shadow: false });
  M.lArm = new PartBatch(S => {
    S.box(0.085, 0.22, 0.085, 0, -0.11, 0, lin, o());
    S.box(0.09, 0.03, 0.09, 0, -0.06, 0, ld, { l: L_PLASTER, jit: 0.04 });
    S.box(0.09, 0.03, 0.09, 0, -0.16, 0, ldd, { l: L_PLASTER, jit: 0.04 });
    S.box(.11, .108, .11, 0, -0.24, 0.01, ld, { l: L_PLASTER });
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
let FROZEN_TPL: THREE.Object3D | null = null;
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
  const accessory = (key: string, build: (s: Soup) => void) => {
    const soup = new Soup();
    build(soup);
    const mesh = new THREE.Mesh(soup.build(), MAT.world);
    mesh.castShadow = mesh.receiveShadow = true;
    ARMOR[key] = { group: new THREE.Group().add(mesh) };
  };
  for (const [key, build] of Object.entries(harborUnits)) accessory(key, build);
  for (const [key, build] of Object.entries(westAccessories)) accessory(key, build);
  for (const [key, build] of Object.entries(roofUnits)) accessory(key, build);
  accessory('dolphin', mechanicalDolphin);
  accessory('diver', diverMask);
  accessory('icecar', iceCrawler);
  accessory('balloon', balloon);
  accessory('pogo', pogoStick);
  accessory('clownbox', clownBox);
  accessory('clownhat', clownHat);
  accessory('knighthelm', knightHelm);
  accessory('warhorse', warhorse);
  ZKIT.diverPack = new PartBatch(diverPack, 160);
  accessory('captain', captainHat);
  accessory('dancer', s => stageHead(s, true));
  accessory('backup', s => stageHead(s, false));
  accessory('ra', sunCrest);
  accessory('solarStaff', solarStaff);
  accessory('pharaoh', pharaohMask);
  accessory('slab', s => {
    const sand = C(0xd6ab72), shade = C(0x956443), blue = C(0x167d87), gold = C(0xffc354);
    s.box(1.99,1.24,.22,0,.75,.47,shade);
    for (const d of [-1,1]) {
      s.box(.965,1.18,.09,d*.497,.75,.59,sand);
      s.box(1.99,.11,.32,0,.75+d*.61,.5,gold);
      s.box(1.98,.055,.05,0,.75+d*.49,.65,blue);
      for (let i=0;i<3;i++) s.box(.09,.4-.09*i,.04,d*(.47+i*.17),.76,.66,shade);
    }
    s.box(.48,.48,.06,0,.75,.66,blue,{r:[0,0,.785]});
    s.box(.24,.24,.07,0,.75,.7,gold,{r:[0,0,.785]});
  });
  ZKIT.leadJacket = new PartBatch(s => stageJacket(s, true), 160);
  ZKIT.backupJacket = new PartBatch(s => stageJacket(s, false), 160);
  ZKIT.pharaohShell = new PartBatch(pharaohShell, 160);
  for (const key in ARMOR_DEF) {
    const def = ARMOR_DEF[key];
    try {
      const m = buildMCModel(def.model, {});
      if (m) ARMOR[key] = m;
    } catch (e) {
      console.warn('armor model failed', def.model, e);
    }
  }
  // The pvzData freeze model: flat blue-ice slabs tucked under frozen feet.
  try {
    const m = buildMCModel('冰冻', { scale: 1 });
    if (m) {
      const box = new THREE.Box3().setFromObject(m.group);
      const center = box.getCenter(new THREE.Vector3());
      m.group.position.set(-center.x, -box.min.y, -center.z);
      const wrap = new THREE.Group();
      wrap.add(m.group);
      FROZEN_TPL = wrap;
    }
  } catch (e) {
    console.warn('frozen model failed', e);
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
    S.box(0.39, 0.09, 0.39, 0, 0.36, 0.01, COL.dog, { l: L_PLASTER, uvs: 0.6 });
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
    for (let i = 0; i < 5; i++) {
      const width = .52 - i * .099;
      HS.box(width, .11, width, 0, .38 + i * .11, -.03, COL.robe, { l: L_PLASTER });
    }
    HS.box(.558, .07, .535, 0, -.04, -.01, COL.robeD, { l: L_PLASTER });
    const hm = new THREE.Mesh(HS.build(), MAT.world);
    hm.castShadow = hm.receiveShadow = true;
    hg.add(hm);
    ARMOR.necroHood = { group: hg };

    const rg = new THREE.Group();
    const RS = new Soup();
    for (let i = 0; i < 5; i++) {
      const width = .62 - i * .066;
      RS.box(width, .204, width, 0, -.528 + i * .204, 0, COL.robe, { l: L_PLASTER });
    }
    RS.box(.65, .055, .65, 0, -.6, 0, COL.robeD, { l: L_PLASTER });
    RS.box(.49, .16, .49, 0, .42, 0, COL.robeD, { l: L_PLASTER });
    for (const x of [-0.1, 0, 0.1]) RS.box(0.035, 0.1, 0.02, x, 0.02, 0.255, COL.necro, { emis: 0.9, jit: 0 });
    const rm = new THREE.Mesh(RS.build(), MAT.world);
    rm.castShadow = rm.receiveShadow = true;
    rg.add(rm);
    ARMOR.necroRobe = { group: rg };

    const sg = new THREE.Group();
    const SS = new Soup();
    SS.seg([0, 0.02, 0], [0, 1.94, 0], 0.028, 0.018, COL.woodD, { n: 5, l: L_WOOD });
    SS.box(.18, .196, .16, 0, 2.02, 0, COL.bone, { l: L_PLASTER });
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
// The authored newspaper faces -Z; turn it around its own centre so the printed
// pages face forward (+Z) like the rig, keeping the same held position.
const _paperOff = new THREE.Matrix4().makeTranslation(0, 0.38, 0.9)
  .multiply(new THREE.Matrix4().makeScale(0.72, 0.72, 0.72))
  .multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.625))
  .multiply(new THREE.Matrix4().makeRotationY(Math.PI))
  .multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.625));
const _doorOff = new THREE.Matrix4().makeTranslation(0, 1.02, 0.9)
  .multiply(new THREE.Matrix4().makeScale(0.66, 0.66, 0.66));
// The authored helmet faces +X; the rig and its textured head face +Z.
// Keep the shell outside the enlarged head, with the face guard in front.
const _helmetOff = new THREE.Matrix4().makeTranslation(.045, .37, -.12)
  .multiply(new THREE.Matrix4().makeRotationY(-HPI))
  .multiply(new THREE.Matrix4().makeScale(.72, .72, .72));
const _vestOff = new THREE.Matrix4();
const _dogHeadOff = new THREE.Matrix4().makeTranslation(0, 0, 0.01);
const _hoodOff = new THREE.Matrix4();
const _robeOff = new THREE.Matrix4();
const _staffOff = new THREE.Matrix4().makeTranslation(0.54, 0, 0.06)
  .multiply(new THREE.Matrix4().makeRotationZ(-0.06));


export const SWIM_RING_HEIGHT = .62;
const _swimOff = new THREE.Matrix4().makeTranslation(0, SWIM_RING_HEIGHT, 0.02);

function rigSwim(view: ZombieView, root: THREE.Matrix4) {
  if (!view.swim) return;
  view.swim.matrix.copy(root).multiply(_swimOff);
  view.swim.matrixWorldNeedsUpdate = true;
}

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
  pirate: boolean;
  frontier: boolean;
  swim?: THREE.Object3D;
  shadow: THREE.Mesh;
  attachments: THREE.Object3D[];
  byKey: Record<string, THREE.Object3D>;
  armorGroup?: THREE.Object3D;
  ice?: THREE.Object3D;
  torchGroup?: THREE.Object3D;
  torchOutGroup?: THREE.Object3D;
  poleGroup?: THREE.Object3D;
  solarGlow?: THREE.Sprite;
  storedSun?: number;
  solarPulse?: number;
  emberT: number;
  smokeT?: number;
  cigarTip?: THREE.Vector3;
}

export function createZombieView(z: Zombie, level: number): ZombieView {
  const shadow = makeBlob(1.12, 0.56);
  shadow.position.set(z.x, 0.027, z.z);
  const ss = z.def.render.shadowScale;
  if (ss) shadow.scale.set(ss, ss, ss);
  R.scene!.add(shadow);
  const pirate = level === 4;
  const frontier = level === 5;
  const view: ZombieView = { pirate, frontier, shadow, attachments: [], byKey: {}, emberT: z.emberT };
  if (z.type === 'chick' && !ss) shadow.scale.setScalar(.36);
  if (SWIM_TPL && z.type !== 'dolphin' && z.type !== 'diver') {
    const swim = SWIM_TPL.clone(true);
    swim.visible = false;
    swim.matrixAutoUpdate = false;
    R.scene!.add(swim);
    view.swim = swim;
  }
  const accessories = frontier && z.type === 'giant' ? [
    { key: 'railTie', slot: 'shark', visible: true }, { key: 'passenger', slot: 'passenger', visible: true }
  ] : z.type === 'piano' ? [{ key: 'upright', slot: 'mount', visible: true }]
  : z.type === 'giant' && (level === 3 || level === 6 || level === 7) ? [
    { key: 'workVest', slot: 'coat', visible: true }, { key: 'utilityPole', slot: 'shark', visible: true },
    { key: 'passenger', slot: 'passenger', visible: true }
  ] : pirate && z.type === 'basic'
    ? [{ key: 'captain', slot: 'captain', visible: true }] : z.def.render.attachments ?? poolAttachments[z.type] ?? [];
  for (const a of accessories) {
    const g = attachArmor(z, a.key);
    if (!g) continue;
    g.userData.slot = a.slot || 'head';
    if (a.visible === false) g.visible = false;
    view.attachments.push(g);
    view.byKey[a.key] = g;
  }
  view.armorGroup = view.byKey.slab || view.byKey.carthelm || view.byKey.brickhelm || view.byKey.barrelhelm || view.byKey.pharaoh || view.byKey.cone || view.byKey.bucket || view.byKey.paper || view.byKey.door || view.byKey.ladder || view.byKey.helmet || view.byKey.balloon || view.byKey.knighthelm;
  if (view.byKey.solarStaff) {
    const glow = new THREE.Sprite(MAT.glow.clone());
    glow.material.color.setHex(0xffcb47);
    glow.position.y = SOLAR_TIP;
    glow.renderOrder = 4;
    view.byKey.solarStaff.add(glow);
    view.solarGlow = glow;
  }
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
  if (view.swim) R.scene!.remove(view.swim);
  if (view.ice) R.scene!.remove(view.ice);
}

// Transform copies only. Descendant bones still need the intact pose for skinning.
const fragment = new THREE.Matrix4(), spin = new THREE.Matrix4();
const angles = new THREE.Euler(), pivot = new THREE.Vector3();
function piece(z: Zombie, pose: THREE.Matrix4, bone: number) {
  const loss = (bone === 6 || bone === 7) ? z.armLoss : undefined;
  if (!loss && !z.dying) return pose;
  const age = loss ? z.t - loss.time : z.dieT;
  const t = Math.min(age, 1.25), seed = z.id * 13 + bone * 2.4;
  const head = bone === 3, kick = loss ? loss.impulse : z.deathImpulse ?? 0;
  const speed = kick * (head ? 1.35 : .55) + Math.sin(seed) * 1.45;
  const rise = (head ? 3.3 : 1.9) + .8 * Math.cos(seed);
  const scale = sat((1.35 - age) / .4);
  const center = head ? .19 : bone === 2 ? .24 : bone === 1 ? 0 : -.14;
  pivot.set(0, center, 0).applyMatrix4(pose);
  if (loss) {
    pivot.x += loss.x - z.x;
    pivot.y += loss.y - z.y;
    pivot.z += loss.z - z.z;
  }
  const floor = Math.min(pivot.y, (head ? .19 : .13) * z.scale);
  const air = (rise + Math.sqrt(rise * rise + 22 * (pivot.y - floor))) / 11;
  const bounce = Math.max(0, t - air), travel = Math.min(t, air) + bounce * .22;
  const y = t < air ? pivot.y + rise * t - 5.5 * t * t : floor + Math.max(0, bounce * (1.5 - 5.5 * bounce));
  angles.set(travel * 7 * Math.cos(seed), travel * 4, travel * (speed > 0 ? -6 : 6));
  spin.makeRotationFromEuler(angles);
  fragment.copy(pose).setPosition(0,0,0).premultiply(spin).multiplyScalar(scale);
  const e = fragment.elements;
  e[15] = 1;
  return fragment.setPosition(pivot.x + travel * speed - center * e[4], y - center * e[5],
    pivot.z + travel * Math.cos(seed * 2) * 1.6 - center * e[6]);
}

const headScale = new THREE.Vector3(1.16, 1.16, 1.16);
function drawSkin(z: Zombie, pose: THREE.Matrix4) {
  const skin = z.type === 'giant' ? ZKIT.giantSkin : ZKIT.skin;
  const m = piece(z, pose, 3);
  for (const batch of skin) batch.put(m, z.flash, z.tint);
}

function drawButter(z: Zombie, headPose: THREE.Matrix4) {
  if (!z.butterT || z.butterT <= 0 || z.dying || !ZKIT.butter) return;
  // Head-local +Z is the facing direction (screen-left for walking zombies):
  // rest the butter on the upper-left of the head with a slight tilt.
  xf(_M[17], headPose, 0.03, 0.5, 0.26, 0.45, 0.32, -0.3, 0.6, 0.6, 0.6);
  ZKIT.butter.put(piece(z, _M[17], 3), z.flash);
}

function rigSkeleton(z: Zombie, view: ZombieView, offsetY: number) {
  const s = z.scale || 1, ph = z.ph, fl = z.flash || 0, tint = z.tint || null;
  const eat = sat(z.eat || 0), fall = z.fall || 0, mv = 1 - eat;
  const sw = Math.sin(ph) * 0.55 * mv, cw = Math.cos(ph);
  const bob = -Math.abs(Math.sin(ph)) * 0.03 * mv;
  const M0 = xf(_M[0], null, z.x, z.y + offsetY - fall * 0.06, z.z, 0, z.yaw, fall * 1.42, s, s, s);
  const M1 = xf(_M[1], M0, 0, 0.71 + bob, 0, 0, 0, 0);
  ZKIT.skelPelvis.put(piece(z, M1, 1), fl, tint);
  const M2 = xf(_M[2], M1, 0, 0.04, 0, 0.05 + eat * 0.16 + Math.sin(ph * 0.5) * 0.05 * mv, Math.sin(ph * 0.5) * 0.05 * mv, eat ? Math.sin(z.t * 13) * 0.04 : Math.sin(ph) * 0.05);
  ZKIT.skelTorso.put(piece(z, M2, 2), fl, tint);
  const M3 = xf(_M[3], M2, 0, 0.5, 0, eat ? 0.32 + Math.sin(z.t * 11) * 0.1 : 0.06 + Math.sin(ph * 0.5) * 0.08, Math.sin(ph * 0.5) * 0.16 * mv, eat ? 0.05 : Math.sin(ph) * 0.06);
  M3.scale(headScale);
  drawSkin(z, M3);
  drawButter(z, M3);
  const reach = eat ? -1.52 + Math.sin(z.t * 12) * 0.16 : -1.32 + Math.sin(ph) * 0.1 * mv;
  for (const sd of [1, -1]) {
    const i = sd > 0 ? 4 : 6;
    if (sd < 0 && z.armLoss && z.t - z.armLoss.time >= 1.35) continue;
    const M4 = xf(_M[i], M2, sd * 0.235, 0.44, 0, reach, 0, sd * 0.05);
    ZKIT.skelUArm.put(piece(z, M4, i), fl, tint);
    const M5 = xf(_M[i + 1], M4, 0, -0.27, 0, -0.22 - eat * 0.1, 0, 0);
    ZKIT.skelLArm.put(piece(z, M5, i + 1), fl, tint);
  }
  const kL = Math.max(0, cw) * 0.85 * mv, kR = Math.max(0, -cw) * 0.85 * mv;
  const M10 = xf(_M[10], M1, 0.11, 0, 0, -sw, 0, 0), M11 = xf(_M[11], M10, 0, -0.33, 0, kL, 0, 0);
  const M12 = xf(_M[12], M1, -0.11, 0, 0, sw, 0, 0), M13 = xf(_M[13], M12, 0, -0.33, 0, kR, 0, 0);
  ZKIT.skelULeg.put(piece(z, M10, 10), fl, tint);
  ZKIT.skelLLeg.put(piece(z, M11, 11), fl, tint);
  ZKIT.skelULeg.put(piece(z, M12, 12), fl, tint);
  ZKIT.skelLLeg.put(piece(z, M13, 13), fl, tint);
  rigSwim(view, M0);
}

export function drawCart(x: number, z: number) {
  west.cart.put(_M[0].makeTranslation(x, 0, z));
}
export function drawWestShot(x: number, z: number) {
  west.streak.put(_M[0].makeTranslation(x, 1.04, z));
}
export function drawBarrel(x: number, z: number) {
  ZKIT.rolling.put(xf(_M[0], null, x, .58, z, 0, -HPI, 0).multiply(_M[1].makeRotationX(-x / .58)));
}

const _gsGunOff = new THREE.Matrix4()
  .makeTranslation(.02, -.26, .03)
  .multiply(new THREE.Matrix4().makeRotationX(1.28))
  .multiply(new THREE.Matrix4().makeTranslation(0, .2, 0))
  .multiply(new THREE.Matrix4().makeScale(1.22, 1.22, 1.22));

/** Gunslinger's bespoke rig: serape poncho, sombrero, mustache, cigar and swagger. */
function rigGunslinger(z: Zombie, view: ZombieView, offsetY: number) {
  const s = z.scale || 1, ph = z.ph, fl = z.flash || 0, tint = z.tint || null;
  const eat = sat(z.eat || 0), fall = z.fall || 0, mv = 1 - eat;
  const g = z.gunslinger;
  const aiming = !!g && !z.dying;
  let recoil = 0;
  if (g && g.phase === 'fire') {
    const since = g.t - (g.nextAt - 1);
    recoil = Math.max(0, Math.min(1, 1 - Math.max(0, since) / 0.2));
  }
  const sw = Math.sin(ph) * .62 * mv, cw = Math.cos(ph);
  const bob = -Math.abs(Math.sin(ph)) * .04 * mv;
  const sway = Math.sin(ph) * mv;
  const M0 = xf(_M[0], null, z.x, z.y + offsetY - fall * .06, z.z, 0, z.yaw, fall * 1.42, s, s, s);
  const M1 = xf(_M[1], M0, .025 * sway, .75 + bob + .03 * recoil, 0, 0, 0, .05 * sway);
  west.gsPelvis.put(piece(z, M1, 1), fl, tint);
  const M2 = xf(_M[2], M1, 0, .03, 0,
    .05 + .13 * eat + Math.sin(ph * .5) * .04 * mv - .04 * recoil,
    Math.sin(ph * .5) * .09 * mv, .045 * sway);
  west.gsTorso.put(piece(z, M2, 2), fl, tint);
  const M3 = xf(_M[3], M2, 0, .58, 0,
    eat ? .3 + Math.sin(z.t * 11) * .1 : .05 + Math.sin(ph * .5) * .05 - .05 * recoil,
    Math.sin(ph * .5) * .11 * mv, eat ? .05 : Math.sin(ph) * .05, 1.08, 1.08, 1.08);
  west.gsHead.put(piece(z, M3, 3), fl, tint);
  drawButter(z, M3);
  if (!view.cigarTip) view.cigarTip = new THREE.Vector3();
  view.cigarTip.set(.09, .15, .76).applyMatrix4(M3);

  let rUx: number, rUz: number, rLx: number, lUx: number, lUz: number, lLx: number;
  if (aiming) {
    rUx = -1.36 - .05 * Math.sin(z.t * 2.2) - .24 * recoil;
    rUz = -.08;
    rLx = -.12;
    lUx = -.15;
    lUz = -.55;
    lLx = -1.15;
  } else {
    rUx = -.02 + sw * .28;
    rUz = -.06;
    rLx = -.42;
    lUx = -.04 - sw * .55;
    lUz = .07;
    lLx = -.5 - Math.max(0, -sw) * .25;
  }
  const M4 = xf(_M[4], M2, .29, .46, .01, rUx, 0, rUz);
  const M5 = xf(_M[5], M4, 0, -.27, 0, rLx, 0, 0);
  west.gsArmU.put(piece(z, M4, 4), fl, tint);
  west.gsArmL.put(piece(z, M5, 5), fl, tint);
  const M6 = xf(_M[6], M2, -.29, .46, .01, lUx, 0, lUz);
  const M7 = xf(_M[7], M6, 0, -.27, 0, lLx, 0, 0);
  west.gsArmU.put(piece(z, M6, 6), fl, tint);
  west.gsArmL.put(piece(z, M7, 7), fl, tint);

  const kL = Math.max(0, cw) * .85 * mv;
  const kR = Math.max(0, -cw) * .85 * mv;
  const M10 = xf(_M[10], M1, .115, 0, 0, -sw, 0, 0);
  const M11 = xf(_M[11], M10, 0, -.36, 0, kL, 0, 0);
  const M12 = xf(_M[12], M1, -.115, 0, 0, sw, 0, 0);
  const M13 = xf(_M[13], M12, 0, -.36, 0, kR, 0, 0);
  west.gsLeg.put(piece(z, M10, 10), fl, tint);
  west.gsBoot.put(piece(z, M11, 11), fl, tint);
  west.gsLeg.put(piece(z, M12, 12), fl, tint);
  west.gsBoot.put(piece(z, M13, 13), fl, tint);

  for (const att of view.attachments) {
    if (att !== view.byKey.sixgun) continue;
    att.matrix.copy(M5).multiply(_gsGunOff);
    if (z.dying) att.matrix.copy(piece(z, att.matrix, 5));
    att.matrixWorldNeedsUpdate = true;
  }
  rigSwim(view, M0);
}

export function rigZombie(z: Zombie, view: ZombieView, offsetY = 0) {
  if (z.type === 'skeleton') { rigSkeleton(z, view, offsetY); return; }
  if (z.type === 'revolver') { rigGunslinger(z, view, offsetY); return; }
  const B = z.mummy ? ZKIT.m : ZKIT;
  const s = z.scale || 1, ph = z.ph, fl = z.flash || 0, tint = z.tint || null;
  const eat = sat(z.eat || 0), fall = z.fall || 0, mv = 1 - eat;
  const sw = Math.sin(ph) * 0.55 * mv, cw = Math.cos(ph);
  const giant = z.type === 'giant';
  const t = z.slam?.time ?? 0;
  const lift = Math.sin(sat(t / .56) * Math.PI / 2) * (1 - sat((t - .56) / .24) ** 2);
  const slam = sat((t - .56) / .24) ** 2 * (1 - sat((t - .94) / .66));
  const toss = Math.sin(sat((z.throwTime ?? 0) / .98) * Math.PI);
  const pogoRig = !!view.byKey.pogo && !z.pogoLost && !z.dying;
  const bob = pogoRig ? 0 : -Math.abs(Math.sin(ph)) * (giant ? .066 : .03) * mv - .16 * slam;
  const yaw = z.type === 'miner' && z.reverse ? HPI : z.yaw;
  const groove = z.danceTime !== undefined && !z.dying && z.stun <= 0 && z.freeze <= 0 ? Math.sin(z.t * 4 * Math.PI) : 0;
  const M0 = xf(_M[0], null, z.x, z.y + offsetY - fall * .06 + .12 * Math.abs(groove), z.z, 0, yaw + groove * .13, fall * 1.42, s, s, s);
  const mounted = z.type === 'bull';
  const joustRider = z.type === 'joust';
  if (joustRider && !z.carryingImp) {
    // The thrown rider is gone; the horse is now an independent zombie.
    const gallop = Math.sin(ph * 2) * .045 * mv;
    for (const g of view.attachments) {
      if (g === view.byKey.warhorse) {
        xf(g.matrix, M0, 0, Math.abs(Math.sin(ph)) * .065 * mv, 0, gallop * .55, 0, gallop);
        if (z.dying) g.matrix.copy(piece(z, g.matrix, 8));
        g.matrixWorldNeedsUpdate = true;
      }
    }
    rigSwim(view, M0);
    return;
  }
  if (z.type === 'miner' && z.burrowing) {
    // The buried rig is below the board. Anchor the moving soil at ground level.
    const lift = .055 + .045 * Math.sin(z.t * 19);
    xf(M0, null, z.x, lift, z.z, 0, yaw, 0, s, s, s);
    west.dirt.put(piece(z, xf(_M[1], M0, 0, 0, 0, 0, 0, 0, 1.2, 1.28, 1.32), 1), fl, tint);
    west.lamp.put(piece(z, xf(_M[1], M0, 0, -.19 + .035 * cw, 0, .11 * sw, 0, .1 * cw), 3), fl, tint);
    return;
  }
  if (z.type === 'chick' || mounted) {
    const body = xf(_M[14], M0, 0, Math.abs(sw) * .085, 0, .08 * sw + .14 * eat, 0, .055 * cw);
    (mounted ? west.bull : west.chicken).put(piece(z, body, 2), fl, tint);
    for (const d of [-1,1]) {
      if (mounted) {
        for (const end of [-1,1]) {
          const leg = xf(_M[15], body, d*.227, .526, end*.363-.045, d*end*sw*.84, 0, 0);
          west.hoof.put(piece(z, leg, 12 + d + 2*end), fl, tint);
        }
      } else {
        const leg = xf(_M[15], body, d*.093, .221, 0, d*sw*1.48, 0, 0);
        west.foot.put(piece(z, leg, 11 + d), fl, tint);
      }
    }
    if (!mounted || !z.carryingImp) return;
    xf(M0, body, 0, .73, -.18, 0, 0, 0, .57, .57, .57);
  }
  const M1 = xf(_M[1], M0, 0, 0.71 + bob + (pogoRig ? .02 : 0), 0, 0, 0, 0);
  const riding = mounted || joustRider || (!!view.byKey.dolphin && !z.vaulted);
  const driving = !!view.byKey.icecar || !!view.byKey.impcannon || !!view.byKey.bballcart;
  if (view.byKey.rope) view.byKey.rope.visible = !z.vaulted && !z.dying && !(z.misstep && z.vaultT > 4.125);

  const seated = riding || driving;
  if (view.byKey.dolphin) view.byKey.dolphin.visible = riding;
  if (seated) xf(M1, M0, 0, .71, 0, 0, 0, 0);
  const swingDance = z.danceTime !== undefined && !z.dying && z.stun <= 0 && z.freeze <= 0;
  const lead = !!view.byKey.dancer, dancing = lead || !!view.byKey.backup || swingDance;
  const armored = !!view.byKey.pharaoh && z.armor > 0;
  const beat = swingDance ? groove : dancing ? Math.sin(ph * 1.5) * mv : 0;
  if (dancing) xf(M1, M0, .074 * beat, .71 - .076 * Math.abs(beat), 0, 0, -.19 * beat, 0);
  B.pelvis.put(piece(z, M1, 1), fl, tint);
  const M2 = xf(_M[2], M1, 0, 0.04, 0, 0.05 + eat * 0.16 + Math.sin(ph * 0.5) * 0.05 * mv, Math.sin(ph * 0.5) * 0.05 * mv, eat ? Math.sin(z.t * 13) * 0.04 : Math.sin(ph) * 0.05);
  if (dancing) xf(M2, M1, 0, .04, 0, .07 + .16 * eat, .41 * beat, .18 * beat);
  if (armored) xf(M2, M1, 0, .04, 0, .04 + .18 * eat, 0, .065 * sw);
  if (view.byKey.solarStaff) xf(M2, M1, 0, .04, 0, .04, 0, 0);
  if (seated) xf(M2, M1, 0, .04, 0, riding ? .21 : .035, 0, 0);
  if (giant) {
    xf(M2, M1, 0, .04, .015, .16 - .42 * lift + .52 * slam + .27 * toss,
      .15 * Math.sin(ph) - .22 * lift, -.08 * Math.cos(ph) + .11 * slam, 1.26, 1, 1.14);
  }
  if (view.byKey.diver) ZKIT.diverPack.put(piece(z, M2, 2), fl, tint);
  const frontier = view.frontier && (!dancing || swingDance) && !armored;
  const torso = frontier ? giant ? west.railVest : z.type === 'piano' ? west.showVest
    : z.type === 'flock' ? west.keeper : z.type === 'miner' ? west.minerVest : west.vest
    : lead ? ZKIT.leadJacket : dancing ? ZKIT.backupJacket : armored ? ZKIT.pharaohShell : B.torso;
  torso.put(piece(z, M2, 2), fl, tint);
  const M3 = xf(_M[3], M2, 0, 0.5, 0, eat ? 0.32 + Math.sin(z.t * 11) * 0.1 : 0.06 + Math.sin(ph * 0.5) * 0.08, Math.sin(ph * 0.5) * 0.16 * mv, eat ? 0.05 : Math.sin(ph) * 0.06);
  if (giant) xf(M3, M2, 0, .49, .075, -.12 - .23 * slam, .05 * sw, 0, .88, 1.08, .94);
  if (z.surfacedAt !== undefined && z.stun > 0 && !z.dying) {
    const age = z.t - z.surfacedAt;
    const strength = Math.max(0, Math.min(1, age * 6, (5 - age) * 3));
    xf(M3, M2, 0, .5, 0, -strength * (.55 + .09 * Math.sin(age * 8)),
      strength * .58 * Math.sin(age * 11), strength * .16 * Math.cos(age * 11));
  }
  M3.scale(headScale);
  drawSkin(z, M3);
  if (frontier && !view.byKey.hair && !view.byKey.helmet &&
      !(z.armor > 0 && (view.byKey.carthelm || view.byKey.cone || view.byKey.bucket))) {
    const hat = giant ? west.railHat : z.type === 'piano' ? west.showHat : z.type === 'miner' ? west.lamp
      : z.type === 'flock' || mounted ? west.ranchHat : west.stetson;
    hat.put(piece(z, M3, 3), fl, tint);
  }
  if (view.pirate && z.type !== 'giant') ZKIT.crewHead.put(piece(z, M3, 3), fl, tint);
  if (z.mummy) B.head.put(piece(z, M3, 3), fl, tint);
  drawButter(z, M3);
  const reach = eat ? -1.52 + Math.sin(z.t * 12) * 0.16 : -1.32 + Math.sin(ph) * 0.1 * mv;
  for (const sd of [1, -1]) {
    const i = sd > 0 ? 4 : 6;
    if (sd < 0 && z.armLoss && z.t - z.armLoss.time >= 1.35) continue;
    const M4 = xf(_M[i], M2, sd * 0.235, 0.44, 0, reach, 0, sd * 0.05);
    let elbow = -.22 - eat * .1;
    if (seated) {
      xf(M4, M2, sd * .235, .44, 0, riding ? -.75 : -.82, 0, 0);
      elbow = riding ? -.42 : -.58;
    } else if (view.byKey.upright) {
      xf(M4, M2, sd*.235, .44, 0, -.78, 0, sd*.05);
      elbow = -.41 + .095 * sd * cw;
    } else if (dancing) {
      const swing = lead ? sd * beat : Math.abs(beat);
      xf(M4, M2, sd * .235, .44, 0, reach * eat - .38 * mv, 0, sd * (.05 + 1.12 * mv + .94 * swing));
      elbow -= .82 * mv;
    } else if (giant) {
      const reach = sd === 1 ? -1.13 - 1.43 * lift + .12 * slam + .12 * sw : -.48 + sw - .95 * lift;
      xf(M4, M2, sd * .31, .43, 0, reach, 0, sd * .18, 1.46, 1.16, 1.45);
      elbow = sd === 1 ? -.38 - .46 * lift + .26 * slam : -.42;
    } else if (view.byKey.solarStaff && sd === 1) {
      xf(M4, M2, .235, .44, 0, -1.08, 0, .36);
      elbow = -.76;
    } else if (armored) {
      xf(M4, M2, sd * .285, .425, 0, reach * eat - .58 * mv, 0, sd * .22);
      elbow -= .86 * mv;
    }
    B.uArm.put(piece(z, M4, i), fl, tint);
    const M5 = xf(_M[i + 1], M4, 0, -0.27, 0, elbow, 0, 0);
    B.lArm.put(piece(z, M5, i + 1), fl, tint);
  }
  const kL = pogoRig ? 0 : Math.max(0, cw) * 0.85 * mv;
  const kR = pogoRig ? 0 : Math.max(0, -cw) * 0.85 * mv;
  const legSw = pogoRig ? .34 : sw;
  const M10 = xf(_M[10], M1, 0.11, 0, 0, -legSw, 0, 0), M11 = xf(_M[11], M10, 0, -0.33, 0, kL, 0, 0);
  const M12 = xf(_M[12], M1, -0.11, 0, 0, legSw, 0, 0), M13 = xf(_M[13], M12, 0, -0.33, 0, kR, 0, 0);
  if (seated) {
    for (const side of [-1, 1]) {
      const i = side > 0 ? 10 : 12;
      xf(_M[i], M1, side * .15, 0, 0, -1.08, 0, side * (mounted ? 1.19 : .56));
      xf(_M[i + 1], _M[i], 0, -.33, 0, 1.32, 0, 0);
    }
  }
  const boot = frontier ? west.boot : B.lLeg;
  B.uLeg.put(piece(z, M10, 10), fl, tint);
  boot.put(piece(z, M11, 11), fl, tint);
  B.uLeg.put(piece(z, M12, 12), fl, tint);
  boot.put(piece(z, M13, 13), fl, tint);
  if (view.attachments.length) {
    _am.copy(M3).multiply(_aOff).multiply(_aSc);
    _handA.copy(_M[5]).multiply(_handOff);
    for (const g of view.attachments) {
      const slot = g.userData.slot;
      if (g === view.byKey.gentlemanUmbrella) {
        // Snap the whole umbrella open on a deflection, echoing the umbrella leaf.
        const alive = (z.umbrellaCharges ?? 0) > 0;
        g.visible = alive;
        if (!alive) { g.matrixWorldNeedsUpdate = true; continue; }
        let open = 0;
        if (z.umbrellaOpenAt !== undefined) {
          const elapsed = z.t - z.umbrellaOpenAt;
          if (elapsed >= 0 && elapsed <= .62) {
            const rise = Math.min(1, elapsed / .13);
            const ease = 1 - Math.pow(1 - rise, 3);
            const back = Math.min(1, Math.max(0, (elapsed - .36) / .24));
            const settle = back * back * (3 - 2 * back);
            const overshoot = 1 + .14 * Math.sin(Math.min(1, elapsed / .62) * Math.PI);
            open = ease * (1 - settle) * overshoot;
          }
        }
        xf(g.matrix, M2, 0, open * .05, 0, 0, 0, -open * .14, 1 + open * .12, 1 + open * .05, 1 + open * .12);
        if (z.dying) g.matrix.copy(piece(z, g.matrix, 2));
        g.matrixWorldNeedsUpdate = true;
        continue;
      }
      if (g === view.byKey.rope) {
        const dy = 13 - z.y - 1.35 * s, dz = z.x - 10 - .29 * s;
        xf(g.matrix, M0, 0, 1.35, .29, Math.atan2(dz, dy), 0, 0, 1, Math.hypot(dy,dz) / s, 1);
      } else if (g === view.byKey.gull) xf(g.matrix, M0, 0, 0, 0, 0, 0, Math.sin(z.t * 4) * .034);
      else if (slot === 'balloon') xf(g.matrix, M0, 0, 2.2 + Math.sin(z.t * 2.2) * .07, 0, 0, 0, Math.sin(z.t * 1.3) * .03);
      else if (slot === 'pogo') xf(g.matrix, M0, 0, 0, .26, 0, 0, 0);
      else if (slot === 'ladderCarry') xf(g.matrix, M0, 0, .07, .30, .07, HPI, .04, .94, .94, .94);
      else if (slot === 'mount') g.matrix.copy(M0);
      else if (slot === 'captain' || slot === 'headLocal') g.matrix.copy(M3);
      // At yaw -π/2 the tip is (-.46, SOLAR_TIP, .39) * scale from the root.
      else if (slot === 'solarStaff') xf(g.matrix, M0, .39, 0, .46, 0, 0, 0);
      else if (slot === 'coat') g.matrix.copy(M2);
      else if (slot === 'shark') {
        xf(g.matrix, _M[5], 0, -.24, .02, .86 + .17 * lift - .23 * slam, 0, 0, .8, .9, .88);
        if (slam && z.slam) {
          // Rotate around the grip so the descending tip meets the target lane.
          const grip = new THREE.Vector3().setFromMatrixPosition(g.matrix);
          const aim = new THREE.Vector3(z.slam.target.x, .16, z.slam.target.z).sub(grip);
          const axis = new THREE.Vector3().setFromMatrixColumn(g.matrix, 2);
          const contact = view.byKey.utilityPole || view.byKey.railTie ? 1.1 : .94;
          const distance = Math.min(aim.length(), axis.length() * contact);
          // Slide the grip back along the shaft on close strikes, keeping its length fixed.
          grip.addScaledVector(aim.clone().normalize(), (distance - axis.length() * contact) * slam);
          const correction = new THREE.Quaternion().setFromUnitVectors(axis.normalize(), aim.normalize());
          const rotation = new THREE.Quaternion().slerp(correction, slam);
          g.matrix.setPosition(0, 0, 0).premultiply(_M[16].makeRotationFromQuaternion(rotation)).setPosition(grip);
        }
      } else if (slot === 'passenger') {
        g.visible = !!z.carryingImp;
        if (!g.visible) continue;
        const arc = sat((z.throwTime ?? 0) / .52);
        xf(g.matrix, M2, 0, .47 + .41 * arc, -.32 + .46 * arc * arc, -.18 + arc, 0, 0);
        const head = xf(_M[15], g.matrix, 0, .096, 0, 0, 0, 0, .55, .55, .55);
        for (const batch of ZKIT.skin) batch.put(piece(z, head, 8), fl, tint);
        if (frontier) west.ranchHat.put(piece(z, head, 8), fl, tint);
      }
      else if (slot === 'hand') g.matrix.copy(_handA);
      else if (slot === 'paper') g.matrix.copy(_M[2]).multiply(_paperOff);
      else if (slot === 'door') g.matrix.copy(_M[0]).multiply(_doorOff);
      else if (slot === 'helmet') g.matrix.copy(_M[3]).multiply(_helmetOff);
      else if (slot === 'vest') g.matrix.copy(_M[2]).multiply(_vestOff);
      else if (slot === 'doghead') g.matrix.copy(_M[3]).multiply(_dogHeadOff);
      else if (slot === 'necroHood') g.matrix.copy(_M[3]).multiply(_hoodOff);
      else if (slot === 'robe') g.matrix.copy(_M[2]).multiply(_robeOff);
      else if (slot === 'staff') g.matrix.copy(_M[0]).multiply(_staffOff);
      else g.matrix.copy(_am);
      if (z.dying) {
        const bone = ['captain','headLocal','head','helmet','doghead','necroHood'].includes(slot) ? 3
          : ['coat','vest','robe'].includes(slot) ? 2 : 8;
        g.matrix.copy(piece(z, g.matrix, bone));
      }
      g.matrixWorldNeedsUpdate = true;
    }
  }
  rigSwim(view, M0);
}

/** Shows the pvzData ice model under zombies frozen solid by ice plants. */
export function updateZombieIce(view: ZombieView, z: Zombie, y: number) {
  const show = z.freeze > 0 && !z.dying && !z.dead && !z.burrowing && !z.submerged;
  if (!show) {
    if (view.ice) view.ice.visible = false;
    return;
  }
  if (!view.ice) {
    if (!FROZEN_TPL) return;
    view.ice = FROZEN_TPL.clone(true);
    view.ice.traverse((o: any) => {
      if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; }
    });
    R.scene!.add(view.ice);
  }
  view.ice.visible = true;
  view.ice.position.set(z.x, y, z.z);
  view.ice.rotation.y = z.yaw || 0;
  const sc = Math.max(0.85, Math.min(1.45, z.scale || 1));
  view.ice.scale.setScalar(sc);
}

export function updateZombieView(view: ZombieView, z: Zombie & { stolenSun?: number }, dt: number, water = false) {
  if (view.swim) view.swim.visible = water && !z.dying && z.type !== 'balloon';
  if (z.dying) {
    view.shadow.visible = false;
    if (z.dieT >= 1.35) for (const g of view.attachments) g.visible = false;
    return;
  }
  view.shadow.position.set(z.x, 0.027, z.z);
  if (view.solarGlow) {
    const sun = z.stolenSun ?? 0;
    const pulse = sun > (view.storedSun ?? 0) ? 1 : Math.max(0, (view.solarPulse ?? 0) - dt * 2);
    view.solarPulse = pulse;
    view.storedSun = sun;
    const size = .42 + (sun > 0 ? .28 : 0) + .62 * pulse + .06 * Math.sin(z.t * 6);
    view.solarGlow.scale.set(size, size, 1);
    view.solarGlow.material.opacity = .47 + .5 * pulse;
  }
  if (view.armorGroup) view.armorGroup.visible = z.armor > 0;
  if (view.byKey.pogo) view.byKey.pogo.visible = !z.pogoLost;
  if (view.byKey.ladder && z.type === 'ladder') view.byKey.ladder.visible = !!z.hasLadder;
  if (view.byKey.gentlemanUmbrella) view.byKey.gentlemanUmbrella.visible = (z.umbrellaCharges ?? 0) > 0;
  if (view.byKey.knighthelm && z.type === 'joust') view.byKey.knighthelm.visible = !!z.carryingImp && z.armor > 0;
  if (view.torchGroup) view.torchGroup.visible = !z.torchOut;
  if (view.torchOutGroup) view.torchOutGroup.visible = z.torchOut;
  if (view.poleGroup && z.vaulted) view.poleGroup.visible = false;
  if (view.cigarTip && !z.dying) {
    view.smokeT = (view.smokeT ?? 0) - dt;
    if (view.smokeT <= 0) {
      view.smokeT = 0.055 + Math.random() * 0.055;
      const tip = view.cigarTip;
      const g = 0.3 + Math.random() * 0.17;
      fxPart(
        tip.x + (Math.random() - .5) * .05, tip.y + Math.random() * .03, tip.z + (Math.random() - .5) * .05,
        -.1 + Math.random() * .2, .5 + Math.random() * .4, -.1 + Math.random() * .2,
        g, g, g + .04, .11 + Math.random() * .1, 1.5 + Math.random() * .9,
        { grav: -.18, drag: .75 },
      );
      if (Math.random() < .32) {
        fxPart(tip.x, tip.y, tip.z, (Math.random() - .5) * .35, .4 + Math.random() * .35, (Math.random() - .5) * .35,
          1, .58, .15, .055, .55, { glow: true, grav: -.1 });
      }
    }
  }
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
