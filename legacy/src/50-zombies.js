
class PartBatch {
  constructor(build, cap, o = {}) {
    const S = new Soup(); build(S); const geo = S.build();
    this.cap = cap; this.n = 0;
    const m = this.mesh = new THREE.InstancedMesh(geo, MAT.inst, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.flash = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    this.flash.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aFlash', this.flash);
    m.frustumCulled = false; m.castShadow = o.shadow !== false; m.receiveShadow = true; m.count = 0;
    R.scene.add(m); PartBatch.all.push(this);
  }
  put(mat, flash = 0, tint = null) {
    if (this.n >= this.cap) return; const i = this.n++;
    mat.toArray(this.mesh.instanceMatrix.array, i * 16);
    const c = this.mesh.instanceColor.array;
    if (tint) { c[i * 3] = tint[0]; c[i * 3 + 1] = tint[1]; c[i * 3 + 2] = tint[2]; } else { c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 1; }
    this.flash.array[i] = flash;
  }
  end() {
    const m = this.mesh; m.count = this.n; m.visible = this.n > 0;
    if (this.n) for (const a of [m.instanceMatrix, m.instanceColor, this.flash]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
  }
}
PartBatch.all = [];
function beginParts() { for (const b of PartBatch.all) b.n = 0; }
function endParts() { for (const b of PartBatch.all) b.end(); }

const _rq = new THREE.Quaternion(), _re = new THREE.Euler(), _rv = new THREE.Vector3(), _rs = new THREE.Vector3(), _rm = new THREE.Matrix4();
const _flame = new THREE.Vector3();
const _M = []; for (let i = 0; i < 20; i++) _M.push(new THREE.Matrix4());
function xf(out, parent, px, py, pz, rx, ry, rz, sx = 1, sy = 1, sz = 1) {
  _rq.setFromEuler(_re.set(rx, ry, rz, 'XYZ')); _rm.compose(_rv.set(px, py, pz), _rq, _rs.set(sx, sy, sz));
  if (parent) out.multiplyMatrices(parent, _rm); else out.copy(_rm); return out;
}

const ZKIT = {};
function initZKits() {
  const skin = COL.skin, skinD = COL.skinD, skinL = COL.skinL;
  const coat = COL.shirt, coatD = COL.shirtD, shirt = COL.shirtL;
  const tr = COL.trouser, trD = COL.trouserD;
  ZKIT.pelvis = new PartBatch(S => {
    S.box(.34, .17, .23, 0, 0, 0, tr, { l: L_PLASTER, uvs: .7 });
    S.box(.35, .05, .24, 0, .095, 0, trD, { l: L_PLASTER, uvs: .7 });
    S.box(.12, .12, .16, 0, -.07, 0, trD, { l: L_PLASTER, uvs: .7 });
    for (const s of [-1, 1]) S.box(.11, .13, .13, s * .145, -.035, 0, trD, { l: L_PLASTER, uvs: .7 });
    S.box(.05, .04, .02, 0, .07, .12, COL.line, { l: L_PLASTER, jit: 0 });
  }, 160, { rad: .12 });
  ZKIT.torso = new PartBatch(S => {
    S.box(.42, .5, .26, 0, .27, 0, coat, { l: L_PLASTER, uvs: .55 });
    S.box(.44, .07, .27, 0, .05, 0, coatD, { l: L_PLASTER, uvs: .6 });
    S.box(.14, .36, .02, 0, .28, .136, shirt, { l: L_PLASTER, uvs: .8, jit: .03 });
    S.box(.045, .27, .02, 0, .275, .148, COL.tie, { l: L_PLASTER, jit: 0 });
    S.box(.08, .055, .025, 0, .43, .146, COL.tie, { l: L_PLASTER, jit: 0 });
    for (const s of [-1, 1]) {
      S.box(.1, .22, .03, s * .12, .37, .138, coatD, { l: L_PLASTER, r: [0, 0, -s * .3], jit: .05 });
      S.sph(.075, s * .225, .47, 0, coatD, { l: L_PLASTER, w: 6, h: 4, smooth: false });
      S.box(.08, .1, .025, s * .135, .19, .141, coatD, { l: L_PLASTER, jit: .05 });
    }
    S.box(.2, .05, .026, 0, .52, .132, shirt, { l: L_PLASTER, jit: .04 });
  }, 160, { rad: .19 });
  ZKIT.head = new PartBatch(S => {
    S.ico(.19, 0, .18, 0, skin, { sc: [1, 1.12, .97], l: L_PLASTER, d: 1, smooth: false, uvs: 1 });
    S.box(.19, .09, .17, 0, .06, .02, skinD, { l: L_PLASTER, uvs: .9 });
    for (const s of [-1, 1]) {
      S.sph(.055, s * .165, .175, .01, skinD, { l: L_PLASTER, w: 5, h: 4, smooth: false, jit: .05 });
      S.ico(.064, s * .075, .215, .158, COL.eye, { sc: [1, 1.02, .4], l: L_PLASTER, d: 1, smooth: false, jit: 0, uvs: 1 });
      S.ico(.03, s * .073, .21, .192, COL.pupil, { sc: [1, 1.15, .4], l: L_PLASTER, d: 1, smooth: false, jit: 0 });
      S.box(.075, .02, .02, s * .075, .268, .168, COL.hair, { l: L_PLASTER, r: [0, 0, s * .24], jit: 0 });
    }
    S.box(.05, .07, .05, 0, .155, .185, skinD, { l: L_PLASTER, jit: .05 });
    S.box(.105, .028, .02, 0, .092, .176, COL.mouth, { l: L_PLASTER, jit: 0 });
    S.box(.075, .014, .012, 0, .099, .184, COL.eye, { l: L_PLASTER, jit: 0 });
    for (const [x, y, a] of [[-.1, .315, .35], [-.03, .335, -.15], [.05, .33, .45], [.12, .305, -.4]]) S.box(.055, .09, .07, x, y, -.02, COL.hair, { l: L_PLASTER, r: [0, 0, a], jit: .08 });
    S.box(.15, .04, .12, 0, .315, -.055, COL.hair, { l: L_PLASTER, r: [0, 0, -.12], jit: .06 });
  }, 160, { rad: .16 });
  ZKIT.uArm = new PartBatch(S => {
    S.box(.12, .26, .12, 0, -.13, 0, coat, { l: L_PLASTER, uvs: .7 });
    S.box(.125, .04, .125, 0, -.255, 0, coatD, { l: L_PLASTER, uvs: .7 });
    S.sph(.06, 0, -.27, .005, skin, { l: L_PLASTER, w: 6, h: 4, smooth: false });
  }, 192, { rad: .07, shadow: false });
  ZKIT.lArm = new PartBatch(S => {
    S.box(.085, .22, .085, 0, -.11, 0, coat, { l: L_PLASTER, uvs: .7 });
    S.box(.09, .035, .09, 0, -.218, 0, coatD, { l: L_PLASTER, uvs: .7 });
    S.sph(.06, 0, -.24, .01, skinL, { l: L_PLASTER, w: 6, h: 4, smooth: false });
    for (const x of [-.026, 0, .026]) S.box(.018, .07, .02, x, -.278, .018, skinD, { l: L_PLASTER, jit: .04 });
  }, 192, { rad: .07, shadow: false });
  ZKIT.uLeg = new PartBatch(S => {
    S.box(.13, .33, .13, 0, -.165, 0, tr, { l: L_PLASTER, uvs: .7 });
  }, 192, { rad: .08, shadow: false });
  ZKIT.lLeg = new PartBatch(S => {
    S.box(.105, .29, .105, 0, -.145, 0, trD, { l: L_PLASTER, uvs: .7 });
    S.box(.14, .09, .25, 0, -.315, .045, COL.shoe, { l: L_PLASTER, uvs: .7 });
    S.box(.14, .04, .07, 0, -.34, -.055, COL.shoe, { l: L_PLASTER, jit: .04 });
  }, 192, { rad: .08, shadow: false });
}

// The skeleton is its own little rig: bare bones instead of a shirt and a
// head, with the same joint lengths and swing as the shambling walker.
function initSkeletonKit() {
  const bone = COL.bone, bd = COL.boneD, o = () => ({ l: L_PLASTER, jit: .05 });
  ZKIT.skelPelvis = new PartBatch(S => {
    S.box(.26, .1, .15, 0, 0, 0, bd, o());
    S.box(.08, .14, .08, 0, .09, -.01, bone, o());
    for (const s of [-1, 1]) S.box(.09, .12, .1, s * .14, -.02, 0, bd, o());
  }, 160, { rad: .12 });
  ZKIT.skelTorso = new PartBatch(S => {
    S.box(.07, .44, .07, 0, .21, -.03, bd, o());
    for (const y of [.15, .24, .33]) S.box(.31 - (.34 - y) * .25, .055, .21, 0, y, .01, bone, o());
    S.box(.39, .07, .12, 0, .43, 0, bone, o());
    S.box(.06, .26, .03, 0, .24, .11, bone, o());
  }, 160, { rad: .16 });
  ZKIT.skelHead = new PartBatch(S => {
    S.sph(.15, 0, .17, 0, bone, { sc: [1, .95, 1.08], l: L_PLASTER, w: 7, h: 5, smooth: false });
    S.box(.17, .08, .14, 0, .04, .035, bd, o());
    for (const s of [-1, 1]) S.box(.066, .062, .05, s * .058, .185, .132, COL.pupil, { jit: 0 });
    S.box(.03, .04, .04, 0, .12, .152, COL.pupil, { jit: 0 });
    for (let t = -2; t <= 2; t++) S.box(.022, .04, .02, t * .032, .005, .1, bone, { jit: 0 });
  }, 160, { rad: .15 });
  ZKIT.skelUArm = new PartBatch(S => {
    S.box(.062, .27, .062, 0, -.135, 0, bone, o());
    S.box(.085, .06, .085, 0, -.28, 0, bd, o());
  }, 192, { rad: .06, shadow: false });
  ZKIT.skelLArm = new PartBatch(S => {
    S.box(.052, .27, .052, 0, -.135, 0, bone, o());
    S.box(.08, .08, .08, 0, -.30, 0, bd, o());
  }, 192, { rad: .06, shadow: false });
  ZKIT.skelULeg = new PartBatch(S => {
    S.box(.076, .33, .076, 0, -.165, 0, bone, o());
    S.box(.09, .06, .09, 0, -.34, 0, bd, o());
  }, 192, { rad: .07, shadow: false });
  ZKIT.skelLLeg = new PartBatch(S => {
    S.box(.062, .33, .062, 0, -.165, 0, bone, o());
    S.box(.09, .05, .19, 0, -.35, .05, bd, o());
  }, 192, { rad: .07, shadow: false });
}

// The Egypt wardrobe: the same walker skeleton under a hundred yards of
// linen.  Batch names mirror ZKIT so rigZombie can swap the whole body.
function initMummyKit() {
  const lin = COL.linen, ld = COL.linenD, ldd = COL.linenDD;
  const o = () => ({ l: L_PLASTER, jit: .05, uvs: .7 });
  const M = ZKIT.m = {};
  M.pelvis = new PartBatch(S => {
    S.box(.34, .17, .23, 0, 0, 0, lin, o());
    S.box(.35, .05, .24, 0, .095, 0, ldd, o());
    S.box(.35, .032, .235, 0, .02, 0, ld, { l: L_PLASTER, r: [0, 0, .1], jit: .04, uvs: .7 });
    S.box(.12, .12, .16, 0, -.07, 0, ld, o());
    for (const s of [-1, 1]) S.box(.11, .13, .13, s * .145, -.035, 0, ldd, o());
  }, 160, { rad: .12 });
  M.torso = new PartBatch(S => {
    S.box(.42, .5, .26, 0, .27, 0, lin, o());
    S.box(.44, .07, .27, 0, .05, 0, ldd, o());
    // Winding bandages: a few darker strips around the chest.
    for (const [y, a] of [[.16, .09], [.27, -.06], [.38, .08]]) {
      S.box(.43, .035, .265, 0, y, 0, ld, { l: L_PLASTER, r: [0, 0, a], jit: .04, uvs: .6 });
    }
    // A gold-and-faience amulet at the throat.
    S.box(.14, .1, .025, 0, .36, .14, COL.gold, { l: L_PLASTER, jit: 0 });
    S.box(.07, .05, .02, 0, .36, .155, COL.teal, { l: L_PLASTER, jit: 0 });
    S.box(.2, .045, .03, 0, .5, .135, COL.goldD, { l: L_PLASTER, jit: .02 });
    for (const s of [-1, 1]) {
      S.sph(.075, s * .225, .47, 0, ld, { l: L_PLASTER, w: 6, h: 4, smooth: false });
      S.box(.1, .22, .03, s * .12, .37, .138, ld, { l: L_PLASTER, r: [0, 0, -s * .3], jit: .05 });
    }
  }, 160, { rad: .19 });
  M.head = new PartBatch(S => {
    S.ico(.19, 0, .18, 0, lin, { sc: [1, 1.12, .97], l: L_PLASTER, d: 1, smooth: false, uvs: 1 });
    S.box(.19, .09, .17, 0, .06, .02, ld, { l: L_PLASTER, uvs: .9 });
    for (const s of [-1, 1]) {
      // Sunken sockets with an ember of old life still burning.
      S.ico(.06, s * .075, .215, .158, COL.pupil, { sc: [1, 1.02, .4], l: L_PLASTER, d: 1, smooth: false, jit: 0 });
      S.ico(.028, s * .073, .21, .19, COL.ember, { sc: [1, 1.2, .4], l: L_PLASTER, d: 1, smooth: false, jit: 0, emis: 1.2 });
      S.box(.075, .02, .02, s * .075, .268, .168, COL.pupil, { l: L_PLASTER, r: [0, 0, s * .24], jit: 0 });
    }
    S.box(.05, .07, .05, 0, .155, .185, ld, { l: L_PLASTER, jit: .05 });
    S.box(.105, .028, .02, 0, .092, .176, COL.mouth, { l: L_PLASTER, jit: 0 });
    // Tight head wraps and a loose tail down one cheek.
    S.box(.3, .028, .205, 0, .285, .01, ldd, { l: L_PLASTER, r: [0, 0, .13], jit: .03 });
    S.box(.29, .024, .21, 0, .105, .02, ld, { l: L_PLASTER, r: [0, 0, -.08], jit: .03 });
    S.box(.04, .19, .02, .17, .12, .08, lin, { l: L_PLASTER, r: [0, 0, .22], jit: .05 });
  }, 160, { rad: .16 });
  M.uArm = new PartBatch(S => {
    S.box(.12, .26, .12, 0, -.13, 0, lin, o());
    S.box(.125, .035, .125, 0, -.09, 0, ld, { l: L_PLASTER, jit: .04 });
    S.box(.125, .03, .125, 0, -.19, 0, ldd, { l: L_PLASTER, jit: .04 });
    S.sph(.06, 0, -.27, .005, ld, { l: L_PLASTER, w: 6, h: 4, smooth: false });
  }, 192, { rad: .07, shadow: false });
  M.lArm = new PartBatch(S => {
    S.box(.085, .22, .085, 0, -.11, 0, lin, o());
    S.box(.09, .03, .09, 0, -.06, 0, ld, { l: L_PLASTER, jit: .04 });
    S.box(.09, .03, .09, 0, -.16, 0, ldd, { l: L_PLASTER, jit: .04 });
    S.sph(.06, 0, -.24, .01, ld, { l: L_PLASTER, w: 6, h: 4, smooth: false });
    for (const x of [-.026, 0, .026]) S.box(.018, .07, .02, x, -.278, .018, ldd, { l: L_PLASTER, jit: .04 });
  }, 192, { rad: .07, shadow: false });
  M.uLeg = new PartBatch(S => {
    S.box(.13, .33, .13, 0, -.165, 0, lin, o());
    S.box(.135, .032, .135, 0, -.12, 0, ld, { l: L_PLASTER, jit: .04 });
    S.box(.135, .03, .135, 0, -.25, 0, ldd, { l: L_PLASTER, jit: .04 });
  }, 192, { rad: .08, shadow: false });
  M.lLeg = new PartBatch(S => {
    S.box(.105, .29, .105, 0, -.145, 0, lin, o());
    S.box(.11, .03, .11, 0, -.2, 0, ld, { l: L_PLASTER, jit: .04 });
    S.box(.14, .09, .25, 0, -.315, .045, ldd, o());
    S.box(.14, .04, .07, 0, -.34, -.055, ldd, { l: L_PLASTER, jit: .04 });
  }, 192, { rad: .08, shadow: false });
}

// ---------- armor and pole-vaulter accessories ----------
// The BDEngine files store these around a head-top origin, so they can be
// hung off the zombie head matrix directly.  路障 and 铁桶 are consumable
// armor; the pole vaulter wears the hair and carries the pole.
const ARMOR = {};
// Sun-bleached versions of the same headgear, made once and shared by every
// Egyptian zombie.  Only the material colour changes; geometry is reused.
const ARMOR_E = {};
const ARMOR_DEF = {
  cone:   { model: '路障', hp: 370, scale: .82, color: C(0xa1592a) },
  bucket: { model: '铁桶', hp: 1100, scale: .82, color: C(0x9da2a4) },
  hair:   { model: '撑杆跳僵尸头发', scale: .82 },
  pole:   { model: '撑杆跳僵尸撑杆', scale: .82 },
  torch:  { model: '火把', scale: .82 },
  torchOut: { model: '熄灭的火把', scale: .82 },
  paper:  { model: '报纸', scale: .9, color: C(0xd8cfb0) },
  door:   { model: '铁栅栏', scale: .8, color: C(0x8c969c) },
  helmet: { model: '橄榄球僵尸头盔', scale: .82, color: C(0xe8e4d8) },
  vest:   { model: '橄榄球僵尸背心', scale: .82, color: C(0xe8e4d8) },
};
function initArmorKits() {
  for (const key in ARMOR_DEF) {
    const def = ARMOR_DEF[key];
    try {
      const m = buildMCModel(THREE, def.model, {});
      if (m) ARMOR[key] = m;
    } catch (e) { console.warn('armor model failed', def.model, e); }
  }
  // The iron-door item is a plain slab; a few bars turn it into a screen door.
  const door = ARMOR.door;
  if (door) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x7c8794, roughness: .55, metalness: .35 });
    const bar = (w, h, x, y) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .05), mat);
      m.position.set(x, y, -.235);
      m.castShadow = false; m.receiveShadow = true;
      door.group.add(m);
    };
    for (const y of [-1.32, -.75, -.18, .39, .72]) bar(1.62, .055, 0, y);
    for (const x of [-.78, -.52, -.26, 0, .26, .52, .78]) bar(.045, 2.1, x, -.35);
  }
  // Football shoulder pads: a compact pair that sits on the zombie's chest.
  {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: .78, metalness: 0 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x9a342c, roughness: .75, metalness: 0 });
    for (const s of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(.16, .12, .27), mat);
      pad.position.set(s * .22, .4, .01); pad.castShadow = true; pad.receiveShadow = true; g.add(pad);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(.17, .035, .28), trim);
      edge.position.set(s * .22, .465, .01); edge.castShadow = false; g.add(edge);
    }
    ARMOR.pads = { group: g };
  }
  // A dog's head replaces the walker's own: long muzzle, floppy ears, teeth.
  {
    const g = new THREE.Group();
    const S = new Soup();
    S.box(.3, .26, .3, 0, .19, .01, COL.dog, { l: L_PLASTER, uvs: .6 });
    S.box(.15, .12, .27, 0, .12, .27, COL.dogD, { l: L_PLASTER, uvs: .7 });
    S.box(.08, .06, .06, 0, .14, .42, COL.pupil, { jit: 0 });
    S.box(.19, .06, .2, 0, .055, .24, COL.dogD, { l: L_PLASTER, uvs: .8 });
    for (const s of [-1, 1]) {
      S.box(.065, .045, .025, s * .07, .225, .165, COL.eye, { jit: 0 });
      S.box(.035, .035, .03, s * .07, .215, .178, COL.pupil, { jit: 0 });
      // Long, floppy ears hang down the sides of the skull.
      S.box(.08, .23, .08, s * .155, .215, -.01, COL.dogD, { r: [.12, 0, s * .3], l: L_PLASTER, jit: .04 });
      S.box(.03, .05, .03, s * .05, .055, .4, COL.white, { r: [0, 0, s * .18], jit: 0 });
    }
    S.box(.31, .055, .31, 0, .045, .01, COL.cherryD, { l: L_PLASTER, jit: 0 });
    const m = new THREE.Mesh(S.build(), MAT.world);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    ARMOR.dogHead = { group: g };
  }
  // Necromancer: a deep hood, a floor-length robe and a skull-topped staff.
  {
    const hg = new THREE.Group();
    const HS = new Soup();
    HS.cone(.29, .55, 0, .22, -.03, COL.robe, { n: 8, l: L_PLASTER, jit: .03 });
    HS.cyl(.3, .07, 0, -.04, -.01, COL.robeD, { n: 8, l: L_PLASTER, jit: .02 });
    HS.box(.19, .17, .025, 0, .17, .235, COL.pupil, { l: L_PLASTER, jit: 0 });
    for (const s of [-1, 1]) HS.box(.045, .03, .02, s * .055, .19, .25, COL.necro, { emis: 1.4, jit: 0 });
    const hm = new THREE.Mesh(HS.build(), MAT.world);
    hm.castShadow = hm.receiveShadow = true;
    hg.add(hm);
    ARMOR.necroHood = { group: hg };

    const rg = new THREE.Group();
    const RS = new Soup();
    RS.cyl(.34, 1.02, 0, -.12, 0, COL.robe, { n: 8, rt: .52, l: L_PLASTER, uvs: .5 });
    RS.cyl(.35, .055, 0, -.6, 0, COL.robeD, { n: 8, rt: .98, l: L_PLASTER, jit: .02 });
    RS.cyl(.27, .16, 0, .42, 0, COL.robeD, { n: 8, rt: .58, l: L_PLASTER, jit: .03 });
    for (const x of [-.1, 0, .1]) RS.box(.035, .1, .02, x, .02, .255, COL.necro, { emis: .9, jit: 0 });
    const rm = new THREE.Mesh(RS.build(), MAT.world);
    rm.castShadow = rm.receiveShadow = true;
    rg.add(rm);
    ARMOR.necroRobe = { group: rg };

    const sg = new THREE.Group();
    const SS = new Soup();
    SS.seg([0, .02, 0], [0, 1.94, 0], .028, .018, COL.woodD, { n: 5, l: L_WOOD });
    SS.sph(.1, 0, 2.02, 0, COL.bone, { l: L_PLASTER, w: 6, h: 4, smooth: false, sc: [1, 1.1, 1] });
    for (const s of [-1, 1]) {
      SS.cone(.035, .12, s * .07, 2.12, 0, COL.boneD, { n: 4, l: L_PLASTER, rz: s * -.35 });
      SS.box(.05, .035, .02, s * .04, 2.03, .085, COL.necro, { emis: 1.5, jit: 0 });
    }
    SS.cyl(.07, .05, 0, 1.78, 0, COL.robeD, { n: 6, l: L_PLASTER });
    const sm = new THREE.Mesh(SS.build(), MAT.world);
    sm.castShadow = sm.receiveShadow = true;
    sg.add(sm);
    const glow = new THREE.Sprite(MAT.glow.clone());
    glow.material.color.setHex(0x7ef29a); glow.material.opacity = .5;
    glow.position.set(0, 2.1, 0); glow.scale.set(.8, .8, 1); glow.renderOrder = 4;
    sg.add(glow);
    ARMOR.necroStaff = { group: sg };
  }
  // Egypt variants.  Cloning the template and tinting its materials keeps
  // the geometry shared and gives every wrapped zombie the same gold-edged
  // headgear.
  const tintArmor = (key, hex, mix) => {
    const src = ARMOR[key];
    if (!src || !src.group) return;
    const g = src.group.clone(true), mats = new Map(), geos = new Map();
    const dest = new THREE.Color(hex), dl = [dest.r, dest.g, dest.b];
    g.traverse(o => {
      if (!o.isMesh) return;
      // Blend the baked colours toward sun-bleached linen, keeping the
      // painted faces, teeth and trim readable underneath.
      let geo = geos.get(o.geometry);
      if (!geo) {
        geo = o.geometry.clone();
        const c = geo.attributes.color;
        if (c) for (let i = 0; i < c.count; i++) {
          c.setXYZ(i,
            c.getX(i) + (dl[0] - c.getX(i)) * mix,
            c.getY(i) + (dl[1] - c.getY(i)) * mix,
            c.getZ(i) + (dl[2] - c.getZ(i)) * mix);
        }
        geos.set(o.geometry, geo);
      }
      o.geometry = geo;
      let m = mats.get(o.material);
      if (!m) { m = o.material.clone(); if (m.color) m.color.setHex(0xffffff); mats.set(o.material, m); }
      o.material = m;
    });
    ARMOR_E[key] = { group: g };
  };
  tintArmor('cone', 0xffd27a, .42);
  tintArmor('bucket', 0xffda6e, .42);
  tintArmor('hair', 0xffc46a, .55);
  tintArmor('pole', 0xffc46a, .42);
  tintArmor('dogHead', 0xffc65a, .55);
  tintArmor('necroHood', 0xffcf7a, .72);
  tintArmor('necroRobe', 0xffcf7a, .72);
  tintArmor('necroStaff', 0xffcf7a, .5);
}

