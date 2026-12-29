import {ShowdownArt,showdownFloor} from './showdown-art.js'
// Festival scenery. Static surfaces are batched into one mesh per arena.
import * as T from 'three'
import {Kit,paint,lit,PI,TAU,brass,timber,plank,wood} from './art.js'
import {roundDeck} from './festival.js'

const colors=[0xf45242,0x0ccbe4,0xffbb1d]
const shade=[0x9b3631,0x14648e,0xb97711]
const milk=0xfff1bc,gold=0xffbe35,night=0x203345
const xz=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r]
function stripe(k,x,z,y,r,w,c,n=48,start=0,end=TAU){
 k.sub(x,y,z,0,1,()=>{
  for(let i=0;i<n;i++){
   let a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n
   k.quad(xz(a,r,0),xz(a,r-w,0),xz(b,r-w,0),xz(b,r,0),c)
  }
 })
}
function star(k,x,z,r,y,c,n=4){
 for(let j=0;j<n;j++){
  const a=TAU*j/n-PI/2
  k.sub(x,y,z,-a,1,()=>k.quad([0,0,0],xz(-PI/n,r*.37,0),[r,0,0],xz(PI/n,r*.37,0),c))
 }
}
function inlay(k,r,y,ink){
 stripe(k,0,0,y,r,.046,ink)
 stripe(k,0,0,y,r-.15,.025,ink)
 for(let i=0;i<32;i++){
  const a=i*TAU/32
  k.line(xz(a,r-.223,y),xz(a,r-(i%4?.32:.54),y),.025,ink,4)
 }
}
function timberFloor(k,s){
 const {w,h,mode:m}=s
 const tones=m==='fuse'?[0x754444,0x824b43,0x8b5044,0x704140]:m==='forts'?[0x408180,0x3b7476,0x397d7a,0x478880]:[0xbe8754,0xcf9354,0xc0864b,0xd39858]
 const d=h*2/17
 for(let i=0;i<17;i++){
  const z=-h+d*(i+.5)
  let x=-w,j=0
  while(x<w-.001){
   let len=Math.min(w-x,j?4.8:1.55+(i*3.23)%3.8)
   k.box(x+len/2,.648,z,len-.018,.189,d-.018,wood,tones[(i*5+j*3)%4])
   if(len>.94)for(const side of [-1,1])k.cyl(x+len/2+side*(len/2-.14),.74,z,.029,.029,.009,timber,5)
   x+=len;j++
  }
 }
 for(const sign of [-1,1]){
  k.box(0,.728,sign*(h-.17),2*w,.08,.19,timber,brass)
  k.box(sign*(w-.17),.728,0,.19,.08,2*h,timber,brass)
  for(let i=-4;i<=4;i++){
   let x=w*(i/4)
   k.cyl(x,.47,sign*(h+.16),.132,.132,.332,timber,8,0,brass)
  }
 }
 if(m==='fuse'){
  for(let i=0;i<4;i++){
   const x=i%2?w-1:-w+1,z=i<2?h-1:-h+1
   for(let j=0;j<4;j++)k.sub(x*.934,.758,z-Math.sign(z)*j*.38,.44,1,()=>k.box(0,0,0,1.53,.022,.18,0xed9d39))
  }
  k.cyl(0,.741,0,3.575,3.555,.012,night,64,0,0x59363a)
  inlay(k,3.5,.76,0xe2924b);stripe(k,0,0,.76,2.52,.083,0xe2924b)
  star(k,0,0,2.2,.762,0xba6441,8)
  k.cyl(0,.756,0,.938,.909,.014,night,24,0,night)
  k.line([.27,.785,-.74],[1.04,.785,-1.23],.078,gold)
  star(k,1.068,-1.23,.54,.79,gold,7)
 }else if(m==='cargo'){
  inlay(k,2.27,.753,0x855634)
  star(k,0,0,1.55,.755,0xf6c974,8)
  s.ports.forEach((v,i)=>{
   const id=s.players[i].id,c=colors[id]
   k.cyl(v.x,.742,v.z,1.375,1.375,.024,shade[id],36)
   stripe(k,v.x,v.z,.768,1.382,.195,c)
   stripe(k,v.x,v.z,.772,1.128,.042,milk)
   star(k,v.x,v.z,.93,.776,c)
   for(let j=0;j<3;j++){
    const d=1.69+j*.39,r=Math.hypot(v.x,v.z)
    const a=Math.atan2(v.z,v.x)
    k.sub(v.x*(1-d/r),.77,v.z*(1-d/r),-a,1,()=>{
     for(let q of [-1,1])k.line([-.18,0,.25*q],[.025,0,0],.052,c,4)
    })
   }
  })
 }else{
  for(const [a,f] of s.forts.entries()){
   const t=s.forts[(a+1)%3]
   for(let j=0;j<19;j++){
    let f0=j/19,f1=f0+.024
    k.line([f.x+(t.x-f.x)*f0,.759,f.z+(t.z-f.z)*f0],[f.x+(t.x-f.x)*f1,.759,f.z+(t.z-f.z)*f1],.035,0x93d4b8,4)
   }
  }
  for(const f of s.forts){
   k.cyl(f.x,.748,f.z,1.8,1.8,.046,night,36,0,0x344c60)
   for(let j=0;j<12;j++){
    const a=TAU*j/12
    k.sub(f.x+1.91*Math.cos(a),.78,f.z+1.91*Math.sin(a),-a,1,()=>{
     k.box(0,0,0,.304,.13,.69,0x506671,0x9eaeaa)
     k.box(0,.086,0,.221,.067,.41,0x677d81,0xd3cfa9)
    })
   }
  }
 }
}
function sportsFloor(k,s){
 const r=s.w,field=s.mode==='ball'
 k.cyl(0,-.116,0,r+.12,r+.34,.611,timber,64)
 k.cyl(0,.472,0,r+.34,r+.24,.181,brass,64)
 k.cyl(0,.626,0,r+.24,r+.24,.114,wood,64,0,field?0x318476:0x38536b)
 stripe(k,0,0,.746,r+.18,.18,field?milk:gold,64)
 for(let i=0;i<48;i++){
  const a=i*TAU/48
  k.sub(0,0,0,-a,1,()=>{
   k.box(r+.24,.72,0,.218,.14,.56,i%4?wood:brass,i%4?plank:gold)
   if(i%4===0)k.cyl(r+.22,.753,0,.069,.069,.118,timber,7,0,milk)
  })
  if(i%2===0&&!field)k.tri(xz(a,r-.16,.749),xz(a+TAU/48,r-.16,.749),[0,.749,0],0x3e617a)
 }
 if(field){
  for(let i=0;i<14;i+=2){
   const z=-r+2*r*i/14,end=z+2*r/14
   for(let j=0;j<8;j++){
    const a=z+j*(end-z)/8,b=a+(end-z)/8
    const l=Math.sqrt(Math.max(0,r*r-a*a)),m=Math.sqrt(Math.max(0,r*r-b*b))
    k.quad([-l,.748,a],[-m,.748,b],[m,.748,b],[l,.748,a],0x378f79)
   }
  }
  stripe(k,0,0,.756,1.36,.055,milk)
  stripe(k,0,0,.756,r-.28,.046,milk,64)
  for(let gate of s.goals){
   const c=colors[gate.id],a=gate.a
   k.line(xz(a+PI/3,1.36,.756),xz(a+PI/3,r-.279,.756),.029,milk,5)
   stripe(k,0,0,.761,r,.93,shade[gate.id],20,a-.342,a+.342)
   stripe(k,0,0,.766,r-.787,.136,c,20,a-.342,a+.342)
   for(let side of [-1,1]){
    let v=a+side*.342
    k.cyl(Math.cos(v)*r,.745,Math.sin(v)*r,.142,.137,1.125,c,10,0,milk)
    k.cyl(Math.cos(v)*r,1.313,Math.sin(v)*r,.143,.143,.166,milk,10)
   }
   for(let j=0;j<13;j++){
    const u=a-.342+j*.684/13,v=u+.684/13
    k.line(xz(u,r,.84),xz(v,r,1.66),.018,milk,4)
    k.line(xz(v,r,.84),xz(u,r,1.66),.018,milk,4)
    k.line(xz(u,r,1.73),xz(v,r,1.73),.084,c,6)
    k.line(xz(u,r,.831),xz(v,r,.831),.101,c,6)
   }
   const x=Math.cos(a)*(r-1.42),z=Math.sin(a)*(r-1.42)
   for(let j=0;j<=gate.id;j++)k.cyl(x+(j-gate.id*.5)*.33,.75,z,.12,.12,.031,c,8)
  }
 }else{
  inlay(k,r-.18,.762,0xf4c172)
  stripe(k,0,0,.755,3.47,.049,0x92bbc1)
  star(k,0,0,3.1,.759,0x7394a1,8)
  k.cyl(0,.736,0,.94,.81,.28,night,12,0,brass)
  k.cyl(0,1,0,.649,.466,1.51,0xfff1c1,12)
  k.cyl(0,1.43,0,.61,.547,.524,0xe35b3e,12)
  k.cyl(0,2.44,0,.66,.68,.14,night,12,0,brass)
  k.cyl(0,2.58,0,.48,.48,.534,0xffd568,8)
  for(let j=0;j<8;j++)k.line(xz(j*PI/4,.48,2.58),xz(j*PI/4,.48,3.134),.041,night,5)
  k.cyl(0,3.1,0,.664,.105,.414,0xc13e2d,12)
  k.cyl(0,3.51,0,.089,.076,.25,brass,8)
 }
}
export function floorArt(k,s){
 if(showdownFloor(k,s))return
 if(roundDeck(s.mode))sportsFloor(k,s)
 else timberFloor(k,s)
}

