import * as THREE from 'three';
import { R } from './state';
import { Ambience } from './ambient-kit';
import { frr, frnd } from '../core/rng';
import { TAU } from '../core/math';
import { roofHeightAt } from '../core/roof';

// Roof world ambience: warm autumn leaves tumbling down over the rooftop.
// The roof stage sits at y = 0 with tile tops rising from 0.24 to 2.64, so
// leaves spawn well above the ridge and settle onto the roof surface height.

const LEAF_COUNT = 20;
const ROOF_LEVEL = 7;
const BOARD_HALF_X = 18.2;
const BOARD_HALF_Z = 10.2;
const SPAWN_MIN_DROP = 6.0;
const SPAWN_MAX_DROP = 8.2;

const LEAF_W = 0.38;
const LEAF_L = 0.58;

// Bright gold/cream leaves plus a few rust and dark-brown ones so they read
// clearly against the red roof tiles.
const PALETTE_HEX = [0xf6d255, 0xf2a93b, 0xffe28a, 0xc75a2a, 0x8f3d22, 0xe8892f];
const PALETTE = PALETTE_HEX.map(h => new THREE.Color(h));

interface Leaf {
  baseX: number; baseZ: number;
  y: number; z: number;
  driftX: number; driftZ: number;
  fall: number;
  swayAmp: number; swayFreq: number; phase: number;
  ax: number; ay: number; az: number;
  rx: number; ry: number; rz: number;
  scale: number;
  colorIdx: number;
}

let mesh: THREE.InstancedMesh | null = null;
const leaves: Leaf[] = [];

const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _c = new THREE.Color();

function buildLeafGeometry(): THREE.BufferGeometry {
  const hw = LEAF_W / 2, hl = LEAF_L / 2;
  // Pointed leaf silhouette, stem at -Y and tip at +Y.
  const outline: [number, number, number][] = [
    [0, -hl, 0.72],
    [-0.34 * hw, -0.72 * hl, 0.8],
    [-0.8 * hw, -0.28 * hl, 0.86],
    [-hw, 0.14 * hl, 0.9],
    [-0.66 * hw, 0.58 * hl, 0.94],
    [-0.24 * hw, 0.88 * hl, 0.97],
    [0, hl, 1.0],
    [0.24 * hw, 0.88 * hl, 1.0],
    [0.66 * hw, 0.58 * hl, 0.95],
    [hw, 0.14 * hl, 0.9],
    [0.8 * hw, -0.28 * hl, 0.84],
    [0.34 * hw, -0.72 * hl, 0.78],
  ];
  // Slightly brighter centre spine, darker edges, to hint at a folded blade.
  const cx = 0, cy = -0.04 * hl;
  const verts: number[] = [];
  const cols: number[] = [];
  const push = (x: number, y: number, shade: number, side: number) => {
    verts.push(x, 0, y);
    // Left half gets a touch more shade than the right for a soft crease.
    const v = shade * (side < 0 ? 0.88 : 0.96);
    cols.push(v, v * 0.97, v * 0.93);
  };
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const side = (a[0] + b[0]) * 0.5;
    const sideSign = side < 0 ? -1 : 1;
    push(cx, cy, 1.0, sideSign);
    push(a[0], a[1], a[2], sideSign);
    push(b[0], b[1], b[2], sideSign);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return geo;
}

function spawnLeaf(l: Leaf, initial: boolean, index: number) {
  l.baseX = frr(-BOARD_HALF_X, BOARD_HALF_X);
  l.baseZ = frr(-BOARD_HALF_Z, BOARD_HALF_Z);
  const surf = roofHeightAt(ROOF_LEVEL, l.baseX);
  l.y = initial
    ? surf + frr(0.5, SPAWN_MAX_DROP)
    : surf + frr(SPAWN_MIN_DROP, SPAWN_MAX_DROP);
  l.z = l.baseZ;
  l.driftX = frr(0.10, 0.34);
  l.driftZ = frr(-0.16, 0.16);
  l.fall = frr(0.62, 1.08);
  l.swayAmp = frr(0.35, 0.95);
  l.swayFreq = frr(0.6, 1.35);
  l.phase = frnd() * TAU;
  l.ax = frnd() * TAU;
  l.ay = frnd() * TAU;
  l.az = frnd() * TAU;
  l.rx = frr(1.4, 3.6) * (frnd() < 0.5 ? -1 : 1);
  l.ry = frr(0.8, 2.6) * (frnd() < 0.5 ? -1 : 1);
  l.rz = frr(1.0, 2.8) * (frnd() < 0.5 ? -1 : 1);
  l.scale = frr(0.95, 1.35);
  l.colorIdx = index % PALETTE.length;
  if (!initial) l.colorIdx = (l.colorIdx + 1 + Math.floor(frnd() * (PALETTE.length - 1))) % PALETTE.length;
  _c.copy(PALETTE[l.colorIdx]).multiplyScalar(frr(0.88, 1.05));
  mesh!.setColorAt(index, _c);
}

export const leavesAmbience: Ambience = {
  init() {
    if (mesh || !R.scene) return;
    const geo = buildLeafGeometry();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    mesh = new THREE.InstancedMesh(geo, mat, LEAF_COUNT);
    mesh.name = 'roof-leaves';
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 5;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < LEAF_COUNT; i++) {
      const l = {} as Leaf;
      leaves.push(l);
      spawnLeaf(l, true, i);
    }
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    R.scene.add(mesh);
  },

  update(dt: number, time: number) {
    if (!mesh) return;
    mesh.visible = true;
    const step = Math.min(dt, 0.1);
    let colorDirty = false;

    for (let i = 0; i < LEAF_COUNT; i++) {
      const l = leaves[i];
      const swayT = time * l.swayFreq + l.phase;
      l.baseX += l.driftX * step;
      l.baseZ += l.driftZ * step;
      const x = l.baseX + Math.sin(swayT) * l.swayAmp;
      l.z = l.baseZ + Math.cos(swayT * 0.72) * l.swayAmp * 0.32;
      l.y -= (l.fall + 0.16 * Math.sin(swayT * 1.6)) * step;

      const surf = roofHeightAt(ROOF_LEVEL, x);
      if (
        l.y < surf + 0.12 ||
        l.baseX < -BOARD_HALF_X - 1.4 || l.baseX > BOARD_HALF_X + 1.4 ||
        l.baseZ < -BOARD_HALF_Z - 1.2 || l.baseZ > BOARD_HALF_Z + 1.2
      ) {
        spawnLeaf(l, false, i);
        colorDirty = true;
      }

      // Tumbling: continuous spin plus a gentle flutter tied to the sway.
      l.ax += l.rx * step;
      l.ay += l.ry * step;
      l.az += l.rz * step;
      const flutter = Math.sin(swayT * 1.8) * 0.25;
      _e.set(l.ax + flutter, l.ay + swayT * 0.35, l.az + flutter * 0.6);
      _q.setFromEuler(_e);
      _p.set(x, l.y, l.z);
      _s.set(l.scale, l.scale, l.scale);
      _m4.compose(_p, _q, _s);
      mesh.setMatrixAt(i, _m4);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (colorDirty && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  },

  hide() {
    if (!mesh) return;
    mesh.visible = false;
  },
};
