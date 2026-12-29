import {SAILS,sailId} from './crews.js'
import * as T from 'three'
import {Kit,paint,PI,TAU,S,C,plank,edge,timber,sail,brass,flag,randgen,clamp} from './art.js'

const teams=[0xff5740,0x24dbec,0xffc42c],navy=0x203050,copper=0xc9792e,gold=0xffdb70
const xy=(a,r,y)=>[r*C(a),y,r*S(a)]
function band(k,r,w,y,c,n=64){
 for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n
  k.quad(xy(a,r,y),xy(b,r,y),xy(b,r-w,y),xy(a,r-w,y),c)
 }
}
function compass(k,y,r,ink){
 for(let i=0;i<8;i++){
  const a=TAU*i/8,b=r*(i%2?.56:1),v=xy(a,b,y)
  k.tri([0,y,0],v,xy(a+PI/8,r*.202,y),ink)
  k.tri([0,y,0],v,xy(a-PI/8,r*.202,y),ink,.68,.77,.61)
 }
}
function basin(k,g){
 const r=g.w
 k.cyl(0,-.35,0,r+.18,r+.2,1.02,0x603042,48,0,0x282447)
 k.cyl(0,.66,0,r+.18,r+.24,.078,0xc2833b,48,0,0x773945)
 // Concentric planks with radial brass seams.
 for(let j=0;j<7;j++){
  const n=8+j*4,outer=1.008+j*.98
  for(let i=0;i<n;i++){
   const a=(i+(j%2)*.49)*TAU/n,b=a+TAU/n-.0056
   for(let p=0;p<4;p++){
    let lo=a+p*(b-a)/4,hi=lo+(b-a)/4
    k.quad(xy(lo,outer,.744),xy(hi,outer,.744),xy(hi,outer-.965,.744),xy(lo,outer-.965,.744),
     [0x96534f,0x9d5951,0xa96553,0xab6253][(j+i*7)%4])
   }
  }
 }
 for(const v of [3.7,6.65,7,7.23])band(k,v,v>7?.12:.044,.751,v>7?gold:brass)
 compass(k,.755,3.54,0x633f56);band(k,1.28,.049,.759,0xf2ab5d,24)
 for(let j=0;j<32;j++)k.sub(0,0,0,j*PI/16,1,()=>{
  k.cyl(7.21,0,0,.197,.167,.95,timber,7,0,plank)
  k.cyl(7.21,.812,0,.185,.179,.095,copper,7,0,edge)
  if(j%4===0){
   k.box(6.39,.76,0,.332,.019,.082,gold)
   k.gem(7.212,1.04,0,.111,.24,.111,0x43f3e7)
  }
 })
}
function starDeck(k,g){
 const rnd=randgen(140)
 for(let i=-8;i<=8;i++)for(let j=-5;j<=5;j++){
  const base=(i+j)%2?0x314670:0x28446c
  k.box(i,.646,j,.979,.204,.979,0x162542,base)
  if(rnd()<.48){
   const u=i+rnd()*.6-.3,v=j+rnd()*.52-.26
   k.gem(u,.75,v,.035+rnd()*.049,.017,.041,0xc2b0ff)
  }
 }
 for(const r of [2.78,2.95,4.3,4.39])band(k,r,.026,.754,0x9a8ad1)
 compass(k,.758,2.66,0x595c9d)
 for(const d of [-1,1]){
  k.box(0,.739,d*5.42,16.92,.075,.115,brass,edge)
  k.box(d*8.46,.739,0,.129,.072,10.91,brass,edge)
  for(const z of [-4.96,0,4.96]){
   const x=d*8.73
   k.cyl(x,.235,z,.35,.21,1.37,navy,8)
   k.cyl(x,1.29,z,.298,.352,.23,brass,8)
   k.gem(x,1.86,z,.246,.546,.246,0x87edff)
   for(let j=0;j<5;j++)k.gem(x-.27*d,1.45+j*.24,z+.32*S(j*1.6),.046,.078,.051,0x9b69f8)
  }
 }
}
function track(k,g){
 for(let i=0;i<g.course.length;i++){
  const q=g.course[i],next=g.course[(i+1)%g.course.length],prev=g.course[(i+g.course.length-1)%g.course.length]
  const yaw=Math.atan2(next.x-prev.x,next.z-prev.z)
  const r=Math.hypot(next.x-q.x,next.z-q.z)
  for(const sign of [-1,1])k.sub(q.x,0,q.z,yaw,1,()=>{
   k.cyl(sign*1.79,-.08,0,.323,.269,.55,0xee6a32,8)
   k.cyl(sign*1.79,.325,0,.291,.245,.201,sail,8)
   k.cyl(sign*1.79,.531,0,.23,.053,.33,0xea573d,8)
   k.cyl(sign*1.79,.68,0,.037,.036,.968,navy,6)
   flag(k,sign*1.79,1.636,0,sign*.59,.36,i===7?edge:sail)
  })
  k.sub(q.x,0,q.z,Math.atan2(next.x-q.x,next.z-q.z),1,()=>{
   for(const z of [r*.43,r*.54]){
    for(const d of [-1,1])k.line([d*.523,.122,z-.23],[0,.122,z+.213],.087,0xffedb1,4)
   }
  })
 }
 for(const reef of g.reefs){
  const {x,z,r}=reef
  k.cyl(x,-.38,z,r*1.084,r,.612,0x8c7456,10,0,0xffdb84)
  k.gem(x,.192,z,r*.908,1.89,r*.772,0x555264,x)
  k.gem(x-.26,.336,z+.26,r*.692,1.22,r*.76,0x748648,z)
  for(let j=0;j<5;j++)k.gem(x+.72*r*C(j),.276,z+.76*r*S(j),.318,.54,.324,0x488447,x+j)
 }
 for(let i=0;i<=24;i++)for(const d of [-1,1]){
  let x=i-12
  k.cyl(x,-.04,7.42*d,.174,.149,.38,i%2?0xe94932:sail,7)
  if(i<15)k.cyl(d*12.32,-.04,i-7,.164,.13,.43,i%2?0xe94932:sail,7)
 }
}
export function showdownFloor(k,g){
 if(g.mode==='regatta')track(k,g)
 else if(g.mode==='kraken')basin(k,g)
 else if(g.mode==='stars')starDeck(k,g)
 else return false
 return true
}
export function racer(id,sailStyle){
 const k=new Kit(),hue=teams[id],root=new T.Group(),body=new T.Group()
 root.add(body)
 const v=[[-.457,-.768],[.457,-.768],[.508,.19],[.367,.709],[0,1.142],[-.367,.709],[-.508,.19]]
 const level=(y,f)=>v.map(([x,z])=>[x*f,y+Math.max(0,z)*.131,z*f])
 k.shape(level(-.16,.83),level(.235,1.046),navy)
 k.shape(level(.229,1.046),level(.439,1.04),hue,sail)
 k.shape(level(.447,1.039),level(.492,1.026),brass,hue)
 k.box(0,.542,-.159,.703,.192,.818,navy)
 k.box(0,.684,-.136,.604,.112,.693,0x66afce,0x386887)
 k.box(0,.776,-.167,.649,.114,.547,hue,sail)
 k.cyl(0,.746,-.316,.035,.032,.784,timber,5)
 flag(k,0,1.5,-.316,.613,.372,sailStyle?SAILS[sailId(sailStyle)].flag:hue)
 for(const d of [-1,1]){
  k.box(.29*d,.412,-.673,.164,.18,.575,navy,brass)
  k.gem(d*.27,.392,-.989,.085,.089,.224,0x68f9ff)
 }
 k.tri([-.216,.607,.417],[.216,.607,.417],[0,.656,.922],sail)
 body.add(k.mesh(paint,false));return {root,body,arm:[],feet:[]}
}