const _am = new THREE.Matrix4(), _aOff = new THREE.Matrix4().makeTranslation(0, .39, 0);
const _aSc = new THREE.Matrix4().makeScale(.82, .82, .82);
const _handA = new THREE.Matrix4();
// The right arm is pitched forward to carry things, so the held item is
// pitched back by the same angle to stay upright in the zombie's grip.  The
// torch is then lifted along its own axis so the hand grips the stick.
const _handOff = new THREE.Matrix4().makeTranslation(.02, -.24, .02)
  .multiply(new THREE.Matrix4().makeRotationX(1.32))
  .multiply(new THREE.Matrix4().makeTranslation(0, .2, 0));
// The newspaper is held up at chest height; the iron door is planted in
// front of the zombie like a shield.  Both models were authored around their
// own origin, so these offsets also cancel the dump's placement.
const _paperOff = new THREE.Matrix4().makeTranslation(0, .38, .9)
  .multiply(new THREE.Matrix4().makeScale(.72, .72, .72));
const _doorOff = new THREE.Matrix4().makeTranslation(0, 1.02, .9)
  .multiply(new THREE.Matrix4().makeScale(.66, .66, .66));
// The football helmet wraps the skull; the shoulder pads sit on the chest.
const _helmetOff = new THREE.Matrix4().makeTranslation(0, .18, .02)
  .multiply(new THREE.Matrix4().makeScale(.35, .35, .35));
