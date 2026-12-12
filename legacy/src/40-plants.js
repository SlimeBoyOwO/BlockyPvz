
const PLANT = {
  pea:      { name: 'PEASHOOTER', cost: 100, cd: 5, hp: 300, kind: 'shoot', rate: 1.45, dmg: 20, shots: 1 },
  sun:      { name: 'SUNFLOWER', cost: 50, cd: 5, hp: 300, kind: 'sun', rate: 16, first: 6 },
  wall:     { name: 'WALL-NUT', cost: 50, cd: 25, hp: 4000, kind: 'wall' },
  potato:   { name: 'POTATO MINE', cost: 25, cd: 25, hp: 300, kind: 'mine', arm: 12, dmg: 1800, radius: 4.2 },
  ice:      { name: 'ICEBERG LETTUCE', cost: 0, cd: 25, hp: 300, kind: 'freeze', freeze: 10 },
  cherry:   { name: 'CHERRY BOMB', cost: 150, cd: 45, hp: 300, kind: 'bomb', fuse: 1.1, dmg: 1800, radius: 7.35 },
  repeater: { name: 'REPEATER', cost: 200, cd: 5, hp: 300, kind: 'shoot', rate: 1.45, dmg: 20, shots: 2, burstGap: .12 },
  snowpea:  { name: 'SNOW PEA', cost: 175, cd: 5, hp: 300, kind: 'shoot', rate: 1.4, dmg: 20, ice: true },
  chomp:    { name: 'CHOMPER', cost: 150, cd: 8, hp: 300, kind: 'chomp', chew: 18, reach: 4.56 },
  // The Egypt garden.  Bonk Choy punches whatever gets close, the pults lob
  // their produce over the front line (and over screen doors), and the
  // gatling pea fires a four-pea burst.
  bonk:     { name: 'BONK CHOY', cost: 150, cd: 5, hp: 300, kind: 'bonk', rate: .6, dmg: 30, reach: 4.0 },
  cabbage:  { name: 'CABBAGE-PULT', cost: 100, cd: 7.5, hp: 300, kind: 'lob', rate: 2.9, dmg: 40, proj: 'cabbage' },
  kernel:   { name: 'KERNEL-PULT', cost: 100, cd: 7.5, hp: 300, kind: 'lob', rate: 2.9, dmg: 20, proj: 'kernel', butter: .25, butterDmg: 40, stun: 4.5 },
  melon:    { name: 'MELON-PULT', cost: 300, cd: 30, hp: 300, kind: 'lob', rate: 2.9, dmg: 80, proj: 'melon', splash: 2.4, splashDmg: 40 },
  gatling:  { name: 'GATLING PEA', cost: 450, cd: 7.5, hp: 300, kind: 'shoot', rate: 1.45, dmg: 20, shots: 4, burstGap: .12 },
  // Night garden.  The sun-shroom starts as the little cap and grows into
  // the big one; puff shoots only at close range, fume sprays through doors,
  // and the scaredy-shroom ducks when anything comes near.
  sunshroom: { name: 'SUN-SHROOM', cost: 25, cd: 7.5, hp: 300, kind: 'sun', rate: 16, first: 6, val: 15, val2: 25, grow: 22 },
  puff:      { name: 'PUFF-SHROOM', cost: 0, cd: 7.5, hp: 300, kind: 'shoot', rate: 1.5, dmg: 15, range: 12, spore: true },
  fume:      { name: 'FUME-SHROOM', cost: 75, cd: 7.5, hp: 300, kind: 'fume', rate: 1.45, dmg: 20, range: 24 },
  scare:     { name: 'SCAREDY-SHROOM', cost: 25, cd: 7.5, hp: 300, kind: 'scare', rate: 1.5, dmg: 20, shy: 2.2, spore: true },
  // The rest of the mushroom patch: the sweet potato draws walkers out of
  // the next lane, the ice-shroom freezes the whole lawn, the doom-shroom
  // leaves a crater, the hypno-shroom turns the zombie that eats it, and
  // the grave buster clears one gravestone.
  sweet:     { name: 'SWEET POTATO', cost: 75, cd: 20, hp: 4000, kind: 'lure', lure: 4.2 },
  icebomb:   { name: 'ICE-SHROOM', cost: 75, cd: 30, hp: 300, kind: 'icebomb', fuse: 1.1, freeze: 8 },
  doom:      { name: 'DOOM-SHROOM', cost: 125, cd: 50, hp: 300, kind: 'bomb', fuse: 1.5, dmg: 3000, radius: 13.5, crater: 45 },
  // The hypno-shroom is deliberately frail: one or two bites is all it takes.
  hypno:     { name: 'HYPNO-SHROOM', cost: 75, cd: 30, hp: 60, kind: 'hypno' },
  gravebuster: { name: 'GRAVE BUSTER', cost: 25, cd: 20, hp: 300, kind: 'gravebuster', time: 1.1 },
};
const PGEO = {};
// The Minecraft/BDEngine models (see pvzData.yml).  The head parts are split
// into their own group so the bob/recoil/facing animation still works.
const MC_PLANT = {
  pea:      { name: '豌豆射手', scale: .74, headParts: [5], pivot: [0, 1.5, 0] },
  sun:      { name: '向日葵', scale: .80, headParts: [5], pivot: [0, 1.375, 0] },
  wall:     { name: '坚果墙', scale: .95, headParts: [0], pivot: [0, 1, 0] },
  potato:   { name: '土豆地雷', scale: 1.0, headParts: [1], pivot: [0, .438, 0] },
  ice:      { name: '冰冻生菜', scale: 1.0, headParts: [0], pivot: [0, .603, 0] },
  cherry:   { name: '樱桃炸弹', scale: .95, headParts: [0, 1, 2, 3, 4], pivot: [0, .75, 0] },
  repeater: { name: '双发射手', scale: .74, headParts: [5], pivot: [0, 1.5, 0] },
  snowpea:  { name: '寒冰射手', scale: .74, headParts: [5], pivot: [0, 1.5, 0] },
  chomp:    { name: '大嘴花', scale: .8, headParts: [4], pivot: [0, 1.625, 0] },
  bonk:     { name: '菜问', scale: .92, headParts: [0], pivot: [0, .82, 0] },
  cabbage:  { name: '卷心菜投手', scale: .9, headParts: [0], pivot: [0, .75, 0] },
  kernel:   { name: '玉米投手', scale: .9, headParts: [2], pivot: [0, .875, 0] },
  melon:    { name: '西瓜投手', scale: .88, headParts: [2], pivot: [0, .75, 0] },
  gatling:  { name: '机枪射手', scale: .74, headParts: [4, 5, 6], pivot: [0, 1.5, 0] },
  sunshroom: { name: '小阳光菇', scale: .92, headParts: [0], pivot: [0, .6875, 0] },
  puff:      { name: '小喷菇', scale: 1.0, headParts: [1], pivot: [0, .65, 0] },
  fume:      { name: '大喷菇', scale: .82, headParts: [1], pivot: [0, 1.1875, 0] },
  scare:     { name: '胆小菇', scale: .92, headParts: [1], pivot: [0, 1.125, 0] },
  // Sweet potato is the potato model without its fuse, washed rose.
  sweet:     { name: '土豆地雷', scale: 1.0, headParts: [1], pivot: [0, .4375, 0] },
  icebomb:   { name: '寒冰菇', scale: .9, headParts: [1], pivot: [0, 1.125, 0] },
  doom:      { name: '毁灭菇', scale: .95, headParts: [1], pivot: [0, 1.0414, 0] },
  hypno:     { name: '魅惑菇', scale: .9, headParts: [1], pivot: [0, 1.4832, 0] },
  gravebuster: { name: '墓碑吞噬者', scale: .85, headParts: [0], pivot: [0, 1.1875, 0] },
};
const MC_TEMPLATE = {};
const CLASSIC_MODELS = !!HASH.classic;

