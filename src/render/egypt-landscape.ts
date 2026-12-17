import { LAWN, cellX } from '../core/config';
import { TAU } from '../core/math';
import { makeRng } from '../core/rng';
import { Soup, L_STONE, L_WOOD, L_LEAF } from './gfx';
import { C, mulC, mixC } from './palette';

const stone = C(0xd39a60), cream = C(0xf3cf91), shade = C(0x985435);
const blue = C(0x183763), jade = C(0x168985), gold = C(0xffba35), red = C(0xbb4227);
const dark = C(0x342039), leaf = C(0x297357), lime = C(0x92b544);
const rock = { l: L_STONE, uvs: .65, jit: .04 };
const trim = { l: L_STONE, jit: 0, rough: .47 };

export function addEgyptLandscape(s: Soup) {
  const rng = makeRng(0xeda17), rand = rng.range;
  const X = LAWN.halfW, Z = LAWN.halfD;
  const block = (x: number, y: number, z: number, w: number, h: number, d: number, color = stone) =>
    s.box(w, h, d, x, y, z, color, color === stone || color === cream ? rock : trim);

  // Recessed joints and staggered blocks on a square, stepped pyramid.
  function pyramid(x: number, z: number, size: number) {
    const rows = Math.round(size * 1.65), dy = size * .72 / rows;
    for (let j = 0; j < rows; j++) {
      const w = size * (1 - j / rows), y = .02 + dy * (j + .5);
      const n = Math.ceil(w / 1.2), step = w / n;
      block(x, y - .014, z, w - .055, dy - .028, w - .055, shade);
      for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
        const t = (i + .5) * step - w / 2;
        const tint = () => mixC(stone, cream, rand(.04, .68));
        block(x + t, y, z + side * w * .45, step - .022, dy - .018, w * .1, tint());
        block(x + side * w * .45, y, z + t * .8, w * .1, dy - .018, step * .8 - .018, tint());
      }
      block(x, y + dy * .43, z, w - .06, dy * .14, w - .06, stone);
    }
    const top = rows * dy + .02;
    block(x, top, z, .76, .14, .76, blue);
    s.cone(.54, .56, x, top + .35, z, gold, { ...trim, n: 4, r: [0, Math.PI / 4, 0] });
    block(x, .55, z + size / 2, 1.25, 1.1, .48, cream);
    block(x, .46, z + size / 2 + .25, .78, .92, .05, dark);
    block(x, 1.13, z + size / 2, 1.42, .14, .64, shade);
  }
  pyramid(23.3, -12.65, 9.3);
  pyramid(30.3, -9, 4.4);
  pyramid(-28.2, 10.8, 8.4);
  pyramid(-29, -12, 6.4);

  function column(x: number, z: number, h: number, broken = false) {
    block(x, .14, z, 1.14, .28, 1.14, stone);
    const ring = (y: number, height: number, r: number, col: number[], rt = 1) =>
      s.cyl(r, height, x, y, z, col, { ...trim, n: 12, rt });
    ring(.34, .16, .54, cream);
    const count = Math.ceil(h / .65), step = (h - .4) / count;
    for (let i = 0; i < count; i++) ring(.4 + step * (i + .5), step - .008, .395 - i * .009, mixC(stone, cream, rand(.2,.8)));
    ring(.52, .14, .411, blue);
    ring(.63, .063, .412, gold);
    if (broken) return;
    ring(h - .26, .19, .385, jade);
    ring(h - .12, .09, .398, gold);
    ring(h + .13, .35, .35, blue, 1.65);
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12, p = (t: number, r: number, y: number) => [x + r * Math.cos(t), h + y, z + r * Math.sin(t)];
      s.tri(p(a, .377, -.028), p(a - .24, .588, .29), p(a + .24, .588, .29), i % 2 ? jade : gold, L_STONE, .6, { dbl: true });
    }
    ring(h + .34, .1, .59, gold);
    block(x, h + .47, z, 1.14, .18, 1.14, cream);
  }

  // Temple facing the lawn. The winged sun and twin towers frame the entrance.
  block(-23.5, 1.48, 0, 4.6, 2.96, 15.6);
  block(-23.5, 3, 0, 4.95, .24, 16, cream);
  block(-21.12, 1.5, 0, .2, 3, 2.7, dark);
  for (let i = 0; i < 5; i++) block(-20.96 + i * .54, .066 * (5-i), 0, .55, .132 * (5-i), 2.94, cream);
  for (const side of [-1,1]) {
    const z = side * 3.23;
    for (let i = 0; i < 10; i++) {
      const depth = 3.48 - i * .055;
      for (let j = 0; j < 3; j++) block(-20, .25 + i * .46, z + (j-1)*depth/3, 2.36 - i*.064, .45, depth/3 - .012, mixC(stone, cream, rand(.12,.44)));
    }
    block(-20, 4.68, z, 2.06, .17, 3.25, blue);
    block(-20, 4.84, z, 2.23, .16, 3.42, gold);
    block(-20, 5, z, 2.43, .22, 3.61, cream);
    for (const offset of [-.85,.85]) {
      const u = z + offset;
      s.box(.09, 3.34, .47, -18.98, 2.44, u, blue, { ...trim, r: [0,0,.069] });
      for (let j = 0; j < 6; j++) {
        const y = 1.05 + j * .53, x = -18.76 - .069 * y;
        block(x, y, u, .05, .076, .33, gold);
        block(x, y + .14, u + (j%2 ? .09 : -.09), .05, .22, .065, j%2 ? jade : cream);
      }
    }
    for (const u of [5.86, 7.48]) column(-19.85, side*u, 2.9);
    block(-20.5, 3.62, side * 6.42, 2.72, .34, 3.72, cream);
    block(-19.11, 3.61, side * 6.42, .08, .17, 3.74, jade);
    for (let i = 0; i < 7; i++) {
      const dz = side * (.36 + i * .193);
      block(-19.017, 3.46 + i * .026, dz, .1, .34 - i*.031, .165, i%2 ? jade : gold);
    }
  }
  block(-20.13, 3.43, 0, 2.06, .67, 3.68, blue);
  block(-20.13, 3.84, 0, 2.24, .18, 3.84, cream);
  for (const [r,x,col] of [[.397,-19.02,gold],[.304,-18.95,red]] as const)
    s.cyl(r, .17, x, 3.47, 0, col, { ...trim, n: 16, r: [0,0,Math.PI/2] });

  // A ruined colonnade behind the board, with a gap in the skyline.
  for (const [x,h] of [[-14,3.3],[-11.5,3.3],[-9,3.3],[-6.5,1.4],[-4,.87],[5,1.78],[7.5,3],[10,3],[12.5,3]])
    column(x,-13.3,h,h<3);
  for (const [x,y] of [[-11.5,4.06],[10,3.76]]) {
    block(x,y,-13.3,6.45,.43,1.38,cream);
    block(x,y,-12.59,6.39,.22,.08,blue);
    block(x,y+.24,-13.3,6.62,.13,1.5,stone);
    for (let i=-8;i<=8;i++) block(x+i*.37,y,-12.53,.19,.17,.054,i%2 ? gold : jade);
  }
  for (const [x,z,h] of [[-18.96,-10.85,3.9],[-19.35,11.55,3.7],[17,-11.7,3.1],[20,12,2.85]]) {
    block(x,.21,z,1.21,.42,1.21,shade);
    block(x,.48,z,1,.16,1,cream);
    s.cyl(.57,h,x,.56+h/2,z,stone,{...rock,n:4,rt:.63,r:[0,Math.PI/4,0]});
    block(x,h+.56,z,.57,.13,.57,blue);
    s.cone(.411,.57,x,h+.91,z,gold,{...trim,n:4,r:[0,Math.PI/4,0]});
    for (let i=0;i<7;i++) {
      const t = .15+i*.11;
      block(x,.56+t*h,z+.407-.148*t,i%2 ? .09 : .26,i%2 ? .18 : .075,.032,blue);
    }
  }

  // Folded palm leaves with an arched spine and pointed tips.
  function palm(x: number,z: number,h: number) {
    const lean = rand(-.65,.65), stem = (t: number) => [x + lean*t*t, h*t, z + .32*t];
    for (let j=0;j<10;j++) s.seg(stem(j/10),stem((j+1)/10),.21-j*.009,.17-j*.009, j%2 ? shade : C(0x854825),{l:L_WOOD,n:7});
    for (let i=0;i<13;i++) {
      const a=i*2.4, dx=Math.cos(a), dz=Math.sin(a), len=rand(1.32,2.04), lift=i<8 ? -.53 : .5;
      const p=(t:number,w:number) => [x+lean+dx*len*t-dz*w,h+lift*t+2.9*t*(1-t)-Math.abs(w)*.56,z+.32+dz*len*t+dx*w];
      const color=mixC(leaf,lime,rand(.02,.58));
      for (const side of [-1,1]) for(let j=0;j<4;j++) {
        const t=j/4,u=t+.25,w=side*(j===0 ? .09 : .255);
        s.quad(p(t,0),p(t,w),p(u,j===3 ? .008 : w*1.13),p(u,0),mulC(color,side>0 ? 1 : .72),L_LEAF,.89,{dbl:true});
      }
    }
    for(let i=0;i<5;i++) s.ico(.155,x+lean+.19*Math.cos(i*1.26),h-.18,z+.32+.19*Math.sin(i*1.26),shade,{d:0,sc:[1,1.5,1]});
  }
  for(const [x,z,h] of [[-23,-11,4.6],[-16,-13.6,3.6],[-2,-13,3.25],[.35,-14.5,4.4],[14.8,-12.65,3.6],[-22,9.8,4.3],[-15.6,13.7,2.95],[15,14,3.2],[24,8.1,4.2],[27,-4.2,3.5],[29,3.5,4.5],[-28,-3,4.8]]) palm(x,z,h);

  // Low foreground pools. Concentric faceted water bands leave a pale shoreline.
  function oasis(x:number,z:number,w:number,d:number) {
    const shore=Array.from({length:32},(_,i)=>1+.08*Math.cos(i*TAU/8)+rand(-.06,.06));
    const point=(i:number,r:number,y:number)=>[x+Math.cos(i*TAU/32)*w*shore[i%32]*r,y,z+Math.sin(i*TAU/32)*d*shore[i%32]*r];
    const water=[C(0x126d81),C(0x168f97),C(0x36b8ad),C(0x8ad4bb),cream];
    for(let i=0;i<32;i++) {
      s.tri([x,.069,z],point(i+1,.52,.069),point(i,.52,.069),water[0],L_STONE,.25);
      for(const [j,a,b] of [[1,.52,.74],[2,.74,.89],[3,.89,1],[4,1,1.12]])
        s.quad(point(i,a,.069),point(i+1,a,.069),point(i+1,b,.069),point(i,b,.069),water[j],L_STONE,.3);
      if(i%3===0){
        const [px,,pz]=point(i,1.07,0);
        s.ico(rand(.2,.43),px,.087,pz,mixC(shade,cream,rng()),{d:0,sc:[1.4,.61,1],l:L_STONE});
        for(let j=0;j<8;j++) {
          const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a);
          s.tri([px-.1*dz,.04,pz+.1*dx],[px+.1*dz,.04,pz-.1*dx],[px+.36*dx,rand(.26,.86),pz+.36*dz],mixC(leaf,lime,rng()),L_LEAF,.9,{dbl:true});
        }
      }
      if(i%5===0){
        const [px,,pz]=point(i,.71,0);
        s.cyl(.26,.035,px,.099,pz,leaf,{n:8,l:L_LEAF});
        for(let k=0;k<7;k++) s.ico(.097,px+.114*Math.cos(k*.898),.178,pz+.114*Math.sin(k*.898),C(0xffb5bd),{d:0,sc:[1,1.45,1]});
        s.ico(.09,px,.239,pz,gold,{d:0});
      }
    }
    for(let j=0;j<18;j++) block(x+w*rand(-.55,.55),.081,z+d*rand(-.45,.45),rand(.14,.55),.012,.038,water[3]);
  }
  oasis(-7.65,14,5.95,2.46);
  oasis(27,1,3.16,4.63);

  for(const side of [-1,1]) for(let i=0;i<LAWN.cols;i++) {
    const x=cellX(i),z=side*(Z+.21);
    block(x,.13,z,LAWN.cell-.028,.19,.42,cream);
    block(x,.23,z,LAWN.cell-.048,.025,.18,blue);
    for(const t of [-.84,0,.84]) block(x+t,.25,z,.13,.03,.19,t ? gold : jade);
  }
  // Wind-blown ridges along the outer limits of the tray.
  for (const [x,z,w] of [[-20,-16,4],[-6,-16,5],[7,-16,6],[16,-16,2],[-29,4,3],[-20,16,4],[5,16,4],[17,16,5],[27,11,5],[29,15,4],[30,-15,3]]) {
    for (let i=0;i<3;i++) {
      const height = rand(.32,.92);
      s.ico(1,x+rand(-.5,.5),-.12,z+(i-1)*.67,mixC(stone,cream,rand(.47,.9)),
        {d:1,sc:[w*rand(.6,1),height,1.14],l:L_STONE,uvs:.25,jit:.025});
    }
  }
  // A shallow processional path and broken drums, low enough to see the front row.
  for(let i=0;i<16;i++) for(let j=0;j<2;j++) {
    const x=1+i*1.04+j*.45;
    s.box(.99,.086,.73,x,.066,12.22+j*.79,mixC(stone,cream,rng()),{...rock,r:[0,rand(-.043,.043),0]});
  }
  for(const [x,z] of [[1,14],[3,14],[9,14.5],[11,14.5],[-16,11.6]]) column(x,z,rand(.79,1.32),true);
  for(const [x,z] of [[-15,15],[3,15],[11,15],[17,13],[-5,-12],[5,-12],[X+6,6],[-22,-9],[-29,2],[29,11],[13,-16],[-12,-16]]) {
    for(let i=0;i<10;i++) s.ico(rand(.15,.65),x+rand(-1.65,1.65),.09,z+rand(-.91,.91),mixC(shade,cream,rng()),{d:0,l:L_STONE,sc:[1.42,.74,1]});
    for(let j=0;j<3;j++) {
      const px=x+j*.53,pz=z-.67+rand(-.18,.18),h=rand(.43,.83),c=j===1 ? jade : C(0xb8512a);
      s.cyl(.152,h*.61,px,h*.305,pz,c,{...rock,rt:1.62});
      s.cyl(.245,h*.29,px,h*.755,pz,c,{...rock,rt:.53});
      s.cyl(.16,h*.15,px,h*.975,pz,gold,trim);
      s.cyl(.107,.014,px,h*1.05+.005,pz,dark,trim);
    }
  }
}