const _vestOff = new THREE.Matrix4();
const _dogHeadOff = new THREE.Matrix4().makeTranslation(0, 0, .01);
const _hoodOff = new THREE.Matrix4();
const _robeOff = new THREE.Matrix4();
const _staffOff = new THREE.Matrix4().makeTranslation(.54, 0, .06)
  .multiply(new THREE.Matrix4().makeRotationZ(-.06));

function attachArmor(z, key) {
  const tpl = (z && z.mummy && ARMOR_E[key]) || ARMOR[key];
  if (!tpl) return null;
  const g = tpl.group.clone(true);
  g.matrixAutoUpdate = false;
  g.visible = true;
  R.scene.add(g);
  return g;
}
function addAttachment(z, key, slot = 'head') {
  const g = attachArmor(z, key);
  if (!g) return null;
  g.userData.slot = slot;
  z.attachments.push(g);
  return g;
}
function releaseAttachments(z) {
  if (!z.attachments) return;
  for (const g of z.attachments) {
    R.scene.remove(g);
    g.traverse(o => { if (o.isSprite) o.material.dispose(); });
  }
  z.attachments.length = 0;
}

// Skeletons get their own bone batches but share the walker's joint layout,
// so the stride, bite lean and death fall all read the same.
function rigSkeleton(e) {
  const s = e.scale || 1, ph = e.ph, fl = e.flash || 0, tint = e.tint || null;
  const eat = sat(e.eat || 0), fall = e.fall || 0, mv = 1 - eat;
  const sw = Math.sin(ph) * .55 * mv, cw = Math.cos(ph);
  const bob = -Math.abs(Math.sin(ph)) * .03 * mv;
  const M0 = xf(_M[0], null, e.x, e.y - fall * .06, e.z, 0, e.yaw, fall * 1.42, s, s, s);
  const M1 = xf(_M[1], M0, 0, .71 + bob, 0, 0, 0, 0);
  ZKIT.skelPelvis.put(M1, fl, tint);
  const M2 = xf(_M[2], M1, 0, .04, 0, .05 + eat * .16 + Math.sin(ph * .5) * .05 * mv, Math.sin(ph * .5) * .05 * mv, eat ? Math.sin(e.t * 13) * .04 : Math.sin(ph) * .05);
  ZKIT.skelTorso.put(M2, fl, tint);
  const M3 = xf(_M[3], M2, 0, .5, 0, eat ? .32 + Math.sin(e.t * 11) * .1 : .06 + Math.sin(ph * .5) * .08, Math.sin(ph * .5) * .16 * mv, eat ? .05 : Math.sin(ph) * .06);
  ZKIT.skelHead.put(M3, fl, tint);
  const reach = eat ? -1.52 + Math.sin(e.t * 12) * .16 : -1.32 + Math.sin(ph) * .1 * mv;
  for (const sd of [1, -1]) {
    const i = sd > 0 ? 4 : 6;
    const M4 = xf(_M[i], M2, sd * .235, .44, 0, reach, 0, sd * .05);
    ZKIT.skelUArm.put(M4, fl, tint);
    const M5 = xf(_M[i + 1], M4, 0, -.27, 0, -.22 - eat * .1, 0, 0);
    ZKIT.skelLArm.put(M5, fl, tint);
  }
  const kL = Math.max(0, cw) * .85 * mv, kR = Math.max(0, -cw) * .85 * mv;
  const M10 = xf(_M[10], M1, .11, 0, 0, -sw, 0, 0), M11 = xf(_M[11], M10, 0, -.33, 0, kL, 0, 0);
  const M12 = xf(_M[12], M1, -.11, 0, 0, sw, 0, 0), M13 = xf(_M[13], M12, 0, -.33, 0, kR, 0, 0);
  ZKIT.skelULeg.put(M10, fl, tint); ZKIT.skelLLeg.put(M11, fl, tint);
  ZKIT.skelULeg.put(M12, fl, tint); ZKIT.skelLLeg.put(M13, fl, tint);
}

