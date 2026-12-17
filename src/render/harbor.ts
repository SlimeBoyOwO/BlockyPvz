import * as THREE from 'three';
import { LAWN, cellX, cellZ } from '../core/config';
import { TAU } from '../core/math';
import { makeRng } from '../core/rng';
import { HARBOR } from '../content/levels/harbor';
import { Soup, L_WOOD, L_PLASTER, L_STONE, L_LEAF } from './gfx';
import { C, mulC } from './palette';
import { SH } from './state';

const X = LAWN.halfW, D = LAWN.halfD, cell = LAWN.cell;
const joint = cellX(HARBOR.homeCols) - cell/2;
const cedar = C(0x824129), teak = C(0xc08148), oak = C(0x502b26), tar = C(0x281b24);
const brass = C(0xf2ac3d), cord = C(0xd5a568), iron = C(0x353345), linen = C(0xffebc3);
const jade = C(0x12767b), blue = C(0x103759), red = C(0xb62e32), black = C(0x231f34);
const wood = {l:L_WOOD, jit:.028, uvs:.65}, paint = {l:L_PLASTER, jit:.018};
const silk = {dbl:true, sway:.55, jit:0};
type Point = number[];

// Transverse hull stations: z, port and starboard. The bows narrow past the last cell.
const home = [[-17,-13,-9],[-15,-20,-3],[-D-.3,-24,joint],[D+.3,-24,joint],[13,-21,-1],[15,-17,-5],[16.6,-11.5,-10.5]];
const enemy = [[-15,22,24],[-12,19.4,26.6],[-9,X,28],[10,X,28],[13,19.7,26.3],[16.2,22.7,23.3]];
const seaLevel = -4.35;
const islands = [[3,-18,3.9],[16,-22,5.3],[-27,14.7,3.7],[32,-12,3.1],[8,19,2.35]];

