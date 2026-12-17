import { LAWN, cellX, cellZ } from '../core/config';
import { TAU } from '../core/math';
import { makeRng } from '../core/rng';
import { Soup, L_EARTH, L_LEAF, L_STONE, L_WOOD } from './gfx';
import { C, mulC } from './palette';

const pine = C(0xc47b42), dark = C(0x572c2b), cream = C(0xffdf9c), teal = C(0x207f82);
const iron = C(0x403445), red = C(0xbf4731), straw = C(0xedac38);
const wood = { l:L_WOOD, jit:.025 }, stone = { l:L_STONE, jit:.05, n:8 };

export function addWest(s: Soup) {
  const { halfW:X, halfD:D, cell } = LAWN;
  const rand = makeRng(0x5a6e).range;
  // Cut the sandstone shelf into blocks so it comes apart with the town.
  for (let i=-4; i<4; i++) for (let j=-3; j<3; j++) {
    const x = 7*i+3.5, z = 7*j+3.5;
    s.box(7, 2, 7, x, -2.3, z, C(0x893e45), stone);
    s.box(7, 1.2, 7, x, -.7, z, C(0xd8894c), {l:L_EARTH});
  }
  const soil = [C(0xc18a59), C(0xe1af72)];
  for (let r=0; r<LAWN.rows; r++) for (let c=0; c<LAWN.cols; c++) {
    const x = cellX(c), z = cellZ(r), tint = soil[(r+c)%2];
    s.box(cell-.045,.14,cell-.045,x,-.07,z,mulC(tint,rand(.97,1.03)),{l:L_EARTH,jit:.012});
    for (const side of [-1,1]) {
      s.box(rand(.12,.34),.012,.055,x+rand(-.65,.65),.002,z+side*.75,mulC(tint,.78),{jit:0});
    }
  }
  for (const side of [-1,1]) {
    for (let x=-X+2; x<X; x+=4) s.box(3.97,.2,.24,x,-.025,side*(D+.14),dark,wood);
    for (let r=0; r<LAWN.rows; r++) {
      s.box(.28,.16,cell-.04,side*(X+.15),-.02,cellZ(r),pine,wood);
      s.cyl(.06,.035,side*(X+.15),.068,cellZ(r),iron,{n:5});
    }
  }

  // Broad talus, narrow spires and a projecting pale cap on each butte.
  const bands = [0x9b414d,0xd95636,0xff9947,0xbd4035,0xe86c39,0xffb75d].map(hex=>C(hex));
  function butte(x:number,z:number,r:number,h:number) {
    const heights = [0,.22,.34,.4,.72,.91,1], widths = [1,.74,.62,.58,.52,.47,.55];
    bands.forEach((color,i)=>{
      const low = heights[i], high = heights[i+1];
      s.cyl(r*widths[i],h*(high-low)+.02,x,h*(low+high)/2-.1,z,color,
        {...stone,rt:widths[i+1]/widths[i]});
    });
  }
  for (const [x,z,r,h] of [[-23,-16,5,8],[-18,-18,3,10],[4,-17,4,5],[9,-16,3,8],
    [13,-16,4,5],[20,-16,5,10],[24,-11,3,6],[25,-5,2.8,4],[25,9,3,3],[-25,9,3,4]]) {
    butte(x,z,r,h);
    butte(x-r*.58,z+r*.44,r*.44,h*.61);
  }

  function cactus(x:number,z:number,h:number) {
    const green = C(0x319266), leaf = {l:L_LEAF,n:7};
    const top = (u:number,y:number,r:number) => {
      s.ico(r,u,y,z,green,{d:0});
      s.ico(r*.54,u,y+r,z,C(0xf34062),{d:0});
    };
    s.cyl(.105*h,h+.1,x,h/2-.05,z,green,leaf);
    top(x,h,.108*h);
    for (const d of [-1,1]) {
      const u=x+d*h*.26, y=h*(.42+d*.09), radius=.074*h;
      s.seg([x,y,z],[u,y+.12*h,z],radius,radius,green,leaf);
      s.cyl(radius,.31*h,u,y+.24*h,z,green,leaf);
      top(u,y+.395*h,radius);
    }
  }
  for (const [x,z,h] of [[-20,-10,3],[-21,-8,1.7],[-21,3,3.5],[-19.7,4,1.5],[-18,13,2],
    [1,-12,2],[6,-11.6,2.8],[15,-12,3.6],[17,-12,1.6],[22,-7,3],[22,2,4],[21,4,1.6],[19,12,2.3],[10,13,1.8]]) cactus(x,z,h);

  // False fronts, striped verandas and a sunburst above the swinging doors.
  function store(x:number,z:number,h:number,paint:number[]) {
    s.box(5,h,4,x,h/2-.1,z-2,pine,wood);
    s.box(5.3,.2,4.3,x,h,z-2,dark,wood);
    for (let i=-5;i<=5;i++) s.box(.45,h+1,.2,x+i*.46,(h+1)/2-.1,z,paint,wood);
    s.box(5.35,.19,.42,x,h+.92,z,cream,wood);
    s.box(3,.46,.26,x,h+1.18,z,paint,wood);
    s.box(3.2,.14,.36,x,h+1.46,z,pine,wood);
    s.box(5.4,.34,1.86,x,.06,z+.84,pine,wood);
    s.box(1.32,2.14,.18,x,1.29,z+.14,dark,wood);
    for (const d of [-1,1]) {
      s.box(.59,1.16,.16,x+d*.33,1.32,z+.28,pine,wood);
      const u=x+d*1.63;
      s.box(1.22,1.48,.18,u,1.53,z+.15,cream,wood);
      s.box(1,1.25,.14,u,1.53,z+.26,iron);
      s.box(.08,1.3,.12,u,1.53,z+.35,pine,wood);
      s.box(1,.08,.12,u,1.53,z+.35,pine,wood);
      s.box(.17,2.47,.17,x+d*2.3,1.42,z+1.5,dark,wood);
    }
    for (let i=-5;i<=5;i++) s.box(.5,.18,1.94,x+i*.5,2.72,z+.85,i%2?cream:paint,wood);
    s.box(5.5,.19,.18,x,2.56,z+1.75,dark,wood);
    for (let i=0;i<8;i++) {
      const a=i*TAU/8;
      s.seg([x,h,z+.18],[x+.78*Math.cos(a),h+.78*Math.sin(a),z+.18],.17,.035,cream,{n:4});
    }
    s.ico(.36,x,h,z+.26,straw,{sc:[1,1,.4]});
  }
  store(-14,-13.4,3.8,red);
  store(-8.3,-13,4.75,teal);
  store(-2.6,-13.6,3.65,dark);

  function fence(x:number,z:number,count:number) {
    for (let i=0;i<=count;i++) {
      const u=x+i*2.5;
      s.box(.23,1.26,.24,u,.51,z,dark,wood);
      s.box(.25,.1,.26,u,1.15,z,cream,wood);
      if (i) for (const y of [.34,.87]) s.box(2.5,.17,.12,u-1.25,y,z+.14,pine,wood);
    }
  }
  fence(-16,12,5); fence(3,12,5); fence(8,-11.5,2);
  function bale(x:number,z:number,y:number) {
    s.box(1.7,.8,1.1,x,y,z,straw,{l:L_LEAF});
    for (const d of [-1,1]) s.box(.075,.84,1.14,x+d*.48,y,z,dark,wood);
  }
  for (const [x,z] of [[-20,-3],[-12,13.2],[12,-12.5],[5,13.3]]) {
    bale(x-.88,z,.31); bale(x+.88,z,.31); bale(x,z,1.13);
  }
  // Elevated water tank with crossed braces, iron hoops and a copper roof.
  const tx=-22, tz=-5.5;
  for (const d of [-1,1]) for (const e of [-1,1]) {
    const x=tx+d, z=tz+e;
    s.box(.24,3.6,.24,x,1.68,z,dark,wood);
    s.seg([x,.18,z],[tx-d,3.18,z],.09,.09,pine,wood);
  }
  s.box(3.4,.24,3.4,tx,3.5,tz,dark,wood);
  s.cyl(1.5,2.55,tx,4.87,tz,pine,{...wood,n:12});
  for (const y of [3.8,4.9,5.9]) s.cyl(1.54,.14,tx,y,tz,iron,{n:12});
  s.cone(1.78,1,tx,6.64,tz,teal,{n:12});
  for (let i=0;i<240;i++) {
    const x=rand(-26,26), z=rand(-16,16);
    if (Math.abs(z)<D+.8 && x>-X-1.3 && x<X+3) continue;
    const radius=rand(.09,.42);
    s.ico(radius,x,-.05,z,i%3?bands[1]:bands[5],{d:0,sc:[1.3,.65,1]});
    if (i%4===0) for (const d of [-1,0,1]) {
      s.seg([x+.3,-.1,z],[x+.3+d*.28,rand(.26,.57),z+.12],.09,.005,straw,{n:4});
    }
  }
}