function rigZombie(e) {
  if (e.type === 'skeleton') { rigSkeleton(e); return; }
  const B = e.mummy ? ZKIT.m : ZKIT;
  const s = e.scale || 1, ph = e.ph, fl = e.flash || 0, tint = e.tint || null;
  const eat = sat(e.eat || 0), fall = e.fall || 0, mv = 1 - eat;
  const sw = Math.sin(ph) * .55 * mv, cw = Math.cos(ph);
  const bob = -Math.abs(Math.sin(ph)) * .03 * mv;
  const M0 = xf(_M[0], null, e.x, e.y - fall * .06, e.z, 0, e.yaw, fall * 1.42, s, s, s);
  const M1 = xf(_M[1], M0, 0, .71 + bob, 0, 0, 0, 0);
  B.pelvis.put(M1, fl, tint);
  const M2 = xf(_M[2], M1, 0, .04, 0, .05 + eat * .16 + Math.sin(ph * .5) * .05 * mv, Math.sin(ph * .5) * .05 * mv, eat ? Math.sin(e.t * 13) * .04 : Math.sin(ph) * .05);
  B.torso.put(M2, fl, tint);
  const M3 = xf(_M[3], M2, 0, .5, 0, eat ? .32 + Math.sin(e.t * 11) * .1 : .06 + Math.sin(ph * .5) * .08, Math.sin(ph * .5) * .16 * mv, eat ? .05 : Math.sin(ph) * .06);
  // The dog-head and the necromancer wear their own heads over the neck.
  if (e.type !== 'dog' && e.type !== 'necro') B.head.put(M3, fl, tint);
  const reach = eat ? -1.52 + Math.sin(e.t * 12) * .16 : -1.32 + Math.sin(ph) * .1 * mv;
  for (const sd of [1, -1]) {
    const i = sd > 0 ? 4 : 6;
    const M4 = xf(_M[i], M2, sd * .235, .44, 0, reach, 0, sd * .05);
    B.uArm.put(M4, fl, tint);
    const M5 = xf(_M[i + 1], M4, 0, -.27, 0, -.22 - eat * .1, 0, 0);
    B.lArm.put(M5, fl, tint);
  }
  const kL = Math.max(0, cw) * .85 * mv, kR = Math.max(0, -cw) * .85 * mv;
  const M10 = xf(_M[10], M1, .11, 0, 0, -sw, 0, 0), M11 = xf(_M[11], M10, 0, -.33, 0, kL, 0, 0);
  const M12 = xf(_M[12], M1, -.11, 0, 0, sw, 0, 0), M13 = xf(_M[13], M12, 0, -.33, 0, kR, 0, 0);
  B.uLeg.put(M10, fl, tint); B.lLeg.put(M11, fl, tint);
  B.uLeg.put(M12, fl, tint); B.lLeg.put(M13, fl, tint);
  if (e.attachments && e.attachments.length) {
    _am.copy(M3).multiply(_aOff).multiply(_aSc);
    // Held items hang off the right lower arm (matrix slot 5).
    _handA.copy(_M[5]).multiply(_handOff);
    for (const g of e.attachments) {
      const slot = g.userData.slot;
      if (slot === 'hand') g.matrix.copy(_handA);
      else if (slot === 'paper') g.matrix.copy(_M[2]).multiply(_paperOff);
      else if (slot === 'door') g.matrix.copy(_M[0]).multiply(_doorOff);
      else if (slot === 'helmet') g.matrix.copy(_M[3]).multiply(_helmetOff);
      else if (slot === 'vest') g.matrix.copy(_M[2]).multiply(_vestOff);
      else if (slot === 'doghead') g.matrix.copy(_M[3]).multiply(_dogHeadOff);
      else if (slot === 'necroHood') g.matrix.copy(_M[3]).multiply(_hoodOff);
      else if (slot === 'robe') g.matrix.copy(_M[2]).multiply(_robeOff);
      else if (slot === 'staff') g.matrix.copy(_M[0]).multiply(_staffOff);
      else g.matrix.copy(_am);
      g.matrixWorldNeedsUpdate = true;
    }
  }
}