export function addHarbor(s: Soup) {
  const rng = makeRng(0xb04d), rand = rng.range;
  function line(a: Point, b: Point, r: number, color = cord) {
    s.seg(a,b,r,r,color,{...wood,n:6});
  }
  function rope(a: Point, b: Point, sag: number, flags = false) {
    const at = (t:number) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t];
    for(let i=0;i<12;i++) {
      const u=at(i/12), v=at((i+1)/12), p=at((i+.5)/12);
      line(u,v,.032);
      if(flags) s.tri(u,v,[p[0]+.17,p[1]-.53,p[2]+.09],[linen,jade,red,brass][i%4],L_PLASTER,.8,silk);
    }
  }
  function lamp(x:number,y:number,z:number) {
    s.cyl(.19,.42,x,y,z,C(0xffb733),{n:6,emis:1.5});
    for(const d of [-1,1]) s.cyl(.24,.08,x,y+d*.21,z,iron,{n:6});
    s.cone(.26,.19,x,y+.34,z,brass,{n:6});
  }
  function hull(stations:number[][], pirate:boolean) {
    const stripe=pirate?red:jade, base=pirate?black:blue;
    const center=pirate?23:-11;
    // Layered clinker planking, a painted sheer stripe and a brass waterline.
    for(let k=1;k<stations.length;k++) {
      const [z0,l0,r0]=stations[k-1], [z1,l1,r1]=stations[k];
      s.quad([l0,-.09,z0],[l1,-.09,z1],[r1,-.09,z1],[r0,-.09,z0],k===2&&!pirate?oak:cedar,L_WOOD,.83);
      for(const [a,b] of [[l0,l1],[r0,r1]]) {
        const pt=(x:number,y:number,z:number)=>[x+(center-x)*Math.max(0,-y-2.8)*.105,y,z];
        let top=-.085;
        for(const [bottom,color] of [[-.22,brass],[-.5,stripe],[-.6,teak],[-1.36,base],[-1.5,brass],[-1.77,oak],[-2.72,stripe],[-2.88,teak],[-3.22,oak],[-3.65,cedar],[-3.78,brass],[-4.1,oak],[-5.4,tar]] as const) {
          s.quad(pt(a,top,z0),pt(b,top,z1),pt(b,bottom,z1),pt(a,bottom,z0),color,L_WOOD,.68,{dbl:true});
          if(bottom===-1.5 || bottom===-2.88 || bottom===-3.78)
            line(pt(a,bottom,z0),pt(b,bottom,z1),.095,color);
          top=bottom;
        }
        const steps=Math.ceil(Math.hypot(b-a,z1-z0)/1.5);
        const rail=(t:number,h:number)=>[a+(b-a)*t,h,z0+(z1-z0)*t];
        // Leave the boarding faces clear, including the enemy spawn corridor.
        const inner=pirate?a===X&&b===X:a===joint&&b===joint;
        for(let i=0;i<steps;i++) {
          const t=(i+.5)/steps, x=a+(b-a)*t, z=z0+(z1-z0)*t;
          line(pt(x,-.14,z),pt(x,-2.93,z),.095,oak);
          line(pt(x,-2.93,z),pt(x,-4.48,z),.1,cedar);
          if(i===0) continue;
          const [px,,pz]=rail(i/steps,0), len=Math.hypot(b-a,z1-z0);
          const dx=(a<center?-1:1)*(z1-z0)/len, dz=-(a<center?-1:1)*(b-a)/len;
          for(const y of [-.96,-2.23]) {
            const at=(d:number)=>[px+dx*d,y,pz+dz*d];
            line(at(-.06),at(.12),.286,brass);
            line(at(.12),at(.14),.211,tar);
            line(at(.14),at(.15),.156,i%3===0?C(0xffb74b):C(0x235169));
          }
        }
        if(!inner) {
          for(const h of [.02,.66]) line(rail(0,h),rail(1,h),.106,h?teak:base);
          for(let i=0;i<steps;i++) {
            const [x,,z]=rail(i/steps,0);
            s.box(.21,.87,.21,x,.32,z,base,wood);
            s.box(.25,.1,.25,x,.74,z,brass,paint);
            if(i%5===0) lamp(x,1,z);

          }
        }
      }
      if(z1-z0<10 || pirate) {
        for(let z=z0+.2;z<z1;z+=.4) {
          const t=(z-z0)/(z1-z0), a=l0+(l1-l0)*t, b=r0+(r1-r0)*t;
          s.box(b-a,.08,.38,(a+b)/2,-.044,z,mulC(pirate?cedar:teak,rand(.8,1.08)),wood);
        }
      }
    }
    for(const [z,a,b] of [stations[0],stations[stations.length-1]]) s.box(b-a,5,.15,(a+b)/2,-2.49,z,oak,wood);
  }
  hull(home,false); hull(enemy,true);
  for(let i=0;i<50;i++) s.box(6,.08,.38,-21,-.046,(i-24.5)*.4,mulC(teak,rand(.7,.95)),wood);

  // Each playable tile is four planks. Cut-outs between the six flying bridges go to sea level.
  for(let r=0;r<LAWN.rows;r++) {
    const z=cellZ(r), open=HARBOR.rows.includes(r);
    for(let c=0;c<(open?LAWN.cols:HARBOR.homeCols);c++) {
      const x=cellX(c), bridge=c>=HARBOR.homeCols;
      const color=bridge?C(0xb3653f):C(0xd39957);
      const tone=(r+c)%2?.79:1.04;
      s.box(cell-.014,.13,bridge?1.78:cell,x,-.156,z,oak,wood);
      for(let j=0;j<4;j++) {
        const p=(j-1.5)*.49, tint=mulC(color,tone*rand(.91,1.06));
        s.box(bridge?.47:1.96,.105,bridge?1.75:.475,x+(bridge?p:0),-.05,z+(bridge?0:p),tint,wood);
      }
      for(const sign of [-1,1]) {
        s.cyl(.045,.017,x+sign*.81,.009,z+(bridge?.66:.73),bridge?brass:oak,{n:6});
        if(bridge) s.cyl(.045,.017,x+sign*.81,.009,z-.66,brass,{n:6});
      }
    }
    if(open) {
      for(const sign of [-1,1]) {
        s.box(X-joint,.26,.18,(X+joint)/2,-.29,z+sign*.66,oak,wood);
        line([joint,-.054,z+sign*.87],[X,-.054,z+sign*.87],.054,cord);
      }
    } else {
      for(const [x,color] of [[joint,jade],[X,red]] as const) {
        s.box(.16,.19,cell,x,.05,z,color,paint);
        line([x,.43,z-1],[x,.43,z+1],.055,cord);
        for(const d of [-.92,.92]) {
          s.cyl(.11,.68,x,.25,z+d,oak,wood);
          s.cyl(.128,.1,x,.56,z+d,brass,paint);
        }
      }
    }
  }
  for(const x of [-X,joint,X]) s.box(.095,.035,2*D,x,.018,0,x===X?red:jade,paint);
  for(const z of [-D,D]) s.box(X+joint,.09,.16,(joint-X)/2,.035,z,brass,wood);

  function barrel(x:number,z:number,y=0) {
    s.cyl(.45,.59,x,y+.295,z,teak,{...wood,n:12,rt:1.16});
    s.cyl(.52,.59,x,y+.885,z,cedar,{...wood,n:12,rt:.87});
    for(const h of [.16,.6,1.01]) s.cyl(h===.6?.544:.5,.082,x,y+h,z,iron,{n:12});
    s.cyl(.42,.035,x,y+1.19,z,teak,wood);
    s.cyl(.075,.045,x+.18,y+1.22,z,oak,wood);
  }
  function crate(x:number,z:number,y=0) {
    s.box(1.16,1.1,1.16,x,y+.55,z,cedar,wood);
    for(const d of [-.51,.51]) {
      s.box(1.24,.12,1.24,x,y+.56+d,z,teak,wood);
      for(const a of [-.52,.52]) s.box(.16,1.1,.16,x+d,y+.55,z+a,teak,wood);
      s.box(1.31,.13,.07,x,y+.55,z+d*1.18,cord,{...wood,r:[0,0,.73]});
    }
    s.box(1.35,.06,.14,x,y+1.16,z,cord,{...wood,r:[0,.73,0]});
  }
  for(const [x,z] of [[-20,-8],[-22,7],[-10,-12],[24,6],[23,-8.46],[25,9]]) {
    crate(x,z); crate(x+1.32,z); barrel(x+.3,z+1.2); barrel(x+1.56,z+1.16);
    if(z<0) crate(x+.38,z,1.19);
  }
  // Raised quarterdecks with glazed windows, a short stair and a spoked wheel.
  function helm(x:number,z:number,pirate:boolean) {
    const stripe=pirate?red:jade;
    s.box(4.9,1.52,3.25,x,.69,z,pirate?black:blue,wood);
    for(const y of [.1,1.4]) s.box(5.12,.14,3.44,x,y,z,brass,paint);
    for(let i=-2;i<=2;i++) {
      s.box(.77,.84,.12,x+i*.91,.74,z+1.64,teak,wood);
      for(const d of [-.15,.15]) s.box(.245,.61,.1,x+i*.91+d,.74,z+1.72,C(0xffb748),{...paint,emis:.6});
    }
    for(let i=-4;i<=4;i++) s.box(5.26,.15,.39,x,1.55,z+i*.41,mulC(teak,rand(.8,1.1)),wood);
    for(let i=0;i<6;i++) {
      const h=1.62-i*.26;
      s.box(.32,h,1.32,x+2.63+i*.29,h/2,z-1.38,teak,wood);
    }
    for(const d of [-2.39,2.39]) {
      s.box(.21,1.06,.21,x+d,2,z+1.5,stripe,wood); lamp(x+d,2.75,z+1.5);
    }
    s.box(.28,1.37,.35,x,2.22,z,oak,wood);
    const rim=(t:number,r:number)=>[x+r*Math.cos(t),2.88+r*Math.sin(t),z+.22];
    for(let i=0;i<16;i++) {
      line(rim(i*TAU/16,.74),rim((i+1)*TAU/16,.74),.092,cedar);
      if(i%2===0) line(rim(0,0),rim(i*TAU/16,1.03),.06,teak);
    }
    s.cyl(.18,.33,x,2.88,z+.25,brass,{r:[Math.PI/2,0,0]});
  }
  helm(-11,12.42,false); helm(23,12,true);

  function mast(x:number,z:number,pirate:boolean) {
    const stripe=pirate?red:jade, side=pirate?1:-1;
    s.cyl(.32,11.8,x,5.86,z,cedar,{...wood,rt:.54,n:10});
    for(const h of [.3,.65,2,8.9,9.45,11.66]) s.cyl(h<1?.47:.32,.175,x,h,z,brass,paint);
    for(const d of [-1,1]) {
      rope([x,9.1,z],[x+d*(pirate?3.15:1.72),.02,z-4],.48);
      const anchor = d===1 ? [x+side*1.6,.02,z+10] : pirate ? [23,.02,-14] : [-20,.02,-13];
      rope([x,9.3,z],anchor,.93,d===1);
    }
    // Rope ladder on the outer shroud.
    const rung=(d:number,t:number)=>[x+side*(2.9-2.64*t),.38+t*8.8,z+d*(.94-.68*t)];
    for(const d of [-1,1]) line(rung(d,0),rung(d,1),.044,oak);
    for(let i=1;i<17;i++) line(rung(-1,i/17),rung(1,i/17),.035,cord);
    for(const [y,w] of [[9,5.12],[2.63,4.46]]) line([x-w,y,z+.24],[x+w,y,z+.24],.123,teak);
    // Billowed canvas. The emblem follows the same curved surface as the stitched panels.
    function cloth(u:number,v:number,offset=0) {
      const belly=Math.sin(v*Math.PI)*(1-.37*u*u);
      return [x+u*(4.82-.67*v),8.92-v*6.17-.38*(1-u*u),z+.28+1.24*belly+.12*Math.cos(u*9)*belly+offset];
    }
    for(let i=0;i<24;i++) for(let j=0;j<12;j++) {
      const a=i/12-1,b=(i+1)/12-1,c=j/12,d=(j+1)/12;
      if(pirate && j===11 && [1,3,4,17,21].includes(i)) continue;
      const trim=i<2||i>=22||j===0||j===11;
      const hue=trim?stripe:pirate?black:(i<5||i>=19)?C(0x4eb3a4):linen;
      s.quad(cloth(a,c),cloth(a,d),cloth(b,d),cloth(b,c),mulC(hue,i%3===0?.88:1),L_PLASTER,.85,silk);
    }
    const emblem=pirate?[
      '   ######   ','  ########  ',' ########## ',' ##  ##  ## ',' ##  ##  ## ','  ###  ###  ','   # ## #   ','##        ##','  ###  ###  ','     ##     ','  ###  ###  ','##        ##',
    ]:[
      '     ##     ','     ##     ','    #  #    ','   ##  ##   ','###  ##  ###','  # #  # #  ','  # #  # #  ','###  ##  ###','   ##  ##   ','    #  #    ','     ##     ','     ##     ',
    ];
    emblem.forEach((row,j)=>[...row].forEach((pixel,i)=>{
      if(pixel===' ') return;
      const mark=(a:number,b:number)=>cloth((a-6)*.074,.48+(b-6)*.053,.065);
      s.quad(mark(i,j),mark(i,j+1),mark(i+1,j+1),mark(i+1,j),pirate?linen:blue,L_PLASTER,.88,silk);
    }));
    s.cyl(.65,.63,x,9.65,z,oak,{...wood,rt:1.35,n:12});
    s.cyl(.94,.11,x,9.99,z,brass,paint);
    for(let i=0;i<8;i++) {
      const end=(q:number,h:number)=>[x+q*.41,11.53-h*1.15+.22*Math.sin(q*.95),z+.27*Math.sin(q*1.4)];
      s.quad(end(i,0),end(i,1),end(i+1,1),end(i+1,0),i===1?brass:stripe,L_PLASTER,.77,{dbl:true,sway:2});
    }
  }
  mast(-22.2,-2.55,false); mast(24.4,-4.6,true);

  // Raised deckhouses. Keep the center of the playable deck clear for planting.
  function cabin(x:number,z:number,pirate:boolean) {
    const body=pirate?black:blue, trim=pirate?red:jade;
    s.box(5.8,2.36,3.18,x,1.16,z,body,wood);
    for(const h of [.18,2.26]) s.box(6.08,.18,3.46,x,h,z,teak,wood);
    for(const d of [-1,1]) {
      for(let i=-2;i<=2;i++) {
        const px=x+i*1.1;
        s.box(.98,1.55,.16,px,1.23,z+d*1.61,brass,wood);
        for(const b of [-1,1]) for(const a of [-1,1])
          s.box(.36,.56,.12,px+b*.214,1.23+a*.338,z+d*1.67,C(0xffad42),{...paint,emis:.57});
      }
      for(let i=-1;i<=1;i++) {
        s.box(.14,2,.82,x+d*2.94,1.21,z+i*.97,cedar,wood);
        s.cyl(.35,.17,x+d*3.04,1.42,z+i*.97,brass,{n:10,r:[0,0,Math.PI/2]});
        s.cyl(.26,.18,x+d*3.08,1.42,z+i*.97,blue,{n:10,r:[0,0,Math.PI/2]});
      }
      for(let j=0;j<6;j++) {
        const y=3.36-j*.178, pz=z+d*(.18+j*.33);
        s.box(6.54,.19,.46,x,y,pz,mulC(trim,1.24-.07*j),{...wood,r:[d*.495,0,0]});
        for(const e of [-1,1]) s.box(.14,.23,.46,x+e*3.21,y+.04,pz,brass,{...paint,r:[d*.495,0,0]});
      }
      s.tri([x+d*2.9,2.34,z-1.63],[x+d*2.9,2.34,z+1.63],[x+d*2.9,3.35,z],teak,L_WOOD,.8,{dbl:true});
      lamp(x+d*2.75,2.79,z+1.93);
    }
    line([x-3.32,3.47,z],[x+3.32,3.47,z],.12,brass);
    s.cyl(.31,1.55,x-1.67,3.52,z-.47,iron,{n:10});
    s.cyl(.43,.17,x-1.67,4.34,z-.47,brass,{n:10});
    s.cone(.48,.36,x-1.67,4.58,z-.47,body);
  }
  cabin(-14.55,-12.32,false);
  cabin(23.1,-10.99,true);

  // A canvas-covered nursery and a cargo winch along the home ship's outer passage.
  for(const dx of [-1,1]) for(const dz of [-1,1]) {
    s.cyl(.073,2.45,-21+dx*2.05,1.22,3.25+dz*1.34,teak,wood);
    s.ico(.14,-21+dx*2.05,2.5,3.25+dz*1.34,brass,{d:0});
  }
  for(let i=0;i<10;i++) {
    const x=-23.03+i*.45, col=i%2?linen:jade;
    for(const d of [-1,1]) {
      s.box(.453,.09,1.71,x,2.69,3.25+d*.8,col,{...paint,r:[d*.34,0,0]});
      s.box(.454,.31,.075,x,2.26,3.25+d*1.6,col,paint);
    }
  }
  for(const z of [2.45,4.04]) {
    s.box(4,.67,1.06,-21,.34,z,cedar,wood);
    s.box(4.13,.13,1.14,-21,.71,z,teak,wood);
    s.box(3.87,.07,.91,-21,.78,z,tar,wood);
    for(let i=0;i<5;i++) {
      const x=-22.48+i*.74;
      for(const d of [-1,1]) s.ico(.31,x+d*.19,1,z,C(0x67ac42),{d:0,sc:[1,.5,.66],r:[0,0,d*.55]});
      line([x,.8,z],[x,1.44,z],.045,C(0x457838));
      for(let k=0;k<7;k++) s.ico(.128,x+.22*Math.sin(k*TAU/7),1.43+.22*Math.cos(k*TAU/7),z,i%2?brass:C(0xff7948),{d:0});
      s.ico(.184,x,1.43,z+.06,oak,{d:1});
    }
  }
  function coil(x:number,z:number,r:number,y:number) {
    const at=(i:number)=>[x+r*Math.cos(i*TAU/16),y,z+r*Math.sin(i*TAU/16)];
    for(let i=0;i<16;i++) line(at(i),at(i+1),.052,cord);
  }
  s.cyl(.58,1.32,-5, .66,-11.9,cedar,wood);
  for(const h of [.15,1.23]) s.cyl(.83,.19,-5,h,-11.9,blue,paint);
  for(let i=0;i<6;i++) coil(-5,-11.9,.61,.33+i*.115);
  for(let i=0;i<4;i++) {
    const a=i*TAU/4;
    line([-5,1.12,-11.9],[-5+1.53*Math.cos(a),1.12,-11.9+1.53*Math.sin(a)],.085,teak);
    coil(-19.42,-.55,.27+i*.117,.08);
  }
  // Flush compass rose in the oak planks, below the hover highlight.
  const rose=(t:number,r:number)=>[-8+r*Math.sin(t),.013,r*Math.cos(t)];
  for(let i=0;i<32;i++) {
    const a=i*TAU/32,b=(i+1)*TAU/32;
    s.quad(rose(a,2.93),rose(a,3.03),rose(b,3.03),rose(b,2.93),teak,L_WOOD,.8,{dbl:true});
    if(i%4) continue;
    for(const d of [-1,1]) s.tri(rose(a,0),rose(a+d*.39,.91),rose(a,i%8?1.95:2.82),d<0?C(0x9d653e):C(0xe3b370),L_WOOD,.86,{dbl:true});
  }

  // Lighthouse, reef outcrops and little palm cays frame the navigable channel.
  const islandStart=s.P.length;
  for(const [x,z,r] of islands) {
    s.ico(r,x,-2.43,z,cord,{l:L_STONE,sc:[1.18,.48,.89]});
    for(let i=0;i<10;i++) {
      const a=i*TAU/10;
      s.ico(rand(.46,1.13),x+r*Math.cos(a),-1.87,z+r*.72*Math.sin(a),C(0x565065),{d:0,l:L_STONE});
    }
    if(x===3) {
      for(let i=0;i<5;i++) s.cyl(1.38-i*.11,1.26,x,-.28+i*1.26,z,i%2?red:linen,{...paint,n:12,rt:.925});
      for(const y of [5.52,6.96]) s.cyl(1.32,.2,x,y,z,blue,{n:12});
      s.cyl(.82,1.3,x,6.22,z,C(0xffb349),{emis:2,n:10});
      for(let i=0;i<8;i++) s.cyl(.062,1.46,x+.86*Math.cos(i*TAU/8),6.23,z+.86*Math.sin(i*TAU/8),iron);
      s.cone(1.28,1,x,7.52,z,red); s.ico(.19,x,8.08,z,brass);
    } else for(let i=0;i<(r>3?2:1);i++) {
      const px=x+(i-.5)*r*.69,h=rand(2.1,4.3),pz=z+rand(-.8,.8);
      line([px-.9,-1.8,pz],[px,h,pz],.18,cedar);
      for(let k=0;k<10;k++) {
        const a=k*TAU/10,len=rand(1.7,2.87), col=k%2?C(0x168269):C(0x74b840);
        const leaf=(t:number,b:number)=>[px+len*t*Math.cos(a)-b*Math.sin(a),h+Math.sin(t*Math.PI)*.72-t*t*.81-Math.abs(b)*.55,pz+len*t*Math.sin(a)+b*Math.cos(a)];
        for(const d of [-.44,.44]) s.quad(leaf(0,0),leaf(.52,d),leaf(1,0),leaf(.5,0),col,L_LEAF,.85,silk);
      }
    }
  }
  // Keep all island props at the same height above the new waterline.
  for(let i=islandStart+1;i<s.P.length;i+=3) s.P[i]+=seaLevel+1.83;
  for(const [x,z] of [[-6,-16],[9,-12],[12,14],[-28,4],[29,-5]]) {
    const y=rand(1.8,4.6);
    for(const d of [-1,1]) s.quad([x,y,z],[x+d*.46,y+.32,z-.08],[x+d*1.05,y+.16,z],[x+d*.35,y+.17,z+.3],linen,L_PLASTER,.8,silk);
  }
}

