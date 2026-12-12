
// Seed-packet icons come from the real plant models: every template is
// rendered once into a small offscreen target from a three-quarter view and
// copied into a 2D canvas the HUD can draw.  The render is linear-light, so
// the pixels are encoded to sRGB by hand before they go into the canvas.
const PLANT_ICON = { size: 96, cvs: {}, shadow: {}, ready: false, busy: false };

function iconCanvas(buf, SZ) {
  const cv = document.createElement('canvas'); cv.width = cv.height = SZ;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(SZ, SZ);
  const enc = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055));
  for (let y = 0; y < SZ; y++) {
    const sy = SZ - 1 - y;                 // readPixels is bottom-up
    for (let x = 0; x < SZ; x++) {
      const si = (sy * SZ + x) * 4, di = (y * SZ + x) * 4;
      if (buf[si + 3] < 128) continue;     // keep the paper visible around it
      im.data[di] = enc(buf[si] / 255);
      im.data[di + 1] = enc(buf[si + 1] / 255);
      im.data[di + 2] = enc(buf[si + 2] / 255);
      im.data[di + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  return cv;
}

// A tinted silhouette of the icon, dropped under it so it sits on the paper.
function iconShadow(cv) {
  const sh = document.createElement('canvas'); sh.width = cv.width; sh.height = cv.height;
  const c = sh.getContext('2d');
  c.drawImage(cv, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = 'rgba(40,29,14,.5)';
  c.fillRect(0, 0, sh.width, sh.height);
  return sh;
}

function buildPlantIcons() {
  const SZ = PLANT_ICON.size, r = R.renderer;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xb8d4e4, 0x5a4630, 1.05));
  const key = new THREE.DirectionalLight(0xffe6c6, 2.65); key.position.set(7, 11, 9);
  const fill = new THREE.DirectionalLight(0x86b4e0, .55); fill.position.set(-8, 4, -5);
  const warm = new THREE.DirectionalLight(0xffb070, .35); warm.position.set(3, 2, 10);
  scene.add(key, fill, warm);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 240);

  const rt = new THREE.WebGLRenderTarget(SZ, SZ, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat, type: THREE.UnsignedByteType,
    depthBuffer: true, stencilBuffer: false, generateMipmaps: false,
  });
  const buf = new Uint8Array(SZ * SZ * 4);
  const savedRT = r.getRenderTarget(), savedColor = r.getClearColor(new THREE.Color()), savedAlpha = r.getClearAlpha();
  // Each recovered model was authored facing its own way, so pick the hero
  // angle per plant: azimuth from +z toward +x, elevation 27 degrees.
  const ICON_YAW = {
    pea: 45, sun: 90, wall: 90, potato: 90, ice: 90, cherry: 45, repeater: 45, snowpea: 45, chomp: 90,
    sunshroom: 90, puff: 60, fume: 90, scare: 60,
    sweet: 90, icebomb: 90, doom: 90, hypno: 60, gravebuster: 90,
    bonk: 90, cabbage: 60, kernel: 60, melon: 60, gatling: 45,
  };
  const dir = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const upW = new THREE.Vector3(0, 1, 0), elev = 27 * PI / 180;
  const box = new THREE.Box3(), center = new THREE.Vector3(), d = new THREE.Vector3(), view = new THREE.Vector3();
  try {
    for (const kind in MC_TEMPLATE) {
      const tpl = MC_TEMPLATE[kind];
      if (!tpl || !tpl.group) continue;
      const a = (ICON_YAW[kind] || 60) * PI / 180;
      dir.set(Math.sin(a) * Math.cos(elev), Math.sin(elev), Math.cos(a) * Math.cos(elev)).normalize();
      right.crossVectors(upW, dir).normalize();
      up.crossVectors(dir, right).normalize();
      const g = tpl.group.clone(true);
      scene.add(g);
      box.setFromObject(g); box.getCenter(center);
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (let i = 0; i < 8; i++) {
        d.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(center);
        const px = d.dot(right), py = d.dot(up);
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
      }
      view.copy(center)
        .addScaledVector(right, (minX + maxX) / 2)
        .addScaledVector(up, (minY + maxY) / 2);
      const half = Math.max(maxX - minX, maxY - minY) * .5 * 1.045;
      cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
      cam.position.copy(view).addScaledVector(dir, 80);
      cam.lookAt(view); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(scene, cam);
      r.readRenderTargetPixels(rt, 0, 0, SZ, SZ, buf);
      const cv = PLANT_ICON.cvs[kind] = iconCanvas(buf, SZ);
      PLANT_ICON.shadow[kind] = iconShadow(cv);
      scene.remove(g);
    }
  } finally {
    r.setRenderTarget(savedRT);
    r.setClearColor(savedColor, savedAlpha);
    rt.dispose();
  }
}

// The atlas is decoded asynchronously, so wait for it, then render once.
function initPlantIcons() {
  if (PLANT_ICON.ready || PLANT_ICON.busy) return;
  if (!Object.keys(MC_TEMPLATE).length) return;
  const atlas = MC_ASSET && MC_ASSET.atlas;
  if (!atlas || !atlas.image || !atlas.image.width) return;
  PLANT_ICON.busy = true;
  try { buildPlantIcons(); PLANT_ICON.ready = true; }
  catch (e) { console.warn('plant icons failed', e); }
  PLANT_ICON.busy = false;
}