const ZOMBIE_TYPES = {
  basic:  { hp: 180, spd: 1.0 },
  cone:   { hp: 180, spd: 1.0, armor: 370 },
  bucket: { hp: 180, spd: 1.0, armor: 1100 },
  pole:   { hp: 500, spd: 1.7 },
  torch:  { hp: 180, spd: 1.0, torch: true },
  paper:  { hp: 200, spd: 1.0, armor: 400 },
  door:   { hp: 200, spd: 1.0, armor: 900 },
  football: { hp: 500, spd: 1.65, armor: 900 },
  // Three-quarters of a walker's health, but a quarter faster again.
  skeleton: { hp: 135, spd: 1.25 },
  // The dog-head throws bones that raise gravestones; the necromancer calls
  // walkers and skeletons out of the graves around it.
  dog:    { hp: 260, spd: .95, bone: true },
  necro:  { hp: 320, spd: .82, necro: true },
};

function zombieTypeForWave(wave, level) {
  const r = rnd();
  let p = 0;
  if (level === 2) {
    // Ancient Egypt has no new zombies, only the wrapped ones: walkers,
    // coneheads, bucketheads, vaulters, the jackal-headed dog zombie and the
    // necromancer (whose skeletons wear the same sand).
    if (wave >= 6) { p += Math.min(.14, .035 * (wave - 5)); if (r < p) return 'necro'; }
    if (wave >= 4) { p += Math.min(.18, .04 * (wave - 3)); if (r < p) return 'dog'; }
    if (wave >= 3) { p += Math.min(.18, .04 * (wave - 2)); if (r < p) return 'pole'; }
    if (wave >= 2) { p += Math.min(.30, .08 * (wave - 1)); if (r < p) return 'bucket'; }
    if (wave >= 2) { p += Math.min(.34, .12 * (wave - 1)); if (r < p) return 'cone'; }
    return 'basic';
  }
  if (level === 1) {
    // Night shift: readers and the iron-door shamblers, with plain walkers
    // filling the gaps.  The football squad turns up late.
    if (wave >= 7) { p += Math.min(.13, .035 * (wave - 6)); if (r < p) return 'necro'; }
    if (wave >= 6) { p += Math.min(.18, .045 * (wave - 5)); if (r < p) return 'football'; }
    if (wave >= 4) { p += Math.min(.16, .04 * (wave - 3)); if (r < p) return 'dog'; }
    if (wave >= 3) { p += Math.min(.20, .05 * (wave - 2)); if (r < p) return 'door'; }
    if (wave >= 2) { p += Math.min(.18, .055 * (wave - 1)); if (r < p) return 'skeleton'; }
    if (wave >= 2) { p += Math.min(.30, .09 * (wave - 1)); if (r < p) return 'paper'; }
    return 'basic';
  }
  if (wave >= 9) { p += Math.min(.09, .03 * (wave - 8)); if (r < p) return 'necro'; }
  if (wave >= 6) { p += Math.min(.20, .05 * (wave - 5)); if (r < p) return 'football'; }
  if (wave >= 5) { p += Math.min(.14, .035 * (wave - 4)); if (r < p) return 'dog'; }
  if (wave >= 3) { p += Math.min(.16, .04 * (wave - 2)); if (r < p) return 'skeleton'; }
  if (wave >= 3) { p += Math.min(.20, .04 * (wave - 2)); if (r < p) return 'pole'; }
  if (wave >= 3) { p += Math.min(.16, .05 * (wave - 2)); if (r < p) return 'torch'; }
  if (wave >= 2) { p += Math.min(.30, .08 * (wave - 1)); if (r < p) return 'bucket'; }
  if (wave >= 1) { p += Math.min(.45, .15 + .03 * wave); if (r < p) return 'cone'; }
  return 'basic';
}

