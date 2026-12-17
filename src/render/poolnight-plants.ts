import * as THREE from 'three';
import { Soup, L_LEAF } from './gfx';
import { C } from './palette';
import { MAT } from './state';

// Three paddle-shaped leaves retain the reference silhouette on a voxel grid.
// Every visible part is a cuboid, including the stepped face and bent stalk.
export function makePoolnightPlant(kind: 'blover', scale: number) {
  const group = new THREE.Group(), head = new THREE.Group();
  const leaves = new Soup(), stem = new Soup();
  group.scale.setScalar(scale);
  head.name = 'mcHead';
  head.position.y = 1.06;
  group.add(head);
  const pixel = .075;
  for (let iy = -12; iy <= 12; iy++) {
    for (let ix = -12; ix <= 12; ix++) {
      const x = ix * pixel, y = iy * pixel;
      let blade = -1, vein = false;
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3;
        const along = -x * Math.sin(a) + y * Math.cos(a);
        const across = x * Math.cos(a) + y * Math.sin(a);
        const width = along < .52 ? .065 + along * .42 : .3 - Math.max(0, along - .66) * .7;
        if (along >= .12 && along <= .87 && Math.abs(across) <= width) {
          blade = i;
          vein = Math.abs(across) < .035 && along > .24 && along < .72;
          break;
        }
      }
      if (blade < 0) continue;
      leaves.box(pixel, pixel, .15, x, y, 0,
        C(vein ? 0x79b93a : ((ix + iy) % 5 === 0 ? 0x398c25 : 0x2d7d22)), { l: L_LEAF });
    }
  }
  // A square centre with stepped corners, small vertical eyes and an O mouth.
  leaves.box(.42,.54,.19,0,0,.145,C(0xaff669));
  leaves.box(.54,.34,.19,0,0,.145,C(0xaff669));
  leaves.box(.38,.055,.025,0,.24,.25,C(0xcaff8c));
  for (const d of [-1,1]) {
    leaves.box(.045,.105,.026,d*.095,.055,.255,C(0x241c28));
    leaves.box(.018,.025,.012,d*.095-.008,.084,.275,C(0xfffdf1));
  }
  leaves.box(.065,.08,.025,.016,-.097,.255,C(0x241c28));
  for (let i = 0; i < 14; i++) {
    const y = .04 + i * .075;
    const x = i < 6 ? -.075 : -.075 + Math.floor((i - 6) / 3) * .025;
    stem.box(.075,.075,.075,x,y,0,C(i%3 ? 0x347e22 : 0x48962a),{l:L_LEAF});
  }
  stem.box(.16,.055,.13,-.075,.028,0,C(0x78512d));
  function mesh(s: Soup) {
    const m = new THREE.Mesh(s.build(), MAT.world);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  group.add(mesh(stem));
  head.add(mesh(leaves));
  return { group, head };
}
