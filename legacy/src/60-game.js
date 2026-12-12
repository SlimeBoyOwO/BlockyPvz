
const G = {
  t: 0, state: 'play', paused: false, sun: 150, wave: 0, best: 0, kills: 0,
  plants: [], zombies: [], peas: [], lobs: [], suns: [], queue: [], grid: [],
  graves: [], craters: [], bones: [], cardPage: 0,
  cool: {}, selected: null, shovel: false, waveNext: 20, skyNext: 5, shake: 0,
  waveTotal: 0, waveKilled: 0,
  level: 0, phase: 'play', phaseT: 0, toLevel: 0,
};
// Ten waves, then the lawn is safe.
const MAX_WAVE = 10;
const BEST_KEY = level => level === 1 ? 'lawnwatch.bestNight' : (level === 2 ? 'lawnwatch.bestEgypt' : 'lawnwatch.best');
let PEA_MESH = null, ICE_MESH = null, SPORE_MESH = null, HIGHLIGHT = null;
const PEA_CAP = 160;
// A sun that sits on the lawn this long is picked up for you.
const SUN_AUTO = 5;

const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pv = new THREE.Vector3(), _pS = new THREE.Vector3(1, 1, 1);
const _rayO = new THREE.Vector3(), _rayD = new THREE.Vector3();

// ---------- gravestones and doom craters ----------
const GRAVE_TEMPLATES = [];
function initGraves() {
  for (const name of ['墓碑0', '墓碑1', '墓碑2', '墓碑3']) {
    try {
      const m = buildMCModel(THREE, name, {});
      if (m) GRAVE_TEMPLATES.push(m);
    } catch (e) { console.warn('grave model failed', name, e); }
  }
}
function graveAt(row, col) {
  for (const gv of G.graves) if (!gv.dead && gv.row === row && gv.col === col) return gv;
  return null;
}
function clearGraves() {
  for (const gv of G.graves) { if (gv.group) R.scene.remove(gv.group); gv.dead = true; }
  G.graves.length = 0;
}
// Raise one grave.  A bone or a plot only takes if the cell is free: a plant,
// a crater or another stone blocks it.
function makeGrave(row, col, o = {}) {
  if (!GRAVE_TEMPLATES.length) return null;
  if (row < 0 || row >= LAWN.rows || col < 0 || col >= LAWN.cols) return null;
  if (graveAt(row, col) || G.grid[row][col] || craterAt(row, col)) return null;
  const tpl = GRAVE_TEMPLATES[Math.floor(rnd() * GRAVE_TEMPLATES.length)];
  const group = tpl.group.clone(true);
  // In Egypt the stones come out of the sand, not a churchyard: repaint the
  // dark grey grave models as plain sandstone.  The shared template is left
  // alone and each stone gets its own geometry and material.
  const egypt = G.level === 2;
  if (egypt) {
    const mats = new Map(), geos = new Map();
    group.traverse(o => {
      if (!o.isMesh) return;
      let geo = geos.get(o.geometry);
      if (!geo) {
        geo = o.geometry.clone();
        const c = geo.attributes.color;
        if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, .5, .35, .17);
        geos.set(o.geometry, geo);
      }
      o.geometry = geo;
      let m = mats.get(o.material);
      if (!m) {
        m = o.material.clone(); m.map = null; if (m.color) m.color.setHex(0xffffff);
        if (m.emissive) { m.emissive.setHex(0x2a1c0e); m.emissiveIntensity = .45; }
        mats.set(o.material, m);
      }
      o.material = m;
    });
  }
  const rise = o.rise || 0;
  const gv = { row, col, x: cellX(col), z: cellZ(row), hp: 1100, maxHp: 1100, flash: 0, t: rnd() * 6, rise, dead: false, group, barY: egypt ? 1.3 : 1.95 };
  group.position.set(gv.x, rise ? -1.35 : 0, gv.z);
  group.rotation.y = rr(-.22, .22) + (rnd() < .5 ? PI : 0);
  group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  R.scene.add(group);
  G.graves.push(gv);
  if (!o.quiet) {
    fxBurst(gv.x, .25, gv.z, 8, COL.earthD, 1.7, .09, .55, { grav: 7 });
    sfx('crumble');
  }
  return gv;
}
function spawnGraves() {
  if (!GRAVE_TEMPLATES.length) return;
  const want = 4 + Math.floor(rnd() * 3), used = new Set();
  let guard = 0;
  while (used.size < want && guard++ < 120) {
    const row = Math.floor(rnd() * LAWN.rows);
    const col = 1 + Math.floor(rnd() * (LAWN.cols - 2));
    const key = row * LAWN.cols + col;
    if (used.has(key)) continue;
    if (makeGrave(row, col, { quiet: true })) used.add(key);
  }
}
function killGrave(gv) {
  if (!gv || gv.dead) return;
  gv.dead = true;
  if (gv.group) R.scene.remove(gv.group);
  const i = G.graves.indexOf(gv); if (i >= 0) swapRemove(G.graves, i);
  fxBurst(gv.x, .6, gv.z, 16, COL.stoneL, 2.7, .11, .85, { grav: 8 });
  fxBurst(gv.x, .2, gv.z, 8, COL.earthD, 1.7, .09, .6, { grav: 7 });
  sfx('crumble');
}
function hurtGrave(gv, dmg) {
  if (!gv || gv.dead) return;
  gv.hp -= dmg; gv.flash = 1;
  if (gv.hp <= 0) killGrave(gv);
}
function updateGraves(dt) {
  for (const gv of G.graves) {
    gv.t += dt;
    gv.flash = Math.max(0, gv.flash - dt * 5);
    if (gv.rise > 0) {
      gv.rise = Math.max(0, gv.rise - dt);
      gv.group.position.y = -1.35 * (gv.rise / .65);
      if (gv.rise <= 0) gv.group.position.y = 0;
    }
    if (gv.group) gv.group.rotation.z = Math.sin(gv.t * 1.2) * .004 + Math.sin(gv.t * 47) * gv.flash * .022;
  }
}