function spawnZombie(row, o = {}) {
  if (G.zombies.length >= 60) return null;
  const type = o.type || 'basic';
  const T = ZOMBIE_TYPES[type] || ZOMBIE_TYPES.basic;
  const hpMul = o.hpMul || 1;
  // Egypt dresses every walker as a mummy: the linen body batches plus a
  // warm, sun-bleached instance tint.  Skeletons merely look like old bone
  // left out in the sand.
  const egypt = G.level === 2;
  const tint0 = egypt
    ? [rr(.99, 1.07), rr(.9, .99), rr(.74, .86)]
    : [rr(.94, 1.03), rr(.97, 1.05), rr(.93, 1.02)];
  const z = {
    type, row, mummy: egypt,
    x: o.x === undefined ? LAWN.halfW + 2.2 + rr(0, 2.2) : o.x,
    z: cellZ(row) + rr(-.4, .4), y: 0,
    hp: T.hp * hpMul, maxHp: T.hp * hpMul,
    armor: T.armor || 0, armorMax: T.armor || 0,
    spd: .85 * .75 * T.spd * (o.spdMul || 1) * rr(.92, 1.08),
    ph: rnd() * 6, t: 0, flash: 0, eat: 0, fall: 0, dying: false, dead: false, dieT: 0,
    scale: rr(.95, 1.06), yaw: -HPI, tint: tint0, tint0,
    freeze: 0, stun: 0, slow: 0, vaulted: false, vaultT: 0, vaultFrom: 0, vaultTo: 0,
    groan: rr(1.5, 5), bite: 0, shadow: null, attachments: [], emberT: rr(.2, .6), torchOut: false,
    raged: false, charmed: false, charmT: 0, lure: null,
    boneCd: rr(2.4, 4.2), throwT: 0, sumCd: rr(3.2, 5.0), sumCount: 0, riseT: 0,
  };
  z.shadow = makeBlob(1.12, .56); z.shadow.position.set(z.x, .027, z.z); R.scene.add(z.shadow);
  if (type === 'cone' || type === 'bucket') {
    z.armorGroup = addAttachment(z, type);
  } else if (type === 'paper') {
    z.armorGroup = addAttachment(z, 'paper', 'paper');
  } else if (type === 'door') {
    z.armorGroup = addAttachment(z, 'door', 'door');
  } else if (type === 'football') {
    z.armorGroup = addAttachment(z, 'helmet', 'helmet');
    z.vestGroup = addAttachment(z, 'pads', 'vest');
  } else if (type === 'dog') {
    z.headGroup = addAttachment(z, 'dogHead', 'doghead');
    z.shadow.scale.set(.92, .92, .92);
  } else if (type === 'necro') {
    z.hoodGroup = addAttachment(z, 'necroHood', 'necroHood');
    z.robeGroup = addAttachment(z, 'necroRobe', 'robe');
    z.staffGroup = addAttachment(z, 'necroStaff', 'staff');
  } else if (type === 'pole') {
    z.hairGroup = addAttachment(z, 'hair');
    z.poleGroup = addAttachment(z, 'pole');
  } else if (type === 'torch') {
    z.torchGroup = addAttachment(z, 'torch', 'hand');
    if (z.torchGroup) {
      const gl = new THREE.Sprite(MAT.glow.clone());
      gl.material.color.setHex(0xffa044); gl.material.opacity = .55;
      gl.position.set(.44, .42, .25); gl.scale.set(.95, .95, 1); gl.renderOrder = 4;
      z.torchGroup.add(gl);
    }
    z.torchOutGroup = addAttachment(z, 'torchOut', 'hand');
    if (z.torchOutGroup) z.torchOutGroup.visible = false;
  }
  G.zombies.push(z);
  return z;
}

// ---------- the dog-head's bone and the necromancer's summons ----------
let BONE_GEO = null;
function initBoneGeo() {
  const S = new Soup();
  S.box(.06, .06, .46, 0, 0, 0, COL.bone, { l: L_PLASTER, jit: .04 });
  for (const s of [-1, 1]) {
    S.sph(.065, 0, 0, s * .24, COL.bone, { l: L_PLASTER, w: 6, h: 4, smooth: false, sc: [1, 1.15, 1.25] });
    S.sph(.055, 0, .05, s * .24, COL.boneD, { l: L_PLASTER, w: 5, h: 4, smooth: false, jit: .04 });
  }
  BONE_GEO = S.build();
}

// Bones favour the six columns nearest the house, but can fall anywhere.
function pickBoneCell() {
  const col = rnd() < .68 ? Math.floor(rnd() * 6) : Math.floor(rnd() * LAWN.cols);
  return { row: Math.floor(rnd() * LAWN.rows), col };
}

function throwBone(z, row, col) {
  if (!z || z.dead || z.dying) return null;
  if (!BONE_GEO) initBoneGeo();
  if (row === undefined || col === undefined) { const c = pickBoneCell(); row = c.row; col = c.col; }
  const mesh = new THREE.Mesh(BONE_GEO, MAT.world);
  mesh.castShadow = true; mesh.receiveShadow = true;
  const b = {
    x0: z.x + .28, y0: 1.18, z0: z.z + .04,
    x1: cellX(col), z1: cellZ(row), row, col,
    t: 0, dur: rr(1.05, 1.3), spin: rr(7, 12), mesh,
  };
  mesh.position.set(b.x0, b.y0, b.z0);
  R.scene.add(mesh);
  G.bones.push(b);
  z.throwT = .5;
  sfx('bone');
  return b;
}

