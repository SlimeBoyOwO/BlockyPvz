
const CAM = { yaw: .3, elev: 42 * PI / 180, dist: 40, x: 0, y: 0, z: 0, zoom: 1, base: 52, minZoom: .55, maxZoom: 6, orbitOn: true };
const CAM_HOME = { yaw: .3, elev: 42 * PI / 180, x: 0, z: 0, zoom: 1 };
const _cr = new THREE.Vector3(), _cu = new THREE.Vector3(), _cd = new THREE.Vector3(), _ct = new THREE.Vector3();

function applyCamera() {
  const cam = R.cam, e = CAM.elev, sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw);
  _cd.set(Math.cos(e) * sy, Math.sin(e), Math.cos(e) * cy);
  _cr.set(cy, 0, -sy);
  _cu.set(-Math.sin(e) * sy, Math.cos(e), -Math.sin(e) * cy);
  const aspect = R.dw / R.dh;
  // Fit the 36 x 20 lawn: on a wide screen show the whole yard, on a phone
  // keep a playable crop instead of shrinking the plants to specks.
  const fitW = lerp(23, 68, smooth(.55, 1.2, aspect));
  const base = Math.max(26, fitW / aspect);
  CAM.base = base;
  const viewH = base / CAM.zoom;
  R.viewH = viewH; R.viewW = viewH * aspect; R.px = viewH / R.ih;
  const shake = G.shake * G.shake;
  const tx = CAM.x + Math.sin(G.t * .13) * .05 + Math.sin(G.t * 47.3) * shake * .28;
  const tz = CAM.z + Math.cos(G.t * .11) * .04 + Math.cos(G.t * 39.7) * shake * .28;
  _ct.set(tx, CAM.y + Math.sin(G.t * 31.1) * shake * .18, tz);
  cam.left = -viewH * aspect / 2; cam.right = viewH * aspect / 2; cam.top = viewH / 2; cam.bottom = -viewH / 2;
  cam.near = .5; cam.far = 110;
  cam.position.copy(_ct).addScaledVector(_cd, CAM.dist);
  cam.up.set(0, 1, 0); cam.lookAt(_ct);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if (FX.dust) { FX.dust.mat.uniforms.uScale.value = 1 / R.px; FX.spark.mat.uniforms.uScale.value = 1 / R.px; }
}

// Pan by a pointer delta in device pixels, moving the ground with the finger.
function camPan(dx, dy) {
  const aspect = R.dw / R.dh, upp = CAM.base / CAM.zoom * aspect / R.dw;
  const se = Math.max(.3, Math.sin(CAM.elev));
  const du = dx * upp, dv = -dy * upp, sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw);
  CAM.x = clamp(CAM.x - cy * du + sy * dv / se, -20, 20);
  CAM.z = clamp(CAM.z + sy * du + cy * dv / se, -11, 11);
}

// Zoom by factor f while keeping the world point under (px, py) put.
function camZoomAt(f, px, py) {
  const z0 = CAM.zoom, z1 = clamp(z0 * f, CAM.minZoom, CAM.maxZoom);
  if (Math.abs(z1 - z0) < 1e-5) return;
  const aspect = R.dw / R.dh, upp = CAM.base / z0 * aspect / R.dw;
  const k = 1 - z0 / z1, se = Math.max(.3, Math.sin(CAM.elev));
  const a = (px - R.dw / 2) * upp * k, b = -(py - R.dh / 2) * upp * k / se;
  const sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw);
  CAM.x = clamp(CAM.x + cy * a - sy * b, -20, 20);
  CAM.z = clamp(CAM.z - sy * a - cy * b, -11, 11);
  CAM.zoom = z1;
}
function camZoomBy(f) { camZoomAt(f, R.dw / 2, R.dh / 2); }