function leafS(S, x, y, z, yaw, len, col) {
  S.ico(len * .55, x + Math.cos(yaw) * len * .48, y, z + Math.sin(yaw) * len * .48, col, { sc: [1, .12, .4], r: [0, -yaw, .08], l: L_LEAF, jit: .08, uvs: .8 });
}

function initPlants() {
  {
    const S = new Soup();
    S.seg([0, .02, 0], [0, .74, .02], .075, .042, COL.stem, { n: 6, l: L_LEAF, uvs: .8 });
    for (let i = 0; i < 4; i++) { const a = i * HPI + .4; leafS(S, 0, .21 + (i & 1) * .04, 0, a, .36, i & 1 ? COL.leaf : COL.leafL); }
    for (const s of [-1, 1]) leafS(S, 0, .5, .01, s > 0 ? 1.1 : PI - 1.1, .28, COL.leaf);
    PGEO.peaStem = S.build();
  }
  {
    const S = new Soup();
    S.sph(.225, 0, 0, 0, COL.peaHead, { sc: [1, 1.02, .97], l: L_LEAF, smooth: false, rough: .8, uvs: .8 });
    S.cyl(.128, .3, 0, -.015, .3, COL.peaHead, { n: 8, rt: .94, r: [HPI, 0, 0], l: L_LEAF, rough: .78, uvs: .8 });
    S.cyl(.15, .06, 0, -.015, .46, COL.peaDark, { n: 8, rt: 1.04, r: [HPI, 0, 0], l: L_LEAF, jit: 0, uvs: .8 });
    S.cyl(.078, .02, 0, -.015, .492, C(0x243f18), { n: 8, r: [HPI, 0, 0], jit: 0 });
    for (const s of [-1, 1]) {
      S.sph(.06, s * .11, .07, .14, COL.eye, { sc: [1, 1.15, .55], l: L_PLASTER, smooth: false, jit: 0, uvs: 1 });
      S.box(.03, .04, .022, s * .11, .06, .19, COL.pupil, { l: L_PLASTER, jit: 0 });
      S.box(.07, .022, .02, s * .11, .112, .177, COL.peaDark, { r: [0, 0, s * .12], l: L_PLASTER, jit: .03 });
    }
    S.seg([0, .15, -.12], [0, .33, -.3], .026, .014, COL.stem, { n: 5, l: L_LEAF });
    leafS(S, 0, .33, -.28, PI - .3, .24, COL.leafL);
    PGEO.peaHead = S.build();
  }
  {
    const S = new Soup();
    S.seg([0, .02, 0], [0, .92, .02], .06, .04, COL.stem, { n: 6, l: L_LEAF, uvs: .8 });
    for (const s of [-1, 1]) leafS(S, 0, .25 + s * .03, 0, s > 0 ? .3 : PI - .3, .38, mixC(COL.leaf, COL.leafD, .25));
    for (const s of [-1, 1]) leafS(S, 0, .52, .01, s > 0 ? 1.1 : PI - 1.1, .3, COL.leaf);
    PGEO.sunStem = S.build();
  }
  {
    const S = new Soup();
    S.cyl(.235, .1, 0, 0, -.03, COL.center, { n: 12, r: [HPI, 0, 0], rt: .92, l: L_EARTH, uvs: .7 });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      S.ico(.075, Math.cos(a) * .3, Math.sin(a) * .3, 0, i % 2 ? COL.petal : COL.petalL, { sc: [.62, 1, .55], r: [0, 0, a - HPI], l: L_LEAF, jit: .03, uvs: 1 });
    }
    S.cyl(.205, .07, 0, 0, .045, COL.centerL, { n: 12, r: [HPI, 0, 0], rt: .95, l: L_EARTH, uvs: 1 });
    S.cyl(.15, .02, 0, 0, .085, COL.center, { n: 10, r: [HPI, 0, 0], rt: 1.05, l: L_EARTH, jit: 0 });
    for (const s of [-1, 1]) {
      S.sph(.038, s * .068, .035, .1, COL.eye, { sc: [1, 1.05, .4], l: L_PLASTER, smooth: false, jit: 0 });
      S.sph(.018, s * .068, .032, .12, COL.pupil, { sc: [1, 1.1, .4], l: L_PLASTER, smooth: false, jit: 0 });
    }
    S.box(.085, .022, .02, 0, -.06, .105, COL.pupil, { l: L_PLASTER, jit: 0 });
    for (const s of [-1, 1]) S.box(.028, .022, .02, s * .062, -.045, .105, COL.pupil, { l: L_PLASTER, jit: 0 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; S.box(.018, .018, .018, Math.cos(a) * .11, Math.sin(a) * .11 - .14, .1, COL.center, { l: L_EARTH, jit: 0 }); }
    PGEO.sunHead = S.build();
  }
  // A little mound of earth marks a buried potato mine.
  {
    const S = new Soup();
    S.sph(.27, 0, .02, 0, COL.earth, { sc: [1.12, .38, 1.12], l: L_EARTH, rough: .98, uvs: .7 });
    S.ico(.06, .05, .16, .04, COL.leaf, { sc: [1, .38, .7], l: L_LEAF, jit: .1 });
    PGEO.mound = S.build();
  }
  // Build one prototype per plant from the recovered BDEngine data.  Every
  // plant clones it, so the geometry and materials are shared.
  for (const kind in MC_PLANT) {
    const def = MC_PLANT[kind];
    try {
      const m = buildMCModel(THREE, def.name, { scale: def.scale, headParts: def.headParts, headPivot: def.pivot });
      if (m) MC_TEMPLATE[kind] = m;
    } catch (e) { console.warn('MC model failed', def.name, e); }
  }
  // The sweet potato reuses the potato body.  Drop the fuse and its little
  // lamp, give the remaining skin a rose wash and add a green sprout.
  {
    const t = MC_TEMPLATE.sweet;
    if (t) {
      for (const idx of [4, 3, 0]) {
        const mm = t.meshes[idx];
        if (!mm) continue;
        if (mm.parent) mm.parent.remove(mm);
        t.meshes.splice(idx, 1);
      }
      t.group.traverse(o => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        o.material.color.setHex(0xff8f9e);
      });
      // A sweet potato is lower and rounder than the mine's potato body.
      t.group.scale.set(1.14, .84, 1.14);
      const S = new Soup();
      S.seg([0, .58, 0], [0, .83, .01], .02, .012, COL.leaf, { n: 4, l: L_LEAF });
      for (const s of [-1, 1]) S.ico(.055, s * .045, .82, .01, COL.leafL, { sc: [1, .42, .72], l: L_LEAF, r: [0, 0, s * .55], jit: 0 });
      const sp = new THREE.Mesh(S.build(), MAT.world);
      sp.castShadow = sp.receiveShadow = true;
      sp.name = 'sweetSprout';
      t.group.add(sp);
    }
  }
  // The chomper closes its mouth while it chews; that second pose is a
  // separate model in the dump, so it gets its own hidden template.
  try {
    const m = buildMCModel(THREE, '咀嚼的大嘴花', { scale: .8, headParts: [4], headPivot: [0, 1.625, 0] });
    if (m) MC_TEMPLATE.chompChew = m;
  } catch (e) { console.warn('MC model failed', '咀嚼的大嘴花', e); }
  // Second poses: the grown sun-shroom and the frightened scaredy-shroom.
  try {
    const m = buildMCModel(THREE, '大阳光菇', { scale: .82, headParts: [0], headPivot: [0, 1.1875, 0] });
    if (m) MC_TEMPLATE.sunshroomGrown = m;
  } catch (e) { console.warn('MC model failed', '大阳光菇', e); }
  try {
    const m = buildMCModel(THREE, '害怕的胆小菇', { scale: .92, headParts: [1], headPivot: [0, .625, 0] });
    if (m) MC_TEMPLATE.scareFear = m;
  } catch (e) { console.warn('MC model failed', '害怕的胆小菇', e); }
  initPlantIcons();
}

