import * as THREE from 'three';
import type { Zombie } from '../core/types';
import { PI } from '../core/math';
import { ZOMBIE_TYPES } from '../content/zombies';
import { R } from './state';
import { MC_TEMPLATE } from './plant-models';
import { ICON_YAW } from './icons';
import {
  PartBatch, beginParts, endParts, createZombieView, disposeZombieView,
  rigZombie, updateZombieView, type ZombieView,
} from './zombie-view';

/** Selects a representative world rig/skin for zombies that appear in a themed world. */
function previewLevel(type: string): number {
  if (['piano', 'flock', 'chick', 'miner', 'bull', 'revolver', 'carthelm'].includes(type)) return 5;
  if (type === 'giant') return 4;
  if (['ra', 'pharaoh', 'slab'].includes(type)) return 2;
  if (['diver', 'dolphin', 'icecar', 'brickhelm'].includes(type)) return 3;
  if (['pirate', 'gull', 'impcannon', 'barrel', 'barrelhelm', 'imp'].includes(type)) return 4;
  if (['balloon', 'clown', 'pogo', 'knight', 'joust'].includes(type)) return 6;
  if (['ladder', 'bungee', 'basketball', 'gentleman'].includes(type)) return 7;
  return 0;
}

function makePreviewZombie(type: string): Zombie | null {
  const def = ZOMBIE_TYPES[type];
  if (!def) return null;
  let scale = 1.08;
  if (type === 'giant') scale *= 2.12;
  else if (type === 'imp') scale *= 0.65;
  else if (type === 'chick') scale *= 0.48;
  else if (type === 'slab') scale = 1;
  const armor = def.armor || 0;
  return {
    id: -1, type, def,
    row: 4, mummy: def.render.body === 'mummy',
    x: 0, y: 0, z: 0,
    hp: def.hp, maxHp: def.hp,
    armor, armorMax: armor, spd: def.spd,
    ph: 0, t: 0, flash: 0, eat: 0, fall: 0,
    dying: false, dead: false, dieT: 0,
    scale, yaw: 0,
    tint: [1, 1, 1], tint0: [1, 1, 1],
    freeze: 0, stun: 0, slow: 0,
    vaulted: false, vaultT: 0, vaultFrom: 0, vaultTo: 0,
    groan: 0, bite: 0, emberT: 5, torchOut: false,
    raged: false, charmed: false, charmT: 0, lure: null,
    boneCd: 0, throwT: 0, sumCd: 0, sumCount: 0, riseT: 0,
    hasLadder: type === 'ladder',
    umbrellaCharges: type === 'gentleman' ? 30 : undefined,
    carryingImp: type === 'joust' || type === 'bull',
    pogoLost: false,
    burrowing: false, reverse: false,
  } as unknown as Zombie;
}

const _size = new THREE.Vector3();

export class AlmanacPreview {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  private width = 0;
  private height = 0;
  private time = 0;

  private mode: 'none' | 'plant' | 'zombie' = 'none';
  private plantPivot: THREE.Group | null = null;
  private plantRadius = 1;
  private plantYaw = 0;

