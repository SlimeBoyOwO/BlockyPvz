import * as THREE from 'three';
import { HPI, TAU } from '../core/math';
import { MAT } from './state';
import { Soup, L_PLASTER } from './gfx';
import { COL } from './palette';

let SUN_GEO: THREE.BufferGeometry | null = null;
export const SUN_SCALE = 1.25;

export function initSunGeo() {
  const S = new Soup();
  S.cyl(0.155, 0.055, 0, 0, 0.02, COL.sun, { n: 12, r: [HPI, 0, 0], rt: 0.88, l: L_PLASTER, jit: 0, uvs: 1 });
  S.cyl(0.105, 0.03, 0, 0, 0.055, COL.sunHot, { n: 10, r: [HPI, 0, 0], rt: 0.92, l: L_PLASTER, jit: 0, uvs: 1 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    S.box(0.045, 0.17, 0.04, Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.01, i % 2 ? COL.sunHot : COL.sun,
      { r: [0, 0, a - HPI], l: L_PLASTER, jit: 0, uvs: 1 });
  }
  SUN_GEO = S.build();
}

export function makeSunMesh(): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(SUN_GEO!, MAT.sun);
  const glow = new THREE.Sprite(MAT.glow.clone());
  glow.material.color.setHex(0xffc860);
  glow.material.opacity = 0.5;
  glow.scale.set(1.1, 1.1, 1);
  glow.position.z = -0.08;
  g.add(core, glow);
  return g;
}

export const BLOB_GEO = new THREE.PlaneGeometry(1, 1);

export function makeBlob(scale: number, opacity: number): THREE.Mesh {
  const m = new THREE.Mesh(BLOB_GEO, MAT.blob.clone());
  m.material.opacity = opacity;
  m.rotation.x = -HPI;
  m.scale.set(scale, scale, 1);
  m.position.y = 0.026;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}
