import * as THREE from 'three';
import type { GameState, Grave } from '../core/types';
import { LAWN } from '../core/config';
import { HPI, lerp } from '../core/math';
import { R, MAT } from './state';
import { COL } from './palette';
import { Soup, L_PLASTER } from './gfx';
import { buildMCModel } from './mcbuild';
import { makeBlob, makeSunMesh, SUN_SCALE, initSunGeo } from './scenery';
import { createPlantView, animatePlantView, disposePlantView, type PlantView } from './plant-models';
import {
  createZombieView, disposeZombieView, rigZombie, updateZombieView, beginParts, endParts,
  type ZombieView,
} from './zombie-view';
import { bonePosition } from '../sim/systems/bones';

const PEA_CAP = 160;
const LOB_TEMPLATES: Record<string, THREE.Object3D> = {};
const GRAVE_TEMPLATES: any[] = [];

let PEA_MESH: THREE.InstancedMesh | null = null;
let ICE_MESH: THREE.InstancedMesh | null = null;
let SPORE_MESH: THREE.InstancedMesh | null = null;
let CRATER_GEO: THREE.CircleGeometry | null = null;
let CRATER_RING: THREE.RingGeometry | null = null;

const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pv = new THREE.Vector3(), _pS = new THREE.Vector3(1, 1, 1);

export class GameView {
  plants = new Map<number, PlantView>();
  zombies = new Map<number, ZombieView>();
  lobs = new Map<number, THREE.Object3D>();
  suns = new Map<number, THREE.Group>();
  graves = new Map<number, THREE.Object3D>();
  craters = new Map<number, { mesh: THREE.Mesh; ring: THREE.Mesh }>();
  bones = new Map<number, THREE.Mesh>();

  init() {
    this.initPeas();
    this.initLobs();
    this.initGraves();
    this.initCraters();
    initSunGeo();
  }

  private initPeas() {
    const S = new Soup();
    S.ico(0.13, 0, 0, 0, COL.pea, { l: L_PLASTER, d: 1, smooth: false, jit: 0, uvs: 1 });
    const geo = S.build();
    PEA_MESH = new THREE.InstancedMesh(geo, MAT.pea, PEA_CAP);
    PEA_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    PEA_MESH.frustumCulled = false;
    PEA_MESH.castShadow = false;
    PEA_MESH.receiveShadow = true;
    R.scene!.add(PEA_MESH);
    ICE_MESH = new THREE.InstancedMesh(geo, MAT.icePea, PEA_CAP);
    ICE_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ICE_MESH.frustumCulled = false;
    ICE_MESH.castShadow = false;
    ICE_MESH.receiveShadow = true;
    R.scene!.add(ICE_MESH);
    const S2 = new Soup();
    S2.ico(0.105, 0, 0, 0, COL.spore, { l: L_PLASTER, d: 1, smooth: false, jit: 0, uvs: 1 });
    SPORE_MESH = new THREE.InstancedMesh(S2.build(), MAT.spore, PEA_CAP);
    SPORE_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    SPORE_MESH.frustumCulled = false;
    SPORE_MESH.castShadow = false;
    SPORE_MESH.receiveShadow = true;
    R.scene!.add(SPORE_MESH);
  }