  private z: Zombie | null = null;
  private zView: ZombieView | null = null;
  private zCenter = new THREE.Vector3(0, 1, 0);
  private zRadius = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: true, premultipliedAlpha: false,
      powerPreference: 'default',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene.add(new THREE.HemisphereLight(0xcfe6f5, 0x4a3e2f, 1.05));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.45);
    key.position.set(6, 10, 11);
    const fill = new THREE.DirectionalLight(0x92b8e8, 0.7);
    fill.position.set(-8, 4, 5);
    const warm = new THREE.DirectionalLight(0xffb070, 0.45);
    warm.position.set(3, 2, -8);
    this.scene.add(key, fill, warm);
  }

  resize(w: number, h: number) {
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
  }

  clear() {
    if (this.plantPivot) {
      this.scene.remove(this.plantPivot);
      this.plantPivot = null;
    }
    if (this.zView) {
      const main = R.scene;
      R.scene = this.scene;
      disposeZombieView(this.zView);
      R.scene = main;
      this.zView = null;
    }
    this.z = null;
    this.mode = 'none';
  }

  showPlant(model: string): boolean {
    this.clear();
    const tpl = MC_TEMPLATE[model];
    if (!tpl || !tpl.group) return false;
    const clone = tpl.group.clone(true);
    clone.matrixAutoUpdate = true;
    clone.position.set(0, 0, 0);
    const inner = new THREE.Group();
    inner.add(clone);
    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner);
    if (box.isEmpty()) return false;
    const center = box.getCenter(new THREE.Vector3());
    box.getSize(_size);
    clone.position.sub(center);
    const pivot = new THREE.Group();
    pivot.add(inner);
    this.scene.add(pivot);
    this.plantPivot = pivot;
    this.plantRadius = Math.max(0.25, _size.length() * 0.5);
    this.plantYaw = -((ICON_YAW[model] ?? 60) * PI) / 180;
    this.mode = 'plant';
    return true;
  }

  showZombie(type: string): boolean {
    this.clear();
    const z = makePreviewZombie(type);
    if (!z) return false;
    const main = R.scene;
    R.scene = this.scene;
    let view: ZombieView;
    try {
      view = createZombieView(z, previewLevel(type));
    } finally {
      R.scene = main;
    }
    view.shadow.visible = false;
    this.z = z;
    this.zView = view;
    this.mode = 'zombie';

    // Pose once, measure the visible body, and frame the camera to fit it.
    this.poseZombie(0);
    const box = this.measureZombie(view);
    if (box.isEmpty()) {
      this.zCenter.set(0, 1, 0);
      this.zRadius = 1.2;
    } else {
      box.getCenter(this.zCenter);
      box.getSize(_size);
      this.zRadius = Math.max(0.35, _size.length() * 0.5);
    }
    return true;
  }

  private poseZombie(dt: number) {
    const z = this.z, view = this.zView;
    if (!z || !view) return;
    if (dt > 0) {
      z.t += dt;
      z.ph += dt * 2.2;
    }
    beginParts();
    rigZombie(z, view);
    endParts();
    if (view.byKey.rope) view.byKey.rope.visible = false;
    updateZombieView(view, z, 0, false);
    if (view.byKey.rope) view.byKey.rope.visible = false;
  }

  private measureZombie(view: ZombieView): THREE.Box3 {
    const box = new THREE.Box3();
    const main = R.scene!;
    const moved: PartBatch[] = [];
    for (const b of PartBatch.all) {
      if (b.mesh.parent !== this.scene) {
        this.scene.add(b.mesh);
        moved.push(b);
      }
    }
    try {
      this.scene.updateMatrixWorld(true);
      for (const b of PartBatch.all) {
        if (!b.n) continue;
        const m = b.mesh as THREE.InstancedMesh;
        m.computeBoundingBox();
        if (m.boundingBox && !m.boundingBox.isEmpty()) box.union(m.boundingBox);
      }
      for (const g of view.attachments) {
        if (!g.visible) continue;
        const gb = new THREE.Box3().setFromObject(g);
        if (!gb.isEmpty()) box.union(gb);
      }
    } finally {
      for (const b of moved) if (b.mesh.parent === this.scene) main.add(b.mesh);
    }
    return box;
  }

  private fitCamera(radius: number, center: THREE.Vector3, az: number, elev: number) {
    const aspect = this.width / Math.max(1, this.height);
    const base = radius * 1.12;
    const halfW = base * Math.max(1, aspect);
    const halfH = base * Math.max(1, 1 / aspect);
    const cam = this.cam;
    cam.left = -halfW;
    cam.right = halfW;
    cam.top = halfH;
    cam.bottom = -halfH;
    cam.position.set(
      center.x + Math.sin(az) * Math.cos(elev) * 30,
      center.y + Math.sin(elev) * 30,
      center.z + Math.cos(az) * Math.cos(elev) * 30,
    );
    cam.up.set(0, 1, 0);
    cam.lookAt(center);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }

  render(dt: number) {
    if (!this.width || !this.height || this.mode === 'none') return;
    this.time += Math.min(Math.max(dt, 0), 0.1);
    const r = this.renderer;
    if (this.mode === 'plant' && this.plantPivot) {
      this.plantPivot.rotation.y = this.plantYaw + Math.sin(this.time * 0.55) * 0.32;
      this.plantPivot.position.y = Math.sin(this.time * 1.4) * this.plantRadius * 0.022;
      this.fitCamera(this.plantRadius, ZERO, 0, 0.32);
      r.clear();
      r.render(this.scene, this.cam);
      return;
    }
    if (this.mode === 'zombie' && this.z && this.zView) {
      const main = R.scene!;
      this.poseZombie(dt);
      const moved: PartBatch[] = [];
      for (const b of PartBatch.all) {
        if (b.mesh.parent !== this.scene) {
          this.scene.add(b.mesh);
          moved.push(b);
        }
      }
      try {
        this.scene.updateMatrixWorld(true);
        const az = 0.85 + Math.sin(this.time * 0.42) * 0.22;
        this.fitCamera(this.zRadius, this.zCenter, az, 0.18);
        r.clear();
        r.render(this.scene, this.cam);
      } finally {
        for (const b of moved) if (b.mesh.parent === this.scene) main.add(b.mesh);
      }
    }
  }

  dispose() {
    this.clear();
    this.renderer.dispose();
  }
}

const ZERO = new THREE.Vector3(0, 0, 0);

export function createAlmanacPreview(canvas: HTMLCanvasElement): AlmanacPreview {
  return new AlmanacPreview(canvas);
}