function anyZombieAhead(row, x, range) {
  const lim = range === undefined ? 1e9 : range;
  for (const z of G.zombies) if (!z.dead && !z.dying && !z.charmed && z.row === row && z.x > x + .2 && z.x < x + lim) return true;
  // Gravestones are valid targets too, so a row with only a stone still fires.
  for (const gv of G.graves) if (!gv.dead && gv.row === row && gv.x > x + .2 && gv.x < x + lim) return true;
  return false;
}
// The pults prefer the nearest zombie ahead; a gravestone is only worth a
// shot when the lane has no walker at all, even if a stone is closer.
function firstTargetAhead(row, x, lim = 1e9) {
  let best = null, bx = 1e9;
  for (const z of G.zombies) {
    if (z.dead || z.dying || z.charmed || z.row !== row) continue;
    if (z.x > x + .25 && z.x < x + lim && z.x < bx) { bx = z.x; best = z; }
  }
  if (best) return best;
  for (const gv of G.graves) {
    if (gv.dead || gv.row !== row) continue;
    if (gv.x > x + .25 && gv.x < x + lim && gv.x < bx) { bx = gv.x; best = gv; }
  }
  return best;
}
// Bonk Choy hits the nearest thing on either side of its cell.
function bonkTarget(p, reach) {
  let best = null, bd = reach;
  for (const z of G.zombies) {
    if (z.dead || z.dying || z.charmed || z.row !== p.row) continue;
    const d = Math.abs(z.x - p.x);
    if (d < bd) { bd = d; best = z; }
  }
  for (const gv of G.graves) {
    if (gv.dead || gv.row !== p.row) continue;
    const d = Math.abs(gv.x - p.x);
    if (d < bd) { bd = d; best = gv; }
  }
  return best;
}
function zombieInRowNear(p, rad) {
  for (const z of G.zombies) {
    if (z.dead || z.dying || z.charmed || z.row !== p.row) continue;
    if (Math.abs(z.x - p.x) < rad) return true;
  }
  return false;
}
function setPlantPose(p, fear) {
  if (!p.normalVis || !p.fearVis || p.hidden === fear) return;
  p.hidden = fear;
  p.normalVis.visible = !fear;
  p.fearVis.visible = fear;
  p.head = fear ? p.fearHead : p.normalHead;
  p.headBase = (fear ? p.fearBase : p.normalBase).clone();
  p.mcS = fear ? p.fearS : p.normalS;
  p.baseY = p.headBase.y * p.mcS;
  p.mouthX = .48 * p.mcS;
  p.mouthY = p.headBase.y * p.mcS;
  p.recoil = 0;
  if (fear) sfx('shy');
}
function growSunshroom(p) {
  if (!p.growVis || p.grown) return;
  p.grown = true;
  if (p.visual) p.visual.visible = false;
  p.growVis.visible = true;
  p.head = p.growHead;
  p.headBase = p.growBase.clone();
  p.mcS = p.growS;
  p.baseY = p.headBase.y * p.mcS;
  p.mouthX = .48 * p.mcS;
  p.mouthY = p.headBase.y * p.mcS;
  p.pulse = 1;
  fxBurst(p.x, p.baseY + .2, p.z, 12, COL.sunHot, 1.8, .08, .7, { glow: true, grav: -.6 });
  sfx('grow');
}

