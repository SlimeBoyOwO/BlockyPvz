import * as THREE from 'three';
import { Soup, L_PLASTER } from './gfx';
import { MAT } from './state';
import { COL } from './palette';

/** Butter dollop shared by kernel-pult lobs and zombies stuck by butter. */
export function makeButterMesh(): THREE.Mesh {
  // The old kernel projectile, enlarged several times and tinted as butter.
  const S = new Soup();
  S.ico(0.12, 0, 0, 0, COL.butter, { l: L_PLASTER, d: 1, smooth: false, jit: 0.07 });
  S.box(0.035, 0.035, 0.025, 0, 0.1, 0.08, COL.sunHot, { l: L_PLASTER, jit: 0 });
  const m = new THREE.Mesh(S.build(), MAT.world);
  m.scale.setScalar(2.8);
  m.updateMatrix();
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
