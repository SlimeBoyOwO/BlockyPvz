import * as THREE from 'three';
import type { GameState, Grave } from '../core/types';
import { tracks } from '../sim/carts';
import { LAWN, cellX, cellZ, FOG_RETURN_TIME } from '../core/config';
import { roofHeightAt, plantSurfaceY, ROOF_LEVEL } from '../core/roof';
import { HPI, lerp } from '../core/math';
import { R, MAT } from './state';
import { COL } from './palette';
import { Soup, L_PLASTER } from './gfx';
import { buildMCModel, buildMCModelParts } from './mcbuild';
import { MC_DATA } from './mcdata';
import { makeButterMesh } from './projectile-models';
import { buildCraterMesh } from './craters';
import { makeBlob, makeSunMesh, SUN_SCALE, initSunGeo } from './scenery';
import { createPlantView, animatePlantView, disposePlantView, MC_TEMPLATE, type PlantView } from './plant-models';
import {
  createZombieView, disposeZombieView, rigZombie, drawCart, drawBarrel, updateZombieView, updateZombieIce, beginParts, endParts, SWIM_RING_HEIGHT,
  ARMOR, type ZombieView,
} from './zombie-view';
import { bonePosition } from '../sim/systems/bones';
import { isWaterRow } from '../content/levels';
import { pool, waves } from './pool-water';
import { FOG } from './fog';

const PEA_CAP = 160;
const LOB_TEMPLATES: Record<string, THREE.Object3D> = {};
const GRAVE_TEMPLATES: any[] = [];

let PEA_MESH: THREE.InstancedMesh | null = null;
let FIRE_MESH: THREE.InstancedMesh | null = null;
let ICE_MESH: THREE.InstancedMesh | null = null;
let BOOMERANG_MESH: THREE.InstancedMesh;
let COCONUT_MESH: THREE.InstancedMesh | null = null;
let SPORE_MESH: THREE.InstancedMesh | null = null;
let SPIKE_MESH: THREE.InstancedMesh | null = null;
let STAR_MESH: THREE.InstancedMesh | null = null;
function iceTracks() {
  const strips = [-.64, .64, -.87, .86].map(y => {
    const shape = new THREE.Shape();
    shape.moveTo(-1, y); shape.lineTo(1, y); shape.lineTo(1, y + .064); shape.lineTo(-1, y + .064); shape.closePath();
    return shape;
  });
  return new THREE.ShapeGeometry(strips);
}

type CraterView =
  | { ice: true; mesh: THREE.Mesh; ring: THREE.Mesh }
  | { ice: false; mesh: THREE.Mesh };
let BALL_TPL: THREE.Object3D | null = null;
let RETICLE_RING: THREE.RingGeometry | null = null;
let RETICLE_BAR: THREE.BoxGeometry | null = null;
let RETICLE_MAT: THREE.MeshBasicMaterial | null = null;

const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pv = new THREE.Vector3(), _pS = new THREE.Vector3(1, 1, 1);
const _pAxis = new THREE.Vector3(0, 1, 0);

function disposeShell(g: THREE.Object3D) {
  const mats = new Set<THREE.Material>();
  g.traverse((o: any) => { if (o.isMesh) mats.add(o.material); });
  for (const m of mats) m.dispose();
}

/** Bake a Minecraft model's meshes into one centred geometry for instancing. */
function mergeMeshes(root: THREE.Object3D, meshes: THREE.Mesh[]): THREE.BufferGeometry {
  root.updateMatrixWorld(true);
  const names = ['position', 'normal', 'uv', 'color'];
  const data: Record<string, number[]> = {};
  for (const n of names) data[n] = [];
  for (const mesh of meshes) {
    mesh.updateMatrixWorld(true);
    const src = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    const flat = src.index ? src.toNonIndexed() : src;
    if (flat !== src) src.dispose();
    for (const n of names) {
      const a = flat.getAttribute(n);
      if (!a) continue;
      const arr = a.array as ArrayLike<number>;
      const dst = data[n];
      for (let i = 0; i < a.count * a.itemSize; i++) dst.push(arr[i]);
    }
    flat.dispose();
  }
  const geo = new THREE.BufferGeometry();
  for (const n of names) {
    const a = meshes[0]?.geometry.getAttribute(n);
    if (!a) continue;
    geo.setAttribute(n, new THREE.Float32BufferAttribute(data[n], a.itemSize));
  }
  geo.computeBoundingBox();
  const c = geo.boundingBox!.getCenter(new THREE.Vector3());
  geo.translate(-c.x, -c.y, -c.z);
  geo.computeBoundingSphere();
  return geo;
}

/** pvzData player-head bullets (peashooter / snow pea) as an instanced mesh source. */
function bulletModel(name: string, scale: number) {
  try {
    const m = buildMCModel(name, { scale });
    if (!m || !m.meshes.length) return null;
    const geo = mergeMeshes(m.group, m.meshes as THREE.Mesh[]);
    return { geo, mat: m.meshes[0].material as THREE.MeshStandardMaterial };
  } catch (e) {
    console.warn('bullet model failed', name, e);
    return null;
  }
}

function vortexRibbon(phase: number): THREE.BufferGeometry {
  const seg = 30, h = 2.05, turns = 1.1;
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const a = phase + t * turns * Math.PI * 2;
    const r = 0.3 + t * 0.52 + Math.sin(t * Math.PI) * 0.08;
    const y = t * h;
    const w = 0.08 + 0.13 * t;
    for (const s of [-1, 1]) pos.push(Math.cos(a) * r, y + s * w, Math.sin(a) * r);
    if (i < seg) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Small spinning sand devil wrapped around a wind-blown entry zombie. */
function makeSandVortex(): { group: THREE.Group; mat: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffe6a6, transparent: true, opacity: 0.5, depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(vortexRibbon((i * Math.PI * 2) / 3), mat);
    m.renderOrder = 4;
    group.add(m);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.82, 20), mat);
  ring.rotation.x = -HPI;
  ring.position.y = 0.04;
  ring.renderOrder = 4;
  group.add(ring);
  return { group, mat };
}