function createPlant(kind, row, col) {
  const def = PLANT[kind];
  const p = {
    kind, def, row, col, x: cellX(col), z: cellZ(row), hp: def.hp, maxHp: def.hp,
    t: 0, phase: rnd() * 10, fire: rr(.2, .6), prod: def.first || 0, recoil: 0, pulse: 0, wobble: 0, dead: false,
    arm: def.arm || 0, armed: !def.arm, fuse: def.fuse || 0, rise: 0,
    burst: 0, burstT: 0, burstIce: false, burstSpore: false,
    chew: 0, biteT: 0, prey: null,
    growT: def.grow || 0, grown: false, hidden: false,
  };
  const g = p.group = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  const mc = MC_TEMPLATE[kind];
  const classic = CLASSIC_MODELS && (kind === 'pea' || kind === 'sun');
  if (mc && !classic) {
    p.mc = true;
    p.mcS = MC_PLANT[kind].scale;
    const visual = p.visual = mc.group.clone(true);
    const head = p.head = visual.getObjectByName('mcHead');
    if (!head) { console.warn('MC model has no head group', kind); }
    p.headBase = head.position.clone();
    p.baseY = p.headBase.y * p.mcS;
    p.mouthX = .48 * p.mcS;
    p.mouthY = p.headBase.y * p.mcS;
    // A mine waits just under the turf: only its mound shows until it arms.
    if (kind === 'potato') {
      p.visual.position.y = -1.02;
      p.mound = new THREE.Mesh(PGEO.mound, MAT.world);
      p.mound.castShadow = p.mound.receiveShadow = true;
      g.add(p.mound);
    }
    g.add(visual);
    // The chewing pose, hidden until the chomper swallows something.
    const chew = MC_TEMPLATE.chompChew;
    if (kind === 'chomp' && chew) {
      p.chewVis = chew.group.clone(true);
      p.chewVis.visible = false;
      g.add(p.chewVis);
    }
    // The sun-shroom has a grown model; the scaredy-shroom has a cowering one.
    if (kind === 'sunshroom' && MC_TEMPLATE.sunshroomGrown) {
      p.growS = .82;
      p.growVis = MC_TEMPLATE.sunshroomGrown.group.clone(true);
      p.growVis.visible = false;
      p.growHead = p.growVis.getObjectByName('mcHead');
      p.growBase = p.growHead.position.clone();
      g.add(p.growVis);
    }
    if (kind === 'scare' && MC_TEMPLATE.scareFear) {
      p.fearS = .92;
      p.fearVis = MC_TEMPLATE.scareFear.group.clone(true);
      p.fearVis.visible = false;
      p.fearHead = p.fearVis.getObjectByName('mcHead');
      p.fearBase = p.fearHead.position.clone();
      p.normalVis = p.visual;
      p.normalHead = p.head;
      p.normalBase = p.headBase.clone();
      p.normalS = p.mcS;
      g.add(p.fearVis);
    }
  } else {
    g.rotation.y = kind === 'pea' ? HPI : -.22;
    const stem = p.stem = new THREE.Mesh(kind === 'pea' ? PGEO.peaStem : PGEO.sunStem, MAT.world);
    const head = p.head = new THREE.Mesh(kind === 'pea' ? PGEO.peaHead : PGEO.sunHead, MAT.world);
    p.baseY = kind === 'pea' ? .86 : 1.02;
    p.baseZ = kind === 'pea' ? .02 : 0;
    p.headBase = head.position.clone();
    head.position.set(0, p.baseY, p.baseZ);
    stem.castShadow = stem.receiveShadow = true; head.castShadow = head.receiveShadow = true;
    g.add(stem, head);
  }
  g.add(makeBlob(kind === 'wall' || kind === 'sweet' ? 1.5 : (kind === 'cherry' || kind === 'chomp' || kind === 'doom' ? 1.7 : 1.0), .5));
  R.scene.add(g);
  G.grid[row][col] = p; G.plants.push(p);
  fxBurst(p.x, .1, p.z, 7, COL.earth, 1.4, .07, .5, { grav: 6 });
  sfx('plant');
  return p;
}

