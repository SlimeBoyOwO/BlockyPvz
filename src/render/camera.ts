import * as THREE from "three";
import { PI, clamp, lerp, smooth } from "../core/math";
import { R } from "./state";
import { FX } from "./gfx";
import { G } from "../sim/state";
import { LAWN } from "../core/config";

export const CAM = {
  yaw: 0.3,
  elev: (42 * PI) / 180,
  dist: 40,
  x: 0,
  y: 0,
  z: 0,
  zoom: 1,
  base: 52,
  minZoom: 0.55,
  maxZoom: 6,
  orbitOn: false,
};
export const CAM_HOME = { yaw: 0, elev: (45 * PI) / 180, x: 0, z: -1.5 };
let entranceFrom = {
  yaw: CAM.yaw,
  elev: CAM.elev,
  x: CAM.x,
  y: CAM.y,
  z: CAM.z,
  zoom: CAM.zoom,
};

function lawnZoom() {
  const aspect = R.dw / R.dh;
  const base = Math.max(26, lerp(23, 68, smooth(0.55, 1.2, aspect)) / aspect);
  const height = Math.max(
    (2 * LAWN.halfD * Math.sin(CAM_HOME.elev)) / 0.84,
    (2 * LAWN.halfW) / (0.9 * aspect),
  );
  // Leave room for the roof garden and the band on the stage wings.
  const framing = G.level === 7 || G.level === 8 ? 1.31 : 1;
  return clamp(base / (height * framing), CAM.minZoom, CAM.maxZoom);
}

export function beginLawnCamera() {
  entranceFrom = {
    yaw: CAM.yaw,
    elev: CAM.elev,
    x: CAM.x,
    y: CAM.y,
    z: CAM.z,
    zoom: CAM.zoom,
  };
}

export function updateLawnCamera(progress: number) {
  const t = clamp(progress, 0, 1),
    ease = t * t * (3 - 2 * t);
  const turn = Math.atan2(
    Math.sin(-entranceFrom.yaw),
    Math.cos(-entranceFrom.yaw),
  );
  CAM.yaw = entranceFrom.yaw + turn * ease;
  CAM.elev = lerp(entranceFrom.elev, CAM_HOME.elev, ease);
  CAM.x = lerp(entranceFrom.x, 0, ease);
  CAM.y = lerp(entranceFrom.y, 0, ease);
  CAM.z = lerp(entranceFrom.z, CAM_HOME.z, ease);
  CAM.zoom = lerp(entranceFrom.zoom, lawnZoom(), ease);
  if (t === 1) CAM.yaw = CAM_HOME.yaw;
}

const _cr = new THREE.Vector3(),
  _cu = new THREE.Vector3(),
  _cd = new THREE.Vector3(),
  _ct = new THREE.Vector3();

export function applyCamera() {
  const cam = R.cam!,
    e = CAM.elev,
    sy = Math.sin(CAM.yaw),
    cy = Math.cos(CAM.yaw);
  _cd.set(Math.cos(e) * sy, Math.sin(e), Math.cos(e) * cy);
  _cr.set(cy, 0, -sy);
  _cu.set(-Math.sin(e) * sy, Math.cos(e), -Math.sin(e) * cy);
  const aspect = R.dw / R.dh;
  const fitW = lerp(23, 68, smooth(0.55, 1.2, aspect));
  const base = Math.max(26, fitW / aspect);
  CAM.base = base;
  const viewH = base / CAM.zoom;
  R.viewH = viewH;
  R.viewW = viewH * aspect;
  R.px = viewH / R.ih;
  const shake = G.shake * G.shake;
  const tx = CAM.x + Math.sin(G.t * 47.3) * shake * 0.28;
  const tz = CAM.z + Math.cos(G.t * 39.7) * shake * 0.28;
  _ct.set(tx, CAM.y + Math.sin(G.t * 31.1) * shake * 0.18, tz);
  cam.left = (-viewH * aspect) / 2;
  cam.right = (viewH * aspect) / 2;
  cam.top = viewH / 2;
  cam.bottom = -viewH / 2;
  cam.near = 0.5;
  cam.far = 110;
  cam.position.copy(_ct).addScaledVector(_cd, CAM.dist);
  cam.up.set(0, 1, 0);
  cam.lookAt(_ct);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  if (FX.dust) {
    FX.dust.mat.uniforms.uScale.value = 1 / R.px;
    FX.spark!.mat.uniforms.uScale.value = 1 / R.px;
  }
}

export function camPan(dx: number, dy: number) {
  const aspect = R.dw / R.dh,
    upp = ((CAM.base / CAM.zoom) * aspect) / R.dw;
  const se = Math.max(0.3, Math.sin(CAM.elev));
  const du = dx * upp,
    dv = -dy * upp,
    sy = Math.sin(CAM.yaw),
    cy = Math.cos(CAM.yaw);
  CAM.x = clamp(CAM.x - cy * du + (sy * dv) / se, -20, 20);
  CAM.z = clamp(CAM.z + sy * du + (cy * dv) / se, -11, 11);
}

export function camZoomAt(f: number, px: number, py: number) {
  // Zoom stays locked until the look/orbit button has been switched on.
  if (!CAM.orbitOn) return;
  const z0 = CAM.zoom,
    z1 = clamp(z0 * f, CAM.minZoom, CAM.maxZoom);
  if (Math.abs(z1 - z0) < 1e-5) return;
  const aspect = R.dw / R.dh,
    upp = ((CAM.base / z0) * aspect) / R.dw;
  const k = 1 - z0 / z1,
    se = Math.max(0.3, Math.sin(CAM.elev));
  const a = (px - R.dw / 2) * upp * k,
    b = (-(py - R.dh / 2) * upp * k) / se;
  const sy = Math.sin(CAM.yaw),
    cy = Math.cos(CAM.yaw);
  CAM.x = clamp(CAM.x + cy * a - sy * b, -20, 20);
  CAM.z = clamp(CAM.z - sy * a - cy * b, -11, 11);
  CAM.zoom = z1;
}

export function camZoomBy(f: number) {
  camZoomAt(f, R.dw / 2, R.dh / 2);
}

export function camOrbit(dx: number, dy: number) {
  CAM.yaw += dx * 0.0065;
  CAM.elev = clamp(CAM.elev + dy * 0.0045, (18 * PI) / 180, (78 * PI) / 180);
}

export function camReset() {
  CAM.yaw = CAM_HOME.yaw;
  CAM.elev = CAM_HOME.elev;
  CAM.x = CAM_HOME.x;
  CAM.z = CAM_HOME.z;
  CAM.y = 0;
  CAM.zoom = lawnZoom();
}
