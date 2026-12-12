// Lawnwatch MC model studio: rebuilds the BDEngine item-display models
// in the browser.  Plain classic script on purpose so studio.html works
// from file:// (three.js is inlined by tools/build.py).
(function () {
  'use strict';
  const D = globalThis.MC_DATA;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, u) => a + (b - a) * u;
  const smooth = u => u * u * (3 - 2 * u);

  function fatal(msg) {
    const f = $('fatal');
    f.style.display = 'flex';
    f.textContent = msg;
    const l = $('loader'); if (l) l.classList.add('gone');
  }
  if (!D || !D.models) { fatal('没有找到模型数据。请先运行 python tools/mc_models.py 再重新构建。'); return; }

  // ---------- renderer / scene ----------
  const view = $('view'), canvas = $('gl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    fatal('无法启用 WebGL 2。\n' + e.message); return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07120f);
  scene.fog = new THREE.FogExp2(0x07120f, .0085);

  const camera = new THREE.PerspectiveCamera(34, 1, .1, 240);

  scene.add(new THREE.HemisphereLight(0xbfdcff, 0x2a2114, .85));
  const key = new THREE.DirectionalLight(0xfff1dd, 2.0);
  key.position.set(15, 23, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -24; key.shadow.camera.right = 24;
  key.shadow.camera.top = 24; key.shadow.camera.bottom = -24;
  key.shadow.camera.near = 1; key.shadow.camera.far = 80;
  key.shadow.bias = -.0004; key.shadow.normalBias = .04;
  key.target.position.set(0, 1, 0);
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0x7fa8cc, .5);
  fill.position.set(-14, 9, -12); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xff9a50, .38);
  rim.position.set(5, 6, 16); scene.add(rim);

  // floor
  const floorTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0a1712'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#0d1d16';
    for (let i = 0; i < 40; i++) {
      const x = (Math.sin(i * 91.7) * .5 + .5) * 128, y = (Math.sin(i * 57.1) * .5 + .5) * 128;
      g.fillRect(x | 0, y | 0, 3, 3);
    }
    g.strokeStyle = '#14271d'; g.lineWidth = 2;
    g.strokeRect(1, 1, 126, 126);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 40);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: floorTex, color: 0xffffff, roughness: 1, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.02; floor.receiveShadow = true;
  scene.add(floor);

  const padGeo = new THREE.CircleGeometry(1.35, 36);
  const ringGeo = new THREE.RingGeometry(1.32, 1.35, 36);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x0c1d16, roughness: .95, metalness: 0 });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x2a4a35, transparent: true, opacity: .45, side: THREE.DoubleSide });
  const pads = new THREE.Group();
  scene.add(pads);

  const focusRing = new THREE.Mesh(new THREE.RingGeometry(1.38, 1.43, 40),
    new THREE.MeshBasicMaterial({ color: 0xe8b04a, transparent: true, opacity: .8, side: THREE.DoubleSide }));
  focusRing.rotation.x = -Math.PI / 2; focusRing.position.y = .006; focusRing.visible = false;
  scene.add(focusRing);

  // ---------- build all models ----------
  const NARROW = view.clientWidth < 700;
  const COLS = NARROW ? 5 : 9, CELL = 3.4;
  const instances = [];
  const pickMeshes = [];
  const labelsEl = $('labels');
  let buildErrors = 0;

  const order = (D.order || Object.keys(D.models)).filter(n => D.models[n]);
  order.forEach((name, i) => {
    let m;
    try { m = globalThis.buildMCModel(THREE, name); } catch (e) { buildErrors++; console.error(name, e); return; }
    if (!m) return;
    const row = Math.floor(i / COLS), col = i % COLS;
    const rows = Math.ceil(order.length / COLS);
    const cx = (col - (COLS - 1) / 2) * CELL;
    const cz = (row - (rows - 1) / 2) * CELL;
    const box = m.box;
    const midX = (box.min.x + box.max.x) / 2, midZ = (box.min.z + box.max.z) / 2;
    m.group.position.set(cx - midX, -box.min.y + .02, cz - midZ);
    m.group.traverse(o => {
      if (o.isMesh) { o.userData.modelName = name; pickMeshes.push(o); }
    });
    scene.add(m.group);

    const pad = new THREE.Mesh(padGeo, padMat);
    pad.rotation.x = -Math.PI / 2; pad.position.set(cx, .002, cz); pad.receiveShadow = true;
    pads.add(pad);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.set(cx, .004, cz);
    pads.add(ring);

    const wbox = new THREE.Box3().setFromObject(m.group);
    const tag = document.createElement('div');
    tag.className = 'tag';
    const nm = document.createElement('span'); nm.textContent = name;
    const pc = document.createElement('span'); pc.className = 'pc'; pc.textContent = D.models[name].length + 'p';
    tag.append(nm, pc);
    labelsEl.append(tag);

    instances.push({
      name, model: m, group: m.group, box: wbox, cell: new THREE.Vector3(cx, 0, cz),
      tag, index: instances.length,
    });
  });

  const galBox = new THREE.Box3();
  for (const it of instances) galBox.union(it.box);
  const galSphere = galBox.getBoundingSphere(new THREE.Sphere());

  // stats + list
  $('stModels').textContent = instances.length;
  let partTotal = 0;
  for (const it of instances) partTotal += D.models[it.name].length;
  $('stParts').textContent = partTotal;
  $('stHeads').textContent = D.cells.length;

  const listEl = $('list');
  const listItems = [];
  instances.forEach((it, i) => {
    const b = document.createElement('button');
    b.className = 'item';
    const no = document.createElement('span'); no.className = 'no'; no.textContent = String(i + 1).padStart(2, '0');
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = it.name;
    const pc = document.createElement('span'); pc.className = 'pc'; pc.textContent = D.models[it.name].length + 'p';
    b.append(no, nm, pc);
    b.addEventListener('click', () => { focus(it.index); if (window.innerWidth <= 820) $('side').classList.remove('open'); });
    listEl.append(b);
    listItems.push(b);
    it.types = {};
  });

  // ---------- camera ----------
  const cam = { yaw: .46, pitch: .84, radius: 50, target: new THREE.Vector3(0, 1.2, 0) };
  const HOME = { yaw: .46, pitch: .84 };
  const FOCUS_YAW = .86, FOCUS_PITCH = .36;
  let focusIndex = -1, spin = false, showNames = false, fly = null;

  function aspect() { return Math.max(.2, view.clientWidth / Math.max(1, view.clientHeight)); }
  function overviewView() {
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect());
    const gs = galBox.getSize(new THREE.Vector3());
    const yaw = HOME.yaw, pitch = HOME.pitch;
    const pw = gs.x * Math.abs(Math.cos(yaw)) + gs.z * Math.abs(Math.sin(yaw));
    const ph = (gs.x * Math.abs(Math.sin(yaw)) + gs.z * Math.abs(Math.cos(yaw))) * Math.sin(pitch) + gs.y * Math.cos(pitch);
    const r = Math.max(pw / 2 / Math.tan(hfov / 2), ph / 2 / Math.tan(vfov / 2)) * 1.12;
    return { target: new THREE.Vector3(galBox.getCenter(new THREE.Vector3()).x, 1.1, galBox.getCenter(new THREE.Vector3()).z), radius: clamp(r, 18, 160) };
  }
  function focusRadius(box) {
    const s = box.getSize(new THREE.Vector3());
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect());
    const fitH = (Math.max(s.y, 1) / 2) / Math.tan(vfov / 2);
    const fitW = (Math.max(s.x, s.z, 1) / 2) / Math.tan(hfov / 2);
    return clamp(Math.max(fitH, fitW) * 1.7, 2.2, 40);
  }
  function shortest(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function flyTo(target, radius, yaw, pitch, dur) {
    fly = {
      t: 0, dur: dur === undefined ? .55 : dur,
      fT: cam.target.clone(), tT: target.clone(), fR: cam.radius, tR: radius,
      fY: cam.yaw, tY: cam.yaw + shortest(yaw - cam.yaw), fP: cam.pitch, tP: pitch,
    };
  }
  function overview(dur) {
    const o = overviewView();
    flyTo(o.target, o.radius, HOME.yaw, HOME.pitch, dur);
    setFocus(-1);
  }
  function focus(i, instant) {
    if (i < 0 || i >= instances.length) return;
    const it = instances[i];
    const c = it.box.getCenter(new THREE.Vector3());
    const target = new THREE.Vector3(c.x, Math.max(.8, c.y), c.z);
    const r = focusRadius(it.box);
    if (instant) {
      cam.target.copy(target); cam.radius = r; cam.yaw = FOCUS_YAW; cam.pitch = FOCUS_PITCH;
    } else flyTo(target, r, FOCUS_YAW, FOCUS_PITCH);
    setFocus(i);
  }
  function setFocus(i) {
    focusIndex = i;
    listItems.forEach((b, k) => b.classList.toggle('on', k === i));
    const card = $('titlecard');
    if (i < 0) {
      card.classList.add('hide');
      focusRing.visible = false;
      instances.forEach(o => { o.group.visible = true; });
      pads.children.forEach(o => { o.visible = true; });
      history.replaceState(null, '', location.pathname + location.search);
      return;
    }
    const it = instances[i];
    card.classList.remove('hide');
    instances.forEach((o, k) => { o.group.visible = k === i; });
    pads.children.forEach((o, k) => { o.visible = (k >> 1) === i; });
    $('tName').textContent = it.name;
    const s = it.box.getSize(new THREE.Vector3());
    const parts = D.models[it.name];
    const heads = parts.filter(p => p.t === 'PLAYER_HEAD').length;
    $('tMeta').innerHTML = '';
    const meta = document.createElement('div');
    meta.innerHTML = '<b>' + parts.length + '</b> 部件' + (heads ? ' · <b>' + heads + '</b> 头贴图' : '') +
      ' · 尺寸 <b>' + s.x.toFixed(1) + ' × ' + s.y.toFixed(1) + ' × ' + s.z.toFixed(1) + '</b> 格';
    $('tMeta').append(meta);
    const counts = {};
    for (const p of parts) counts[p.t] = (counts[p.t] || 0) + 1;
    const wrap = $('types'); wrap.textContent = '';
    Object.keys(counts).sort((a, b) => counts[b] - counts[a]).forEach(t => {
      const c = document.createElement('span');
      c.className = 'chip' + (t === 'PLAYER_HEAD' ? '' : ' n');
      c.textContent = t.replace(/_/g, ' ').toLowerCase() + ' ×' + counts[t];
      wrap.append(c);
    });
    focusRing.visible = true;
    focusRing.position.set(it.cell.x, .006, it.cell.z);
    listItems[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    try { history.replaceState(null, '', '#' + encodeURIComponent(it.name)); } catch (e) {}
  }

  function updateCamera() {
    const cp = Math.cos(cam.pitch);
    camera.position.set(
      cam.target.x + Math.sin(cam.yaw) * cp * cam.radius,
      cam.target.y + Math.sin(cam.pitch) * cam.radius,
      cam.target.z + Math.cos(cam.yaw) * cp * cam.radius
    );
    camera.lookAt(cam.target);
    camera.updateMatrixWorld();
  }

  // ---------- labels ----------
  const _lv = new THREE.Vector3();
  let hoverName = '';
  function updateLabels() {
    const on = showNames && focusIndex < 0;
    const w = view.clientWidth, h = view.clientHeight;
    const cand = [];
    for (const it of instances) {
      const el = it.tag;
      const isHover = it.name === hoverName && focusIndex < 0;
      if (!on && !isHover) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
      _lv.set((it.box.min.x + it.box.max.x) / 2, it.box.max.y + .3, (it.box.min.z + it.box.max.z) / 2);
      _lv.project(camera);
      if (_lv.z > 1 || _lv.z < -1 || Math.abs(_lv.x) > 1.16 || Math.abs(_lv.y) > 1.16) {
        if (el.style.display !== 'none') el.style.display = 'none';
        continue;
      }
      const sx = (_lv.x * .5 + .5) * w, sy = (-_lv.y * .5 + .5) * h;
      const c = it.box.getCenter(new THREE.Vector3());
      const dist = camera.position.distanceTo(c);
      cand.push({ it, el, isHover, sx, sy, wpx: el._w || it.name.length * 11 + 40, hpx: 19, prio: (isHover ? 1e9 : 0) + 100 / Math.max(1, dist) });
    }
    cand.sort((a, b) => b.prio - a.prio);
    const placed = [];
    for (const c of cand) {
      let hide = false;
      if (!c.isHover) {
        const x0 = c.sx - c.wpx / 2, x1 = c.sx + c.wpx / 2, y0 = c.sy - c.hpx, y1 = c.sy;
        for (const r of placed) {
          if (x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]) { hide = true; break; }
        }
        if (!hide) placed.push([x0, y0, x1, y1]);
      }
      if (hide) { if (c.el.style.display !== 'none') c.el.style.display = 'none'; continue; }
      c.el.style.display = '';
      c.el.style.left = c.sx.toFixed(1) + 'px';
      c.el.style.top = c.sy.toFixed(1) + 'px';
      c.el.classList.toggle('focus', c.isHover);
      c.el._w = c.el.offsetWidth;
    }
  }

  // ---------- input ----------
  const ptrs = new Map();
  let drag = null, moved = 0, pinch = null;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function localXY(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickMeshes, false);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.modelName) o = o.parent;
      if (!o) continue;
      const idx = findIndex(o.userData.modelName);
      if (idx >= 0 && !instances[idx].group.visible) continue;
      return o.userData.modelName;
    }
    return null;
  }
  function findIndex(name) { for (let i = 0; i < instances.length; i++) if (instances[i].name === name) return i; return -1; }

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button > 0 && e.button !== 1) { /* right/middle handled */ }
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = 0;
    if (ptrs.size === 1) {
      drag = { mode: (e.button === 1 || e.button === 2 || e.shiftKey) ? 'pan' : 'orbit', x: e.clientX, y: e.clientY };
      pinch = null;
    } else if (ptrs.size === 2) {
      const p = [...ptrs.values()];
      pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2 };
      drag = null;
    }
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) {
      const q = pick(e.clientX, e.clientY);
      hoverName = q || '';
      canvas.classList.toggle('pick', !!q);
      return;
    }
    const prev = ptrs.get(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size >= 2 && pinch) {
      const p = [...ptrs.values()];
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      const mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
      if (d > 1 && pinch.d > 1) {
        cam.radius = clamp(cam.radius * (pinch.d / d), 1.2, 90);
        panBy(mx - pinch.mx, my - pinch.my);
      }
      pinch = { d, mx, my };
      moved = 99;
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (drag.mode === 'pan') panBy(dx, dy);
    else {
      cam.yaw -= dx * .0062;
      cam.pitch = clamp(cam.pitch + dy * .0048, .12, 1.47);
    }
  });
  function endPointer(e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0) {
      if (drag && moved < 7 && e.button === 0) {
        const name = pick(e.clientX, e.clientY);
        if (name) {
          const i = findIndex(name);
          if (i === focusIndex) overview();
          else focus(i);
        }
      }
      drag = null; pinch = null;
      canvas.classList.remove('drag');
    } else if (ptrs.size === 1) {
      const p = [...ptrs.values()][0];
      drag = { mode: 'orbit', x: p.x, y: p.y };
      pinch = null;
    }
  }
  canvas.addEventListener('pointerleave', () => { hoverName = ''; canvas.classList.remove('pick'); });
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    cam.radius = clamp(cam.radius * Math.exp(e.deltaY * (e.ctrlKey ? .004 : .0011)), 1.2, 90);
  }, { passive: false });

  function panBy(dx, dy) {
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const k = 2 * cam.radius * Math.tan(vfov / 2) / Math.max(1, view.clientHeight);
    const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    cam.target.x = clamp(cam.target.x - rx * dx * k + fx * dy * k, -34, 34);
    cam.target.z = clamp(cam.target.z - rz * dx * k + fz * dy * k, -34, 34);
    cam.target.y = clamp(cam.target.y + dy * k * .15, 0, 5);
  }

  // ---------- UI ----------
  const q = $('q');
  function filter() {
    const s = q.value.trim().toLowerCase();
    instances.forEach((it, i) => {
      let ok = !s || it.name.includes(s);
      if (!ok && s) {
        const names = D.models[it.name].map(p => p.t.toLowerCase());
        ok = names.some(n => n.includes(s));
      }
      listItems[i].style.display = ok ? '' : 'none';
    });
  }
  q.addEventListener('input', filter);
  $('clear').onclick = () => { q.value = ''; filter(); q.focus(); };
  $('overview').onclick = () => overview();
  $('spin').onclick = e => { spin = !spin; e.currentTarget.classList.toggle('on', spin); };
  $('names').onclick = e => { showNames = !showNames; e.currentTarget.classList.toggle('on', showNames); updateLabels(); };
    $('menu').onclick = () => $('side').classList.toggle('open');
  $('titlecard').addEventListener('click', () => overview());

  window.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'f' || k === '0') { overview(); e.preventDefault(); }
    else if (k === 'q') { cam.yaw -= .12; e.preventDefault(); }
    else if (k === 'e') { cam.yaw += .12; e.preventDefault(); }
    else if (k === 'n') { $('names').click(); }
    else if (k === '+' || k === '=') { cam.radius = clamp(cam.radius * .88, 1.2, 90); }
    else if (k === '-') { cam.radius = clamp(cam.radius * 1.14, 1.2, 90); }
    else if (k === 'w' || k === 'arrowup') { panBy(0, -18); e.preventDefault(); }
    else if (k === 's' || k === 'arrowdown') { panBy(0, 18); e.preventDefault(); }
    else if (k === 'a' || k === 'arrowleft') { panBy(-18, 0); e.preventDefault(); }
    else if (k === 'd' || k === 'arrowright') { panBy(18, 0); e.preventDefault(); }
  });

  // ---------- resize / loop ----------
  function resize() {
    const w = Math.max(1, view.clientWidth), h = Math.max(1, view.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(view);
  resize();

  let last = performance.now(), frames = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    if (fly) {
      fly.t += dt;
      const u = smooth(clamp(fly.t / fly.dur, 0, 1));
      cam.target.lerpVectors(fly.fT, fly.tT, u);
      cam.radius = lerp(fly.fR, fly.tR, u);
      cam.yaw = lerp(fly.fY, fly.tY, u);
      cam.pitch = lerp(fly.fP, fly.tP, u);
      if (u >= 1) fly = null;
    } else if (spin && ptrs.size === 0) {
      cam.yaw += dt * .22;
    }
    updateCamera();
    updateLabels();
    renderer.render(scene, camera);
    if (++frames === 3) $('loader').classList.add('gone');
  }

  // initial view + deep link
  const o = overviewView();
  cam.target.copy(o.target); cam.radius = o.radius;
  updateCamera();
  let startName = '';
  try { startName = decodeURIComponent((location.hash || '').slice(1)); } catch (e) {}
  const si = findIndex(startName);
  if (si >= 0) focus(si, true);
  else if (NARROW) focus(5, true);
  else setFocus(-1);
  requestAnimationFrame(loop);

  globalThis.__studio = { THREE, scene, camera, cam, instances, focus, overview, setFocus, flyTo, renderer, updateCamera, HOME };

  // hide loader once the atlas really has pixels (fallback: 1.6s)
  const A = globalThis.mcAssets && globalThis.mcAssets(THREE);
  if (A && A.atlas) {
    const t0 = performance.now();
    const wait = setInterval(() => {
      if (A.atlas.image || performance.now() - t0 > 1600) { clearInterval(wait); $('loader').classList.add('gone'); }
    }, 60);
  }
})();