// Orbit the camera around the current focus point.
function camOrbit(dx, dy) {
  CAM.yaw += dx * .0065;
  CAM.elev = clamp(CAM.elev + dy * .0045, 18 * PI / 180, 78 * PI / 180);
}
function camReset() {
  CAM.yaw = CAM_HOME.yaw; CAM.elev = CAM_HOME.elev; CAM.x = CAM_HOME.x; CAM.z = CAM_HOME.z; CAM.zoom = CAM_HOME.zoom;
}

let _last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!_last) _last = now;
  const raw = (now - _last) / 1000;
  if (raw < .010) return;
  _last = now;
  const rdt = clamp(raw, .004, .05); R.frameDt = rdt;
  if (UI.camKeys) UI.camKeys(rdt);
  if (!G.paused) gameStep(rdt);
  if (!PLANT_ICON.ready) initPlantIcons();
  applyCamera();
  renderFrame();
  UI.draw(G.paused ? 0 : rdt);
}

function boot() {
  initRenderer();
  resizeRenderer();
  initMaterials();
  initFX();
  initPlants();
  initZKits();
  initSkeletonKit();
  initMummyKit();
  initArmorKits();
  initGraves();
  initWorld();
  initGame();
  UI.init();
  // A portrait phone gets a steeper, taller view of the long lawn.
  if (R.dw < R.dh * .85) { CAM.elev = CAM_HOME.elev = 54 * PI / 180; CAM.zoom = 1.05; CAM_HOME.zoom = 1.05; }
  try { AU.muted = localStorage.getItem('lawnwatch.muted') === '1'; } catch (e) {}
  newGame();
  if (HASH.egypt) newGame(2);
  else if (HASH.night) newGame(1);
  window.addEventListener('resize', resizeRenderer);
  window.addEventListener('orientationchange', () => setTimeout(resizeRenderer, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeRenderer);
  R.renderer.domElement.addEventListener('webglcontextlost', e => e.preventDefault());

  window.__pvz = {
    G, R, CAM, UI, LAWN, PLANT, MAX_WAVE, step: gameStep, applyCamera, newGame, spawnZombie, spawnSun, pickCell, tryPlant, hitZombie,
    toggleShovel, shovelAt, freezeCell, PLANT_ICON, startLevelTransition, setNightLook, setLevelLook, WORLD,
    spawnGraves, clearGraves, graveAt, hurtGrave, makeCrater, craterAt, charmZombie,
    makeGrave, throwBone, clearBones, ZOMBIE_TYPES, zombieTypeForWave, LEVELS, nextLevel, fireLob, firstTargetAhead, bonkTarget, LOB_TEMPLATES,
    startNight() { startLevelTransition(1); },
    startDay() { startLevelTransition(0); },
    startEgypt() { startLevelTransition(2); },
    camPan, camZoomAt, camZoomBy, camOrbit, camReset,
    tick(n, dt) { for (let i = 0; i < (n || 1); i++) gameStep(dt || 1 / 30); applyCamera(); },
    plantAt(row, col, kind) { G.sun += 999; G.selected = kind; G.cool[kind] = 0; return tryPlant(row, col); },
    collectAll() { for (const s of [...G.suns]) collectSun(s); },
    killAll() { for (const z of [...G.zombies]) startZombieDeath(z); },
    speed(n) { for (let i = 0; i < n; i++) gameStep(1 / 30); },
  };

  if (HASH.ff) { const n = Math.round(+HASH.ff * 30); for (let i = 0; i < n; i++) gameStep(1 / 30); }
  const ld = document.getElementById('load'); if (ld) ld.remove();
  applyCamera();
  _last = performance.now();
  requestAnimationFrame(frame);
}

function start() {
  try { boot(); }
  catch (e) {
    const ld = document.getElementById('load');
    if (ld) ld.innerHTML = 'Lawnwatch could not start.<br><small>It needs a browser with WebGL 2 turned on.</small>';
    throw e;
  }
}
requestAnimationFrame(() => setTimeout(start, 0));