function monster(){
 const k=new Kit(),skin=0x8744b2,plum=0x573071,pink=0xf685ae
 k.cyl(0,-.3,0,1.46,2.12,2.84,skin,14)
 k.cyl(0,2.54,0,2.12,1.61,1.28,skin,14)
 k.cyl(0,3.82,0,1.61,.71,.46,0xab63ca,14)
 for(const d of [-1,1]){
  k.sub(.752*d,2.33,1.68,d*.24,1,()=>{
   k.line([0,0,0],[0,0,.391],.61,plum,12,.54)
   k.line([0,0,.405],[0,0,.457],.44,0xffdf55,12)
   k.gem(-.088*d,0,.491,.111,.332,.084,0x291937)
   k.gem(-.113*d,.17,.549,.062,.059,.051,sail)
   k.line([-.566*d,.326,.403],[.583*d,.65,.38],.155,plum,8)
  })
  for(let i=0;i<3;i++){
   const x=d*(1.44+.219*i)
   k.gem(x,2.795-i*.49,1.15,.151,.22,.11,pink)
  }
  for(let j=0;j<3;j++){
   let point=[d*.854,1.5,.57]
   for(let n=1;n<9;n++){
    const a=n*.51+j*.97,tip=[d*(.881+n*.59+j*.76),.44+S(a)*(1.12+j*.23),C(a)*.67+.1-j*.74]
    k.line(point,tip,.598-n*.051,skin,8,.55-n*.052)
    if(tip[1]>.33)k.gem(tip[0],tip[1],tip[2]+.49-n*.047,.144,.171,.128,pink)
    point=tip
   }
  }
 }
 k.gem(0,1.21,1.87,.46,.554,.332,0x301b49)
 k.gem(0,1.21,2.084,.24,.306,.19,pink)
 for(let j=0;j<7;j++)k.gem((j-3)*.366,3.421+.206*C(j),1.586,.117,.127,.146,0xd78de2)
 return k.mesh(paint,false)
}
function tentacle(){
 const k=new Kit()
 let from=[0,-.25,0]
 for(let j=0;j<10;j++){
  const tip=[.12*S(j*.6)+Math.max(j-5,0)**2*.048,.34*j,.072*j]
  k.line(from,tip,.571-.046*j,0x83409f,10,.53-.047*j)
  k.gem(tip[0],tip[1],tip[2]+.52-.046*j,.157-.008*j,.131,.086,0xff949d)
  from=tip
 }
 return k.mesh(paint,false)
}
function star(kind){
 const k=new Kit(),bomb=kind==='bomb'
 if(bomb){
  k.cyl(0,-.314,0,.12,.348,.277,0x1e1d3b,9)
  k.cyl(0,-.037,0,.348,.239,.303,0x34223e,9)
  k.cyl(0,.246,0,.128,.116,.156,0xff5d47,8)
  k.gem(.036,.493,0,.106,.166,.11,0xffae38)
  for(let d of [-1,1])for(let f of [-1,1])k.line([-.134,.16*d,.309*f],[.134,-.16*d,.309*f],.046,0xff604f,6)
 }else{
  const c=kind==='gold'?0xffba24:0x43d3fb
  const p=j=>{const a=j*PI/5,r=j%2?.206:.474;return [r*S(a),r*C(a),0]}
  for(let i=0;i<10;i++)for(const d of [-1,1])k.tri(p(i),p(i+1),[0,0,d*.163],i%2?c:kind==='gold'?0xffea71:0x89faff,.79,1,1.25)
 }
 return k.mesh(paint,false)
}
function pearl(){
 const k=new Kit()
 k.gem(0,0,0,.241,.413,.241,0x7affed)
 k.gem(-.062,.104,.192,.065,.093,.062,sail)
 band(k,.326,.056,-.004,brass,16)
 return k.mesh(paint,false)
}
function buoyArrow(){
 const k=new Kit()
 k.tri([-.29,0,-.19],[.29,0,-.19],[0,0,.37],sail)
 return k.mesh(new T.MeshBasicMaterial({side:T.DoubleSide}),false)
}
function slot(o,p){
 o.position.x=p.x;o.position.z=p.z
}
function stripe(gate,parent,q,i){
 const k=new Kit()
 for(let n=0;n<18;n++){
  const p=j=>[C(PI*j/18)*1.733,S(PI*j/18)*1.906+.51,0]
  k.line(p(n),p(n+1),.064,sail,7)
 }
 const m=k.mesh(new T.MeshBasicMaterial({side:T.DoubleSide}),false)
 const prev=gate.course[(i+7)%8],next=gate.course[(i+1)%8]
 m.rotation.y=Math.atan2(next.x-prev.x,next.z-prev.z)
 m.position.set(q.x,0,q.z);parent.add(m)
 return m
}
export class ShowdownArt{
 constructor(group,g,y,ring){
  this.g=g;this.y=y;const mount=m=>{group.add(m);return m}
  if(g.mode==='kraken'){
   this.boss=mount(monster());this.boss.position.set(0,0,-9.6)
   this.pearls=g.pearls.map(()=>({mesh:mount(pearl()),base:ring(group,.457,.053,0x7ef9ff,.84)}))
   this.waves=Array.from({length:3},()=>({
    arm:mount(tentacle()),rim:ring(group,1,.088,0xffb52b),warning:ring(group,1,.998,0xee2035,.62),
    crest:mount(new T.Mesh(new T.TorusGeometry(1,.027,6,78),new T.MeshBasicMaterial({color:0xffe994})))
   }))
  }else if(g.mode==='regatta'){
   this.hoops=g.course.map((q,i)=>stripe(g,group,q,i))
   this.pilots=g.players.map(p=>{
    const arrow=mount(buoyArrow())
    arrow.material.color.set(teams[p.id])
    return {arrow,goal:ring(group,1.12+p.j*.251,.128,teams[p.id]),wake:ring(group,.843,.089,0xaffdff,.6)}
   })
  }else if(g.mode==='stars'){
   const prototypes=[star('blue'),star('gold'),star('bomb')]
   this.treasure=Array.from({length:30},()=>({
    guide:ring(group,.481,.09,0xb5eaff,.77),
    shapes:prototypes.map(o=>mount(o.clone()))
   }))
   this.magnets=g.players.map(p=>[ring(group,1,.032,teams[p.id],.79),ring(group,1,.036,teams[p.id],.94)])
  }
 }
 update(forecast){
  const g=this.g,t=g.elapsed,y=this.y
  if(this.boss){
   this.boss.position.y=.24+.37*S(t*1.62);this.boss.rotation.z=.074*S(t*2.15)
   this.boss.rotation.y=.176*C(t*.93)
   this.pearls.forEach(({mesh,base},i)=>{
    const q=g.pearls[i];base.visible=mesh.visible=q.wait<=0
    if(!base.visible)return
    slot(mesh,q);slot(base,q);base.position.y=y+.026
    mesh.rotation.set(.21*S(i+t),t*3,.16*C(i+t))
    mesh.position.y=y+.617+.091*S(i+4*t)
   })
   this.waves.forEach(({arm,rim,warning,crest},i)=>{
    const q=g.waves[i]
    arm.visible=rim.visible=warning.visible=crest.visible=!!q
    if(!q)return
    for(const o of [arm,rim,warning,crest])slot(o,q)
    const pre=q.age<0
    warning.visible=pre;arm.visible=!pre&&q.age<.882;crest.visible=!pre
    if(arm.visible){
     arm.position.y=y;arm.scale.y=clamp(Math.min(q.age*7.7,(.882-q.age)*3.2),.001,1)
     arm.rotation.y=q.age*4.22
    }
    const r=pre?1.26:q.radius
    rim.material.color.set(pre?0xff4037:0xffa924)
    rim.scale.setScalar(r);rim.position.y=y+.052
    warning.scale.setScalar(r);warning.material.opacity=.356+.293*S(18*t);warning.position.y=y+.043
    if(!pre){
     crest.rotation.x=-PI*.5;crest.scale.set(r,r,3.7);crest.position.y=y+.19
    }
   })
  }
  if(this.hoops){
   this.hoops.forEach((m,j)=>{
    const p=g.players.filter(p=>p.gate===j)
    m.material.color.set(p.length===0?0x85e2e4:p.length===1?teams[p[0].id]:0xffdf5c)
    m.scale.y=p.length?1+.047*S(5*t):.205
    m.scale.z=p.length?1:.473
   })
   this.pilots.forEach(({arrow,goal,wake},i)=>{
    const p=forecast?.j===i?forecast:g.players[i],q=g.course[p.gate],dir=Math.atan2(q.x-p.x,q.z-p.z)
    arrow.position.set(p.x+S(dir)*1.59,.357,p.z+C(dir)*1.59)
    arrow.rotation.y=dir;arrow.scale.setScalar(1.43+.146*S(t*9))
    goal.position.set(q.x,.136+i*.011,q.z)
    wake.position.set(p.x-p.dx*.72,.134,p.z-p.dz*.72);wake.scale.set(1,p.dash?2.16:1.04,1)
   })
  }
  if(this.treasure){
   this.treasure.forEach(({guide,shapes},i)=>{
    const q=g.drops[i]
    guide.visible=!!q
    const id=q?(q.kind==='bomb'?2:q.kind==='gold'?1:0):-1
    shapes.forEach((o,j)=>o.visible=j===id)
    if(!q)return
    const o=shapes[id],age=Math.max(0,-q.age)
    guide.position.set(q.x,y+.045,q.z);guide.material.color.set([0x6fdcff,gold,0xff6a5a][id])
    guide.scale.setScalar(age?1.4+age:1)
    o.position.set(q.x,y+.58+age*age*6.66+.097*S(5*t+i),q.z)
    o.rotation.set(-.86,.46*S(2*t+i),.32*S(3*t+i))
    o.scale.setScalar(id===1?1.23:1)
   })
   this.magnets.forEach((rings,i)=>{
    const p=forecast?.j===i?forecast:g.players[i]
    rings.forEach((m,j)=>{
     m.visible=p.magnet>0
     if(!m.visible)return
     m.position.set(p.x,y+.115+.076*j,p.z)
     m.scale.setScalar(j===0?3.86:Math.max(.05,(p.magnet*2.4)%1)*3.86)
     m.material.opacity=j===0?.73:.97
    })
   })
  }
 }
}