  private initLobs() {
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
    {
      const S = new Soup();
      S.ico(0.12, 0, 0, 0, COL.kernel, { l: L_PLASTER, d: 1, smooth: false, jit: 0.07 });
      S.box(0.035, 0.035, 0.025, 0, 0.1, 0.08, COL.butter, { l: L_PLASTER, jit: 0 });
      LOB_TEMPLATES.kernel = new THREE.Mesh(S.build(), MAT.world);
    }
    {
      const S = new Soup();
      S.box(0.19, 0.085, 0.15, 0, 0, 0, COL.butter, { l: L_PLASTER, jit: 0.03 });
      S.box(0.16, 0.035, 0.12, 0, 0.055, 0, COL.sunHot, { l: L_PLASTER, jit: 0.02 });
      LOB_TEMPLATES.butter = new THREE.Mesh(S.build(), MAT.world);
    }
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

  private initCraters() {
    CRATER_GEO = new THREE.CircleGeometry(LAWN.cell * 0.45, 22);
    CRATER_RING = new THREE.RingGeometry(LAWN.cell * 0.45, LAWN.cell * 0.58, 22);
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
    this.syncPlants(state);
    this.syncZombies(state, dt);
    this.syncPeas(state);
    this.syncLobs(state);
    this.syncSuns(state);
    this.syncGraves(state);
    this.syncCraters(state);
    this.syncBones(state);
  }

  private syncPlants(state: GameState) {
    const live = new Set<number>();
    for (const p of state.plants) {
      if (p.dead) continue;
      live.add(p.id);
      let v = this.plants.get(p.id);
      if (!v) {
        v = createPlantView(p);
        this.plants.set(p.id, v);
      }
      animatePlantView(v, p, 0);
    }
    for (const [id, v] of [...this.plants]) {
      if (live.has(id)) continue;
      disposePlantView(v);
      this.plants.delete(id);
    }
  }

  private syncZombies(state: GameState, dt: number) {
    const live = new Set<number>();
    beginParts();
    for (const z of state.zombies) {
      if (z.dead) continue;
      live.add(z.id);
      let v = this.zombies.get(z.id);
      if (!v) {
        v = createZombieView(z);
        this.zombies.set(z.id, v);
      }
      rigZombie(z, v);
      updateZombieView(v, z, dt);
    }
    endParts();
    for (const [id, v] of [...this.zombies]) {
      if (live.has(id)) continue;
      disposeZombieView(v);
      this.zombies.delete(id);
    }
  }

  private syncPeas(state: GameState) {
    let gn = 0, in_ = 0, sn = 0;
    for (const q of state.peas) {
      _pm.compose(_pv.set(q.x, q.y, q.z), _pq.identity(), _pS.set(1, 1, 1));
      if (q.spore) {
        if (sn < PEA_CAP) SPORE_MESH!.setMatrixAt(sn++, _pm);
      } else if (q.ice) {
        if (in_ < PEA_CAP) ICE_MESH!.setMatrixAt(in_++, _pm);
      } else if (gn < PEA_CAP) {
        PEA_MESH!.setMatrixAt(gn++, _pm);
      }
    }
    PEA_MESH!.count = gn;
    ICE_MESH!.count = in_;
    SPORE_MESH!.count = sn;
    PEA_MESH!.instanceMatrix.needsUpdate = true;
    ICE_MESH!.instanceMatrix.needsUpdate = true;
    SPORE_MESH!.instanceMatrix.needsUpdate = true;
  }

  private syncLobs(state: GameState) {
    const live = new Set<number>();
    for (const b of state.lobs) {
      live.add(b.id);
      let m = this.lobs.get(b.id);
      if (!m) {
        m = this.lobMesh(b.proj);
        if (!m) continue;
        R.scene!.add(m);
        this.lobs.set(b.id, m);
      }
      const u = b.t;
      m.position.set(
        lerp(b.x0, b.x1, u),
        lerp(b.y0, 0.82, u) + Math.sin(u * Math.PI) * 2.35,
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

  private syncCraters(state: GameState) {
    const live = new Set<number>();
    for (const c of state.craters) {
      live.add(c.id);
      let v = this.craters.get(c.id);
      if (!v) {
        const mesh = new THREE.Mesh(CRATER_GEO!, new THREE.MeshBasicMaterial({
          color: 0x241a12, transparent: true, opacity: 0.82, depthWrite: false,
          polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
        }));
        mesh.rotation.x = -HPI;
        mesh.position.set(c.x, 0.034, c.z);
        mesh.renderOrder = 2;
        R.scene!.add(mesh);
        const ring = new THREE.Mesh(CRATER_RING!, new THREE.MeshBasicMaterial({
          color: 0x0d0a07, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide,
        }));
        ring.rotation.x = -HPI;
        ring.position.set(c.x, 0.033, c.z);
        ring.renderOrder = 2;
        R.scene!.add(ring);
        v = { mesh, ring };
        this.craters.set(c.id, v);
      }
      const left = c.until - state.t;
      const a = Math.min(1, left / 4);
      (v.mesh.material as THREE.MeshBasicMaterial).opacity = 0.82 * a;
      (v.ring.material as THREE.MeshBasicMaterial).opacity = 0.42 * a;
    }
    for (const [id, v] of [...this.craters]) {
      if (live.has(id)) continue;
      R.scene!.remove(v.mesh);
      R.scene!.remove(v.ring);
      v.mesh.geometry.dispose();
      (v.mesh.material as THREE.Material).dispose();
      v.ring.geometry.dispose();
      (v.ring.material as THREE.Material).dispose();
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
    this.clearMap(this.plants, disposePlantView);
    this.clearMap(this.zombies, disposeZombieView);
    this.clearMap(this.lobs, m => R.scene!.remove(m));
    this.clearMap(this.suns, m => {
      R.scene!.remove(m);
      m.traverse((o: any) => { if (o.isSprite) o.material.dispose(); });
    });
    this.clearMap(this.graves, g => R.scene!.remove(g));
    this.clearMap(this.craters, v => {
      R.scene!.remove(v.mesh);
      R.scene!.remove(v.ring);
      v.mesh.geometry.dispose();
      (v.mesh.material as THREE.Material).dispose();
      v.ring.geometry.dispose();
      (v.ring.material as THREE.Material).dispose();
    });
    this.clearMap(this.bones, m => R.scene!.remove(m));
    if (PEA_MESH) PEA_MESH.count = 0;
    if (ICE_MESH) ICE_MESH.count = 0;
    if (SPORE_MESH) SPORE_MESH.count = 0;
  }

  private clearMap<T>(map: Map<number, T>, remove: (v: T) => void) {
    for (const v of map.values()) remove(v);
    map.clear();
  }
}

export const VIEW = new GameView();