// Distance to the nearest hull or reef, baked once into the wave grid.
function shore(x:number,z:number) {
  let dist=100;
  for(const stations of [home,enemy]) {
    for(let i=1;i<stations.length;i++) {
      const [z0,a,b]=stations[i-1], [z1,c,d]=stations[i];
      const t=Math.max(0,Math.min(1,(z-z0)/(z1-z0)));
      dist=Math.min(dist,Math.hypot(Math.max(a+(c-a)*t-x,x-b-(d-b)*t,0),z-z0-t*(z1-z0)));
    }
  }
  for(const [ix,iz,r] of islands) dist=Math.min(dist,Math.hypot(x-ix,(z-iz)*1.28)-r);
  return dist;
}

export function makeSea() {
  const geo=new THREE.PlaneGeometry(122,92,244,184).rotateX(-Math.PI/2);
  const pos=geo.attributes.position, distances=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++) distances[i]=shore(pos.getX(i),pos.getZ(i));
  geo.setAttribute('coast',new THREE.BufferAttribute(distances,1));
  const sea=new THREE.Mesh(geo,new THREE.ShaderMaterial({
    uniforms:{time:SH.uTime},
    vertexShader:`
      uniform float time;
      attribute float coast;
      varying float bank;
      varying vec3 point;
      void main(){
        vec2 p=position.xz;
        float y=.105*sin(dot(p,vec2(.36,.64))-time*.86)
               +.055*sin(dot(p,vec2(-.78,.41))+time*1.04);
        point=vec3(p.x,y+(${seaLevel}),p.y); bank=coast;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying float bank;
      varying vec3 point;
      void main(){
        vec2 p=point.xz;
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        vec3 v=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
        float w=sin(p.y*1.43+time*.72+sin(p.x*.81))+sin(p.x*1.2+p.y*.7-time*.81);
        float shallow=1.-smoothstep(.2,5.8,bank+.18*w);
        vec3 sea=mix(vec3(.003,.035,.108),vec3(.004,.168,.224),shallow);
        sea*=.92+.105*sin(p.x*.24+p.y*.17)+n.z*.58+.035*w;
        sea+=vec3(.01,.038,.064)*pow(1.-max(0.,dot(v,n)),2.);
        float foam=1.-smoothstep(.025,.36,abs(bank-.33-.14*w));
        float glint=smoothstep(1.72,2.,w)*smoothstep(.024,.086,n.z);
        sea+=vec3(.18,.45,.46)*foam*(.38+.16*w)+vec3(.18,.29,.31)*glint;
        gl_FragColor=vec4(sea,1.);
      }`,
  }));
  sea.name='Harbor swells'; sea.userData.noSplit=true;
  return sea;
}
