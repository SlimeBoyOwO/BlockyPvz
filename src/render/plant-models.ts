import * as THREE from 'three';
import type { Plant } from '../core/types';
import { HASH } from '../core/hash';
import { HPI, PI, TAU } from '../core/math';
import { R, MAT } from './state';
import { COL } from './palette';
import { Soup, L_EARTH, L_LEAF, L_PLASTER } from './gfx';
import { buildMCModel, buildMCModelParts } from './mcbuild';
import { makeBlob } from './scenery';
import { CAM } from './camera';

export const PGEO: Record<string, THREE.BufferGeometry> = {};
export const MC_TEMPLATE: Record<string, any> = {};
export const MC_PLANT: Record<string, { name: string; scale: number; headParts: number[]; pivot: number[] }> = {
  pea: { name: '豌豆射手', scale: 0.74, headParts: [5], pivot: [0, 1.5, 0] },
  sun: { name: '向日葵', scale: 0.8, headParts: [5], pivot: [0, 1.375, 0] },
  wall: { name: '坚果墙', scale: 0.95, headParts: [0], pivot: [0, 1, 0] },
  potato: { name: '土豆地雷', scale: 1.0, headParts: [1], pivot: [0, 0.438, 0] },
  ice: { name: '冰冻生菜', scale: 1.0, headParts: [0], pivot: [0, 0.603, 0] },
  cherry: { name: '樱桃炸弹', scale: 0.95, headParts: [0, 1, 2, 3, 4], pivot: [0, 0.75, 0] },
  repeater: { name: '双发射手', scale: 0.74, headParts: [5], pivot: [0, 1.5, 0] },
  snowpea: { name: '寒冰射手', scale: 0.74, headParts: [5], pivot: [0, 1.5, 0] },
  chomp: { name: '大嘴花', scale: 0.8, headParts: [4], pivot: [0, 1.625, 0] },
  bonk: { name: '菜问', scale: 0.92, headParts: [0], pivot: [0, 0.82, 0] },
  cabbage: { name: '卷心菜投手', scale: 0.9, headParts: [0], pivot: [0, 0.75, 0] },
  kernel: { name: '玉米投手', scale: 0.9, headParts: [2], pivot: [0, 0.875, 0] },
  melon: { name: '西瓜投手', scale: 0.88, headParts: [2], pivot: [0, 0.75, 0] },
  gatling: { name: '机枪射手', scale: 0.74, headParts: [4, 5, 6], pivot: [0, 1.5, 0] },
  sunshroom: { name: '小阳光菇', scale: 0.92, headParts: [0], pivot: [0, 0.6875, 0] },
  puff: { name: '小喷菇', scale: 1.0, headParts: [1], pivot: [0, 0.65, 0] },
  fume: { name: '大喷菇', scale: 0.82, headParts: [1], pivot: [0, 1.1875, 0] },
  scare: { name: '胆小菇', scale: 0.92, headParts: [1], pivot: [0, 1.125, 0] },
  sweet: { name: '土豆地雷', scale: 1.0, headParts: [1], pivot: [0, 0.4375, 0] },
  icebomb: { name: '寒冰菇', scale: 0.9, headParts: [1], pivot: [0, 1.125, 0] },
  doom: { name: '毁灭菇', scale: 0.95, headParts: [1], pivot: [0, 1.0414, 0] },
  hypno: { name: '魅惑菇', scale: 0.9, headParts: [1], pivot: [0, 1.4832, 0] },
  gravebuster: { name: '墓碑吞噬者', scale: 0.85, headParts: [0], pivot: [0, 1.1875, 0] },
  lily: { name: '莲叶', scale: 0.67, headParts: [14], pivot: [-0.5, 0.46, -0.42] },
};