function updateBones(dt) {
  for (let i = G.bones.length - 1; i >= 0; i--) {
    const b = G.bones[i];
    b.t = Math.min(1, b.t + dt / b.dur);
    const u = b.t;
    b.mesh.position.set(
      lerp(b.x0, b.x1, u),
      lerp(b.y0, .1, u) + Math.sin(u * PI) * 3.1,
      lerp(b.z0, b.z1, u),
    );
    b.mesh.rotation.set(u * b.spin, u * 3.4, u * b.spin * .7);
    if (u < 1) continue;
    R.scene.remove(b.mesh);
    swapRemove(G.bones, i);
    if (G.state !== 'play') continue;
    // A bone that lands on a plant, a grave or a crater raises nothing.
    const gv = makeGrave(b.row, b.col, { rise: .65, quiet: true });
    fxBurst(b.x1, .18, b.z1, gv ? 12 : 7, gv ? COL.bone : COL.earthD, gv ? 2.3 : 1.6, .09, .65, { grav: 7 });
    G.shake = Math.max(G.shake, gv ? .16 : .05);
    sfx(gv ? 'rise' : 'bone');
  }
}

function clearBones() {
  for (const b of G.bones) R.scene.remove(b.mesh);
  G.bones.length = 0;
}

// The necromancer pulls one to three walkers or skeletons out of the graves
// in the 5x5 square around it.
function updateNecro(z, dt) {
  z.sumCd -= dt;
  if (z.sumCd > 0 || z.sumCount >= 6 || z.eat > .3) return;
  const zc = clamp(cellCol(z.x), 0, LAWN.cols - 1);
  const near = [];
  for (const gv of G.graves) {
    if (gv.dead) continue;
    if (Math.abs(gv.row - z.row) <= 2 && Math.abs(gv.col - zc) <= 2) near.push(gv);
  }
  if (!near.length) { z.sumCd = 1.4; return; }
  for (let i = near.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = near[i]; near[i] = near[j]; near[j] = t; }
  const n = Math.min(1 + Math.floor(rnd() * 3), near.length, 6 - z.sumCount);
  for (let i = 0; i < n; i++) {
    const gv = near[i];
    const type = rnd() < .5 ? 'skeleton' : 'basic';
    const nz = spawnZombie(gv.row, { type, x: gv.x + rr(-.2, .2) });
    if (!nz) continue;
    nz.z = gv.z; nz.y = -1.3; nz.riseT = .75;
    z.sumCount++;
    gv.flash = 1;
    fxBurst(gv.x, .35, gv.z, 11, COL.necro, 2.1, .08, .7, { glow: true, grav: -.8 });
  }
  z.sumCd = rr(9.5, 13.5);
  G.shake = Math.max(G.shake, .1);
  sfx('summon');
}

// Ice puts a torch zombie's flame out: from then on it is an ordinary eater.
function extinguishTorch(z) {
  if (!z || z.type !== 'torch' || z.torchOut) return;
  z.torchOut = true;
  if (z.torchGroup) { z.torchGroup.visible = false; z.torchGroup = null; }
  if (z.torchOutGroup) { z.torchOutGroup.visible = true; z.torchOutGroup = null; }
  fxBurst(z.x, 1.3, z.z, 8, COL.stoneL, 1.7, .06, .55, { grav: -1.2 });
  fxBurst(z.x, 1.2, z.z, 4, COL.ice, 1.2, .05, .45, { glow: true, grav: 1 });
  sfx('psst');
}

function breakArmor(z) {
  z.armor = 0;
  if (z.armorGroup) z.armorGroup.visible = false;
  const def = ARMOR_DEF[z.type] || (z.type === 'football' ? { color: COL.white } : null);
  fxBurst(z.x, 1.5, z.z, 12, (def && def.color) || COL.stoneL, 2.6, .1, .8, { grav: 8 });
  if (z.type === 'paper') {
    // The reader loses its paper and charges the lawn, twice as fast.
    if (!z.raged) { z.raged = true; z.spd *= 1.7; }
    fxBurst(z.x, 1.3, z.z, 8, COL.white, 2.2, .08, .7, { grav: 4 });
    sfx('rage');
  } else sfx('clank');
}

// A hypno-shroom's last breath turns its eater around.  The charmed zombie
// marches the other way and bites anything that still shambles toward the house.
function charmZombie(z, p) {
  if (!z || z.dead || z.dying || z.charmed) return;
  z.charmed = true;
  z.lure = null; z.eat = 0; z.bite = 0; z.yaw = HPI; z.charmT = 0;
  fxBurst(z.x, 1.0, z.z, 20, COL.charm, 2.9, .11, .9, { glow: true, grav: 1 });
  G.shake = Math.max(G.shake, .18);
  sfx('charm');
}

function hitZombie(z, dmg, pierce, o = {}) {
  if (z.dead || z.dying) return;
  z.flash = 1;
  // Fume-shroom spray slips past the screen door and hits the body directly.
  if (z.armor > 0 && !(o.bypassDoor && z.type === 'door')) {
    const a = Math.min(z.armor, dmg);
    z.armor -= a;
    if (z.armor <= 0) breakArmor(z);
    dmg -= a;
    if (dmg <= 0 || !pierce) return;
  }
  z.hp -= dmg;
  if (z.hp <= 0) startZombieDeath(z);
}

function startZombieDeath(z) {
  if (z.dying) return;
  z.dying = true; z.dieT = 0; z.eat = 0; G.kills++;
  G.waveKilled = Math.min(G.waveTotal || 0, (G.waveKilled || 0) + 1);
  const flesh = z.type === 'skeleton' ? COL.bone : COL.skin;
  fxBurst(z.x, .8, z.z, 10, flesh, 1.9, .09, .7, { grav: 7 });
  fxBurst(z.x, .9, z.z, 5, z.type === 'skeleton' ? COL.boneD : COL.shirt, 1.4, .08, .6, { grav: 6 });
  sfx('die');
}

