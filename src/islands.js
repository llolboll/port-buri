import * as T from 'three';
import {PI,TAU,S,C,clamp,Kit,tree,ship,house,flag,tower,lit,dark,brass,edge,sail,timber,wood,plank,paint,randgen} from './art.js';
import {paintShips,shadow,haze} from './world.js';
import {landmark} from './landmarks.js';
import {BOARD,GUILDS} from './data.js';

// Each district has a different shoreline, flora and building materials.
const reefs=[
 [0x9ac857,0x568b51,0x786052,0xf2bc73],
 [0xe7a64e,0xb85f35,0x975139,0xffcb70],
 [0xb69ac8,0x665994,0x735579,0xffdaa6],
 [0x93d558,0x329d7f,0xb46a5f,0xffde9c],
 [0xb3dfe4,0x6593a4,0x5e7189,0xc0e7f7],
 [0xd4c15c,0x909840,0xb3754c,0xffda8b],
 [0xf2feff,0xa7cef1,0x4478a0,0x8cdfeb],
 [0xa6c85f,0x699752,0x926576,0xffcf9b],
 [0x89656b,0x564653,0x453544,0xff9560],
 [0xb2d458,0x6da241,0x875855,0xf6db86],
 [0xf8cc74,0xcf8448,0xae5d37,0xffdfa1],
 [0x8c88cc,0x4c5292,0x535388,0x98e7ec]
];
// Only chart coordinates scale. Land, wharves and ships keep their physical size.
export const islandSpacing=2;
// The same logical ports have compatible positions on the short and long charts.
// Routes connect the mouths of harbours, with waypoints outside the shallow coasts.
const grandItinerary=[
 [-19,38],[-18.6,26],[-28.1,21.1],[-20.5,12.3],[-2.7,21.1],[4.9,10.6],
 [16.3,9.6],[10.5,-2.5],[6.3,-12.9],[2.9,-24],[-7.9,-20.2],[-13.2,-5],
 [-23.2,-14.6],[-33.2,-8.6],[-31.7,4.2],[-40.1,10.6],[-41,21.3],[-51.7,28.2],
 [-32.3,34.4],[-45.2,39.4],[-64.4,35.6],[-66.1,16.7],[-52.2,6.4],[-43.2,-3.4],
 [-36.6,-21.8],[-51,-28.3],[-50.4,-17.2],[-63.9,-6.7],[-63.4,-19.4],[-66.5,-34.2],
 [-50.4,-38.7],[-39.6,-40.7],[-31,-33.2],[-15.7,-40],[-6,-36.2],[4.4,-36.6],
 [17.6,-40],[32,-35.2],[46.6,-36.6],[60.5,-34.6],[66.5,-22.7],[63.1,-10.8],
 [59.5,1.3],[52.2,-16.7],[41.1,-2.4],[30.8,-18.4],[15.3,-25.3],[19.3,-14.9],
 [23.1,-3.2],[30.9,7],[51.4,12.7],[60.2,21.5],[57.1,37.8],[47.2,31.2],
 [33.5,39.6],[40.2,19.4],[26.2,20.5],[12.9,22.9],[13.8,36.4],[-2.8,39.2]
];
const longItinerary=[
 [-20,21],[-30.4,17.4],[-40.5,23.4],[-42.8,11.3],[-33.6,6.6],[-20.8,5.6],
 [-32.2,-4.3],[-43.1,-3.1],[-39.5,-17.2],[-29.5,-14.5],[-25.1,-25.5],
 [-15.6,-21.4],[-19.8,-8.12],[-7.6,-11.4],[-4.5,-24.3],[6.3,-26.23],
 [11.4,-16.2],[1.5,-6.34],[14.4,-5.61],[22.75,-12.1],[24,-23.9],
 [36.7,-24.7],[33.5,-14],[43.2,-7.2],[30.9,-1.96],[41.9,5.56],
 [42.36,20.05],[31.35,22.72],[28.24,10.96],[18.79,18.336],[8.6,24.25],
 [8.395,12.473],[18.45,5.76],[5.49,3.55],[-6.625,1.235],[-7.872,14.61]
];
const shortItinerary=[
 [-15.63,18.4],[-26.31,13.43],[-35.42,19.5],[-37.1,7.19],[-31.53,-2.62],[-19.6,1.63],
 [-23.9,-9.6],[-33.6,-14.18],[-23.1,-21.56],[-12.34,-16.25],[-3.63,-23.61],
 [5.66,-17.6],[.39,-6.4],[-10.56,-6.4],[-5.46,6.76],[6.15,5.74],
 [12.4,-5.85],[18.41,-16.45],[29.24,-20.4],[36.61,-12.45],[25.29,-6.51],
 [35.73,1.76],[33.67,14.74],[23.43,18.46],[19.9,6.17],[12.68,15.46],[3.74,21.6],[-5.58,17.745]
];
export function chart(n=36){
 const grid=n===60?grandItinerary:n===36?longItinerary:shortItinerary,rnd=randgen(63312);
 return grid.map(([x,z],i)=>{
  let v=BOARD[i],g=v.g>=0?v.g:(i===0?0:BOARD.slice(0,i).reverse().find(t=>t.g>=0).g);
  let radius=(i===0?3.73:v.g===-1?2.945:2.79+rnd()*.666);
  return {x:x*islandSpacing,z:z*islandSpacing,r:radius,d:radius*(.691+.15*rnd()),g,i,type:v.type}
 })
}
export function boundsOf(islands){
 const max=k=>Math.max(...islands.map(t=>t[k])),min=k=>Math.min(...islands.map(t=>t[k]));
 const west=min('x'),east=max('x'),north=min('z'),south=max('z');
 const x=Math.max(-west,east),z=Math.max(-north,south);
 return {west,east,north,south,x,z,radius:Math.hypot(x,z)+7,span:Math.ceil(Math.max(x,z)+16)*2}
}
export function approach(t){return new T.Vector3(t.x,.025,t.z+Math.max(4.03,t.d+1.54))}
function contour(t,a){
 const lateral=Math.min(1,Math.abs(C(a))*1.74);
 return 1+lateral*(.073*S(a*(3+t.i%3)+t.i*1.976)+.054*C(a*2-t.i*.83)+.051*C(a*6+t.i));
}
function distanceToLine(a,b,c,margin=.816){
 const rx=c.r+margin,rz=c.d+margin;
 const x=(a.x-c.x)/rx,z=(a.z-c.z)/rz,dx=(b.x-a.x)/rx,dz=(b.z-a.z)/rz;
 const t=clamp(-(x*dx+z*dz)/(dx*dx+dz*dz||1),0,1);
 return (x+dx*t)**2+(z+dz*t)**2
}
function course(start,end,islands){
 const a=approach(start),b=approach(end),tiny=islands.filter(t=>distanceToLine(a,b,t,7)<1.07);
 const ok=(p,q,margin)=>tiny.every(i=>distanceToLine(p,q,i,margin)>=1);
 let path=[a];
 if(ok(a,b)){
  const mid=a.clone().lerp(b,.5),dir=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize();
  for(let k of [1,-1,.44,-.44]){
   const u=mid.clone().addScaledVector(dir,k*Math.min(2.17,a.distanceTo(b)*.09)*(start.i%2?1:-1));
   if(ok(a,u,1.1)&&ok(u,b,1.1)){path.push(u);break}
  }
 }else{
  const pts=[a,b];
  for(let t of tiny)for(let j=0;j<14;j++){
   let ang=TAU*j/14;
   let p=new T.Vector3(t.x+(t.r+1.123)*C(ang),.025,t.z+(t.d+1.18)*S(ang));if(ok(p,p))pts.push(p)
  }
  let cost=pts.map(()=>Infinity),prev=[],open=new Set(pts.keys());cost[0]=0;
  while(open.size){
   let i=-1,d=Infinity;for(let k of open)if(cost[k]<d){i=k;d=cost[k]}
   if(i<0||i===1)break;
   open.delete(i);
   for(let j of open){
    let u=pts[i].distanceTo(pts[j])+d+.098;
    if(u<cost[j]&&ok(pts[i],pts[j])){cost[j]=u;prev[j]=i}
   }
  }
  let j=prev[1];while(j){path.splice(1,0,pts[j]);j=prev[j]}
 }
 path.push(b);return new T.CatmullRomCurve3(path,false,'centripetal')
}
export function fairways(islands){return islands.map((p,i)=>course(p,islands[(i+1)%islands.length],islands))}
export function shoreline(islands,span=boundsOf(islands).span){
 const size=Math.ceil(span*7),buf=new Uint8Array(size*size);buf.fill(255);
 for(const t of islands){
  const rr=Math.ceil(14*size/span),x0=Math.round((t.x/span+.5)*size),v0=Math.round((t.z/span+.5)*size);
  for(let ix=x0-rr;ix<=x0+rr;ix++)for(let iz=v0-rr;iz<=v0+rr;iz++){
   const x=((ix+.5)/size-.5)*span-t.x,z=((iz+.5)/size-.5)*span-t.z;
   const a=Math.atan2(z/t.d,x/t.r),idx=ix+iz*size,v=Math.hypot(x/t.r,z/t.d)/contour(t,a);
   buf[idx]=Math.min(buf[idx],Math.round(v*76))
  }
 }
 const tex=new T.DataTexture(buf,size,size,T.RedFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex
}
export function palm(k,x,y,z,h,rot){
 k.sub(x,y,z,rot,h,()=>{
  k.line([0,0,0],[.108,.571,0],.065,0x91492b,6,.055);
  k.line([.108,.57,0],[.234,.882,0],.059,0xb96831,6,.042);
  for(let i=0;i<8;i++){
   k.sub(.234,.872,0,i*TAU/8,1,()=>{
    let v=.416+i%3*.076,col=i%2?0x43ac42:0x74c836;
    let a=[0,.01,0],b=[v*.49,.193+.07*(i%2),-.106],c=[v*.54,.289,0],d=[v*.48,.18,.111],e=[v,.019+.09*(i%3),0];
    k.tri(a,b,c,col);k.tri(a,c,d,col,.93);k.tri(e,c,b,col,.64);k.tri(e,d,c,col,.76)
   })
  }
  k.gem(.339,.833,.065,.076,.084,.085,0xb06c39);
  k.gem(.159,.866,.119,.078,.082,.084,0xc27b43)
 })
}
function blossom(k,x,y,z,h,g,rot){
 k.sub(x,y,z,rot,h,()=>{
  let t=g===7?[0xff83ab,0xffb3bc]:g===2?[0xa98bff,0xdeacff]:[0xed5d22,0xffb933];
  k.line([0,0,0],[.069,.673,0],.07,timber,5,.05);
  k.line([.02,.37,0],[-.215,.627,-.026],.043,timber,5,.03);
  k.gem(.097,.812,.025,.345,.321,.355,t[1]);
  k.gem(-.203,.629,.053,.29,.232,.247,t[0]);
  k.gem(.319,.636,.066,.244,.24,.221,t[0]);
  k.gem(.098,.609,.264,.198,.151,.216,t[1])
 })
}
function iceTree(k,x,y,z,h,rot){
 k.cyl(x,y,z,h*.045,h*.025,h*.28,wood,5);
 for(let i=0;i<3;i++){
  const yy=y+h*(.12+i*.22),b=(.264-i*.046)*h;
  k.cyl(x,yy,z,b,0,h*.48,0x346080,7,rot);k.cyl(x,yy+.096*h,z,b*.87,0,h*.435,0xe9fdff,7,rot)
 }
}
export function boulder(k,x,y,z,w,d,h,c,snow=0,spin=0){
 const lo=[],mid=[],up=[],tip=[x+w*.1,y+h,z-d*.15];for(let i=0;i<7;i++){
  let a=i*TAU/7+spin,dx=w*C(a),dz=d*S(a),f=.85+.166*S(2*a+spin);
  lo.push([x+dx*f,y,z+dz*f]);mid.push([x+dx*.61,y+h*(.49+.098*C(3*a)),z+dz*.615]);up.push([x+dx*.391,y+h*(.747+.075*S(4*a)),z+dz*.359])
 }
 for(let i=0;i<7;i++){let j=(i+1)%7;k.quad(lo[i],lo[j],mid[j],mid[i],c,.53,1);k.quad(mid[i],mid[j],up[j],up[i],c,1,1.1);k.tri(up[i],up[j],tip,snow||c)}
}
export function shore(k,t,seed,rnd){
 const {r,d,g}=t,[grass,side,stone,sand]=reefs[g],n=23;
 const base=Array.from({length:n},(_,i)=>{
  const a=i*TAU/n+seed*.14,b=contour(t,a)+(rnd()-.5)*.081;
  return [r*C(a)*b,d*S(a)*b]
 });
 function rim(scale,y){return base.map(([x,z])=>[x*scale,y,z*scale])}
 let lower=rim(1.11,-.39);
 for(let [size,h,col] of [[1.025,.136,sand],[.934,.312,sand],[.863,.376,stone],[.784,.674,side],[.776,.75,grass]]){
  let top=rim(size,h);
  for(let i=0;i<n;i++){
   const j=(i+1)%n;k.quad(lower[i],lower[j],top[j],top[i],col,.79+rnd()*.18,1);
   if(h===.75)k.tri([0,.75,0],top[i],top[j],col,1.04,.89+.1*rnd(),.97)
  }
  lower=top
 }
 for(let i=0;i<16;i++){
  let a=rnd()*TAU;if(S(a)>.53&&Math.abs(C(a))<.45)continue;
  const f=.985+rnd()*.286,sz=.087+rnd()**2*.37;
  k.gem(r*C(a)*f,.098,d*S(a)*f,sz,sz*(.618+rnd()*.96),sz*.864,i%4?stone:sand,a)
 }
}
function wharf(k,t){
 const len=t.d+1.012,start=.65*t.d,step=(t.d+.063-start)/6;
 for(let i=0;i<6;i++)k.box(0,.331,t.d+.128+i*.165,.894,.133,.154,i%2?plank:0xb76a34);
 for(let i=0;i<6;i++)k.box(0,.762-i*.074,start+i*step,.833,.142,step+.009,i%2?0xc37b41:plank);
 for(let a of [-1,1]){
  for(let j=0;j<3;j++)k.cyl(a*.434,-.017,len-.10-j*.427,.062,.069,.615,timber,6,0,0xffcd86);
  k.cyl(a*.386,.612,start+.036,.055,.064,.402,timber,6,0,0xffcd86);
  k.line([a*.386,1.008,start+.036],[a*.434,.57,len-.954],.031,0xf5c583,5)
 }
 k.cyl(.224,.384,len-.464,.155,.135,.32,plank,8);
 k.cyl(.224,.527,len-.464,.168,.168,.068,wood,8);
 k.box(-.188,.513,len-.626,.276,.264,.304,0xe49d51)
}
function flora(k,x,y,z,h,g,a){
 if(g===8)k.gem(x,y+h*.32,z,h*.23,h*.44,h*.19,0xf67a34,a);
 else if(g===11)k.gem(x,y+h*.35,z,h*.23,h*.54,h*.22,0x80e9ff,a);
 else if(g===3||g===5||g===10)palm(k,x,y,z,h,a);
 else if(g===7||g===2||g===1)blossom(k,x,y,z,h,g,a);
 else if(g===6||g===4)iceTree(k,x,y,z,h,a);
 else tree(k,x,y,z,h,Math.floor(Math.abs(a))%3)
}
function lookout(k,x,y,z,c,h=2.49){
 k.cyl(x,y,z,.048,.036,h,wood,6);k.gem(x,y+h+.044,z,.077,.102,.077,edge);flag(k,x,y+h,z,1.091,.577,c)
}
function bazaar(k,x,y,z,col,a){
 k.sub(x,y,z,a,1,()=>{
  k.box(0,.274,0,1.63,.536,1.18,wood);
  for(let j of [-.686,.686])for(let f of [-.464,.464])k.cyl(j,.534,f,.047,.046,.855,timber,5);
  for(let i=0;i<7;i++){
   let x=(i-3)*.286,c=i%2?sail:col;
   k.quad([x-.145,1.302,.78],[x+.145,1.302,.78],[x+.145,1.693,0],[x-.145,1.693,0],c);
   k.quad([x-.145,1.693,0],[x+.145,1.693,0],[x+.145,1.302,-.78],[x-.145,1.302,-.78],c);
   k.box(x,1.188,.78,.28,.238,.076,c)
  }
  for(let i=0;i<7;i++)k.gem((i-3)*.21,.623,.401,.117,.138,.139,i%2?0xf66f34:0xffc448)
 })
}
function crane(k,x,y,z,a,sc=1){
 k.sub(x,y,z,a,sc,()=>{
  k.box(0,.246,0,1.024,.52,.985,wood);
  k.box(0,1.548,0,.225,2.52,.213,timber);k.box(.536,2.73,0,3.126,.21,.23,plank);
  k.line([.017,.736,0],[1.68,2.62,0],.104,wood,5);
  k.line([-.96,2.67,0],[0,1.14,0],.074,wood,5);k.line([2.016,2.774,0],[2.016,1.388,0],.041,dark,5);
  k.box(2.016,1.062,0,.62,.654,.6,plank);k.box(2.016,1.062,0,.183,.676,.62,wood)
 })
}
function arena(k,t,rnd){
 const hue=GUILDS[t.g].roof;
 k.cyl(0,.754,0,1.335,1.335,.163,wood,16,0,0xefd89c);
 for(let i=0;i<11;i++){
  const a=i*PI/10+.065,x=C(a)*1.354,z=-S(a)*1.27;
  k.cyl(x,.78,z,.226,.194,1.244,0xecce9c,7);
  k.cyl(x,1.86,z,.238,.244,.243,0x8c4c41,7);
  k.cyl(x,2.104,z,.231,.008,.365,hue,7)
 }
 for(let j of [-1,1]){
  const c=j<0?0xfd5850:0x19cad2;
  lookout(k,j*1.275,1,.478,c,1.7);
  k.sub(0,1.654,.171,[0,0,.791*j],1,()=>{
   k.box(0,0,0,.131,1.557,.147,0xe2f8fe);
   k.box(0,-.741,0,.461,.097,.192,brass);
   k.box(0,-.944,0,.139,.341,.138,timber)
  })
 }
}
function eruption(k,t){
 const n=10;
 const ring=(r,y)=>Array.from({length:n},(_,i)=>[r*C(i*TAU/n),y+.091*C(i*1.23),r*S(i*TAU/n)]);
 const a=ring(1.719,.728),b=ring(.737,2.614),c=ring(.43,2.571);
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  k.quad(a[i],a[j],b[j],b[i],i%2?0x664854:0x4a424f);
  k.quad(b[i],b[j],c[j],c[i],0x342535);k.tri(c[i],c[j],[0,2.674,0],0xff932d);
  if(i%3===0)k.line([b[i][0],b[i][1]+.016,b[i][2]],[a[i][0],a[i][1]+.17,a[i][2]],.075,0xf74b18,5)
 }
}