// A lily pad in the same block-and-player-head idiom as the other plants:
// a thick ring of green slabs, a block face, and a small pink lotus head.
const LILY_PARTS: any[] = [
  // A darker, slightly smaller underside gives the pad real thickness.
  { t: 'GREEN_CONCRETE', p: [0, 0.06, 0], q: [0, 0, 0, 1], s: [1.1, 0.08, 1.1] },
  { t: 'LIME_CONCRETE', p: [0, 0.19, 0], q: [0, 0, 0, 1], s: [1.25, 0.2, 1.25] },
  { t: 'GREEN_TERRACOTTA', p: [0, 0.19, 0.83], q: [0, 0, 0, 1], s: [1.0, 0.2, 0.5] },
  { t: 'GREEN_TERRACOTTA', p: [0.3, 0.19, -0.83], q: [0, 0, 0, 1], s: [0.7, 0.2, 0.5] },
  { t: 'GREEN_TERRACOTTA', p: [0.83, 0.19, 0], q: [0, 0, 0, 1], s: [0.5, 0.2, 1.0] },
  { t: 'GREEN_TERRACOTTA', p: [-0.83, 0.19, 0], q: [0, 0, 0, 1], s: [0.5, 0.2, 1.0] },
  { t: 'GREEN_TERRACOTTA', p: [0.72, 0.19, 0.72], q: [0, 0, 0, 1], s: [0.62, 0.2, 0.62] },
  { t: 'GREEN_TERRACOTTA', p: [-0.72, 0.19, 0.72], q: [0, 0, 0, 1], s: [0.62, 0.2, 0.62] },
  { t: 'GREEN_TERRACOTTA', p: [0.72, 0.19, -0.72], q: [0, 0, 0, 1], s: [0.62, 0.2, 0.62] },
  // Big friendly eyes and a little smile, in the same block idiom as the plants.
  { t: 'WHITE_CONCRETE', p: [-0.17, 0.305, 0.66], q: [0, 0, 0, 1], s: [0.3, 0.06, 0.24] },
  { t: 'WHITE_CONCRETE', p: [0.17, 0.305, 0.66], q: [0, 0, 0, 1], s: [0.3, 0.06, 0.24] },
  { t: 'BLACK_CONCRETE', p: [-0.11, 0.33, 0.7], q: [0, 0, 0, 1], s: [0.13, 0.045, 0.11] },
  { t: 'BLACK_CONCRETE', p: [0.11, 0.33, 0.7], q: [0, 0, 0, 1], s: [0.13, 0.045, 0.11] },
  { t: 'BLACK_CONCRETE', p: [0, 0.31, 0.84], q: [0, 0, 0, 1], s: [0.18, 0.04, 0.05] },
  { t: 'PLAYER_HEAD', p: [-0.5, 0.46, -0.42], q: [0, 0.223, 0, 0.975], s: [1.0, 0.78, 1.0], h: 44 },
];
export const CLASSIC_MODELS = !!HASH.classic;

export interface PlantView {
  group: THREE.Group;
  head: THREE.Object3D;
  headBase: THREE.Vector3;
  mcS: number;
  mc: boolean;
  visual?: THREE.Object3D;
  chewVis?: THREE.Object3D;
  growVis?: THREE.Object3D;
  growHead?: THREE.Object3D;
  growBase?: THREE.Vector3;
  growS?: number;
  fearVis?: THREE.Object3D;
  fearHead?: THREE.Object3D;
  fearBase?: THREE.Vector3;
  fearS?: number;
  normalVis?: THREE.Object3D;
  normalHead?: THREE.Object3D;
  normalBase?: THREE.Vector3;
  normalS?: number;
  mound?: THREE.Mesh;
  baseY: number;
  baseZ: number;
}

function leafS(S: Soup, x: number, y: number, z: number, yaw: number, len: number, col: number[]) {
  S.ico(len * 0.55, x + Math.cos(yaw) * len * 0.48, y, z + Math.sin(yaw) * len * 0.48, col,
    { sc: [1, 0.12, 0.4], r: [0, -yaw, 0.08], l: L_LEAF, jit: 0.08, uvs: 0.8 });
}