function chest(bright){
 const k=new Kit(),band=bright?milk:gold
 k.box(0,.27,0,.89,.53,.651,bright?0xe29216:0x9a4627,0xf4ac4b)
 k.box(0,.561,0,.93,.113,.709,night,band)
 k.box(0,.68,0,.89,.156,.664,bright?gold:0xe18635)
 for(const x of [-.311,.311]){
  k.box(x,.409,0,.092,.744,.709,band)
  for(const z of [-.36,.36])k.box(x,.26,z,.067,.068,.024,night)
 }
 k.box(0,.513,.372,.261,.254,.061,band)
 k.box(0,.531,.409,.082,.108,.028,night)
 if(bright)k.gem(0,.811,0,.197,.224,.197,0x55ffe5)
 return k.mesh()
}
function ring(parent,r,width,c,alpha=1,segments=56){
 const o=new T.Mesh(new T.RingGeometry(r-width,r,segments),new T.MeshBasicMaterial({color:c,transparent:alpha<1,opacity:alpha,side:T.DoubleSide,depthWrite:false}))
 o.rotation.x=-PI/2;parent.add(o);return o
}
function pearl(){
 const k=new Kit()
 k.cyl(0,0,0,.335,.335,.118,0xf5a114,12,0,0xffd961)
 stripe(k,0,0,.123,.27,.039,0xbf6719,12)
 star(k,0,0,.183,.126,0xfff3ae,5)
 return k.mesh(lit,false)
}
function football(){
 const root=new T.Group()
 root.add(new T.Mesh(new T.IcosahedronGeometry(.442,1),new T.MeshPhongMaterial({color:0xfff8d7,flatShading:true})))
 const geo=new T.IcosahedronGeometry(.436,0),a=geo.attributes.position,k=new Kit(),v=new T.Vector3(),seen=new Set()
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i)
  if(seen.has(v.toArray().join()))continue
  seen.add(v.toArray().join())
  const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize())
  k.sub(v.x,v.y,v.z,rot,1,()=>k.cyl(0,-.055,0,.134,.122,.065,night,5))
 }
 geo.dispose();root.add(k.mesh());return root
}
function powder(){
 const k=new Kit()
 k.gem(0,0,0,.481,.481,.481,0x202838)
 k.cyl(0,-.087,0,.486,.486,.143,0xcd4326,12)
 k.cyl(0,.38,0,.198,.176,.143,brass,8)
 k.line([0,.496,0],[.151,.764,0],.05,0xfe9321)
 k.gem(.164,.777,0,.16,.209,.159,0xff5818)
 k.gem(.191,.839,.113,.093,.149,.106,0xffe786)
 return k.mesh()
}
export class FestivalArt{
 constructor(group,s,y){
  this.g=group;this.sim=s;this.y=y
  if(['kraken','regatta','stars'].includes(s.mode)){
   this.showdown=new ShowdownArt(group,s,y,ring)
   return
  }
  const mount=o=>{group.add(o);return o}
  if(s.mode==='cargo'){
   this.chests=s.boxes.map(c=>{
    const mesh=mount(chest(c.value===5)),base=ring(group,.645,.056,c.value===5?0xffe87d:0xffefcb)
    return {mesh,base}
   })
  }else if(s.mode==='fuse'){
   this.powder=mount(powder())
   this.aura=ring(group,.82,.137,0xff481c)
   this.timer=ring(group,1.02,.133,0xffde5d,1,96)
  }else if(s.mode==='ball'){
   this.ball=mount(football())
   this.mark=ring(group,.55,.548,night,.38)
  }else if(s.mode==='beam'){
   const k=new Kit()
   for(let d of [-1,1]){
    k.box(d*3.89,.32,0,6.12,.148,.166,0xff5418,0xffd273)
    k.box(d*3.89,.409,0,6.12,.038,.057,0xffffbf)
    k.box(d*3.89,.064,0,6.12,.014,.335,0xd35823)
    for(let i=0;i<5;i++){
     const x=d*(1.55+i*1.14)
     for(let q of [-1,1])k.line([x+.204*q,.087,d*.23],[x,.087,d*.48],.047,0xffdc67,4)
    }
    k.gem(d*6.912,.359,0,.224,.324,.255,0xffcd39)
   }
   this.sweep=mount(k.mesh(lit,false))
   this.coins=s.coins.map(()=>mount(pearl()))
  }else{
   this.forts=s.forts.map(f=>{
    const base=ring(group,1.694,1.693,0x6a8292,.74)
    const rim=ring(group,1.768,.109,0xffffff)
    const charge=ring(group,1.557,.139,0xffffff,1,80)
    const crown=ring(group,2.171,.116,0xffd24b)
    const k=new Kit()
    k.cyl(f.x,.807,f.z-.69,.305,.237,.3,night,8,0,brass)
    k.cyl(f.x,1.082,f.z-.69,.054,.042,1.415,wood,8)
    k.gem(f.x,2.52,f.z-.69,.096,.117,.096,gold)
    mount(k.mesh())
    const banner=new T.Mesh(new T.BoxGeometry(.831,.51,.052),new T.MeshPhongMaterial({color:milk,flatShading:true}))
    banner.position.set(f.x+.426,2.15,f.z-.69);mount(banner)
    for(const [i,ring] of [base,rim,charge,crown].entries())ring.position.set(f.x,.811+.011*i,f.z)
    return {base,rim,charge,crown,banner}
   })
  }
 }
 update(forecast=null){
  if(this.showdown)return this.showdown.update(forecast)
  const s=this.sim,t=s.elapsed,y=this.y
  if(this.chests)this.chests.forEach(({mesh,base},i)=>{
   const c=s.boxes[i],p=forecast?.j===c.holder?forecast:s.players[c.holder]
   base.visible=!p&&!c.wait;mesh.visible=!c.wait
   if(!p){
    mesh.position.set(c.x,y+.077+.064*Math.sin(t*3+i),c.z);base.position.set(c.x,y+.047,c.z)
    mesh.rotation.y=.27*Math.sin(t*1.56+i);mesh.scale.setScalar(i?.97:1.16)
   }else{
    mesh.position.set(p.x-p.dx*.52,y+.98,p.z-p.dz*.52)
    mesh.rotation.y=p.face;mesh.scale.setScalar(.78)
   }
  })
  if(this.powder){
   const b=s.fuse,p=forecast?.j===b.carrier?forecast:s.players[b.carrier],time=b.until-t
   this.powder.position.set(p.x+.49,y+1.723+.088*Math.sin(t*7),p.z+.28)
   this.powder.rotation.z=.257*Math.sin(t*6)
   this.aura.position.set(p.x,y+.092,p.z)
   this.aura.scale.setScalar(1+.102*Math.cos(t*(time<2?21:8)))
   this.timer.position.set(p.x,y+.116,p.z)
   this.timer.geometry.setDrawRange(0,6*Math.floor(96*time/8))
   this.timer.material.color.set(time<2?0xff4821:0xffda53)
  }
  if(this.ball){
   const b=s.ball
   this.ball.position.set(b.x,y+.454+(b.wait>0?Math.sin(b.wait*PI/1.18)*.932:0),b.z)
   this.ball.rotation.set(b.spin*.7,b.spin*.55,b.spin*.3)
   this.mark.position.set(b.x,y+.065,b.z)
  }
  if(this.sweep){
   this.sweep.position.y=y;this.sweep.rotation.y=-s.beam.a
   this.coins.forEach((v,i)=>{
    const c=s.coins[i];v.visible=!c.wait
    v.position.set(c.x,y+.466+.09*Math.sin(t*3+i),c.z)
    v.rotation.set(.628,.13,Math.sin(t*2+i)*.592)
   })
  }
  if(this.forts)this.forts.forEach(({base,rim,charge,crown,banner},i)=>{
   const f=s.forts[i],owner=s.players[f.owner],taker=s.players[f.taker]
   const col=owner?colors[owner.id]:0xd9e8d6
   base.material.color.set(owner?shade[owner.id]:0x66838c)
   rim.material.color.set(col);banner.material.color.set(col)
   banner.position.y=(owner?2.135:1.46)+.039*Math.sin(5*t+i)
   banner.rotation.y=.21*Math.sin(t*4.32+i)
   crown.visible=s.fortStar===i
   crown.scale.setScalar(1.047+.027*Math.sin(t*5))
   charge.visible=f.meter>0
   if(charge.visible){
    charge.material.color.set(colors[taker.id]);charge.geometry.setDrawRange(0,6*Math.floor(f.meter*80))
   }
  })
 }
}