function blastAt(x, z, radius, dmg, col, hot) {
  const r2 = radius * radius;
  for (const zb of G.zombies) {
    if (zb.dead || zb.dying || zb.charmed) continue;
    const dx = zb.x - x, dz = zb.z - z;
    if (dx * dx + dz * dz <= r2) hitZombie(zb, dmg, true);
  }
  // Blasts also shatter the gravestones they wash over.
  for (const gv of G.graves.slice()) {
    const dx = gv.x - x, dz = gv.z - z;
    if (dx * dx + dz * dz <= r2) hurtGrave(gv, dmg);
  }
  fxBurst(x, .55, z, 28, col, 5.2, .14, .9, { grav: 4 });
  fxBurst(x, .75, z, 14, hot || COL.sunHot, 3.4, .2, 1.0, { glow: true, grav: 2 });
  fxBurst(x, .25, z, 10, COL.earthD, 2.6, .12, .8, { grav: 6 });
  G.shake = Math.max(G.shake, .85);
  sfx('boom');
}

// One-use plants have grown generous reach: 1.75x the old cell-sized radius.
const PLANT_REACH = 1.75;

// Freeze the zombies standing in one lawn cell for a while.
function freezeCell(x, row, dur) {
  const rad = (LAWN.cell / 2 + .35) * PLANT_REACH;
  let any = false;
  for (const zb of G.zombies) {
    if (zb.dead || zb.dying || zb.charmed || zb.row !== row) continue;
    if (Math.abs(zb.x - x) > rad) continue;
    zb.freeze = Math.max(zb.freeze || 0, dur);
    zb.slow = 0;
    extinguishTorch(zb);
    fxBurst(zb.x, 1.1, zb.z, 5, COL.ice, 1.6, .09, .6, { glow: true, grav: 1 });
    any = true;
  }
  return any;
}

