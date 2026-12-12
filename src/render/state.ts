import type * as THREE from 'three';

export interface RenderState {
  renderer: THREE.WebGLRenderer | null;
  scene: THREE.Scene | null;
  cam: THREE.OrthographicCamera | null;
  dw: number; dh: number; iw: number; ih: number;
  dpr: number; cssW: number; cssH: number;
  viewH: number; viewW: number; px: number;
  rt: Record<string, THREE.WebGLRenderTarget>;
  mats: Record<string, THREE.ShaderMaterial>;
  fsScene: THREE.Scene | null;
  fsCam: THREE.OrthographicCamera | null;
  fsMesh: THREE.Mesh | null;
  frameDt: number;
}

export const R: RenderState = {
  renderer: null, scene: null, cam: null,
  dw: 2, dh: 2, iw: 2, ih: 2, dpr: 1, cssW: 2, cssH: 2,
  viewH: 16.2, viewW: 16.2, px: 0.03,
  rt: {}, mats: {}, fsScene: null, fsCam: null, fsMesh: null, frameDt: 0,
};

export const SH = {
  uTime: { value: 0 },
  uTexA: { value: null as unknown },
  uTexH: { value: null as unknown },
  uBump: { value: 0.05 },
};

export const MAT: Record<string, any> = {};

export const VIEW = {
  shake: 0,
};