function disposeVortex(v: { group: THREE.Group; mat: THREE.MeshBasicMaterial }) {
  R.scene!.remove(v.group);
  v.group.traverse((o: any) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
  v.mat.dispose();
}

const MAGNET_ITEM: Record<string, string> = {
  bucket: 'bucket', football: 'helmet', brickhelm: 'brickhelm', barrelhelm: 'barrelhelm',
  carthelm: 'carthelm', knight: 'knighthelm', joust: 'knighthelm', pogo: 'pogo',
  ladder: 'ladder', umbrella: 'gentlemanUmbrella',
};

/** Clone the pulled armor and center it so it can fly as one small carry piece. */
function makeMagnetCarry(zombieType: string): THREE.Object3D | null {
  const key = MAGNET_ITEM[zombieType];
  const tpl = key ? ARMOR[key] : null;
  if (!tpl || !tpl.group) return null;
  const inner = tpl.group.clone(true);
  const box = new THREE.Box3().setFromObject(inner);
  if (box.isEmpty()) return null;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  inner.position.copy(center).multiplyScalar(-1);
  const wrap = new THREE.Group();
  wrap.add(inner);
  const max = Math.max(size.x, size.y, size.z) || 1;
  wrap.scale.setScalar((key === 'pogo' ? .9 : key === 'ladder' || key === 'umbrella' ? .85 : .55) / max);
  wrap.traverse((o: any) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  return wrap;
}

export class GameView {
  plants = new Map<number, PlantView>();
  shells = new Map<number, THREE.Object3D>();
  magnetItems = new Map<number, THREE.Object3D>();
  private diveDepth = new Map<number, number>();
  zombies = new Map<number, ZombieView>();
  vortices = new Map<number, { group: THREE.Group; mat: THREE.MeshBasicMaterial }>();
  lobs = new Map<number, THREE.Object3D>();
  suns = new Map<number, THREE.Group>();
  graves = new Map<number, THREE.Object3D>();
  craters = new Map<number, CraterView>();
  bones = new Map<number, THREE.Mesh>();
  balls = new Map<number, THREE.Object3D>();
  ladders = new Map<number, THREE.Object3D>();
  bungees = new Map<number, { reticle: THREE.Group; rope: THREE.Mesh }>();
  gsReticles = new Map<string, THREE.Group>();
  sniperLines = new Map<number, THREE.Mesh>();
  private sniperLineMat: THREE.MeshBasicMaterial | null = null;

  init() {
    this.initPeas();
    this.initLobs();
    this.initGraves();
    this.initBalls();
    initSunGeo();
  }

  private initBalls() {
    const S = new Soup();
    S.sph(.34, 0, 0, 0, COL.ember, { l: L_PLASTER, smooth: false, jit: .02, uvs: 1.2 });
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI / 2;
      S.box(.7, .055, .055, 0, 0, 0, [0.06, 0.04, 0.04], { l: L_PLASTER, r: [0, a, 0], jit: 0 });
      S.box(.055, .7, .055, 0, 0, 0, [0.06, 0.04, 0.04], { l: L_PLASTER, r: [0, a, 0], jit: 0 });
    }
    const m = new THREE.Mesh(S.build(), MAT.world);
    m.castShadow = true;
    m.receiveShadow = true;
    BALL_TPL = m;
    if (!RETICLE_RING) {
      RETICLE_RING = new THREE.RingGeometry(.32, .45, 24);
      RETICLE_BAR = new THREE.BoxGeometry(.95, .03, .07);
      RETICLE_MAT = new THREE.MeshBasicMaterial({
        color: 0xff4438, transparent: true, opacity: .86, depthWrite: false, side: THREE.DoubleSide,
      });
    }
  }

  private initPeas() {
    const pea = bulletModel('豌豆子弹', 0.58);
    const snow = bulletModel('寒冰豌豆子弹', 0.58);
    const fallback = () => {
      const S = new Soup();
      S.ico(0.13, 0, 0, 0, COL.pea, { l: L_PLASTER, d: 1, smooth: false, jit: 0, uvs: 1 });
      return S.build();
    };
    const peaGeo = pea?.geo ?? fallback();
    const snowGeo = snow?.geo ?? pea?.geo ?? fallback();
    const peaMat = pea?.mat ?? MAT.pea;
    const snowMat = snow?.mat ?? MAT.icePea;
    PEA_MESH = new THREE.InstancedMesh(peaGeo, peaMat, PEA_CAP);
    PEA_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    PEA_MESH.frustumCulled = false;
    PEA_MESH.castShadow = false;
    PEA_MESH.receiveShadow = true;
    R.scene!.add(PEA_MESH);
    ICE_MESH = new THREE.InstancedMesh(snowGeo, snowMat, PEA_CAP);
    ICE_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ICE_MESH.frustumCulled = false;
    ICE_MESH.castShadow = false;
    ICE_MESH.receiveShadow = true;
    R.scene!.add(ICE_MESH);
    const fireMat = (peaMat as THREE.MeshStandardMaterial).clone
      ? (peaMat as THREE.MeshStandardMaterial).clone()
      : new THREE.MeshBasicMaterial({ color: 0xff6316 });
    if ((fireMat as THREE.MeshStandardMaterial).color) (fireMat as THREE.MeshStandardMaterial).color.setHex(0xff8a2e);
    if ((fireMat as THREE.MeshStandardMaterial).emissive) {
      (fireMat as THREE.MeshStandardMaterial).emissive.setHex(0x8a2600);
      (fireMat as THREE.MeshStandardMaterial).emissiveIntensity = 0.85;
    }
    FIRE_MESH = new THREE.InstancedMesh(peaGeo, fireMat, PEA_CAP);
    FIRE_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    FIRE_MESH.frustumCulled = false;
    FIRE_MESH.count = 0;
    R.scene!.add(FIRE_MESH);
    const S2 = new Soup();
    S2.ico(0.105, 0, 0, 0, COL.spore, { l: L_PLASTER, d: 1, smooth: false, jit: 0, uvs: 1 });
    SPORE_MESH = new THREE.InstancedMesh(S2.build(), MAT.spore, PEA_CAP);
    SPORE_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    SPORE_MESH.frustumCulled = false;
    SPORE_MESH.castShadow = false;
    SPORE_MESH.receiveShadow = true;
    R.scene!.add(SPORE_MESH);
    COCONUT_MESH = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.31, 1),
      new THREE.MeshStandardMaterial({color: 0x844224, flatShading: true}), PEA_CAP);
    COCONUT_MESH.frustumCulled = false;
    COCONUT_MESH.count = 0;
    R.scene!.add(COCONUT_MESH);
    const wing = new Soup();
    for (const d of [-1,1]) {
      wing.box(.15,.085,.54,.08,0,.19*d,COL.sunHot,{r:[0,d*.54,0]});
      wing.box(.16,.09,.12,.20,0,.39*d,COL.ember,{r:[0,d*.54,0]});
    }
    BOOMERANG_MESH = new THREE.InstancedMesh(wing.build(), MAT.inst, PEA_CAP);
    BOOMERANG_MESH.count = 0;
    BOOMERANG_MESH.frustumCulled = false;
    R.scene!.add(BOOMERANG_MESH);
    const spike = new Soup();
    spike.box(.4, .07, .07, 0, 0, 0, [1, .92, .62], { l: L_PLASTER, jit: .04 });
    spike.box(.1, .13, .13, -.2, 0, 0, [.86, .74, .42], { l: L_PLASTER, jit: .04 });
    SPIKE_MESH = new THREE.InstancedMesh(spike.build(),
      new THREE.MeshStandardMaterial({ color: 0xffe9a6, roughness: .7, flatShading: true }), PEA_CAP);
    SPIKE_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    SPIKE_MESH.count = 0;
    SPIKE_MESH.frustumCulled = false;
    R.scene!.add(SPIKE_MESH);
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? .16 : .36, a = (i * Math.PI) / 5;
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      if (i === 0) starShape.moveTo(x, y); else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: .1, bevelEnabled: false, steps: 1 });
    starGeo.translate(0, 0, -.05);
    starGeo.rotateX(-Math.PI / 2);
    STAR_MESH = new THREE.InstancedMesh(starGeo,
      new THREE.MeshStandardMaterial({ color: 0xffd64d, emissive: 0x7a4a08, emissiveIntensity: .7, roughness: .45, flatShading: true }), PEA_CAP);
    STAR_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    STAR_MESH.count = 0;
    STAR_MESH.frustumCulled = false;
    STAR_MESH.castShadow = false;
    R.scene!.add(STAR_MESH);
  }

  private initLobs() {
    const addParts = (key: string, parts: any[], scale: number) => {
      try {
        const m = buildMCModelParts(parts, { scale });
        if (!m) return;
        const g = new THREE.Group();
        const c = m.box.getCenter(new THREE.Vector3());
        m.group.position.sub(c);
        g.add(m.group);
        LOB_TEMPLATES[key] = g;
      } catch (e) {
        console.warn('lob model failed', key, e);
      }
    };
    const add = (key: string, name: string, scale: number) => {
      try {
        const m = buildMCModel(name, { scale });
        if (!m) return;
        const g = new THREE.Group();
        const c = m.box.getCenter(new THREE.Vector3());
        m.group.position.sub(c);
        g.add(m.group);
        LOB_TEMPLATES[key] = g;
      } catch (e) {
        console.warn('lob model failed', name, e);
      }
    };
    add('cabbage', '卷心菜', 0.8);
    add('melon', '西瓜投掷物', 0.95);
    // Frost melon is the same modeled watermelon with the icy head cell.
    try {
      const iceHeads = (MC_DATA as any).iceHeads as Record<string, number> | undefined;
      const frostParts = MC_DATA.models['西瓜投掷物'].map((part: any) =>
        part.h != null && iceHeads?.[part.h] != null ? { ...part, h: iceHeads[part.h] } : part);
      addParts('frost', frostParts, 0.95);
    } catch (e) {
      console.warn('frost melon model failed', e);
    }
    {
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.32, 3),
        new THREE.MeshStandardMaterial({ color: 0xf5cf4f, roughness: 0.58, metalness: 0, flatShading: true }));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      LOB_TEMPLATES.kernel = mesh;
    }
    LOB_TEMPLATES.butter = makeButterMesh();
  }

  private lobMesh(proj: string): THREE.Object3D | null {
    const tpl = LOB_TEMPLATES[proj] || LOB_TEMPLATES.kernel;
    if (!tpl) return null;
    const m = tpl.clone(true);
    m.traverse((o: any) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    return m;
  }

  private initGraves() {
    for (const name of ['墓碑0', '墓碑1', '墓碑2', '墓碑3']) {
      try {
        const m = buildMCModel(name, {});
        if (m) GRAVE_TEMPLATES.push(m);
      } catch (e) {
        console.warn('grave model failed', name, e);
      }
    }
  }

  private graveMesh(gv: Grave, level: number): THREE.Object3D | null {
    const tpl = GRAVE_TEMPLATES[Math.floor(Math.random() * GRAVE_TEMPLATES.length)];
    if (!tpl) return null;
    const group = tpl.group.clone(true);
    if (level === 2) {
      const mats = new Map(), geos = new Map();
      group.traverse((o: any) => {
        if (!o.isMesh) return;
        let geo = geos.get(o.geometry);
        if (!geo) {
          geo = o.geometry.clone();
          const c = geo.attributes.color;
          if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, 0.5, 0.35, 0.17);
          geos.set(o.geometry, geo);
        }
        o.geometry = geo;
        let m = mats.get(o.material);
        if (!m) {
          m = o.material.clone();
          m.map = null;
          if (m.color) m.color.setHex(0xffffff);
          if (m.emissive) { m.emissive.setHex(0x2a1c0e); m.emissiveIntensity = 0.45; }
          mats.set(o.material, m);
        }
        o.material = m;
      });
    }
    group.position.set(gv.x, gv.rise ? -1.35 : 0, gv.z);
    group.rotation.y = Math.random() * 0.44 - 0.22 + (Math.random() < 0.5 ? Math.PI : 0);
    group.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    R.scene!.add(group);
    return group;
  }

  sync(state: GameState, dt: number) {
    if ((state.level === 3 || state.level === 6) && state.phase === 'play') waves.update(state, dt);
    this.syncPlants(state);
    this.syncZombies(state, dt);
    this.syncLadders(state);
    this.syncBungees(state);
    this.syncGunslingers(state);
    this.syncSniperLines(state);
    this.syncPeas(state);
    this.syncLobs(state);
    this.syncBalls(state);
    this.syncSuns(state);
    this.syncGraves(state);
    this.syncCraters(state);
    this.syncBones(state);
  }

  private syncPlants(state: GameState) {
    FOG.on = state.level === 6 && (state.phase === 'play' || state.phase === 'ready');
    if (state.phase === 'ready') {
      FOG.slide = Math.min(1, Math.max(0, state.phaseT / (3 * .62)));
    } else if (state.fogClear > 0) {
      FOG.slide = 0;
    } else {
      FOG.slide = Math.min(1, Math.max(0, state.fogReturn / FOG_RETURN_TIME));
    }
    FOG.count = 0;
    if (FOG.on) {
      for (const p of state.plants) {
        if (p.dead || p.kind !== 'plantern') continue;
        if (FOG.count >= FOG.lights.length) break;
        FOG.lights[FOG.count++].set(p.x, p.z, 12.15, 1);
      }
    }
    const live = new Set<number>();
    for (const p of state.plants) {
      if (p.dead) continue;
      live.add(p.id);
      let v = this.plants.get(p.id);
      if (!v) {
        v = createPlantView(p);
        v.group.userData.plant = p;
        this.plants.set(p.id, v);
      }
      let baseY = 0;
      if (state.cartRows.some((r,i) => r === p.row && tracks[i].col === p.col)) {
        v.group.position.set(p.x, .47, p.z);
        baseY = .47;
      }
      animatePlantView(v, p, 0);
      if (state.level === ROOF_LEVEL) {
        baseY = plantSurfaceY(state.level, p.col, p.pad?.kind);
      } else if (p.kind === 'lily' || p.pad) {
        baseY = (p.pad ? .12 : 0) + waves.sample(p.x, p.z);
      } else if (p.kind === 'seashroom' || p.kind === 'kelp') {
        baseY = .02 + waves.sample(p.x, p.z);
      }
      v.group.position.y = baseY;
      v.group.visible = true;
      let shell = this.shells.get(p.id);
      if (p.shellHp) {
        if (!shell && MC_TEMPLATE.pumpkin) {
          shell = MC_TEMPLATE.pumpkin.group.clone(true);
          // A faint warm inner glow keeps the shell readable on a dark lawn.
          const mats = new Map<THREE.Material, THREE.Material>();
          shell.traverse((o: any) => {
            if (!o.isMesh) return;
            let m = mats.get(o.material);
            if (!m) {
              m = o.material.clone();
              if ((m as THREE.MeshStandardMaterial).emissive) {
                (m as THREE.MeshStandardMaterial).emissive.setHex(0x5e2608);
                (m as THREE.MeshStandardMaterial).emissiveIntensity = 1.0;
              }
              mats.set(o.material, m);
            }
            o.material = m;
          });
          R.scene!.add(shell);
          this.shells.set(p.id, shell);
        }
        if (shell) shell.position.set(p.x, baseY, p.z);
      } else if (shell) {
        R.scene!.remove(shell);
        disposeShell(shell);
        this.shells.delete(p.id);
      }
      let carry = this.magnetItems.get(p.id);
      if (p.magnetHold) {
        if (!carry) {
          carry = makeMagnetCarry(p.magnetHold.zombieType) || undefined;
          if (carry) {
            R.scene!.add(carry);
            this.magnetItems.set(p.id, carry);
          }
        }
        if (carry) {
          const h = p.magnetHold;
          const u = Math.min(1, h.age / h.dur);
          const e = u * u * (3 - 2 * u);
          const settled = h.age >= h.dur;
          const tx = p.x;
          const ty = baseY + 1.08 + (settled ? Math.sin((h.age - h.dur) * 3) * .022 : 0);
          const tz = p.z + .04;
          carry.position.set(
            h.fromX + (tx - h.fromX) * e,
            h.fromY + (ty - h.fromY) * e + Math.sin(u * Math.PI) * .55,
            h.fromZ + (tz - h.fromZ) * e,
          );
          carry.rotation.set(Math.sin(u * Math.PI) * .3, (1 - e) * Math.PI * 3, 0);
        }
      } else if (carry) {
        R.scene!.remove(carry);
        this.magnetItems.delete(p.id);
      }
    }
    for (const [id, item] of [...this.magnetItems]) {
      if (live.has(id)) continue;
      R.scene!.remove(item);
      this.magnetItems.delete(id);
    }
    for (const [id, shell] of [...this.shells]) {
      if (live.has(id)) continue;
      R.scene!.remove(shell);
      disposeShell(shell);
      this.shells.delete(id);
    }
    for (const [id, v] of [...this.plants]) {
      if (live.has(id)) continue;
      const data = v.group.userData;      if (data.crushedAt === undefined && (data.plant?.crushed || state.craters.some(c => c.ice &&
          Math.abs(c.x - v.group.position.x) < .15 && Math.abs(c.z - v.group.position.z) < .15))) {
        data.crushedAt = state.t;
        data.baseScale = v.group.scale.clone();
      }
      if (state.t - data.crushedAt < .35) {
        const k = Math.min(1, (state.t - data.crushedAt) / .14);
        v.group.scale.copy(data.baseScale);
        v.group.scale.x *= 1 + .32 * k;
        v.group.scale.y *= 1 - .94 * k;
        v.group.position.y = .12;
        continue;
      }
      disposePlantView(v);
      this.plants.delete(id);
    }
  }

  private syncZombies(state: GameState, dt: number) {
    const live = new Set<number>();
    beginParts();
    if (state.level === 5 && (state.phase === 'play' || state.phase === 'ready')) {
      state.cartRows.forEach((r,i) => drawCart(cellX(tracks[i].col),cellZ(r)));
    }
    for (const b of state.barrels) drawBarrel(b.x, b.z);
    for (const z of state.zombies) {
      if (z.dead) continue;
      live.add(z.id);
      let v = this.zombies.get(z.id);
      if (!v) {
        v = createZombieView(z, state.level);
        this.zombies.set(z.id, v);
      }
      const entry = z.entry;
      let vortex = this.vortices.get(z.id);
      if (entry?.kind === 'blow' && !z.dying) {
        if (!vortex) {
          vortex = makeSandVortex();
          R.scene!.add(vortex.group);
          this.vortices.set(z.id, vortex);
        }
        const u = entry.dur > 0 ? Math.min(1, entry.t / entry.dur) : 1;
        const fade = Math.max(0, Math.min(1, u / 0.12, (1 - u) / 0.12));
        vortex.group.visible = true;
        vortex.group.position.set(z.x, z.y + 0.03, z.z);
        vortex.group.rotation.y += dt * 11;
        const pulse = 1 + 0.06 * Math.sin(state.t * 23 + z.id);
        vortex.group.scale.set(pulse, 0.95 + 0.06 * Math.sin(state.t * 17 + z.id), pulse);
        vortex.mat.opacity = 0.5 * fade;
      } else if (vortex) {
        disposeVortex(vortex);
        this.vortices.delete(z.id);
      }
      const lane = isWaterRow(state.level, z.row);
      const immersion = lane ? Math.max(0, Math.min(1, (pool.x - Math.abs(z.x)) / .72)) : 0;
      const surface = pool.level + waves.sample(z.x, z.z);
      let depth = SWIM_RING_HEIGHT * z.scale - .055;
      if (z.type === 'dolphin') depth = z.vaulted ? .62 : .62 * (z.vaultT ? 1 - z.vaultT : 0);
      if (z.type === 'diver') {
        const target = z.submerged ? 1.91 : .62;
        const prev = this.diveDepth.get(z.id) ?? target;
        depth = prev + (target - prev) * (1 - Math.exp(-12 * dt));
        this.diveDepth.set(z.id, depth);
        depth *= z.scale;
      }
      const floatY = immersion * (surface - depth);
      const terrain = roofHeightAt(state.level, z.x);
      rigZombie(z, v, floatY + terrain);
      updateZombieView(v, z, dt, lane);
      updateZombieIce(v, z, terrain + (lane ? surface : floatY) + (z.y || 0));
      v.shadow.position.y = terrain + 0.027;
      v.shadow.visible = immersion < .5 && !(z.type === 'bungee' && (z.y || 0) > 0.6);
    }
    endParts();
    for (const [id, v] of [...this.zombies]) {
      if (live.has(id)) continue;
      disposeZombieView(v);
      this.diveDepth.delete(id);
      this.zombies.delete(id);
    }
    for (const [id, v] of [...this.vortices]) {
      if (live.has(id)) continue;
      disposeVortex(v);
      this.vortices.delete(id);
    }
  }

  private syncLadders(state: GameState) {
    const tpl = ARMOR.ladder?.group as THREE.Object3D | undefined;
    if (!tpl) return;
    const live = new Set<number>();
    for (const p of state.plants) {
      if (p.dead || !p.ladder) continue;
      live.add(p.id);
      let m = this.ladders.get(p.id);
      if (!m) {
        m = tpl.clone(true);
        m.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        R.scene!.add(m);
        this.ladders.set(p.id, m);
      }
      const base = plantSurfaceY(state.level, p.col, p.pad?.kind);
      m.position.set(p.x + 0.48, base, p.z);
      m.rotation.set(0, 0, 0.32);
      m.scale.setScalar(0.94);
    }
    for (const [id, m] of [...this.ladders]) {
      if (live.has(id)) continue;
      R.scene!.remove(m);
      this.ladders.delete(id);
    }
  }

  private syncBungees(state: GameState) {
    const live = new Set<number>();
    for (const z of state.zombies) {
      if (z.dead || z.type !== 'bungee' || !z.bungee) continue;
      live.add(z.id);
      let v = this.bungees.get(z.id);
      if (!v) {
        const reticle = new THREE.Group();
        const ring = new THREE.Mesh(RETICLE_RING!, RETICLE_MAT!);
        ring.rotation.x = -HPI;
        ring.renderOrder = 6;
        reticle.add(ring);
        for (const a of [0, Math.PI / 2]) {
          const bar = new THREE.Mesh(RETICLE_BAR!, RETICLE_MAT!);
          bar.rotation.x = -HPI;
          bar.rotation.z = a;
          bar.position.y = 0.01;
          bar.renderOrder = 6;
          reticle.add(bar);
        }
        R.scene!.add(reticle);
        const rope = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 1, 6),
          new THREE.MeshBasicMaterial({ color: 0x312b28 }),
        );
        rope.frustumCulled = false;
        R.scene!.add(rope);
        v = { reticle, rope };
        this.bungees.set(z.id, v);
      }
      const target = z.bungee.target;
      const showReticle = !!target && !target.dead && z.bungee.phase !== 'lift' && !z.dying;
      v.reticle.visible = showReticle;
      if (showReticle && target) {
        const plantTop = roofHeightAt(state.level, target.x) + 1.55;
        v.reticle.position.set(target.x, plantTop, target.z);
        v.reticle.rotation.y = state.t * 1.4;
        const k = 1.15 + 0.08 * Math.sin(state.t * 9 + z.id);
        v.reticle.scale.setScalar(k);
      }
      v.rope.visible = !z.dying;
      if (!z.dying) {
        const terrain = roofHeightAt(state.level, z.x);
        const bottom = terrain + (z.y || 0) + 1.25 * (z.scale || 1);
        const top = terrain + 22;
        const len = Math.max(0.1, top - bottom);
        v.rope.scale.set(1, len, 1);
        v.rope.position.set(z.x, bottom + len / 2, z.z);
      }
    }
    for (const [id, v] of [...this.bungees]) {
      if (live.has(id)) continue;
      R.scene!.remove(v.reticle);
      R.scene!.remove(v.rope);
      v.rope.geometry.dispose();
      (v.rope.material as THREE.Material).dispose();
      this.bungees.delete(id);
    }
  }

  private makeReticle(): THREE.Group {
    const reticle = new THREE.Group();
    const ring = new THREE.Mesh(RETICLE_RING!, RETICLE_MAT!);
    ring.rotation.x = -HPI;
    ring.renderOrder = 6;
    reticle.add(ring);
    for (const a of [0, Math.PI / 2]) {
      const bar = new THREE.Mesh(RETICLE_BAR!, RETICLE_MAT!);
      bar.rotation.x = -HPI;
      bar.rotation.z = a;
      bar.position.y = 0.01;
      bar.renderOrder = 6;
      reticle.add(bar);
    }
    return reticle;
  }

  private syncGunslingers(state: GameState) {
    const live = new Set<string>();
    for (const z of state.zombies) {
      const g = z.gunslinger;
      if (z.dead || z.dying || z.charmed || !g) continue;
      const start = g.phase === 'fire' ? g.next : 0;
      for (let i = start; i < g.targets.length; i++) {
        const pid = g.targets[i];
        const target = state.plants.find(p => p.id === pid && !p.dead);
        if (!target) continue;
        const key = z.id + ':' + pid;
        live.add(key);
        let reticle = this.gsReticles.get(key);
        if (!reticle) {
          reticle = this.makeReticle();
          R.scene!.add(reticle);
          this.gsReticles.set(key, reticle);
        }
        const plantTop = roofHeightAt(state.level, target.x) + 1.55;
        reticle.position.set(target.x, plantTop, target.z);
        reticle.rotation.y = state.t * 1.4;
        const k = 1.05 + 0.08 * Math.sin(state.t * 9 + z.id + i);
        reticle.scale.setScalar(k);
      }
    }
    for (const [key, reticle] of [...this.gsReticles]) {
      if (live.has(key)) continue;
      R.scene!.remove(reticle);
      this.gsReticles.delete(key);
    }
  }

  private syncSniperLines(state: GameState) {
    const live = new Set<number>();
    for (const p of state.plants) {
      if (p.dead || p.kind !== 'sniper' || !p.aim || p.aim <= 0) continue;
      live.add(p.id);
      let line = this.sniperLines.get(p.id);
      if (!line) {
        if (!this.sniperLineMat) {
          this.sniperLineMat = new THREE.MeshBasicMaterial({
            color: 0xff2d20, transparent: true, opacity: .88, depthWrite: false,
          });
        }
        line = new THREE.Mesh(new THREE.BoxGeometry(1, .04, .05), this.sniperLineMat);
        line.renderOrder = 6;
        line.frustumCulled = false;
        R.scene!.add(line);
        this.sniperLines.set(p.id, line);
      }
      const base = roofHeightAt(state.level, p.x);
      const x0 = p.x + (p.mouthX || 0.48) + 0.12;
      const x1 = LAWN.halfW + 5;
      const len = Math.max(0.1, x1 - x0);
      line.position.set(x0 + len / 2, base + (p.mouthY || 0.92), p.z);
      line.scale.set(len, 1, 1);
    }
    for (const [id, line] of [...this.sniperLines]) {
      if (live.has(id)) continue;
      R.scene!.remove(line);
      line.geometry.dispose();
      this.sniperLines.delete(id);
    }
  }

  private syncPeas(state: GameState) {
    let bn = 0, cn = 0, gn = 0, in_ = 0, sn = 0, fn = 0, kn = 0, stn = 0;
    for (const q of state.peas) {
      _pm.compose(_pv.set(q.x, q.y, q.z), _pq.identity(), _pS.set(1, 1, 1));
      if (q.star) {
        _pq.setFromAxisAngle(_pAxis, q.star.spin);
        _pm.compose(_pv.set(q.x, q.y, q.z), _pq, _pS.set(1.15, 1, 1.15));
        if (stn < PEA_CAP) STAR_MESH!.setMatrixAt(stn++, _pm);
      } else if (q.pierce?.kind === 'boomerang') {
        _pm.makeRotationY(q.pierce.spin).setPosition(q.x,q.y,q.z);
        BOOMERANG_MESH.setMatrixAt(bn++, _pm);
      } else if (q.pierce?.kind === 'sniper') {
        PEA_MESH!.setMatrixAt(gn++, _pm.scale(_pS.set(2.6,1.12,1.12)));
      } else if (q.pierce?.kind === 'spike') {
        if (kn < PEA_CAP) SPIKE_MESH!.setMatrixAt(kn++, _pm);
      } else if (q.coconut) COCONUT_MESH!.setMatrixAt(cn++, _pm);
      else if (q.fire) {
        _pm.scale(_pS.set(1.45, 1.2, 1.2));
        FIRE_MESH!.setMatrixAt(fn++, _pm);
      } else if (q.spore) {
        if (sn < PEA_CAP) SPORE_MESH!.setMatrixAt(sn++, _pm);
      } else if (q.ice) {
        if (in_ < PEA_CAP) ICE_MESH!.setMatrixAt(in_++, _pm);
      } else if (gn < PEA_CAP) {
        PEA_MESH!.setMatrixAt(gn++, _pm);
      }
    }
    PEA_MESH!.count = gn;
    FIRE_MESH!.count = fn;
    FIRE_MESH!.instanceMatrix.needsUpdate = true;
    ICE_MESH!.count = in_;
    BOOMERANG_MESH.count = bn;
    BOOMERANG_MESH.instanceMatrix.needsUpdate = true;
    SPIKE_MESH!.count = kn;
    SPIKE_MESH!.instanceMatrix.needsUpdate = true;
    COCONUT_MESH!.count = cn;
    COCONUT_MESH!.instanceMatrix.needsUpdate = true;
    SPORE_MESH!.count = sn;
    PEA_MESH!.instanceMatrix.needsUpdate = true;
    ICE_MESH!.instanceMatrix.needsUpdate = true;
    SPORE_MESH!.instanceMatrix.needsUpdate = true;
    if (STAR_MESH) {
      STAR_MESH.count = stn;
      STAR_MESH.instanceMatrix.needsUpdate = true;
    }
  }

  private syncLobs(state: GameState) {
    const live = new Set<number>();
    for (const b of state.lobs) {
      live.add(b.id);
      let m = this.lobs.get(b.id);
      if (!m) {
        m = this.lobMesh(b.frost ? 'frost' : b.proj);
        if (!m) continue;
        R.scene!.add(m);
        this.lobs.set(b.id, m);
      }
      const u = b.t;
      const y1 = b.y1 === undefined ? 0.82 : b.y1;
      m.position.set(
        lerp(b.x0, b.x1, u),
        lerp(b.y0, y1, u) + Math.sin(u * Math.PI) * 2.35,
        lerp(b.z0, b.z1, u),
      );
      m.rotation.set(u * b.spin, u * 4.1, u * b.spin * 0.6);
    }
    for (const [id, m] of [...this.lobs]) {
      if (live.has(id)) continue;
      R.scene!.remove(m);
      this.lobs.delete(id);
    }
  }

  private syncBalls(state: GameState) {
    const live = new Set<number>();
    for (const b of state.balls) {
      live.add(b.id);
      let m = this.balls.get(b.id);
      if (!m) {
        if (!BALL_TPL) continue;
        m = BALL_TPL.clone(true);
        R.scene!.add(m);
        this.balls.set(b.id, m);
      }
      const u = b.t;
      m.position.set(
        lerp(b.x0, b.x1, u),
        lerp(b.y0, b.y1, u) + Math.sin(u * Math.PI) * 2.6,
        lerp(b.z0, b.z1, u),
      );
      m.rotation.set(u * b.spin, u * 3.3, u * b.spin * .5);
    }
    for (const [id, m] of [...this.balls]) {
      if (live.has(id)) continue;
      R.scene!.remove(m);
      this.balls.delete(id);
    }
  }

  private syncSuns(state: GameState) {
    const live = new Set<number>();
    for (const s of state.suns) {
      live.add(s.id);
      let m = this.suns.get(s.id);
      if (!m) {
        m = makeSunMesh();
        R.scene!.add(m);
        this.suns.set(s.id, m);
      }
      const blink = s.auto > 4 - 1.2 ? 1 + 0.12 * Math.sin(s.t * 21) : 1;
      const sc = Math.min(1, s.life * 1.5) * SUN_SCALE * blink;
      m.position.set(s.x, s.y, s.z);
      m.quaternion.copy(R.cam!.quaternion);
      m.rotateZ(s.t * 0.85);
      m.scale.setScalar(sc);
    }
    for (const [id, m] of [...this.suns]) {
      if (live.has(id)) continue;
      R.scene!.remove(m);
      m.traverse((o: any) => { if (o.isSprite) o.material.dispose(); });
      this.suns.delete(id);
    }
  }

  private syncGraves(state: GameState) {
    const live = new Set<number>();
    for (const gv of state.graves) {
      live.add(gv.id);
      let g = this.graves.get(gv.id);
      if (!g) {
        g = this.graveMesh(gv, state.level);
        if (!g) continue;
        this.graves.set(gv.id, g);
      }
      if (gv.rise > 0) g.position.y = -1.35 * (gv.rise / 0.65);
      else g.position.y = 0;
      g.rotation.z = Math.sin(gv.t * 1.2) * 0.004 + Math.sin(gv.t * 47) * gv.flash * 0.022;
    }
    for (const [id, g] of [...this.graves]) {
      if (live.has(id)) continue;
      R.scene!.remove(g);
      this.graves.delete(id);
    }
  }

  private disposeCrater(v: CraterView) {
    R.scene!.remove(v.mesh);
    v.mesh.geometry.dispose();
    if (v.ice) {
      (v.mesh.material as THREE.Material).dispose();
      R.scene!.remove(v.ring);
      v.ring.geometry.dispose();
      (v.ring.material as THREE.Material).dispose();
    }
  }

  private syncCraters(state: GameState) {
    const live = new Set<number>();
    for (const c of state.craters) {
      live.add(c.id);
      let v = this.craters.get(c.id);
      if (v && v.ice !== !!c.ice) {
        this.disposeCrater(v);
        this.craters.delete(c.id);
        v = undefined;
      }
      if (!v) {
        if (c.ice) {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 1.86, .07), new THREE.MeshBasicMaterial({
            color: 0x70cdf6, transparent: true, opacity: 0.82, depthWrite: false,
            polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
          }));
          mesh.rotation.x = -HPI;
          mesh.position.set(c.x, .07, c.z);
          mesh.renderOrder = 2;
          R.scene!.add(mesh);
          const ring = new THREE.Mesh(iceTracks(), new THREE.MeshBasicMaterial({
            color: 0xeaffff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide,
          }));
          ring.rotation.x = -HPI;
          ring.position.set(c.x, .11, c.z);
          ring.renderOrder = 2;
          R.scene!.add(ring);
          v = { ice: true, mesh, ring };
        } else {
          const mesh = buildCraterMesh(c, state.level);
          mesh.position.set(c.x, 0, c.z);
          R.scene!.add(mesh);
          v = { ice: false, mesh };
        }
        this.craters.set(c.id, v);
      }
      if (v.ice) {
        const left = c.until - state.t;
        const a = Math.min(1, left / 4);
        (v.mesh.material as THREE.MeshBasicMaterial).opacity = 0.82 * a;
        (v.ring.material as THREE.MeshBasicMaterial).opacity = .75 * a;
      }
    }
    for (const [id, v] of [...this.craters]) {
      if (live.has(id)) continue;
      this.disposeCrater(v);
      this.craters.delete(id);
    }
  }

  private syncBones(state: GameState) {
    const live = new Set<number>();
    for (const b of state.bones) {
      live.add(b.id);
      let m = this.bones.get(b.id);
      if (!m) {
        const S = new Soup();
        S.box(0.06, 0.06, 0.46, 0, 0, 0, COL.bone, { l: L_PLASTER, jit: 0.04 });
        for (const s of [-1, 1]) {
          S.sph(0.065, 0, 0, s * 0.24, COL.bone, { l: L_PLASTER, w: 6, h: 4, smooth: false, sc: [1, 1.15, 1.25] });
          S.sph(0.055, 0, 0.05, s * 0.24, COL.boneD, { l: L_PLASTER, w: 5, h: 4, smooth: false, jit: 0.04 });
        }
        m = new THREE.Mesh(S.build(), MAT.world);
        m.castShadow = true;
        m.receiveShadow = true;
        R.scene!.add(m);
        this.bones.set(b.id, m);
      }
      const p = bonePosition(b);
      m.position.set(p.x, p.y, p.z);
      m.rotation.set(b.t * b.spin, b.t * 3.4, b.t * b.spin * 0.7);
    }
    for (const [id, m] of [...this.bones]) {
      if (live.has(id)) continue;
      R.scene!.remove(m);
      this.bones.delete(id);
    }
  }

  reset() {
    waves.reset();
    this.diveDepth.clear();
    this.clearMap(this.plants, disposePlantView);
    this.clearMap(this.shells, g => { R.scene!.remove(g); disposeShell(g); });
    this.clearMap(this.magnetItems, g => R.scene!.remove(g));
    this.clearMap(this.zombies, disposeZombieView);
    this.clearMap(this.vortices, disposeVortex);
    this.clearMap(this.lobs, m => R.scene!.remove(m));
    this.clearMap(this.suns, m => {
      R.scene!.remove(m);
      m.traverse((o: any) => { if (o.isSprite) o.material.dispose(); });
    });
    this.clearMap(this.graves, g => R.scene!.remove(g));
    this.clearMap(this.craters, v => this.disposeCrater(v));
    this.clearMap(this.bones, m => R.scene!.remove(m));
    this.clearMap(this.balls, m => R.scene!.remove(m));
    this.clearMap(this.ladders, m => R.scene!.remove(m));
    this.clearMap(this.bungees, v => {
      R.scene!.remove(v.reticle);
      R.scene!.remove(v.rope);
      v.rope.geometry.dispose();
      (v.rope.material as THREE.Material).dispose();
    });
    this.clearMap(this.gsReticles, reticle => R.scene!.remove(reticle));
    this.clearMap(this.sniperLines, line => {
      R.scene!.remove(line);
      line.geometry.dispose();
    });
    if (PEA_MESH) PEA_MESH.count = 0;
    if (FIRE_MESH) FIRE_MESH.count = 0;
    if (ICE_MESH) ICE_MESH.count = 0;
    if (BOOMERANG_MESH) BOOMERANG_MESH.count = 0;
    if (COCONUT_MESH) COCONUT_MESH.count = 0;
    if (SPORE_MESH) SPORE_MESH.count = 0;
    if (SPIKE_MESH) SPIKE_MESH.count = 0;
    if (STAR_MESH) STAR_MESH.count = 0;
  }

  private clearMap<T>(map: Map<any, T>, remove: (v: T) => void) {
    for (const v of map.values()) remove(v);
    map.clear();
  }
}

export const VIEW = new GameView();