function updatePlant(p, dt) {
  p.t += dt;
  p.recoil = Math.max(0, p.recoil - dt * 5.5);
  p.pulse = Math.max(0, p.pulse - dt * 2.2);
  p.wobble = Math.max(0, p.wobble - dt * 5);
  const bob = Math.sin(p.t * 2.2 + p.phase) * .022;
  if (p.mc) {
    p.head.position.copy(p.headBase);
    p.head.position.y = p.headBase.y + bob / p.mcS;
    p.head.rotation.set(0, 0, 0);
    p.head.scale.setScalar(1);
  } else {
    p.head.position.copy(p.headBase);
    p.head.position.y = p.baseY + bob;
    p.head.position.z = p.baseZ || 0;
    p.head.rotation.set(0, 0, 0);
    p.head.scale.setScalar(1);
  }
  const kind = p.def.kind;

  if (kind === 'shoot') {
    if (p.mc) {
      p.head.position.x = p.headBase.x - p.recoil * .38;
      p.head.rotation.z = -p.recoil * .14 + Math.sin(p.t * 1.7 + p.phase) * .02;
    } else {
      p.head.position.z = p.baseZ - p.recoil * .14;
      p.head.rotation.x = -p.recoil * .25 + Math.sin(p.t * 1.7 + p.phase) * .02;
    }
    p.fire -= dt;
    // Multi-shot plants (the repeater and the gatling pea) queue their
    // volley and fire one pea every burstGap seconds, so the shots read as
    // separate peas instead of one four-pea clump.
    if (p.burst > 0) {
      p.burstT -= dt;
      if (p.burstT <= 0) {
        firePea(p, 0, p.burstIce, p.burstSpore);
        p.burst--;
        p.burstT = p.def.burstGap || .12;
        p.recoil = Math.max(p.recoil, .55);
        sfx(p.burstSpore ? 'spore' : 'shoot');
        const mx = p.mouthX || .48, my = p.mouthY || .92;
        const col = p.burstSpore ? COL.spore : (p.burstIce ? COL.ice : COL.pea);
        fxPart(p.x + mx, my, p.z, .3, .2, rr(-.2, .2), col[0], col[1], col[2], .055, .22, { glow: true, grav: 1 });
      }
    }
    if (p.burst <= 0 && p.fire <= 0 && anyZombieAhead(p.row, p.x, p.def.range)) {
      p.fire = p.def.rate * rr(.92, 1.08); p.recoil = 1;
      const n = p.def.shots || 1;
      p.burstIce = !!p.def.ice; p.burstSpore = !!p.def.spore;
      // The first pea leaves immediately; the rest follow at the gap.
      firePea(p, 0, p.burstIce, p.burstSpore);
      sfx(p.burstSpore ? 'spore' : 'shoot');
      const mx = p.mouthX || .48, my = p.mouthY || .92;
      const col = p.burstSpore ? COL.spore : (p.burstIce ? COL.ice : COL.pea);
      fxPart(p.x + mx, my, p.z, .3, .2, rr(-.2, .2), col[0], col[1], col[2], .055, .22, { glow: true, grav: 1 });
      p.burst = n - 1;
      p.burstT = p.def.burstGap || .12;
    }
  } else if (kind === 'bonk') {
    // Bonk Choy leans into a quick one-two, punching whichever zombie or
    // stone is closest on either side of its own cell.
    p.fire -= dt;
    if (p.fire <= 0) {
      const t = bonkTarget(p, p.def.reach);
      if (t) {
        p.fire = p.def.rate; p.recoil = 1;
        p.punchDir = t.x < p.x ? -1 : 1;
        if (!t.type) {
          hurtGrave(t, p.def.dmg);
          fxBurst(t.x, .7, t.z, 5, COL.sand, 1.5, .06, .4, { grav: 6 });
        } else {
          hitZombie(t, p.def.dmg, false);
          fxBurst(t.x, .95, t.z, 5, COL.leaf, 1.5, .07, .4, { grav: 5 });
        }
        sfx('punch');
      }
    }
    const dir = p.punchDir || 1;
    p.head.position.x = p.headBase.x + p.recoil * .2 * dir;
    p.head.rotation.z = -p.recoil * .22 * dir;
  } else if (kind === 'lob') {
    // Cabbage, kernel and melon pults arc their shot over the front line.
    p.fire -= dt;
    if (p.mc) {
      p.head.rotation.z = -p.recoil * .22 + Math.sin(p.t * 1.6 + p.phase) * .025;
      p.head.position.x = p.headBase.x - p.recoil * .08;
    }
    if (p.fire <= 0) {
      const t = firstTargetAhead(p.row, p.x);
      if (t) {
        p.fire = p.def.rate * rr(.93, 1.07); p.recoil = 1;
        fireLob(p, t);
        sfx('lob');
      }
    }
  } else if (kind === 'sun') {
    if (p.growT > 0) {
      p.growT -= dt;
      if (p.growT <= 0) growSunshroom(p);
    }
    p.head.rotation.set(
      Math.sin(p.t * 1.1 + p.phase) * .035,
      p.mc ? CAM.yaw - HPI + .18 : CAM.yaw + .22,
      Math.sin(p.t * 1.35 + p.phase) * .07
    );
    p.head.scale.setScalar(1 + p.pulse * .15);
    p.prod -= dt;
    if (p.prod <= 0) {
      p.prod = p.def.rate * rr(.88, 1.12); p.pulse = 1;
      spawnSun(p.x + rr(-.08, .08), p.baseY + .3, p.z + rr(-.08, .08), false, (p.grown && p.def.val2) || p.def.val || 25);
      sfx('bloom');
    }
  } else if (kind === 'fume') {
    // The fume-shroom breathes a cloud down the whole lane, through doors.
    if (p.mc) {
      p.head.position.x = p.headBase.x + p.recoil * .12;
      p.head.rotation.z = -p.recoil * .06;
    }
    p.fire -= dt;
    if (p.fire <= 0 && anyZombieAhead(p.row, p.x, p.def.range)) {
      p.fire = p.def.rate * rr(.92, 1.08); p.recoil = 1;
      for (const zb of G.zombies) {
        if (zb.dead || zb.dying || zb.charmed || zb.row !== p.row) continue;
        if (zb.x > p.x - .15 && zb.x < p.x + p.def.range) {
          hitZombie(zb, p.def.dmg, true, { bypassDoor: true });
          fxBurst(zb.x, .9, zb.z, 3, COL.fume, 1.1, .06, .4, { glow: true, grav: 1.5 });
        }
      }
      for (const gv of G.graves.slice()) {
        if (gv.row !== p.row) continue;
        if (gv.x > p.x - .15 && gv.x < p.x + p.def.range) hurtGrave(gv, p.def.dmg);
      }
      const my = p.mouthY || .6, fx0 = p.x + .18, fx1 = p.x + p.def.range;
      // Lay the spray across the full reach instead of a puff at the mouth:
      // a widening cone of soft, slow spores that fades as it travels.
      for (let i = 0; i < 52; i++) {
        const u = i / 51, x = fx0 + (fx1 - fx0) * clamp(u + rr(-.02, .02), 0, 1);
        const spread = .18 + .5 * u;
        fxPart(x, my + rr(-.2, .2) * (1 + u) + bob * .5, p.z + rr(-spread, spread),
          rr(.35, 1.5), rr(-.08, .1), rr(-.14, .14), COL.fume[0] * rr(.85, 1.15), COL.fume[1] * rr(.85, 1.15), COL.fume[2] * rr(.9, 1.1),
          rr(.14, .26), rr(.5, .85), { glow: true, grav: -.1, drag: .85 });
      }
      for (let i = 0; i < 14; i++) {
        const u = i / 13, x = fx0 + (fx1 - fx0) * (u + rr(-.02, .02));
        fxPart(x, my + rr(-.16, .16), p.z + rr(-.3, .3),
          rr(.2, .9), rr(-.05, .06), rr(-.08, .08), COL.fume[0], COL.fume[1], COL.fume[2],
          rr(.32, .5), rr(.65, 1.0), { glow: true, grav: -.06, drag: .7 });
      }
      // A soft, non-additive layer gives the cone some body, like real fog.
      for (let i = 0; i < 22; i++) {
        const u = i / 21, x = fx0 + (fx1 - fx0) * (u + rr(-.03, .03));
        fxPart(x, my + rr(-.32, .32), p.z + rr(-.5, .5),
          rr(.2, 1.0), rr(-.04, .06), rr(-.1, .1), COL.fume[0] * .8, COL.fume[1] * .8, COL.fume[2] * .8,
          rr(.62, 1.0), rr(.65, 1.05), { grav: -.03, drag: .65 });
      }
      sfx('fume');
    }
  } else if (kind === 'scare') {
    // It peeks out and fires, but ducks into the ground when a zombie closes.
    const danger = zombieInRowNear(p, p.def.shy);
    setPlantPose(p, danger);
    if (p.mc) {
      p.head.position.x = p.headBase.x - p.recoil * .3;
      p.head.rotation.z = -p.recoil * .1 + (danger ? Math.sin(p.t * 17) * .02 : 0);
    }
    if (!danger) {
      p.fire -= dt;
      if (p.fire <= 0 && anyZombieAhead(p.row, p.x)) {
        p.fire = p.def.rate * rr(.92, 1.08); p.recoil = 1;
        firePea(p, 0, false, true);
        sfx('spore');
        fxPart(p.x + (p.mouthX || .4), p.mouthY || .7, p.z, .3, .2, rr(-.2, .2),
          COL.spore[0], COL.spore[1], COL.spore[2], .055, .22, { glow: true, grav: 1 });
      }
    }
  } else if (kind === 'lure') {
    // The sweet potato sways and lets out little hearts, tugging walkers in
    // the next lane over toward its own row.
    p.head.rotation.set(0, CAM.yaw - HPI + Math.sin(p.t * .9 + p.phase) * .35, Math.sin(p.t * 1.6 + p.phase) * .04);
    p.head.scale.setScalar(1 + p.pulse * .04);
    p.fire -= dt;
    if (p.fire <= 0) {
      p.fire = .85;
      fxPart(p.x + rr(-.18, .18), p.baseY + rr(-.05, .15), p.z + rr(-.14, .14),
        0, rr(.18, .42), 0, COL.charm[0], COL.charm[1], COL.charm[2],
        rr(.05, .09), rr(.5, .85), { glow: true, grav: -.7 });
    }
    for (const z of G.zombies) {
      if (z.dead || z.dying || z.charmed || z.lure || z.row === p.row) continue;
      if (Math.abs(z.row - p.row) !== 1) continue;
      if (Math.abs(z.x - p.x) > p.def.lure) continue;
      z.lure = p;
      fxBurst(z.x, .35, z.z, 4, COL.charm, 1.2, .06, .4, { glow: true, grav: -1 });
    }
  } else if (kind === 'icebomb') {
    // One breath of the ice-shroom and the whole lawn stops.
    p.fuse -= dt;
    const f = clamp(1 - p.fuse / p.def.fuse, 0, 1);
    p.head.rotation.z = Math.sin(p.t * 26) * .07 * f;
    p.head.scale.setScalar(1 + Math.sin(p.t * 29) * .05 * f);
    if (p.fuse <= 0) {
      for (const z of G.zombies) {
        if (z.dead || z.dying || z.charmed) continue;
        z.freeze = Math.max(z.freeze || 0, p.def.freeze);
        z.slow = 0;
        extinguishTorch(z);
        fxBurst(z.x, 1.05, z.z, 6, COL.ice, 1.9, .08, .55, { glow: true, grav: 1 });
      }
      for (let i = 0; i < 44; i++) {
        const a = i / 44 * TAU, sp = rr(1.8, 4.4);
        fxPart(p.x, .55, p.z, Math.cos(a) * sp, rr(.2, 1.4), Math.sin(a) * sp,
          COL.ice[0], COL.ice[1], COL.ice[2], rr(.08, .16), rr(.55, 1.0), { glow: true, grav: 1.2 });
      }
      fxBurst(p.x, .65, p.z, 38, COL.ice, 4.2, .13, .9, { glow: true, grav: 1 });
      G.shake = Math.max(G.shake, .35);
      sfx('icebomb');
      killPlant(p);
      return;
    }
  } else if (kind === 'hypno') {
    // It just sits there, pulsing, until something eats it.
    p.head.rotation.set(0, CAM.yaw - HPI + Math.sin(p.t * .7 + p.phase) * .18, Math.sin(p.t * 2.1 + p.phase) * .05);
    p.head.scale.setScalar(1 + Math.sin(p.t * 2.8 + p.phase) * .03);
    p.fire -= dt;
    if (p.fire <= 0) {
      p.fire = .55;
      const a = rr(0, TAU), rad = rr(.14, .3);
      fxPart(p.x + Math.cos(a) * rad, p.baseY + rr(-.08, .12), p.z + Math.sin(a) * rad,
        0, rr(.18, .44), 0, COL.charm[0], COL.charm[1], COL.charm[2],
        rr(.05, .09), rr(.5, .8), { glow: true, grav: -.7 });
    }
  } else if (kind === 'gravebuster') {
    // Planted on a gravestone; it gnaws the stone away and goes with it.
    const gv = (p.grave && !p.grave.dead) ? p.grave : (p.grave = graveAt(p.row, p.col));
    if (!gv) {
      if (p.t > .3) killPlant(p);
    } else {
      p.head.rotation.z = Math.sin(p.t * 14) * .2;
      p.head.rotation.x = Math.sin(p.t * 9) * .14;
      p.head.scale.setScalar(1 + Math.sin(p.t * 20) * .05);
      if (p.t > p.def.time) {
        killGrave(gv);
        fxBurst(p.x, .5, p.z, 16, COL.stoneL, 2.6, .11, .8, { grav: 7 });
        sfx('dig');
        killPlant(p);
        return;
      }
    }
  } else if (kind === 'wall') {
    p.head.rotation.z = Math.sin(p.t * 1.3 + p.phase) * .018;
    p.head.scale.set(1 + p.wobble * .05, 1 - p.wobble * .06, 1 + p.wobble * .05);
  } else if (kind === 'mine') {
    if (!p.armed) {
      p.arm -= dt;
      if (p.arm <= 0) {
        p.armed = true; p.rise = 0; p.pulse = 1; sfx('arm');
        fxBurst(p.x, .18, p.z, 9, COL.earth, 1.8, .09, .55, { grav: 6 });
      }
    } else if (p.rise < 1) p.rise = Math.min(1, p.rise + dt * 4);
    const rise = p.armed ? easeOut(p.rise) : 0;
    // Stay completely under the turf (only the mound shows) until armed.
    if (p.visual) p.visual.position.y = -1.02 * (1 - rise);
    if (p.mound) { p.mound.visible = rise < .96; p.mound.scale.setScalar(1 - .4 * rise); }
    if (p.armed) {
      for (const zb of G.zombies) {
        if (zb.dead || zb.dying || zb.charmed || zb.row !== p.row) continue;
        if (zb.x > p.x - .88 && zb.x < p.x + 1.49) {
          blastAt(p.x, p.z, p.def.radius, p.def.dmg, COL.cherry, COL.sunHot);
          killPlant(p);
          return;
        }
      }
    }
  } else if (kind === 'bomb') {
    p.fuse -= dt;
    const f = clamp(1 - p.fuse / p.def.fuse, 0, 1);
    p.head.rotation.z = Math.sin(p.t * 24) * .08 * f;
    p.head.scale.setScalar(1 + Math.sin(p.t * 27) * .06 * f);
    if (p.fuse <= 0) {
      blastAt(p.x, p.z, p.def.radius, p.def.dmg, COL.cherry, COL.sunHot);
      if (p.def.crater) {
        makeCrater(p.row, p.col, p.def.crater);
        fxBurst(p.x, .3, p.z, 34, COL.earthD, 4.6, .16, 1.1, { grav: 6 });
        G.shake = 1.15;
      }
      killPlant(p);
      return;
    }
  } else if (kind === 'freeze') {
    p.head.scale.setScalar(1 + Math.sin(p.t * 20) * .045);
    // Wait for a zombie to step into its cell, then freeze everyone in it.
    let hit = false;
    for (const zb of G.zombies) {
      if (zb.dead || zb.dying || zb.charmed || zb.row !== p.row) continue;
      if (Math.abs(zb.x - p.x) <= (LAWN.cell / 2 + .25) * PLANT_REACH) { hit = true; break; }
    }
    if (hit) {
      freezeCell(p.x, p.row, p.def.freeze);
      fxBurst(p.x, .5, p.z, 20, COL.ice, 2.7, .12, .9, { glow: true, grav: 2 });
      G.shake = Math.max(G.shake, .24);
      sfx('freeze');
      killPlant(p);
      return;
    }
  } else if (kind === 'chomp') {
    // A chomper swallows the first zombie that walks into the mouth, armour
    // and all, then sits chewing for a while and cannot bite again.
    if (p.chew > 0) {
      p.chew = Math.max(0, p.chew - dt);
      if (p.chew <= 0) {
        p.prey = null;
        if (p.chewVis) p.chewVis.visible = false;
        if (p.visual) p.visual.visible = true;
        p.pulse = 1;
      } else if (p.chewVis) {
        p.chewVis.rotation.z = Math.sin(p.t * 7.5 + p.phase) * .022;
      }
    } else if (p.biteT > 0) {
      p.biteT -= dt;
      const u = clamp(1 - p.biteT / .3, 0, 1);
      p.head.position.x = p.headBase.x + Math.sin(u * PI) * .55;
      p.head.rotation.z = -Math.sin(u * PI) * .1;
      if (p.biteT <= 0) {
        const zb = p.prey;
        if (zb && !zb.dead && !zb.dying) {
          zb.hp = 0; zb.armor = 0;
          startZombieDeath(zb);
          fxBurst(zb.x, 1.0, zb.z, 12, COL.leaf, 2.2, .1, .6, { grav: 7 });
          fxBurst(zb.x, 1.1, zb.z, 6, COL.cherry, 1.6, .08, .5, { grav: 5 });
        }
        p.prey = null;
        p.chew = p.def.chew;
        if (p.chewVis) { p.chewVis.visible = true; if (p.visual) p.visual.visible = false; }
        p.head.position.x = p.headBase.x;
        p.head.rotation.z = 0;
        sfx('chompBig');
        G.shake = Math.max(G.shake, .16);
      }
    } else {
      for (const zb of G.zombies) {
        if (zb.dead || zb.dying || zb.charmed || zb.row !== p.row) continue;
        const d = zb.x - p.x;
        if (d > .1 && d < p.def.reach) { p.prey = zb; p.biteT = .3; break; }
      }
    }
  }
  p.group.rotation.z = Math.sin(p.t * 41) * p.wobble * .07;
}

function hurtPlant(p, dmg, by) {
  if (p.dead) return;
  p.hp -= dmg; p.wobble = .55;
  if (p.hp <= 0) {
    // A hypno-shroom pays for its life with the eater's loyalty.
    if (p.def.kind === 'hypno' && by && !by.charmed && !by.dying) charmZombie(by, p);
    killPlant(p);
  }
}
function killPlant(p) {
  if (p.dead) return;
  p.dead = true;
  R.scene.remove(p.group);
  p.group.traverse(o => { if (o.material && o.material.isMeshBasicMaterial) o.material.dispose(); });
  G.grid[p.row][p.col] = null;
  if (p.def.kind === 'lure') for (const z of G.zombies) if (z.lure === p) z.lure = null;
  const i = G.plants.indexOf(p); if (i >= 0) swapRemove(G.plants, i);
  fxBurst(p.x, .4, p.z, 12, COL.leaf, 2.1, .1, .7, { grav: 6 });
  fxBurst(p.x, .2, p.z, 6, COL.earth, 1.4, .08, .6, { grav: 7 });
  sfx('plantDie');
}