function updateZombies(dt) {
  for (let i = G.zombies.length - 1; i >= 0; i--) {
    const z = G.zombies[i];
    z.t += dt; z.flash = Math.max(0, z.flash - dt * 4);
    if (z.dying) {
      z.dieT += dt; z.fall = easeOut(Math.min(1, z.dieT / .8));
      if (z.shadow) z.shadow.material.opacity = Math.max(0, .58 * (1 - z.dieT / 1.6));
      if (z.dieT > 1.9) removeZombie(z, i);
      continue;
    }
    if (z.freeze > 0) z.freeze = Math.max(0, z.freeze - dt);
    if (z.stun > 0) z.stun = Math.max(0, z.stun - dt);
    if (z.slow > 0) z.slow = Math.max(0, z.slow - dt);
    const frozen = z.freeze > 0 || z.stun > 0;
    z.tint = z.charmed
      ? (frozen ? [.9, .78, 1.3] : [1.5, .68, 1.55])
      : (z.freeze > 0 ? [.55, .84, 1.38] : (z.stun > 0 ? [1.25, 1.12, .62] : (z.slow > 0 ? [.72, .96, 1.25] : z.tint0)));

    // Summoned undead claw their way up out of the grave.
    if (z.riseT > 0) {
      z.riseT = Math.max(0, z.riseT - dt);
      z.y = -1.3 * (z.riseT / .75);
      z.eat = 0;
      if (z.shadow) z.shadow.position.set(z.x, .027, z.z);
      if (z.riseT > 0) continue;
      z.y = 0;
    }

    // A sweet potato pulls adjacent-lane walkers into its own row.
    if (z.lure && !frozen) {
      if (z.lure.dead) { z.lure = null; z.z = cellZ(z.row); }
      else {
        z.row = z.lure.row;
        const tz = cellZ(z.row);
        z.z = damp(z.z, tz, 4.2, dt);
        if (Math.abs(z.z - tz) < .06) { z.z = tz; z.lure = null; }
      }
    }

    // Charmed zombies walk toward the road and fight the horde.
    if (z.charmed) {
      if (frozen) {
        z.eat = Math.max(0, z.eat - dt * 5);
      } else {
        z.charmT -= dt;
        if (z.charmT <= 0) {
          z.charmT = rr(.18, .34);
          fxPart(z.x + rr(-.25, .25), rr(.7, 1.3), z.z + rr(-.2, .2), 0, rr(.1, .3), 0,
            COL.charm[0], COL.charm[1], COL.charm[2], rr(.04, .07), rr(.3, .55), { glow: true, grav: -.5 });
        }
        let foe = null, fd = 1e9;
        for (const o of G.zombies) {
          if (o === z || o.dead || o.dying || o.charmed || o.row !== z.row) continue;
          const d = Math.abs(o.x - z.x);
          if (d < .82 && d < fd) { fd = d; foe = o; }
        }
        if (foe) {
          z.eat = Math.min(1, z.eat + dt * 5);
          z.bite -= dt;
          if (z.bite <= 0) {
            z.bite = .55;
            hitZombie(foe, 45, true);
            fxBurst(foe.x, 1.0, foe.z, 4, COL.charm, 1.4, .06, .4, { glow: true, grav: 4 });
            sfx('chomp');
          }
        } else {
          z.eat = Math.max(0, z.eat - dt * 5);
          z.x += z.spd * (z.slow > 0 ? .6 : .9) * dt;
          z.ph += dt * (1.6 + z.spd * 1.7) * (z.slow > 0 ? .65 : 1);
        }
        if (z.x > LAWN.halfW + 2.6) startZombieDeath(z);
      }
      if (z.shadow) z.shadow.position.set(z.x, .027, z.z);
      continue;
    }

    // The dog-head lobs a bone; the necromancer calls up the graves.
    if (!frozen && z.type === 'dog') {
      z.boneCd -= dt;
      if (z.boneCd <= 0 && z.eat < .3) { z.boneCd = rr(7, 10.5); throwBone(z); }
    } else if (!frozen && z.type === 'necro') {
      updateNecro(z, dt);
    }

    // A lit torch throws embers as it shuffles along.
    if (z.type === 'torch' && !z.torchOut && !frozen && z.torchGroup) {
      z.emberT -= dt;
      if (z.emberT <= 0) {
        z.emberT = rr(.08, .22);
        _flame.set(.44, .62, .25).applyMatrix4(z.torchGroup.matrix);
        fxPart(_flame.x, _flame.y, _flame.z, rr(-.1, .1), rr(.15, .55), rr(-.1, .1),
          COL.sun[0], COL.sun[1] * .6, .07, .05, .55, { glow: true, grav: -.7 });
      }
    }

    // Pole vaulter: leap over the first plant in front of it, then drop the pole.
    if (z.vaultT > 0) {
      z.vaultT = Math.max(0, z.vaultT - dt / .7);
      const u = 1 - z.vaultT;
      z.x = lerp(z.vaultFrom, z.vaultTo, easeInOut(u));
      z.y = Math.sin(u * PI) * 1.9;
      z.ph += dt * 5;
      if (z.vaultT <= 0) {
        z.y = 0; z.vaulted = true;
        z.spd /= 1.7;                       // no pole, no sprint
        if (z.poleGroup) { z.poleGroup.visible = false; z.poleGroup = null; }
        fxBurst(z.x, .25, z.z, 6, COL.earth, 1.8, .09, .5, { grav: 6 });
      }
      if (z.shadow) z.shadow.position.set(z.x, .027, z.z);
      continue;
    }
    if (!frozen && z.type === 'pole' && !z.vaulted) {
      let t = null;
      for (const p of G.plants) {
        if (p.dead || p.row !== z.row) continue;
        const d = z.x - p.x;
        if (d > .3 && d < 1.4 && (!t || p.x > t.x)) t = p;
      }
      if (t) {
        z.vaultT = 1; z.vaultFrom = z.x; z.vaultTo = t.x - 1.1; z.eat = 0;
        sfx('vault');
        if (z.shadow) z.shadow.position.set(z.x, .027, z.z);
        continue;
      }
    }

    z.groan -= dt;
    if (z.groan <= 0) { z.groan = rr(5, 12); if (G.state === 'play' && !frozen) sfx('groan'); }
    if (frozen) {
      z.eat = Math.max(0, z.eat - dt * 5);
    } else {
      let target = null, bx = -1e9;
      // A charmed zombie is the nearest thing to fight.
      for (const o of G.zombies) {
        if (o === z || o.dead || o.dying || !o.charmed || o.row !== z.row) continue;
        if (Math.abs(o.x - z.x) < .8) { target = o; break; }
      }
      if (!target) for (const p of G.plants) {
        if (p.dead || p.row !== z.row) continue;
        const d = z.x - p.x;
        if (d >= -.08 && d < .6 && p.x > bx) { bx = p.x; target = p; }
      }
      if (target) {
        z.eat = Math.min(1, z.eat + dt * 5);
        z.bite -= dt;
        if (z.bite <= 0) {
          if (target.charmed) {
            z.bite = .5;
            hitZombie(target, 40, true);
            fxBurst(target.x, 1.0, target.z, 4, COL.charm, 1.4, .06, .45, { glow: true, grav: 4 });
            sfx('chomp');
          } else if (z.type === 'torch' && !z.torchOut) {
            // The flame burns the plant down in one touch, wall-nuts included.
            z.bite = .6;
            hurtPlant(target, 9999, z);
            fxBurst(target.x, .6, target.z, 14, COL.sunHot, 2.4, .1, .6, { glow: true, grav: 2 });
            fxBurst(target.x, .3, target.z, 8, COL.earthD, 1.7, .07, .5, { grav: 5 });
            sfx('burn');
          } else {
            z.bite = .5;
            hurtPlant(target, 30, z); sfx('chomp');
            fxBurst(target.x, .55, target.z, 3, COL.leaf, 1.1, .06, .4, { grav: 5 });
          }
        }
      } else {
        z.eat = Math.max(0, z.eat - dt * 5);
        z.x -= z.spd * (z.slow > 0 ? .55 : 1) * dt;
        z.ph += dt * (1.6 + z.spd * 1.7) * (z.slow > 0 ? .6 : 1);
        if (z.x < -LAWN.halfW - .55) houseBreached();
      }
    }
    if (z.shadow) z.shadow.position.set(z.x, .027, z.z);
  }
}

function drawZombies() {
  for (const z of G.zombies) rigZombie(z);
}

function removeZombie(z, i) {
  z.dead = true;
  releaseAttachments(z);
  if (z.shadow) { R.scene.remove(z.shadow); z.shadow.material.dispose(); z.shadow = null; }
  swapRemove(G.zombies, i);
}
