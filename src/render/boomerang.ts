import * as THREE from 'three';
import { Soup, L_LEAF } from './gfx';
import { C } from './palette';
import { MAT } from './state';

export function makeBoomerang(scale: number) {
  const group = new THREE.Group();
  group.scale.setScalar(scale);
  function mesh(s: Soup, name: string) {
    const m = new THREE.Mesh(s.build(), MAT.world);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  }
  const body = new Soup(), crown = new Soup();
  const tau = 2 * Math.PI;
  for (let i=0; i<7; i++) {
    const a = i*tau/7, x = Math.cos(a), z = Math.sin(a);
    body.ico(.38,.35*x,.14,.35*z,C(i%2 ? 0x409d27 : 0x267a26),
      {sc:[1.14,.34,.51],r:[0,-a,0],l:L_LEAF});
    body.seg([.1*x,.26,.1*z],[.65*x,.19,.65*z],.028,.008,C(0x84ca38));
  }
  // Taper the stalk into the cheeks and turn the face slightly upward.
  body.cyl(.145,.82,0,.62,0,C(0x63c932),{rt:2.45,n:10});
  body.cyl(.355,.32,0,1.19,0,C(0x58bd2c),{rt:1.12,n:10});
  for (const d of [-1,1]) {
    body.sph(.083,.276,.858,d*.139,C(0x24182f),{sc:[.65,1.82,1]});
    body.sph(.032,.324,.921,d*.139-.013,C(0xfffdf3));
    body.seg([.255,.641,0],[.244,.674,d*.08],.017,.009,C(0x1a4c22));
  }
  body.sph(.455,0,1.36,0,C(0x107c82),{sc:[1,.74,1],w:12});
  for (let i=0;i<14;i++) {
    const a = i*2.4, r = .085*Math.sqrt(i+1);
    body.ico(.042,r*Math.cos(a),1.36+.33*Math.sqrt(1-r*r/.207),r*Math.sin(a),C(0x4ed9c4));
  }
  // Each blade has a raised spine, a shaded underside and a band near its tip.
  const sections = [[.29,.01,.075],[.48,.16,.145],[.62,.18,.157],[.79,.074,.133],[.87,-.018,.108],[.95,-.152,.064],[.98,-.21,.009]];
  for (let i=0;i<9;i++) {
    const angle = i*tau/9 + .13, ca=Math.cos(angle), sa=Math.sin(angle);
    let prev: number[][] = [];
    for (const [j,[r,y,w]] of sections.entries()) {
      function point(side:number,h:number) {
        const offset = side + .29*r*r;
        return [r*ca-offset*sa, y+h+.04*Math.sin(i*3)*r, r*sa+offset*ca];
      }
      const ring=[point(-w,0),point(0,w*.42),point(w,0),point(0,-w*.45)];
      if (j) for (let k=0;k<4;k++) {
        const next=(k+1)%4;
        const colors=j===4 ? [0xffbf40,0xeba126,0xbf7220,0xb66516] : [0xfff9be,0xeee7a2,0xb6aa67,0xc9c184];
        crown.quad(prev[k],prev[next],ring[next],ring[k],C(colors[k]));
      }
      prev=ring;
    }
  }
  mesh(body,'boomerangBody');
  const head = mesh(crown,'mcHead');
  head.position.y = 1.405;
  return { group, head };
}
