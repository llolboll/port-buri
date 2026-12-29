import * as T from 'three'
import {Kit,lit,paint,PI,TAU,S,C,randgen,ship} from './art.js'
import {outlook} from './hazards.js'

// Every effect lives in map space. The regular scene and the deck camera see
// identical geometry. Only the renderer and the animation clock are local.
const white=0xe6fffb,foam=0xa9f5ff,aqua=0x65dfeb,navy=0x273753
function add(root,k,mat=paint){
 const mesh=k.mesh(mat,false)
 mesh.receiveShadow=false
 root.add(mesh)
 return mesh
}
function band(k,radius,width,height,phase,arc,col,offset=0){
 const count=Math.ceil(arc*6)
 function pt(i,side){
  const t=i/count,u=phase+arc*t,r=radius+side*width*Math.sin(PI*t)
  return [C(u)*r,height+offset*t,S(u)*r]
 }
 for(let i=0;i<count;i++)k.quad(pt(i,-1),pt(i,1),pt(i+1,1),pt(i+1,-1),col)
}
function surf(root,radius){
 const k=new Kit(),rand=randgen(625)
 for(let i=0;i<34;i++){
  const r=radius*(.54+.62*rand())
  band(k,r,.03+rand()*.106,.107+rand()*.085,i*2.39,.31+rand()*1.23,[foam,white,aqua][i%3])
 }
 return add(root,k,lit)
}
function rollCloud(root,height,size,storm=false){
 const k=new Kit(),r=randgen(5805)
 for(let j=0;j<20;j++){
  const a=j*2.4,s=.85+r()*.77,rad=1.6*r()
  k.gem(C(a)*rad*1.35,r()*.8,S(a)*rad*.9,s*1.51,s*.77,s*1.02,
   (storm?[0x3c4867,0x59688a,0x414f6b,0x6a7597]:[0x536982,0x66849a,0x7d99ac,0x577089])[j%4],a)
 }
 const m=add(root,k)
 m.position.y=height;m.scale.setScalar(size)
 return m
}
function cyclone(root){
 const spiral=new T.Group();root.add(spiral)
 const r=randgen(423),core=new Kit(),bands=new Kit(),spiralFoam=new Kit()
 const radius=u=>.23+1.15*u+1.44*u*u*u
 function point(u,a,off=0){
  const rad=radius(u)*(1+.058*S(a*4+u*7)+.043*C(a*3+u*6))+off
  return [rad*C(a)+.31*S(u*5.7),.12+u*7.6,rad*S(a)+.43*C(u*4.85)]
 }
 const colors=[0xbaf2ef,0x98dce7,0x78b5d5,0x6896c0,0x5979ab,0x485d88,0x394765,0x334264]
 for(let j=0;j<16;j++)for(let i=0;i<20;i++){
  const u=j/16,v=(j+1)/16,a=i*TAU/20+u*2.4,b=a+TAU/20,c=colors[j>>1]
  core.quad(point(u,a),point(u,b),point(v,b+.15),point(v,a+.15),c,.82+.26*C(i*2.4),1.04)
 }
 for(let j=0;j<23;j++){
  const u0=.018+r()*.865,angle=TAU*r(),span=1.6+r()*3.92
  function streak(i,side){
   const f=i/19,u=u0+f*.102+side*(.004+.011*u0)*S(PI*f)
   return point(u,angle+f*span,.09+(j%3)*.125)
  }
  for(let i=0;i<19;i++)bands.quad(streak(i,0),streak(i,1),streak(i+1,1),streak(i+1,0),[aqua,0x80b6d2,white,foam][j%4])
 }
 add(spiral,core);add(spiral,bands,lit)
 const cloud=rollCloud(root,7.36,1.05),base=surf(root,2.1)
 for(let j=0;j<35;j++){
  let a=j*2.4,rad=.46+r()*1.08
  spiralFoam.gem(rad*C(a),.128+r()*.25,rad*S(a),.26+r()*.29,.16+r()*.25,.22,j%3?foam:white,a)
 }
 const spray=add(root,spiralFoam,lit)
 const debris=new Kit()
 debris.box(0,0,0,.392,.412,.405,0xac5227,0xffbd5a)
 for(const x of [-.167,.167])debris.box(x,0,0,.046,.446,.44,0xffcf78)
 const cargo=add(root,debris),bits=[cargo]
 for(let i=1;i<9;i++){const m=cargo.clone();root.add(m);bits.push(m)}
 return t=>{
  spiral.rotation.y=t*1.76
  spiral.rotation.z=.084*C(t*1.21)-.09
  spiral.scale.x=1+.088*S(3*t)
  cloud.rotation.y=.31*t;cloud.position.x=-6.93*S(spiral.rotation.z)
  cloud.position.y=7.41+.153*S(t*1.74)
  base.rotation.y=-t*.8;spray.rotation.y=t*1.43
  bits.forEach((m,j)=>{
   const u=(t*.202+j*.613)%1,rad=radius(u)+.45+.73*S(PI*u),a=-t*2.35+j*4.04
   m.position.set(rad*C(a)+u*cloud.position.x,.21+u*7.63,rad*S(a))
   m.rotation.set(a,u*8,a*.8)
   m.scale.setScalar(.92*S(PI*u)**.45)
  })
 }
}
function lightning(root){
 const cloud=rollCloud(root,6.8,1.08,true),base=surf(root,1.78)
 const rain=new Kit(),r=randgen(9713)
 for(let i=0;i<135;i++){
  const x=(r()-.5)*6.4,y=.54+r()*5.38,z=(r()-.5)*4
  const h=.16+r()*.46
  rain.quad([x,y,z],[x+.026,y,z],[x+.105,y+h,z],[x+.089,y+h,z],i%3?0x96bee0:0xc2e9fd)
 }
 const shower=add(root,rain,lit)
 const bolt=new Kit(),splashes=new Kit()
 function arc(points,w){
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j]
   bolt.line(a,b,w*1.55,0xffaf3c,5,w*1.39)
   bolt.line([a[0],a[1],a[2]+w],[b[0],b[1],b[2]+w],w,0xffffee,4,w*.9)
  }
 }
 arc([[.52,6.87,0],[-.44,5.17,.23],[-.07,5.05,.23],[-.98,3.54,.12],[.41,3.86,.13],[-.67,2.07,.26],[.01,2.21,.2],[-1.2,.06,.05]],.112)
 arc([[-.07,5.05,.23],[1.26,4.7,.1],[1.04,4.28,.13],[2.22,3.16,0],[1.82,3.03,0],[2.61,1.48,.23]],.046)
 arc([[-.68,4.04,.1],[-1.86,3.49,-.16],[-1.69,3.08,-.14],[-2.81,2.37,0]],.04)
 const flash=add(root,bolt,lit)
 for(let i=0;i<31;i++){
  const a=r()*TAU,d=.4+r()*.84
  splashes.line([0,.05,0],[C(a)*d,.24+r()*1.3,S(a)*d],.113,i%3?white:0xffe691,4,.008)
 }
 const hit=add(root,splashes,lit)
 hit.position.x=-1.2;base.position.x=-1.2
 return t=>{
  const u=t%3.61,a=.5+.5*C(t*2.15)
  cloud.rotation.y=S(.51*t)*.21;cloud.position.y=6.75+.17*a
  flash.scale.x=.93+.075*a;flash.rotation.y=.15*S(t*2)
  flash.visible=u<2.8||u>3.32
  hit.scale.set(1,.66+.96*a,1);base.rotation.y=t*.324
  shower.position.y=1.04-t*3.86%1.36;shower.position.x=.12*S(t*4.1)
 }
}
function tidalWave(root){
 const wall=new Kit(),froth=new Kit(),r=randgen(106)
 const profile=[[0,-2.36],[1.2,-2.22],[2.82,-1.7],[4.59,-.84],[5.01,.03],[4.77,.62],[4.26,.98],[4.02,.52],[4.34,.04],[4.07,-.35],[3.38,-.72],[2.65,-.61],[1.73,-.22],[.79,.62],[.06,2.43]]
 const palette=[0x0876a5,0x0b9fc3,0x2cd4d9,0x93f6ec,white,white,foam,0x76e6e9,0x2bced4,0x12acbb,0x058caa,0x057c9e,0x15b7c3,0x6cebe0]
 function pt(i,j){
  const x=(i/28-.5)*10.92,h=.14+.9*(S(i*PI/28)**.62),[y,z]=profile[j]
  return [x,y*h*(.98+.057*S(i*1.41))+.045,z+.28*S(i*.34)]
 }
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<28;i++)wall.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),palette[j],.98,.83)
 for(let i=0;i<28;i++){
  let [x,y,z]=pt(i,5)
  for(let j=0;j<3;j++)froth.gem(x+r()*.44,y+r()*.3,z+r()*.64,.22+r()*.32,.126+r()*.33,.32,j%2?foam:white,i)
  for(let j=0;j<2;j++)froth.gem(x+r()*.31,.18+r()*.12,1.59+r(),.52,.17,.48,j?white:aqua,i)
  froth.gem(x,y+.5+r()*.85,z+r()*1.01,.095,.129,.117,white,i)
  if(i%2===0)wall.line(pt(i,12),pt(i+1,13),.04,foam,4,.017)
 }
 const crest=add(root,froth,lit),wave=add(root,wall)
 root.rotation.y=-.83
 return t=>{
  const height=.936+.072*S(2.46*t),z=.59*S(t*1.42)
  wave.scale.y=height;crest.scale.y=height+.023*C(4.86*t)
  wave.position.z=z;crest.position.z=z+.124*S(t*3.87)
 }
}
function corsairs(root){
 const flagship=ship(0xcd283e,0,true,1),wing=ship(0x782847,1,false,1)
 root.add(flagship,wing)
 flagship.scale.setScalar(1.48);wing.scale.setScalar(.91)
 const foamA=surf(root,2.13),foamB=surf(root,1.42)
 foamA.scale.z=.53;foamB.scale.z=.63
 const barrel=new Kit(),fuse=new Kit()
 for(let n=0;n<3;n++)barrel.line([-.57+n*.42,.49,.42],[-.65+n*.42,.54,.73],.091,0x26263b,7,.074)
 add(flagship,barrel)
 fuse.gem(0,0,0,.139,.14,.141,0x281e32)
 for(let i=0;i<5;i++)fuse.gem(.22+.147*i,.02*i,0,.134,.116-.015*i,.092,i<2?0xff9632:0xffe6a3,i)
 const shot=add(root,fuse),splash=new Kit()
 for(let j=0;j<10;j++)splash.line([0,0,0],[.51*S(j*2.39),.37+.65*C(j*1.72)**2,.58*C(j*2.39)],.112,white,4,.015)
 const strike=add(root,splash,lit)
 return t=>{
  const u=(t*.42+.35)%1
  flagship.position.set(.13+.29*S(t*.72),.13+.055*C(2.42*t),.62+.18*S(1.61*t))
  flagship.rotation.set(.061*S(t*1.57),-2.84+.07*S(t*.75),.084*C(t*2.31),'YXZ')
  wing.position.set(.62+.52*S(t*.91),.144+.094*C(t*1.95),-3.18+.1*C(t))
  wing.rotation.set(.095*S(t*1.4),2.7+.05*S(t*.64),.067*S(t*1.69),'YXZ')
  foamA.position.copy(flagship.position);foamB.position.copy(wing.position)
  foamA.rotation.y=flagship.rotation.y;foamB.rotation.y=wing.rotation.y
  shot.visible=u<.78
  const p=Math.min(1,u/.78)
  shot.position.set(-1.22-3.25*p,1.13*(1-p)+1.55*S(PI*p)+.14,1.02+1.23*p)
  strike.visible=!shot.visible
  strike.position.set(-4.47,.138,2.25);strike.scale.setScalar(Math.max(0,1.15*S((u-.78)/.22*PI)))
 }
}
function raiders(root){
 const dinghy=new Kit(),deep=0x392239,oak=0x93492f
 dinghy.cyl(0,.044,0,1,1.19,.47,oak,8,0,0xd18c45)
 dinghy.cyl(0,.38,0,1.16,1.25,.134,deep,8,0,0xc68142)
 dinghy.cyl(0,.49,0,1.09,1,.05,deep,8)
 for(let d of [-1,1]){
  dinghy.box(.26*d,.594,0,.21,.103,1.85,0xf2ab59)
  dinghy.gem(.32*d,.844,0,.26,.427,.43,0xac283d)
  dinghy.box(.32*d,1.234,0,.33,.41,.69,0xf4af68)
  dinghy.box(.32*d,1.38,0,.39,.19,.8,0x971c38)
  for(let x of [-.082,.082])dinghy.box(.32*d+x,1.24,.355,.043,.059,.03,deep)
  dinghy.line([.27*d,.84,.32],[.41*d,1.66,.57],.06,0xdefaff,4,.012)
  dinghy.line([0,.66,.68*d],[.32,.19,2.12*d],.068,0xe39c4f,5,.159)
 }
 dinghy.cyl(.78,.44,0,.045,.04,1.71,0xffd789,6)
 dinghy.quad([.77,2.13,0],[1.44,2.17,.063],[1.36,1.79,.16],[.77,1.75,0],deep)
 const a=add(root,dinghy),b=a.clone();root.add(b)
 const wake=surf(root,1.85),other=surf(root,1.54)
 const fire=new Kit(),flames=new Kit(),smoke=new Kit()
 for(let i=0;i<9;i++){
  const x=.53*C(i*2.41),z=.53*S(i*2.41)
  fire.gem(x,.74,z,.36,.68+.69*C(i*1.36)**2,.34,0xff4821,i)
  flames.gem(x*1.22,.47,z*1.22,.3,.45+.67*S(i*5)**2,.32,0xffcf4d,i*.75)
  const r=.41+.038*i
  smoke.gem(.55*S(i*1.51)+i*.112,1.68+.361*i,.26*S(i*2.36),r,r*.81,r,i%2?0x65576a:0x493848,i)
 }
 const flame=add(root,fire,lit),gold=add(root,flames,lit),ash=add(root,smoke)
 for(const x of [flame,gold,ash])x.position.set(-3.88,.18,-.21)
 return t=>{
  for(const [i,m] of [a,b].entries()){
   const q=t+i*2.4
   m.position.set(-.89-i*1.79+.41*S(q),.1+.066*C(q*2.11),-.99+i*3.79+.246*C(q))
   m.scale.set(1.32,.94,.59);m.rotation.set(.044*C(q),-.38+.67*i+.06*C(q),.053*S(q*2.17),'YXZ')
   const ring=i?other:wake;ring.position.copy(m.position);ring.rotation.y=m.rotation.y;ring.scale.z=.54
  }
  flame.scale.y=.95+.128*S(t*8.15);gold.scale.y=1+.192*C(t*6.86)
  ash.rotation.y=.27*S(t*2.08);ash.scale.y=.95+.081*S(t*2.88)
 }
}
const create={tornado:cyclone,storm:lightning,tsunami:tidalWave,pirates:corsairs,raiders}

