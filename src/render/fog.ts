import * as THREE from 'three';

/** World-space night fog state, fed by the view each frame. */
export const FOG = {
  on: false,
  /** 0 = fog still off the right edge of the lawn, 1 = fully slid in over the right half. */
  slide: 1,
  count: 0,
  /** x, z, world radius, enabled — the shader intersects the view ray with a horizontal fog plane and applies these in world XZ. */
  lights: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)),
};