export function seaport(t){
 const rnd=randgen(7617+t.i*317),k=new Kit(),g=t.g,hue=GUILDS[g].roof;
 const [grass,side,rock,sand]=reefs[g],snow=g===6||g===4?0xf9fcff:0;
 shore(k,t,7*t.i,rnd);
 wharf(k,t);
 if(t.type==='start'){
  tower(k,-.34,.765,-.479,.879);
  for(let [x,z,r] of [[-1.6,.139,.52],[1.624,-.397,-.44],[.777,.522,.08],[-1.023,.863,.179]])k.sub(x,.765,z,r,.874,()=>house(k,0,0,0,1.076,1.079,1.055,x>1?0x27798e:0xe54228));
  for(let i=0;i<6;i++)tree(k,-1.7+i*.661,.755,-1.23,.86+1.064*rnd(),i%3)
 }else if((t.type==='port'||t.type==='wonder')&&g>=8){
  landmark(k,t,hue,rnd)
 }else if(t.type==='port'){
  const high=g===4||g===6||g===1;
  boulder(k,-.835,.425,-.772,1.316,1.18,high?2.36+rnd()*1.34:1.28+rnd()*.754,high?rock:side,snow,t.i);
  boulder(k,.154,.535,-.831,1.16,.866,high?1.83:1.02,rock,snow,t.i+.3);
  const a=(rnd()-.55)*.76;
  k.sub(-.131,.756,.087,a,1,()=>house(k,0,0,0,1.431,1.311,.994,hue,g===4?0xffdda1:sail));
  if(t.i%3===0)k.sub(-1.361,.753,.488,.371,.833,()=>house(k,0,0,0,1.134,.868,1,hue,sail,0));
  else flora(k,-1.37,.755,.507,1.871,g,t.i+.389);
  for(let j=0;j<4;j++)flora(k,1.05+(.55+rnd()*.254)*C(j*1.443),.64,-.378+S(j*1.446)*.743,1.21+rnd()*1.12,g,j+t.i);
  for(let i=0;i<6;i++){let x=rnd()-.49;k.box(-.23+i*.037+x*.16,.77,.715+i*(.65*t.d-.715)/6,.446,.054,.145,0xffd989)}
  if(t.i%3===1&&g!==6){
   for(let j=0;j<3;j++)for(let f=0;f<3;f++){
    const x=-1.24+.174*j,z=.929+f*.102;
    k.gem(x,.775,z,.068,.106,.064,j%2?0xffffff:0xffbe38)
   }
  }
 }else{
  if(t.type==='dock'){
   crane(k,-.584,.757,.036,-.32);
   house(k,.813,.754,-.588,1.173,.96,1.093,0x296e8b)
  }else if(t.type==='market'){bazaar(k,-.574,.768,.044,0xe24727,.26);bazaar(k,.976,.765,-.383,0x17819d,-.312)}
  else if(t.type==='trial'||t.type==='clash')arena(k,t,rnd);
  else eruption(k,t);
  for(let j=0;j<4;j++)flora(k,j%2?-1.693:1.693,.587,.644-j*.428,1.24+rnd()*.788,g,j+t.i)
 }
 return k.mesh()
}
export function expansion(t,b){
 const k=new Kit(),col=paintShips[b.owner];
 lookout(k,-.884,.756,.433,col,2.658);
 if(b.level>1){
  k.sub(.955,.755,.891,-.419,.915,()=>house(k,0,0,0,1.34,1.234,.958,col));
  for(let j=0;j<3;j++)k.box(.577+j*.346,.602,1.476,.304,.339,.309,plank,0xecc17e);
  if(b.level>2){
   if(b.branch===2)crane(k,-1.352,.932,.11,1.134,.931);
   else{k.cyl(1.032,.679,-.474,.659,.556,2.577,0xf5c18b,8);k.cyl(1.032,3.257,-.474,.717,0,.987,col,8)}
   if(b.level===4)for(let j of [-1,1]){
    k.cyl(j*1.705,.412,.192,.584,.528,1.608,0xc0ad8e,8);
    k.cyl(j*1.705,2.02,.192,.597,.537,.223,col,8);k.cyl(j*1.705,2.241,.192,.635,0,.85,col,8)
   }
  }
 }
 return k.mesh()
}
export function routeMesh(curves,emphasis=false){
 const k=new Kit(),col=emphasis?0xffdd66:0xa1eeec;
 for(let curve of curves){
  const n=Math.floor(curve.getLength()/1.22);
  for(let j=0;j<n;j++){
   const a=curve.getPointAt(j/n),b=curve.getPointAt((j+.56)/n);a.y=b.y=emphasis?.164:.129;
   const w=emphasis?.164:.113;
   if(j===Math.floor(n/2)||n>19&&j===n-4){
    k.sub(a.x,emphasis?.19:.149,a.z,Math.atan2(a.z-b.z,b.x-a.x),emphasis?2.12:1.75,()=>{
      k.tri([.565,0,0],[0,0,-.226],[0,0,.226],emphasis?0xffdf74:0xffe6aa)
    })
   }else k.line(a.toArray(),b.toArray(),w,col,4)
  }
 }
 return k.mesh(lit,false)
}
export function harbourUpgrade(i,t){
 const k=new Kit();
 if(i===0){for(let j of [-1,1]){k.cyl(j*1.26,.042,t.d+.76,.183,.127,.483,0xce402f,8);k.gem(j*1.26,.63,t.d+.76,.148,.173,.148,edge)}}
 else if(i===1)k.sub(-1.248,.774,.947,.17,.81,()=>house(k,0,0,0,1.39,1.038,1.12,0x0e7e93));
 else if(i===2){let m=ship(0xc368ae);m.scale.setScalar(.635);m.position.set(-2.409,.049,2.236);m.rotation.y=.72;return m}
 else if(i===3)crane(k,-1.357,.621,1.072,.09,.766);
 else if(i===4)for(let j=0;j<9;j++){let a=1.354+j*.168;k.cyl(t.r*C(a),.004,t.d*S(a),.409,.31,.423,0x677086,6)}
 else for(let j=0;j<3;j++)lookout(k,1.037+j*.429,.766,-1.008+j*.623,paintShips[j],2.958-j*.124);
 return k.mesh()
}