// One reusable model per weather type. Only the active one participates in
// the scene traversal. No gameplay decisions depend on the clock or motion.
export function setHazard(w,s){
 if(w.eventScene)w.eventScene.visible=false
 w.threat=null;w.eventScene=null
 if(!s.tempest||!['ready','course','danger'].includes(s.phase))return
 const h=w.threat=outlook(s)
 w.threatModels??=new Map()
 if(!w.threatModels.has(h.key)){
  const group=new T.Group()
  group.userData.animate=create[h.key](group)
  w.threatModels.set(h.key,group);w.board.add(group)
 }
 const root=w.eventScene=w.threatModels.get(h.key)
 const danger=s.phase==='danger',target=h.target>=0&&s.phase!=='course'
 const t=w.islands[target?h.target:s.p[s.active].pos]
 w.raidSite=target?h.target:-1
 root.visible=true
 if(s.phase==='course'){
  const last=Math.max(0,...w.moves.map(o=>o.n))
  root.visible=last>=h.gate
  const v=w.travelPoint(t.i+Math.max(.5,h.gate-.36))
  root.position.set(v.x,0,v.z)
  root.scale.setScalar(.66)
 }else{
  const side=h.key==='tsunami'?7.59:h.key==='raiders'?5.72:6.42
  root.position.set(t.x+side,.021,t.z+(h.key==='pirates'?3.09:h.key==='raiders'?2.36:1.55))
  root.scale.setScalar(danger?1:.86)
 }
 if(h.key!=='raiders'&&h.key!=='pirates')w.water.material.uniforms.storm.value=Math.max(danger?.96:.61,w.water.material.uniforms.storm.value)
 root.userData.animate(w.instant?1.12:w.time)
}