export function initPlantTemplates() {
  {
    const S = new Soup();
    S.seg([0, 0.02, 0], [0, 0.74, 0.02], 0.075, 0.042, COL.stem, { n: 6, l: L_LEAF, uvs: 0.8 });
    for (let i = 0; i < 4; i++) {
      const a = i * HPI + 0.4;
      leafS(S, 0, 0.21 + (i & 1) * 0.04, 0, a, 0.36, i & 1 ? COL.leaf : COL.leafL);
    }
    for (const s of [-1, 1]) leafS(S, 0, 0.5, 0.01, s > 0 ? 1.1 : PI - 1.1, 0.28, COL.leaf);
    PGEO.peaStem = S.build();
  }
  {
    const S = new Soup();
    S.sph(0.225, 0, 0, 0, COL.peaHead, { sc: [1, 1.02, 0.97], l: L_LEAF, smooth: false, rough: 0.8, uvs: 0.8 });
    S.cyl(0.128, 0.3, 0, -0.015, 0.3, COL.peaHead, { n: 8, rt: 0.94, r: [HPI, 0, 0], l: L_LEAF, rough: 0.78, uvs: 0.8 });
    S.cyl(0.15, 0.06, 0, -0.015, 0.46, COL.peaDark, { n: 8, rt: 1.04, r: [HPI, 0, 0], l: L_LEAF, jit: 0, uvs: 0.8 });
    S.cyl(0.078, 0.02, 0, -0.015, 0.492, COL.eye, { n: 8, r: [HPI, 0, 0], jit: 0 });
    for (const s of [-1, 1]) {
      S.sph(0.06, s * 0.11, 0.07, 0.14, COL.eye, { sc: [1, 1.15, 0.55], l: L_PLASTER, smooth: false, jit: 0, uvs: 1 });
      S.box(0.03, 0.04, 0.022, s * 0.11, 0.06, 0.19, COL.pupil, { l: L_PLASTER, jit: 0 });
      S.box(0.07, 0.022, 0.02, s * 0.11, 0.112, 0.177, COL.peaDark, { r: [0, 0, s * 0.12], l: L_PLASTER, jit: 0.03 });
    }
    S.seg([0, 0.15, -0.12], [0, 0.33, -0.3], 0.026, 0.014, COL.stem, { n: 5, l: L_LEAF });
    leafS(S, 0, 0.33, -0.28, PI - 0.3, 0.24, COL.leafL);
    PGEO.peaHead = S.build();
  }
  {
    const S = new Soup();
    S.seg([0, 0.02, 0], [0, 0.92, 0.02], 0.06, 0.04, COL.stem, { n: 6, l: L_LEAF, uvs: 0.8 });
    for (const s of [-1, 1]) leafS(S, 0, 0.25 + s * 0.03, 0, s > 0 ? 0.3 : PI - 0.3, 0.38, COL.leaf);
    for (const s of [-1, 1]) leafS(S, 0, 0.52, 0.01, s > 0 ? 1.1 : PI - 1.1, 0.3, COL.leaf);
    PGEO.sunStem = S.build();
  }
  {
    const S = new Soup();
    S.cyl(0.235, 0.1, 0, 0, -0.03, COL.center, { n: 12, r: [HPI, 0, 0], rt: 0.92, l: L_EARTH, uvs: 0.7 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      S.ico(0.075, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, i % 2 ? COL.petal : COL.petalL, { sc: [0.62, 1, 0.55], r: [0, 0, a - HPI], l: L_LEAF, jit: 0.03, uvs: 1 });
    }
    S.cyl(0.205, 0.07, 0, 0, 0.045, COL.centerL, { n: 12, r: [HPI, 0, 0], rt: 0.95, l: L_EARTH, uvs: 1 });
    S.cyl(0.15, 0.02, 0, 0, 0.085, COL.center, { n: 10, r: [HPI, 0, 0], rt: 1.05, l: L_EARTH, jit: 0 });
    for (const s of [-1, 1]) {
      S.sph(0.038, s * 0.068, 0.035, 0.1, COL.eye, { sc: [1, 1.05, 0.4], l: L_PLASTER, smooth: false, jit: 0 });
      S.sph(0.018, s * 0.068, 0.032, 0.12, COL.pupil, { sc: [1, 1.1, 0.4], l: L_PLASTER, smooth: false, jit: 0 });
    }
    S.box(0.085, 0.022, 0.02, 0, -0.06, 0.105, COL.pupil, { l: L_PLASTER, jit: 0 });
    for (const s of [-1, 1]) S.box(0.028, 0.022, 0.02, s * 0.062, -0.045, 0.105, COL.pupil, { l: L_PLASTER, jit: 0 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      S.box(0.018, 0.018, 0.018, Math.cos(a) * 0.11, Math.sin(a) * 0.11 - 0.14, 0.1, COL.center, { l: L_EARTH, jit: 0 });
    }
    PGEO.sunHead = S.build();
  }
  {
    const S = new Soup();
    S.sph(0.27, 0, 0.02, 0, COL.earth, { sc: [1.12, 0.38, 1.12], l: L_EARTH, rough: 0.98, uvs: 0.7 });
    S.ico(0.06, 0.05, 0.16, 0.04, COL.leaf, { sc: [1, 0.38, 0.7], l: L_LEAF, jit: 0.1 });
    PGEO.mound = S.build();
  }
  for (const kind in MC_PLANT) {
    if (kind === 'lily') continue;
    const def = MC_PLANT[kind];
    try {
      const m = buildMCModel(def.name, { scale: def.scale, headParts: def.headParts, headPivot: def.pivot });
      if (m) MC_TEMPLATE[kind] = m;
    } catch (e) {
      console.warn('MC model failed', def.name, e);
    }
  }
  try {
    const lily = buildMCModelParts(LILY_PARTS, {
      scale: MC_PLANT.lily.scale, headParts: MC_PLANT.lily.headParts, headPivot: MC_PLANT.lily.pivot,
    });
    if (lily) MC_TEMPLATE.lily = lily;
  } catch (e) {
    console.warn('MC model failed', '莲叶', e);
  }
  // The sweet potato reuses the potato body without its fuse, washed rose.
  {
    const t = MC_TEMPLATE.sweet;
    if (t) {
      for (const idx of [4, 3, 0]) {
        const mm = t.meshes[idx];
        if (!mm) continue;
        if (mm.parent) mm.parent.remove(mm);
        t.meshes.splice(idx, 1);
      }
      t.group.traverse((o: any) => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        o.material.color.setHex(0xff8f9e);
      });
      t.group.scale.set(1.14, 0.84, 1.14);
      const S = new Soup();
      S.seg([0, 0.58, 0], [0, 0.83, 0.01], 0.02, 0.012, COL.leaf, { n: 4, l: L_LEAF });
      for (const s of [-1, 1]) S.ico(0.055, s * 0.045, 0.82, 0.01, COL.leafL, { sc: [1, 0.42, 0.72], l: L_LEAF, r: [0, 0, s * 0.55], jit: 0 });
      const sp = new THREE.Mesh(S.build(), MAT.world);
      sp.castShadow = sp.receiveShadow = true;
      sp.name = 'sweetSprout';
      t.group.add(sp);
    }
  }
  try {
    const m = buildMCModel('咀嚼的大嘴花', { scale: 0.8, headParts: [4], headPivot: [0, 1.625, 0] });
    if (m) MC_TEMPLATE.chompChew = m;
  } catch (e) { console.warn('MC model failed', '咀嚼的大嘴花', e); }
  try {
    const m = buildMCModel('大阳光菇', { scale: 0.82, headParts: [0], headPivot: [0, 1.1875, 0] });
    if (m) MC_TEMPLATE.sunshroomGrown = m;
  } catch (e) { console.warn('MC model failed', '大阳光菇', e); }
  try {
    const m = buildMCModel('害怕的胆小菇', { scale: 0.92, headParts: [1], headPivot: [0, 0.625, 0] });
    if (m) MC_TEMPLATE.scareFear = m;
  } catch (e) { console.warn('MC model failed', '害怕的胆小菇', e); }
}

export function createPlantView(p: Plant): PlantView {
  const g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  const kind = p.def.model;
  const mc = MC_TEMPLATE[kind];
  const classic = CLASSIC_MODELS && (kind === 'pea' || kind === 'sun');
  let view: PlantView;
  if (mc && !classic) {
    const visual = mc.group.clone(true);
    const head = visual.getObjectByName('mcHead');
    const mcS = MC_PLANT[kind].scale;
    const headBase = head.position.clone();
    view = {
      group: g, head, headBase, mcS, mc: true, visual,
      baseY: headBase.y * mcS, baseZ: 0,
      mouthX: 0.48 * mcS, mouthY: headBase.y * mcS,
    } as PlantView;
    if (kind === 'potato') {
      visual.position.y = -1.02;
      view.mound = new THREE.Mesh(PGEO.mound, MAT.world);
      view.mound.castShadow = view.mound.receiveShadow = true;
      g.add(view.mound);
    }
    g.add(visual);
    if (kind === 'chomp' && MC_TEMPLATE.chompChew) {
      view.chewVis = MC_TEMPLATE.chompChew.group.clone(true);
      view.chewVis.visible = false;
      g.add(view.chewVis);
    }
    if (kind === 'sunshroom' && MC_TEMPLATE.sunshroomGrown) {
      view.growS = 0.82;
      view.growVis = MC_TEMPLATE.sunshroomGrown.group.clone(true);
      view.growVis.visible = false;
      view.growHead = view.growVis.getObjectByName('mcHead')!;
      view.growBase = view.growHead.position.clone();
      g.add(view.growVis);
    }
    if (kind === 'scare' && MC_TEMPLATE.scareFear) {
      view.fearS = 0.92;
      view.fearVis = MC_TEMPLATE.scareFear.group.clone(true);
      view.fearVis.visible = false;
      view.fearHead = view.fearVis.getObjectByName('mcHead')!;
      view.fearBase = view.fearHead.position.clone();
      view.normalVis = view.visual;
      view.normalHead = view.head;
      view.normalBase = view.headBase.clone();
      view.normalS = view.mcS;
      g.add(view.fearVis);
    }
  } else {
    g.rotation.y = kind === 'pea' ? HPI : -0.22;
    const stem = new THREE.Mesh(kind === 'pea' ? PGEO.peaStem : PGEO.sunStem, MAT.world);
    const head = new THREE.Mesh(kind === 'pea' ? PGEO.peaHead : PGEO.sunHead, MAT.world);
    const baseY = kind === 'pea' ? 0.86 : 1.02;
    const baseZ = kind === 'pea' ? 0.02 : 0;
    head.position.set(0, baseY, baseZ);
    stem.castShadow = stem.receiveShadow = true;
    head.castShadow = head.receiveShadow = true;
    g.add(stem, head);
    view = { group: g, head, headBase: head.position.clone(), mcS: 1, mc: false, baseY, baseZ } as PlantView;
  }
  if (p.pad) g.position.y = 0.12;
  if (kind !== 'lily') {
    g.add(makeBlob(kind === 'wall' || kind === 'sweet' ? 1.5 : (kind === 'cherry' || kind === 'chomp' || kind === 'doom' ? 1.7 : 1.0), 0.5));
  }
  R.scene!.add(g);
  return view;
}

export function disposePlantView(v: PlantView) {
  R.scene?.remove(v.group);
  v.group.traverse((o: any) => {
    if (o.material && o.material.isMeshBasicMaterial) o.material.dispose();
  });
}

export function animatePlantView(v: PlantView, p: Plant, dt: number) {
  const bob = Math.sin(p.t * 2.2 + p.phase) * 0.022;
  if (v.mc) {
    v.head.position.copy(v.headBase);
    v.head.position.y = v.headBase.y + bob / v.mcS;
    v.head.rotation.set(0, 0, 0);
    v.head.scale.setScalar(1);
  } else {
    v.head.position.copy(v.headBase);
    v.head.position.y = v.baseY + bob;
    v.head.position.z = v.baseZ || 0;
    v.head.rotation.set(0, 0, 0);
    v.head.scale.setScalar(1);
  }
  const kind = p.def.kind;

  if (kind === 'shoot') {
    if (v.mc) {
      v.head.position.x = v.headBase.x - p.recoil * 0.38;
      v.head.rotation.z = -p.recoil * 0.14 + Math.sin(p.t * 1.7 + p.phase) * 0.02;
    } else {
      v.head.position.z = (v.baseZ || 0) - p.recoil * 0.14;
      v.head.rotation.x = -p.recoil * 0.25 + Math.sin(p.t * 1.7 + p.phase) * 0.02;
    }
  } else if (kind === 'bonk') {
    const dir = p.punchDir || 1;
    v.head.position.x = v.headBase.x + p.recoil * 0.2 * dir;
    v.head.rotation.z = -p.recoil * 0.22 * dir;
  } else if (kind === 'lob') {
    if (v.mc) {
      v.head.rotation.z = -p.recoil * 0.22 + Math.sin(p.t * 1.6 + p.phase) * 0.025;
      v.head.position.x = v.headBase.x - p.recoil * 0.08;
    }
  } else if (kind === 'sun') {
    if (p.grown && v.growVis) {
      if (v.visual) v.visual.visible = false;
      v.growVis.visible = true;
      v.head = v.growHead!;
      v.headBase = v.growBase!.clone();
      v.mcS = v.growS || v.mcS;
    }
    v.head.rotation.set(
      Math.sin(p.t * 1.1 + p.phase) * 0.035,
      v.mc ? CAM.yaw - HPI + 0.18 : CAM.yaw + 0.22,
      Math.sin(p.t * 1.35 + p.phase) * 0.07,
    );
    v.head.scale.setScalar(1 + p.pulse * 0.15);
  } else if (kind === 'fume') {
    if (v.mc) {
      v.head.position.x = v.headBase.x + p.recoil * 0.12;
      v.head.rotation.z = -p.recoil * 0.06;
    }
  } else if (kind === 'scare') {
    const fear = p.hidden;
    if (v.fearVis && v.normalVis && p.hidden !== (v.fearVis.visible)) {
      v.fearVis.visible = fear;
      v.normalVis.visible = !fear;
      v.head = fear ? v.fearHead! : v.normalHead!;
      v.headBase = (fear ? v.fearBase! : v.normalBase!).clone();
      v.mcS = (fear ? v.fearS : v.normalS) || v.mcS;
      v.baseY = v.headBase.y * v.mcS;
    }
    if (v.mc) {
      v.head.position.x = v.headBase.x - p.recoil * 0.3;
      v.head.rotation.z = -p.recoil * 0.1 + (fear ? Math.sin(p.t * 17) * 0.02 : 0);
    }
  } else if (kind === 'lure') {
    v.head.rotation.set(0, CAM.yaw - HPI + Math.sin(p.t * 0.9 + p.phase) * 0.35, Math.sin(p.t * 1.6 + p.phase) * 0.04);
    v.head.scale.setScalar(1 + p.pulse * 0.04);
  } else if (kind === 'icebomb') {
    const f = Math.max(0, Math.min(1, 1 - p.fuse / (p.def.fuse || 1.1)));
    v.head.rotation.z = Math.sin(p.t * 26) * 0.07 * f;
    v.head.scale.setScalar(1 + Math.sin(p.t * 29) * 0.05 * f);
  } else if (kind === 'hypno') {
    v.head.rotation.set(0, CAM.yaw - HPI + Math.sin(p.t * 0.7 + p.phase) * 0.18, Math.sin(p.t * 2.1 + p.phase) * 0.05);
    v.head.scale.setScalar(1 + Math.sin(p.t * 2.8 + p.phase) * 0.03);
  } else if (kind === 'gravebuster') {
    v.head.rotation.z = Math.sin(p.t * 14) * 0.2;
    v.head.rotation.x = Math.sin(p.t * 9) * 0.14;
    v.head.scale.setScalar(1 + Math.sin(p.t * 20) * 0.05);
  } else if (kind === 'lily') {
    v.head.rotation.y = Math.sin(p.t * 0.8 + p.phase) * 0.2;
    v.head.rotation.z = Math.sin(p.t * 1.3 + p.phase) * 0.04;
  } else if (kind === 'wall') {
    v.head.rotation.z = Math.sin(p.t * 1.3 + p.phase) * 0.018;
    v.head.scale.set(1 + p.wobble * 0.05, 1 - p.wobble * 0.06, 1 + p.wobble * 0.05);
  } else if (kind === 'mine') {
    const rise = p.armed ? 1 - Math.pow(1 - Math.min(1, p.rise), 3) : 0;
    if (v.visual) v.visual.position.y = -1.02 * (1 - rise);
    if (v.mound) {
      v.mound.visible = rise < 0.96;
      v.mound.scale.setScalar(1 - 0.4 * rise);
    }
  } else if (kind === 'bomb') {
    const f = Math.max(0, Math.min(1, 1 - p.fuse / (p.def.fuse || 1.1)));
    v.head.rotation.z = Math.sin(p.t * 24) * 0.08 * f;
    v.head.scale.setScalar(1 + Math.sin(p.t * 27) * 0.06 * f);
  } else if (kind === 'freeze') {
    v.head.scale.setScalar(1 + Math.sin(p.t * 20) * 0.045);
  } else if (kind === 'chomp') {
    if (p.chew > 0) {
      if (v.chewVis) {
        v.chewVis.visible = true;
        if (v.visual) v.visual.visible = false;
        v.chewVis.rotation.z = Math.sin(p.t * 7.5 + p.phase) * 0.022;
      }
    } else if (p.biteT > 0) {
      const u = Math.max(0, Math.min(1, 1 - p.biteT / 0.3));
      v.head.position.x = v.headBase.x + Math.sin(u * PI) * 0.55;
      v.head.rotation.z = -Math.sin(u * PI) * 0.1;
    } else {
      if (v.chewVis) v.chewVis.visible = false;
      if (v.visual) v.visual.visible = true;
    }
  }
  v.group.rotation.z = Math.sin(p.t * 41) * p.wobble * 0.07;
  void dt;
}

export function plantViewInfo(v: PlantView) {
  return {
    head: v.head,
    headBase: v.headBase,
    mcS: v.mcS,
    visual: v.visual,
    mound: v.mound,
    growVis: v.growVis,
    fearVis: v.fearVis,
    normalVis: v.normalVis,
    chewVis: v.chewVis,
  };
}