let CRATER_GEO = null;
function initCraters() {
  CRATER_GEO = new THREE.CircleGeometry(LAWN.cell * .45, 22);
}
function craterAt(row, col) {
  for (const c of G.craters) if (c.until > G.t && c.row === row && c.col === col) return c;
  return null;
}
function makeCrater(row, col, dur) {
  if (!CRATER_GEO) initCraters();
  const x = cellX(col), z = cellZ(row);
  const mesh = new THREE.Mesh(CRATER_GEO, new THREE.MeshBasicMaterial({
    color: 0x241a12, transparent: true, opacity: .82, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
  }));
  mesh.rotation.x = -HPI; mesh.position.set(x, .034, z); mesh.renderOrder = 2;
  R.scene.add(mesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(LAWN.cell * .45, LAWN.cell * .58, 22),
    new THREE.MeshBasicMaterial({ color: 0x0d0a07, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -HPI; ring.position.set(x, .033, z); ring.renderOrder = 2;
  R.scene.add(ring);
  G.craters.push({ row, col, x, z, until: G.t + dur, mesh, ring });
}
function clearCraters() {
  for (const c of G.craters) {
    R.scene.remove(c.mesh); R.scene.remove(c.ring);
    c.mesh.material.dispose(); c.ring.geometry.dispose(); c.ring.material.dispose();
  }
  G.craters.length = 0;
}
function updateCraters() {
  for (let i = G.craters.length - 1; i >= 0; i--) {
    const c = G.craters[i], left = c.until - G.t;
    if (left <= 0) {
      R.scene.remove(c.mesh); R.scene.remove(c.ring);
      c.mesh.material.dispose(); c.ring.geometry.dispose(); c.ring.material.dispose();
      swapRemove(G.craters, i); continue;
    }
    const a = Math.min(1, left / 4);
    c.mesh.material.opacity = .82 * a;
    c.ring.material.opacity = .42 * a;
  }
}

function initGame() {
  {
    const S = new Soup();
    S.ico(.13, 0, 0, 0, COL.pea, { l: L_PLASTER, d: 1, smooth: false, jit: 0, uvs: 1 });
    const geo = S.build();
    PEA_MESH = new THREE.InstancedMesh(geo, MAT.pea, PEA_CAP);
    PEA_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    PEA_MESH.frustumCulled = false; PEA_MESH.castShadow = false; PEA_MESH.receiveShadow = true;
    R.scene.add(PEA_MESH);
    ICE_MESH = new THREE.InstancedMesh(geo, MAT.icePea, PEA_CAP);
    ICE_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ICE_MESH.frustumCulled = false; ICE_MESH.castShadow = false; ICE_MESH.receiveShadow = true;
    R.scene.add(ICE_MESH);
    const S2 = new Soup();
    S2.ico(.105, 0, 0, 0, COL.spore, { l: L_PLASTER, d: 1, smooth: false, jit: 0, uvs: 1 });
    SPORE_MESH = new THREE.InstancedMesh(S2.build(), MAT.spore, PEA_CAP);
    SPORE_MESH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    SPORE_MESH.frustumCulled = false; SPORE_MESH.castShadow = false; SPORE_MESH.receiveShadow = true;
    R.scene.add(SPORE_MESH);
  }
  initLobTemplates();
  const hm = new THREE.MeshBasicMaterial({ color: 0xffcf6a, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const cs = LAWN.cell - .06;
  HIGHLIGHT = new THREE.Mesh(new THREE.PlaneGeometry(cs, cs), hm);
  HIGHLIGHT.rotation.x = -HPI; HIGHLIGHT.position.y = .032; HIGHLIGHT.visible = false; HIGHLIGHT.renderOrder = 3;
  R.scene.add(HIGHLIGHT);
  for (let r = 0; r < LAWN.rows; r++) G.grid.push(new Array(LAWN.cols).fill(null));
  for (const k in PLANT) G.cool[k] = 0;
  try { G.best = +localStorage.getItem('lawnwatch.best') || 0; } catch (e) {}
}

function loadBest(level) {
  try { return +localStorage.getItem(BEST_KEY(level)) || 0; } catch (e) { return 0; }
}
function resetRun(level) {
  if (level === undefined) level = G.level | 0;
  for (const p of G.plants) if (p.group) { R.scene.remove(p.group); p.group.traverse(o => { if (o.material && o.material.isMeshBasicMaterial) o.material.dispose(); }); }
  for (const z of G.zombies) {
    releaseAttachments(z);
    if (z.shadow) { R.scene.remove(z.shadow); z.shadow.material.dispose(); }
  }
  for (const s of G.suns) removeSunMesh(s);
  clearGraves(); clearCraters(); clearBones(); clearLobs();
  G.plants.length = 0; G.zombies.length = 0; G.peas.length = 0; G.suns.length = 0; G.queue.length = 0;
  for (let r = 0; r < LAWN.rows; r++) G.grid[r].fill(null);
  G.t = 0; G.level = level; G.state = 'play'; G.phase = 'play'; G.phaseT = 0;
  G.sun = 150; G.wave = 0; G.kills = 0; G.selected = null; G.shovel = false;
  G.waveNext = 20; G.skyNext = level === 1 ? 14 : 5; G.shake = 0; G.paused = false;
  G.waveTotal = 0; G.waveKilled = 0; G.cardPage = level === 2 ? 2 : (level === 1 ? 1 : 0);
  G.best = loadBest(level);
  for (const k in G.cool) G.cool[k] = 0;
  PEA_MESH.count = 0; ICE_MESH.count = 0; SPORE_MESH.count = 0;
  if (WORLD.lamp) WORLD.lamp.intensity = level === 1 ? 9 : (level === 2 ? 0 : 7);
  if (WORLD.door) WORLD.door.intensity = level === 1 ? 7 : (level === 2 ? 4 : 5.5);
  if (UI_READY) UI.reset();
}
function newGame(level) {
  if (level === undefined) level = G.level | 0;
  if (WORLD.trans) abortWorldTransition();
  resetRun(level);
  setLevelLook(level, true);
  // The night and the desert both open with a few stones for the grave
  // buster, the dog-head and the necromancer to argue over.
  if (level >= 1) spawnGraves();
}
function startLevelTransition(to) {
  if (G.state === 'transition' || to === G.level) return;
  if (WORLD.trans) return;
  G.toLevel = to;
  G.state = 'transition'; G.phase = 'crumble'; G.phaseT = 0;
  G.selected = null; G.shovel = false; G.paused = false;
  G.waveNext = 9999;
  // Sweep the field into the dark: no plants, walkers, suns or shots survive.
  for (const p of G.plants) { if (p.group) R.scene.remove(p.group); }
  for (const z of G.zombies) {
    releaseAttachments(z);
    if (z.shadow) { R.scene.remove(z.shadow); z.shadow.material.dispose(); }
  }
  for (const s of G.suns) removeSunMesh(s);
  clearGraves(); clearCraters(); clearBones(); clearLobs();
  G.plants.length = 0; G.zombies.length = 0; G.peas.length = 0; G.suns.length = 0; G.queue.length = 0;
  for (let r = 0; r < LAWN.rows; r++) G.grid[r].fill(null);
  PEA_MESH.count = 0; ICE_MESH.count = 0; SPORE_MESH.count = 0;
  if (UI_READY) { UI.clearBanner(); UI.clearHover(); UI.reset(); }
  worldCrumble();
  G.shake = 1.15;
  sfx('crumble');
}

function saveBest() {
  try { localStorage.setItem(BEST_KEY(G.level), '' + G.best); } catch (e) {}
}
function houseBreached() {
  if (G.state !== 'play') return;
  G.state = 'over'; G.selected = null; G.shovel = false; G.shake = 1;
  if (G.wave > G.best) { G.best = G.wave; saveBest(); }
  sfx('over'); if (UI_READY) UI.clearBanner();
}

// The tenth wave has been cleared: the house is safe.
function lawnDefended() {
  if (G.state !== 'play') return;
  G.state = 'won'; G.selected = null; G.shovel = false; G.shake = .4;
  if (MAX_WAVE > G.best) { G.best = MAX_WAVE; saveBest(); }
  sfx('win'); if (UI_READY) UI.clearBanner();
}

function selectSeed(kind) {
  if (G.state !== 'play') return;
  G.selected = G.selected === kind ? null : kind;
  if (G.selected) G.shovel = false;
  sfx('ui'); if (UI_READY) UI.clearHover();
}

function toggleShovel() {
  if (G.state !== 'play') return;
  G.shovel = !G.shovel;
  if (G.shovel) G.selected = null;
  sfx('ui'); if (UI_READY) UI.clearHover();
}

// Dig up the plant in a cell.  No refund, like the original.
function shovelAt(row, col) {
  if (G.state !== 'play') return false;
  const p = G.grid[row][col];
  if (!p || p.dead) { if (UI_READY) UI.deny(); return false; }
  killPlant(p);
  fxBurst(p.x, .22, p.z, 10, COL.earthD, 2.1, .1, .65, { grav: 7 });
  sfx('dig');
  return true;
}

function pickCell(mx, my) {
  _rayO.set(mx / R.dw * 2 - 1, 1 - my / R.dh * 2, -1).unproject(R.cam);
  R.cam.getWorldDirection(_rayD);
  if (Math.abs(_rayD.y) < 1e-5) return null;
  const t = -_rayO.y / _rayD.y;
  if (t < 0) return null;
  const x = _rayO.x + _rayD.x * t, z = _rayO.z + _rayD.z * t;
  const col = cellCol(x), row = cellRow(z);
  if (col < 0 || col >= LAWN.cols || row < 0 || row >= LAWN.rows) return null;
  const cx = cellX(col), cz = cellZ(row);
  if (Math.abs(x - cx) > LAWN.cell / 2 - .02 || Math.abs(z - cz) > LAWN.cell / 2 - .02) return null;
  return { row, col, x: cx, z: cz };
}

function setHoverCell(cell) {
  const dig = cell && G.shovel && G.state === 'play' && G.grid[cell.row][cell.col];
  const open = cell && G.state === 'play' && !G.grid[cell.row][cell.col] &&
    (G.selected === 'gravebuster' ? !!graveAt(cell.row, cell.col) : (!graveAt(cell.row, cell.col) && !craterAt(cell.row, cell.col)));
  const plant = cell && G.selected && open;
  const p = dig ? cell : (plant ? cell : null);
  HIGHLIGHT.visible = !!p;
  if (p) {
    HIGHLIGHT.position.set(p.x, .032, p.z);
    HIGHLIGHT.material.color.setHex(dig ? 0xff7a4a : 0xffcf6a);
  }
}

function tryPlant(row, col) {
  if (G.state !== 'play' || !G.selected) return false;
  if (row < 0 || row >= LAWN.rows || col < 0 || col >= LAWN.cols) return false;
  const kind = G.selected, def = PLANT[kind];
  if (G.grid[row][col]) { UI.deny(); return false; }
  const gv = graveAt(row, col), cr = craterAt(row, col);
  if (kind === 'gravebuster') {
    if (!gv) { UI.deny(); return false; }
  } else if (gv || cr) { UI.deny(); return false; }
  if (G.sun < def.cost || G.cool[kind] > 0) { UI.deny(); return false; }
  G.sun -= def.cost; G.cool[kind] = def.cd;
  createPlant(kind, row, col);
  G.selected = null; UI.clearHover(); sfx('select');
  return true;
}

function firePea(p, back = 0, ice = false, spore = false) {
  if (G.peas.length >= PEA_CAP) return;
  G.peas.push({
    x: p.x + (p.mouthX || .48) - back, y: p.mouthY || .92, z: p.z, row: p.row,
    trail: 0, spd: spore ? 15 : 18, dmg: (p.def && p.def.dmg) || 20, ice: !!ice, spore: !!spore,
  });
}

function updatePeas(dt) {
  for (let i = G.peas.length - 1; i >= 0; i--) {
    const q = G.peas[i], x0 = q.x;
    q.x += q.spd * dt;
    q.trail -= dt;
    if (q.trail <= 0) {
      q.trail = .045;
      const c = q.spore ? COL.spore : (q.ice ? COL.ice : COL.pea);
      fxPart(q.x - .12, q.y, q.z, 0, .06, 0, c[0], c[1], c[2], .05, .18, { glow: true, grav: 0 });
    }
    let hit = null, bx = 1e9, hitIsGrave = false;
    for (const z of G.zombies) {
      if (z.dead || z.dying || z.charmed || z.row !== q.row) continue;
      // Swept test: the pea can move further than a zombie is wide per frame.
      if (z.x > x0 - .38 && z.x < q.x + .62 && z.x < bx) { bx = z.x; hit = z; hitIsGrave = false; }
    }
    // Gravestones are solid targets and stop peas before the zombies behind them.
    for (const gv of G.graves) {
      if (gv.dead || gv.row !== q.row) continue;
      if (gv.x > x0 - .38 && gv.x < q.x + .62 && gv.x < bx) { bx = gv.x; hit = gv; hitIsGrave = true; }
    }
    if (hit) {
      if (hitIsGrave) {
        hurtGrave(hit, q.dmg);
        fxBurst(q.x, q.y, q.z, 5, COL.stoneL, 1.5, .055, .35, { grav: 5 });
        sfx('clank');
        swapRemove(G.peas, i); continue;
      }
      hitZombie(hit, q.dmg);
      if (q.ice) {
        hit.slow = Math.max(hit.slow || 0, 5);
        extinguishTorch(hit);
        fxBurst(q.x, q.y, q.z, 6, COL.ice, 1.6, .06, .4, { glow: true, grav: 4 });
        sfx('chill');
      } else {
        fxBurst(q.x, q.y, q.z, 5, COL.pea, 1.5, .055, .35, { grav: 5 });
      }
      sfx('hit');
      swapRemove(G.peas, i); continue;
    }
    if (q.x > LAWN.halfW + 6) swapRemove(G.peas, i);
  }
}

function drawPeas() {
  let gn = 0, in_ = 0, sn = 0;
  for (const q of G.peas) {
    _pm.compose(_pv.set(q.x, q.y, q.z), _pq.identity(), _pS.set(1, 1, 1));
    if (q.spore) { if (sn < PEA_CAP) SPORE_MESH.setMatrixAt(sn++, _pm); }
    else if (q.ice) { if (in_ < PEA_CAP) ICE_MESH.setMatrixAt(in_++, _pm); }
    else if (gn < PEA_CAP) PEA_MESH.setMatrixAt(gn++, _pm);
  }
  PEA_MESH.count = gn; ICE_MESH.count = in_; SPORE_MESH.count = sn;
  PEA_MESH.instanceMatrix.needsUpdate = true;
  ICE_MESH.instanceMatrix.needsUpdate = true;
  SPORE_MESH.instanceMatrix.needsUpdate = true;
}

// ---------- lobbed shots from the Egypt pults ----------
// Cabbages, kernels and melons are individual meshes with a parabolic flight:
// only a handful are ever in the air, so an instanced batch would be overkill.
const LOB_TEMPLATES = {};
function initLobTemplates() {
  const add = (key, name, scale) => {
    try {
      const m = buildMCModel(THREE, name, { scale });
      if (!m) return;
      const g = new THREE.Group();
      const c = m.box.getCenter(new THREE.Vector3());
      m.group.position.sub(c);
      g.add(m.group);
      LOB_TEMPLATES[key] = g;
    } catch (e) { console.warn('lob model failed', name, e); }
  };
  add('cabbage', '卷心菜', .8);
  add('melon', '西瓜投掷物', .95);
  {
    const S = new Soup();
    S.ico(.12, 0, 0, 0, COL.kernel, { l: L_PLASTER, d: 1, smooth: false, jit: .07 });
    S.box(.035, .035, .025, 0, .1, .08, COL.butter, { l: L_PLASTER, jit: 0 });
    const m = new THREE.Mesh(S.build(), MAT.world);
    LOB_TEMPLATES.kernel = m;
  }
  {
    const S = new Soup();
    S.box(.19, .085, .15, 0, 0, 0, COL.butter, { l: L_PLASTER, jit: .03 });
    S.box(.16, .035, .12, 0, .055, 0, COL.sunHot, { l: L_PLASTER, jit: .02 });
    const m = new THREE.Mesh(S.build(), MAT.world);
    LOB_TEMPLATES.butter = m;
  }
}
function lobMesh(proj) {
  const tpl = LOB_TEMPLATES[proj] || LOB_TEMPLATES.kernel;
  if (!tpl) return null;
  const m = tpl.clone(true);
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return m;
}
function fireLob(p, target, butterOverride) {
  const def = p.def;
  const butter = butterOverride === undefined ? (def.butter && rnd() < def.butter) : !!butterOverride;
  const proj = butter ? 'butter' : def.proj;
  const mesh = lobMesh(proj);
  if (!mesh) return null;
  const tx = target.x + .1, tz = target.z === undefined ? p.z : target.z;
  const b = {
    row: p.row, x0: p.x + .22, y0: Math.max(1.05, (p.baseY || 0) + .75), z0: p.z,
    x1: tx, z1: tz, t: 0, dur: rr(.64, .8), spin: rr(7, 12),
    dmg: butter ? (def.butterDmg || def.dmg) : def.dmg,
    proj, butter, splash: def.splash || 0, splashDmg: def.splashDmg || 0,
    stun: def.stun || 0, mesh,
  };
  mesh.position.set(b.x0, b.y0, b.z0);
  R.scene.add(mesh);
  G.lobs.push(b);
  return b;
}
function lobImpact(b) {
  const splash = b.splash || 0;
  for (const z of G.zombies) {
    if (z.dead || z.dying || z.charmed) continue;
    const direct = z.row === b.row && Math.abs(z.x - b.x1) < 1.1;
    const d = Math.hypot(z.x - b.x1, z.z - b.z1);
    if (!direct && !(splash && d <= splash)) continue;
    hitZombie(z, direct ? b.dmg : b.splashDmg, false, { bypassDoor: true });
    if (b.butter && direct && !z.dying) z.stun = Math.max(z.stun || 0, b.stun);
    if (!direct) fxBurst(z.x, .9, z.z, 4, COL.melon, 1.4, .06, .4, { grav: 6 });
  }
  for (const gv of G.graves) {
    if (gv.dead) continue;
    const direct = gv.row === b.row && Math.abs(gv.x - b.x1) < 1.1;
    const d = Math.hypot(gv.x - b.x1, gv.z - b.z1);
    if (direct) hurtGrave(gv, b.dmg);
    else if (splash && d <= splash) hurtGrave(gv, b.splashDmg);
  }
  const col = b.butter ? COL.butter : (b.proj === 'melon' ? COL.melon : (b.proj === 'cabbage' ? COL.cabbage : COL.kernel));
  fxBurst(b.x1, .55, b.z1, b.splash ? 18 : 9, col, b.splash ? 3.0 : 1.8, .08, .55, { grav: 6 });
  if (b.splash) fxBurst(b.x1, .35, b.z1, 8, COL.earthD, 2.0, .09, .5, { grav: 6 });
  G.shake = Math.max(G.shake, b.splash ? .14 : .04);
  sfx(b.butter ? 'butter' : 'splat');
}
function updateLobs(dt) {
  for (let i = G.lobs.length - 1; i >= 0; i--) {
    const b = G.lobs[i];
    b.t = Math.min(1, b.t + dt / b.dur);
    const u = b.t;
    b.mesh.position.set(
      lerp(b.x0, b.x1, u),
      lerp(b.y0, .82, u) + Math.sin(u * PI) * 2.35,
      lerp(b.z0, b.z1, u),
    );
    b.mesh.rotation.set(u * b.spin, u * 4.1, u * b.spin * .6);
    if (u < 1) continue;
    R.scene.remove(b.mesh);
    swapRemove(G.lobs, i);
    if (G.state === 'play') lobImpact(b);
  }
}
function clearLobs() {
  for (const b of G.lobs) R.scene.remove(b.mesh);
  G.lobs.length = 0;
}

function spawnSun(x, y, z, sky, val = 25) {
  const mesh = makeSunMesh();
  mesh.position.set(x, y, z);
  R.scene.add(mesh);
  G.suns.push({ x, y, z, vy: sky ? -.2 : 2.4, vx: sky ? 0 : rr(-.65, .65), vz: sky ? 0 : rr(-.45, .45), landed: false, sky, t: rr(0, 4), life: sky ? 21 : 18, val, auto: 0, mesh });
  return G.suns[G.suns.length - 1];
}

function updateSuns(dt) {
  for (let i = G.suns.length - 1; i >= 0; i--) {
    const s = G.suns[i]; s.t += dt;
    if (!s.landed) {
      s.vy -= (s.sky ? 3.2 : 6.2) * dt;
      s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt;
      if (s.y <= .53) { s.y = .53; s.landed = true; s.vy = 0; }
    } else {
      s.life -= dt;
      s.auto += dt;
      s.y = .53 + Math.sin(s.t * 2.1) * .035;
    }
    // Waiting too long on the lawn picks it up automatically.
    if (s.auto >= SUN_AUTO) { collectSun(s); continue; }
    if (s.life <= 0) { removeSunMesh(s); swapRemove(G.suns, i); continue; }
    const blink = s.auto > SUN_AUTO - 1.2 ? 1 + .12 * Math.sin(s.t * 21) : 1;
    const sc = Math.min(1, s.life * 1.5) * (UI.U.hoverSun === s ? 1.14 : 1) * SUN_SCALE * blink;
    s.mesh.position.set(s.x, s.y, s.z);
    s.mesh.quaternion.copy(R.cam.quaternion);
    s.mesh.rotateZ(s.t * .85);
    s.mesh.scale.setScalar(sc);
  }
}

function removeSunMesh(s) {
  R.scene.remove(s.mesh);
  s.mesh.traverse(o => { if (o.isSprite) o.material.dispose(); });
}

function collectSun(s) {
  if (G.state !== 'play') return;
  G.sun += s.val;
  sfx('sun');
  fxBurst(s.x, s.y, s.z, 10, COL.sunHot, 1.8, .07, .5, { glow: true, grav: 1.5 });
  UI.sunFly(s.x, s.y, s.z, s.val);
  const i = G.suns.indexOf(s); if (i >= 0) { removeSunMesh(s); swapRemove(G.suns, i); }
}

function startWave() {
  if (G.wave >= MAX_WAVE) return;
  G.wave++;
  if (G.wave > G.best) { G.best = G.wave; saveBest(); }
  const n = G.wave, count = 2 + Math.floor(n * 1.05), hpMul = 1 + .10 * (n - 1), spdMul = 1 + .012 * (n - 1);
  const dayIntro = n === 2 ? 'cone' : (n === 3 ? 'bucket' : (n === 4 ? 'pole' : (n === 5 ? 'torch' : (n === 6 ? 'football' : null))));
  const nightIntro = n === 2 ? 'paper' : (n === 3 ? 'paper' : (n === 4 ? 'door' : (n === 6 ? 'football' : null)));
  const egyptIntro = n === 2 ? 'cone' : (n === 3 ? 'bucket' : (n === 4 ? 'pole' : (n === 5 ? 'dog' : (n === 6 ? 'necro' : null))));
  const intro = G.level === 1 ? nightIntro : (G.level === 2 ? egyptIntro : dayIntro);
  for (let i = 0; i < count; i++) {
    G.queue.push({
      at: G.t + 1 + i * 2.0,
      row: Math.floor(rnd() * LAWN.rows),
      type: i === 0 && intro ? intro : zombieTypeForWave(n, G.level),
      hpMul, spdMul,
    });
  }
  G.waveTotal = count; G.waveKilled = 0;
  G.waveNext = Math.max(15, 28 - n * .55);
  if (n === MAX_WAVE) UI.banner('FINAL WAVE', 2.6, 1);
  else UI.banner((G.level === 1 ? 'NIGHT WAVE ' : (G.level === 2 ? 'EGYPT WAVE ' : 'WAVE ')) + n, 2.1, n % 5 === 0 ? 1 : 0);
  sfx('horn');
}

function updateGame(dt) {
  G.t += dt; SH.uTime.value = G.t;
  // Terrain break-up between the day and night levels.
  if (G.phase === 'crumble' || G.phase === 'rise') {
    G.phaseT += dt;
    const ev = updateWorldTransition(dt);
    if (G.phase === 'crumble' && ev === 'crumbleDone') {
      resetRun(G.toLevel);
      setLevelLook(G.level, true);
      G.state = 'transition'; G.phase = 'rise'; G.phaseT = 0;
      worldRise();
      UI.banner(LEVELS[G.level].rise, 3.0, 1);
      sfx('rise');
    } else if (G.phase === 'rise' && ev === 'riseDone') {
      G.phase = 'play'; G.state = 'play'; G.waveNext = 8;
      if (G.level >= 1) spawnGraves();
      UI.banner(LEVELS[G.level].title, 2.2, 0);
    }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.4);
    updateFX(dt);
    return;
  }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.4);
  if (G.state === 'play') {
    for (const k in G.cool) G.cool[k] = Math.max(0, G.cool[k] - dt);
    G.skyNext -= dt;
    if (G.skyNext <= 0) {
      G.skyNext = G.level === 1 ? rr(18, 27) : rr(6.5, 9.5);
      const ix = LAWN.cell * 1.4, iz = LAWN.cell * 1.1;
      spawnSun(-LAWN.halfW + ix + rnd() * (LAWN.halfW * 2 - ix * 2), 6.2,
        -LAWN.halfD + iz + rnd() * (LAWN.halfD * 2 - iz * 2), true, 25);
    }
    G.waveNext -= dt;
    if (G.waveNext <= 0 && G.wave < MAX_WAVE) startWave();
    while (G.queue.length && G.queue[0].at <= G.t) {
      const q = G.queue.shift(); spawnZombie(q.row, { hpMul: q.hpMul, spdMul: q.spdMul, type: q.type });
    }
    for (let i = G.plants.length - 1; i >= 0; i--) { const p = G.plants[i]; if (!p.dead) updatePlant(p, dt); }
    updateZombies(dt);
    updatePeas(dt);
    updateLobs(dt);
    updateSuns(dt);
    updateGraves(dt);
    updateCraters();
    updateBones(dt);
    // The last wave is gone: nothing left to queue or kill.
    if (G.wave >= MAX_WAVE && !G.queue.length && !G.zombies.length) lawnDefended();
    const lb = G.level === 1 ? 9 : (G.level === 2 ? 0 : 7), db = G.level === 1 ? 7 : (G.level === 2 ? 4 : 5.5);
    if (WORLD.lamp) WORLD.lamp.intensity = lb * (.94 + .06 * Math.sin(G.t * 17.3) * Math.sin(G.t * 3.1));
    if (WORLD.door) WORLD.door.intensity = db * (.92 + .08 * Math.sin(G.t * 11.7 + 1));
    // The mushroom caps breathe their light.
    if (WORLD.night && WORLD.glowList) for (const g of WORLD.glowList) {
      const k = 1 + .1 * Math.sin(G.t * 1.8 + g.ph);
      g.s.scale.set(g.base * k, g.base * k, 1);
    }
    // The desert braziers flicker, and a thin veil of sand drifts across.
    if (WORLD.egypt && WORLD.egyptGlows) for (const g of WORLD.egyptGlows) {
      const k = .9 + .14 * Math.sin(G.t * 8.7 + g.ph) * Math.sin(G.t * 2.3 + g.ph * .7);
      g.s.scale.set(g.base * k, g.base * k, 1);
      g.s.material.opacity = .5 + .18 * k;
    }
    if (WORLD.egypt) {
      G.sandT = (G.sandT || 0) - dt;
      if (G.sandT <= 0) {
        G.sandT = rr(.06, .16);
        fxPart(LAWN.halfW + rr(-2, 6), rr(.1, 1.3), rr(-LAWN.halfD - 2, LAWN.halfD + 2),
          rr(-3.6, -1.8), rr(.02, .25), rr(-.2, .2),
          COL.sandL[0], COL.sandL[1], COL.sandL[2], rr(.035, .075), rr(.7, 1.5), { grav: .08, drag: .05 });
      }
    }
  } else {
    if (WORLD.lamp) WORLD.lamp.intensity = damp(WORLD.lamp.intensity, .35, 1.4, dt);
    if (WORLD.door) WORLD.door.intensity = damp(WORLD.door.intensity, .25, 1.2, dt);
  }
  updateFX(dt);
}

function gameStep(dt) {
  beginParts();
  updateGame(dt);
  drawZombies();
  endParts();
  drawPeas();
}
