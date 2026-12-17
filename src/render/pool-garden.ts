import { LAWN, cellX } from '../core/config';
import { TAU } from '../core/math';
import { makeRng } from '../core/rng';
import { Soup, L_LEAF, L_PLASTER, L_STONE, L_WOOD } from './gfx';
import { C, COL, mixC, mulC } from './palette';
import { pool } from './pool-water';

const ivory = C(0xffefc9), white = C(0xfff9e7), coral = C(0xe95a42), teal = C(0x118e91);
const navy = C(0x13547b), chrome = C(0xb1cdd4), honey = C(0xc28b58), cedar = C(0x975c39);
const stone = { l: L_STONE, uvs: .65, jit: .025 }, wood = { l: L_WOOD, jit: .035 };
const enamel = { l: L_PLASTER, rough: .33, jit: 0 };

export function addPoolLandscape(s: Soup) {
  const rng = makeRng(0x51a59), rand = rng.range;
  const { x: X, z0, z1, floor } = pool, mid = (z0 + z1) * .5;
  const tile = C(0x3ebacf), deep = C(0x146fac), grout = C(0x94d8db);
  // Recessed mosaic liner. The coping overhangs the seam between soil and tile.
  s.box(2*X + .2, .12, z1-z0 + .1, 0, floor-.06, mid, grout, stone);
  for (let x = -X; x < X; x += .5) for (let z = z0; z < z1; z += .5) {
    const a = x+.009, b = x+.491, c = z+.009, d = z+.491, y = floor+.008;
    const color = mixC(deep, tile, rand(.14, .64) + .22 * Math.abs((Math.floor(x/2)+Math.floor(z/2))%2));
    s.quad([a,y,c], [a,y,d], [b,y,d], [b,y,c], color, L_PLASTER, .46, { jit: 0 });
  }
  for (const side of [-1,1]) {
    const z = side < 0 ? z0 : z1;
    s.box(2*X+.16, -floor+.14, .12, 0, (floor+.14)/2, z+side*.047, tile, enamel);
    s.box(.12, -floor+.14, z1-z0, side*(X+.047), (floor+.14)/2, mid, tile, enamel);
    for (const y of [-.15,-.83]) {
      s.box(2*X, .113, .032, 0, y, z-side*.009, navy, enamel);
      s.box(.032, .113, z1-z0, side*(X-.009), y, mid, navy, enamel);
    }
    for (let i = 0; i < LAWN.cols; i++) {
      const x = cellX(i);
      for (const dx of [-.5,.5]) {
        s.box(.984, .192, .385, x+dx, .087, z+side*.15, mulC(ivory,rand(.88,1)), stone);
        s.box(.984, .045, .054, x+dx, .118, z-side*.048, teal, enamel);
      }
      s.box(.18,.014,.18,x,.19,z+side*.145,navy,{...enamel,r:[0,Math.PI/4,0]});
      if (i % 3 === 1) {
        for (const [r, offset, color] of [[.18,.026,navy],[.13,.045,white]] as const)
          s.cyl(r,.04,x,-.47,z-side*offset,color,{...enamel,n:12,r:[Math.PI/2,0,0],emis: r < .15 ? .48 : 0});
      }
    }
    for (let zc = z0+.5; zc < z1; zc++) {
      s.box(.4,.192,.984,side*(X+.158),.087,zc,ivory,stone);
      s.box(.085,.015,.62,side*(X+.065),.19,zc,teal,enamel);
    }
    for (let zc = z0+1; zc < z1; zc+=2) {
      s.box(1.6,.016,.113,side*(X-1.1),floor+.022,zc,navy,enamel);
      s.box(.105,.016,.77,side*(X-1.86),floor+.022,zc,navy,enamel);
    }
  }

  // Handrails bend over the edge and continue down to the submerged treads.
  function ladder(x: number, side: number) {
    const edge = side < 0 ? z0 : z1;
    for (const dx of [-.36,.36]) {
      const at = (y: number, d: number) => [x+dx,y,edge+side*d];
      const rail = [at(-1,-.21)];
      for (let i = 0; i <= 8; i++) rail.push(at(.59+.23*Math.sin(i*Math.PI/8),.02-.23*Math.cos(i*Math.PI/8)));
      rail.push(at(.19,.25));
      for (let i = 1; i < rail.length; i++) s.seg(rail[i-1],rail[i],.045,.045,chrome,{...enamel,n:8});
      s.cyl(.09,.048,x+dx,.205,edge+.25*side,navy,{...enamel,n:10});
    }
    for (const y of [-.85,-.55,-.25,.035]) s.box(.74,.068,.16,x,y,edge-side*.21,white,enamel);
  }
  ladder(-14,-1); ladder(12,1);

  // A timber deck replaces the street, leaving the full approach to the lawn clear.
  s.box(7.62,.09,24.1,X+4.1,.045,0,cedar,wood);
  for (let i = 0; i < 60; i++) {
    const z = (i-29.5)*.4, seam = X+3.94+(i%3-1)*1.37;
    for (const [a,b] of [[X+.305,seam],[seam,X+7.88]]) {
      s.box(b-a-.025,.06,.38,(a+b)/2,.116,z,mixC(cedar,honey,rand(.34,1)),wood);
      for (const x of [a+.095,b-.095]) s.cyl(.018,.009,x,.15,z, COL.iron, {n:5});
    }
  }
  function parasol(x: number, z: number, base: number, color: number[]) {
    s.cyl(.39,.12,x,base+.06,z,ivory,{...stone,n:10,rt:.77});
    s.cyl(.058,2.62,x,base+1.31,z,cedar,{...wood,n:8});
    const pt = (a: number, r: number, y: number) => [x+r*Math.cos(a),base+y,z+r*Math.sin(a)];
    for (let i = 0; i < 12; i++) {
      const a = i*TAU/12, b = (i+1)*TAU/12, col = i%2 ? white : color;
      const edge = (t: number) => pt(t,1.47,2.15);
      s.tri(pt(a,0,2.67),pt(b,.67,2.52),pt(a,.67,2.52),col,L_PLASTER,.8,{dbl:true});
      s.quad(pt(a,.67,2.52),pt(b,.67,2.52),edge(b),edge(a),col,L_PLASTER,.8,{dbl:true});
      s.quad(edge(a),edge(b),pt(b,1.47,2.04),pt(a,1.47,2.04),col,L_PLASTER,.8,{dbl:true});
      s.tri(pt(a,1.47,2.04),pt(b,1.47,2.04),pt((a+b)/2,1.42,1.93),col,L_PLASTER,.8,{dbl:true});
      s.seg(pt(0,0,2.17),pt(a,1.39,2.14),.023,.018,ivory,{...wood,n:5});
    }
    s.ico(.095,x,base+2.69,z,ivory,{d:0});
  }
  function lounger(x: number, z: number, color: number[]) {
    for (const side of [-1,1]) {
      for (const dx of [-.81,.82]) s.box(.102,.34,.095,x+dx,.31,z+side*.414,cedar,wood);
      s.box(2.34,.11,.09,x,.48,z+side*.414,honey,wood);
    }
    for (let i = 0; i < 9; i++) {
      const col = i%2 ? color : white, dz = z+(i-4)*.087;
      s.box(1.54,.084,.087,x-.4,.52,dz,col,enamel);
      s.box(.95,.084,.087,x+.75,.84,dz,col,{...enamel,r:[0,0,.68]});
    }
    s.box(.31,.135,.68,x+.94,1.135,z,ivory,{...enamel,r:[0,0,.68]});
  }
  for (const side of [-1,1]) {
    const z = side*6.5, accent = side < 0 ? coral : teal;
    parasol(23.78,z,.146,accent);
    for (const dz of [-1.34,1.34]) lounger(23.86,z+dz,accent);
    s.cyl(.4,.51,22.92,.402,z,cedar,{...wood,n:8,rt:.55});
    s.cyl(.52,.07,22.92,.68,z,white,{...wood,n:12});
    for (const dz of [-.18,.18]) {
      s.cyl(.095,.224,22.88,.826,z+dz, dz<0 ? coral : C(0xffb838),{...enamel,n:8,rt:1.19});
      s.seg([22.88,.933,z+dz],[22.94,1.1,z+dz],.014,.014,white,{n:5});
    }
  }
  // Poolside planter clusters and a pair of striped rescue rings on the fence.
  for (const z of [-11,-9.7,-3.56,3.56,9.7,11]) {
    const x = 24.8+rand(-.34,.34);
    s.cyl(.34,.66,x,.47,z,ivory,{...stone,n:10,rt:1.26});
    s.cyl(.45,.105,x,.78,z,teal,{...enamel,n:10});
    for (let i=0;i<15;i++) {
      const a = i*2.4, h = rand(.54,1.22), len = rand(.43,.84);
      const pt = (t: number, w: number, lift: number) => [x+Math.cos(a)*t*len+w*Math.sin(a),.8+h*lift,z+Math.sin(a)*t*len-w*Math.cos(a)];
      const col = mixC(C(0x206c51),C(0x88bb51),rand(.08,.85));
      for (const side of [-1,1]) s.quad(pt(0,0,0),pt(.56,.16*side,.73),pt(1,0,.86),pt(.55,0,.82),mulC(col,1+side*.12),L_LEAF,.86,{dbl:true});
    }
  }
  for (const z of [-1.6,1.6]) {
    const pt = (a: number) => [25.78,.98+.44*Math.cos(a),z+.44*Math.sin(a)];
    for (let i=0;i<24;i++) s.seg(pt(i*TAU/24),pt((i+1)*TAU/24),.119,.119,i%6<2 ? white : coral,{...enamel,n:8});
  }
}
