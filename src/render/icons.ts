import { makeSunMesh } from './scenery';
import * as THREE from 'three';
import { PI } from '../core/math';
import { R } from './state';
import { MC_TEMPLATE } from './plant-models';
import { MC_ASSET } from './mcbuild';

export const PLANT_ICON = {
  size: 96,
  cvs: {} as Record<string, HTMLCanvasElement>,
  shadow: {} as Record<string, HTMLCanvasElement>,
  ready: false,
  busy: false,
};

function iconCanvas(buf: Uint8Array, SZ: number) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = SZ;
  const ctx = cv.getContext('2d')!;
  const im = ctx.createImageData(SZ, SZ);
  const enc = (v: number) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  for (let y = 0; y < SZ; y++) {
    const sy = SZ - 1 - y;
    for (let x = 0; x < SZ; x++) {
      const si = (sy * SZ + x) * 4, di = (y * SZ + x) * 4;
      if (buf[si + 3] < 128) continue;
      im.data[di] = enc(buf[si] / 255);
      im.data[di + 1] = enc(buf[si + 1] / 255);
      im.data[di + 2] = enc(buf[si + 2] / 255);
      im.data[di + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  return cv;
}

function iconShadow(cv: HTMLCanvasElement) {
  const sh = document.createElement('canvas');
  sh.width = cv.width;
  sh.height = cv.height;
  const c = sh.getContext('2d')!;
  c.drawImage(cv, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = 'rgba(40,29,14,.5)';
  c.fillRect(0, 0, sh.width, sh.height);
  return sh;
}

export const ICON_YAW: Record<string, number> = {
  sniper: 32, boomerang: 58, bean: 60, stack: 55, split: 17, frostmelon: 60, reed: 60,
  pea: 45, sun: 90, wall: 90, potato: 90, ice: 90, cherry: 45, repeater: 45, snowpea: 45, chomp: 90,
  sunshroom: 90, puff: 60, fume: 90, scare: 60,
  sweet: 60, icebomb: 90, doom: 90, hypno: 60, gravebuster: 90,
  bonk: -45, cabbage: 60, kernel: 60, melon: 60, gatling: 45, lily: 60,
  dragon: 60, coconut: 60, spike: 20, steelspike: 20, squash: 20, threepeater: 77, tallnut: 90, kelp: 24, jalapeno: 22, torchwood: 28,
  seashroom: 20, plantern: 68, cactus: 68, blover: 10, starfruit: 10, pumpkin: 12, magnemush: 68,
  umbrella: 60, garlic: 60, flowerpot: 55,
};

function buildPlantIcons() {
  const SZ = PLANT_ICON.size, r = R.renderer!;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xb8d4e4, 0x5a4630, 1.05));
  const key = new THREE.DirectionalLight(0xffe6c6, 2.65);
  key.position.set(7, 11, 9);
  const fill = new THREE.DirectionalLight(0x86b4e0, 0.55);
  fill.position.set(-8, 4, -5);
  const warm = new THREE.DirectionalLight(0xffb070, 0.35);
  warm.position.set(3, 2, 10);
  scene.add(key, fill, warm);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 240);

  const rt = new THREE.WebGLRenderTarget(SZ, SZ, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat, type: THREE.UnsignedByteType,
    depthBuffer: true, stencilBuffer: false, generateMipmaps: false,
  });
  const buf = new Uint8Array(SZ * SZ * 4);
  const savedRT = r.getRenderTarget(), savedColor = r.getClearColor(new THREE.Color()), savedAlpha = r.getClearAlpha();
  const dir = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const upW = new THREE.Vector3(0, 1, 0), elev = (27 * PI) / 180;
  const box = new THREE.Box3(), center = new THREE.Vector3(), d = new THREE.Vector3(), view = new THREE.Vector3();
  try {
    // Capture the actual collectible with its glow, front-on, for the HUD.
    const sunlight = makeSunMesh();
    scene.add(sunlight);
    cam.left = cam.bottom = -.52;
    cam.right = cam.top = .52;
    cam.position.set(0, 0, 5);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    r.setRenderTarget(rt);
    r.setClearColor(0, 0);
    r.clear();
    r.render(scene, cam);
    r.readRenderTargetPixels(rt, 0, 0, SZ, SZ, buf);
    PLANT_ICON.cvs.sunlight = iconCanvas(buf, SZ);
    scene.remove(sunlight);
    (sunlight.children[1] as THREE.Sprite).material.dispose();
    for (const kind in MC_TEMPLATE) {
      const tpl = MC_TEMPLATE[kind];
      if (!tpl || !tpl.group) continue;
      const a = ((ICON_YAW[kind] || 60) * PI) / 180;
      dir.set(Math.sin(a) * Math.cos(elev), Math.sin(elev), Math.cos(a) * Math.cos(elev)).normalize();
      right.crossVectors(upW, dir).normalize();
      up.crossVectors(dir, right).normalize();
      const g = tpl.group.clone(true);
      scene.add(g);
      box.setFromObject(g);
      box.getCenter(center);
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (let i = 0; i < 8; i++) {
        d.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(center);
        const px = d.dot(right), py = d.dot(up);
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      view.copy(center).addScaledVector(right, (minX + maxX) / 2).addScaledVector(up, (minY + maxY) / 2);
      const half = Math.max(maxX - minX, maxY - minY) * 0.5 * 1.045;
      cam.left = -half;
      cam.right = half;
      cam.top = half;
      cam.bottom = -half;
      cam.position.copy(view).addScaledVector(dir, 80);
      cam.lookAt(view);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(scene, cam);
      r.readRenderTargetPixels(rt, 0, 0, SZ, SZ, buf);
      const cv = (PLANT_ICON.cvs[kind] = iconCanvas(buf, SZ));
      PLANT_ICON.shadow[kind] = iconShadow(cv);
      scene.remove(g);
    }
  } finally {
    r.setRenderTarget(savedRT);
    r.setClearColor(savedColor, savedAlpha);
    rt.dispose();
  }
}

export function initPlantIcons() {
  if (PLANT_ICON.ready || PLANT_ICON.busy) return;
  if (!Object.keys(MC_TEMPLATE).length) return;
  const atlas = MC_ASSET && MC_ASSET.atlas;
  if (!atlas || !atlas.image || !atlas.image.width) return;
  PLANT_ICON.busy = true;
  try {
    buildPlantIcons();
    PLANT_ICON.ready = true;
  } catch (e) {
    console.warn('plant icons failed', e);
  }
  PLANT_ICON.busy = false;
}
