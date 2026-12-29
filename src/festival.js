import {showdowns} from './showdowns.js'
// The same fixed-step simulation runs on the leader, spectators and replays.
// Positions use the deck's X/Z plane. Each mode only consumes the seeded RNG.
import {TAU,clamp} from './art.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const circle=(angle,r)=>({x:Math.cos(angle)*r,z:Math.sin(angle)*r})
const target=(g,i)=>g.players[(i+g.spawnShift)%g.players.length]
const nearest=(p,items)=>items.reduce((b,x)=>!b||dist(p,x)<dist(p,b)?x:b,null)
const cycle=(g,n)=>g.stepIndex%n===0
const add=(g,p,n)=>{
 p.points+=n
 if(n>0)g.event('pickup',p,p.id,.72)
}
export const festival={
 cargo:[8.7,5.55,.427,5.23,1.32,48],
 fuse:[8.5,5.48,.444,5.69,1.54,48],
 ball:[6.47,6.47,.485,5.7,.76,54],
 beam:[7.0,7.0,.41,5.3,.77,46],
 forts:[8.62,5.65,.477,5.17,1.46,48],
 kraken:[7.26,7.26,.396,5.34,.754,49],
 regatta:[12.32,7.36,.593,6.34,1.71,58],
 stars:[8.52,5.54,.389,5.35,2.77,46]
}
export const roundDeck=m=>m==='ball'||m==='beam'||m==='kraken'
function angle(g,i){return -Math.PI/2+((i+g.spawnShift)%g.players.length)*TAU/g.players.length}
function home(g,i){
 const a=angle(g,i)
 return {x:Math.cos(a)*(g.players.length===2?4.6:7.32),z:Math.sin(a)*(g.players.length===2?3.7:4.19),a}
}
function setBall(g){
 const b=g.ball
 Object.assign(b,{x:0,z:0,vx:0,vz:0,last:-1,wait:g.stepIndex?1.18:.24})
 for(const p of g.players){
  const pos=circle(angle(g,p.j),4.13)
  Object.assign(p,pos,{vx:0,vz:0,dash:0,cool:0,dx:-pos.x/4.13,dz:-pos.z/4.13})
 }
}
function placeCoin(g){
 for(let attempt=0;attempt<36;attempt++){
  let point=circle(g.random()*TAU,2.52+g.random()*3.43)
  if(g.coins.every(c=>dist(point,c)>1.87)&&g.players.every(p=>dist(p,point)>1.19))return point
 }
 return circle(g.random()*TAU,4.2)
}
export function prepare(g){
 if(showdowns[g.mode])return showdowns[g.mode].init(g)
 const m=g.mode
 if(m==='cargo'){
  g.ports=g.players.map(p=>home(g,p.j))
  g.boxes=[{x:0,z:0,value:5},{x:-2.42,z:-1.6,value:3},{x:2.42,z:-1.6,value:3},{x:0,z:2.81,value:3}].map(c=>({...c,holder:-1,wait:0}))
  for(const p of g.players){Object.assign(p,g.ports[p.j]);p.carry=-1}
 }else if(m==='fuse'){
  g.fuse={carrier:g.spawnShift,until:8,cool:.6,round:0,hits:0}
 }else if(m==='ball'){
  g.goals=g.players.map(p=>({a:angle(g,p.j),...circle(angle(g,p.j),g.w),id:p.id,j:p.j}))
  g.ball={spin:0};setBall(g)
 }else if(m==='beam'){
  g.beam={a:Math.PI*.326,speed:1.04}
  g.coins=[]
  for(let i=0;i<5;i++)g.coins.push({...placeCoin(g),wait:0})
  for(const p of g.players)Object.assign(p,circle(angle(g,p.j),4.17),{beamLock:0})
 }else if(m==='forts'){
  g.forts=[[-5,-1.75],[5,-1.75],[0,2.28]].map(([x,z])=>({x,z,owner:-1,taker:-1,meter:0,active:false}))
  g.fortStar=Math.floor(g.random()*3)
  for(const p of g.players)Object.assign(p,home(g,p.j))
 }
}
export function fence(g,p){
 if(!roundDeck(g.mode))return false
 let r=Math.hypot(p.x,p.z)
 const max=g.w-g.radius,min=g.mode==='beam'?1.04:0
 if(r>max||r<min){
  const adjusted=clamp(r,min,max)
  if(r<.00001){p.x=min;p.z=0}
  else {p.x*=adjusted/r;p.z*=adjusted/r}
 }
 return true
}
function hit(g,a,b){
 if(b.guard||b.stun||b.dash||!a.dash||a.stun)return
 const d=dist(a,b)||1
 b.stun=.265;b.guard=1.04;b.flash=.24;b.vx=(b.x-a.x)/d*11.36;b.vz=(b.z-a.z)/d*11.36
 a.dash=0;a.vx*=.3;a.vz*=.3
 g.event('punch',b,a.id)
 if(g.mode==='cargo'&&a.carry<0&&b.carry>=0){
  a.carry=b.carry;g.boxes[a.carry].holder=a.j;b.carry=-1;a.guard=.63
  g.event('good',a,a.id)
 }
}
export function contact(g,a,b){
 if(g.mode==='cargo'||g.mode==='forts'){hit(g,a,b);hit(g,b,a)}
}
function cargoStep(g,dt){
 for(const [i,c] of g.boxes.entries()){
  if(c.wait){
   c.wait=Math.max(0,c.wait-dt)
   if(!c.wait){
    let a=g.random()*TAU
    c.x=Math.cos(a)*3.27;c.z=Math.sin(a)*2.02
    if(!i){c.x=0;c.z=0}
   }
   continue
  }
  if(c.holder===-1){
   const q=nearest(c,g.players.filter(p=>p.carry<0&&!p.stun))
   if(q&&dist(q,c)<.88){
    q.carry=i;c.holder=q.j;g.event('pickup',q,q.id,.46)
   }
  }else{
   const p=g.players[c.holder]
   if(dist(p,g.ports[p.j])<1.38){
    add(g,p,c.value);p.wins++;p.carry=-1
    c.holder=-1;c.wait=c.value===5?3.2:1.82
   }
  }
 }
}
function fuseStep(g,dt){
 const b=g.fuse,p=g.players[b.carrier]
 b.cool=Math.max(0,b.cool-dt)
 if(g.elapsed>=b.until){
  for(const q of g.players)if(q!==p)add(g,q,2)
  p.stun=.43;p.flash=.48;p.falls++;g.event('burst',p,-1,1.9)
  b.round++;b.until+=8;b.cool=1
  b.carrier=target(g,b.round).j
  return
 }
 if(!b.cool){
  const q=nearest(p,g.players.filter(q=>q!==p))
  if(dist(p,q)<1.056){
   b.carrier=q.j;b.cool=.94;b.hits++
   p.dash=0;p.guard=.54;p.cool=Math.min(.48,p.cool)
   q.flash=.16;g.event('fire',q,q.id,.8)
  }
 }
}
function ballStep(g,dt){
 const b=g.ball
 if(b.wait>0){b.wait=Math.max(0,b.wait-dt);return}
 for(const p of g.players){
  const d=dist(b,p),touch=g.radius+.444
  if(d>(p.dash?touch+.16:touch))continue
  let nx=d?(b.x-p.x)/d:p.dx,nz=d?(b.z-p.z)/d:p.dz
  const hard=p.dash>0
  b.x=p.x+nx*(touch+.008);b.z=p.z+nz*(touch+.008)
  const impulse=(p.vx-b.vx)*nx+(p.vz-b.vz)*nz
  if(impulse<0&&!hard)continue
  if(hard){
   let x=p.dx*.63+nx*.37,z=p.dz*.63+nz*.37
   const goal=nearest({x:b.x+x*7,z:b.z+z*7},g.goals.filter(k=>k.j!==p.j))
   const r=dist(goal,b)||1,tx=(goal.x-b.x)/r,tz=(goal.z-b.z)/r
   if(x*tx+z*tz>.725){x=x*.21+tx*.79;z=z*.21+tz*.79}
   const speed=15.96/(Math.hypot(x,z)||1)
   b.vx=x*speed;b.vz=z*speed;p.dash=0;p.vx*=.16;p.vz*=.16
   g.event('fire',b,p.id)
  }else{
   b.vx+=nx*(1.72*impulse+.29);b.vz+=nz*(1.72*impulse+.29)
  }
  b.last=p.j
 }
 const speed=Math.hypot(b.vx,b.vz),friction=Math.min(1,17.65/(speed||1))*Math.exp(-dt*.51)
 b.vx*=friction;b.vz*=friction;b.x+=b.vx*dt;b.z+=b.vz*dt;b.spin+=speed*dt*2.3
 const d=Math.hypot(b.x,b.z)
 if(d>=g.w-.29){
  const x=b.x/d,z=b.z/d
  const goal=g.goals.find(k=>(k.x*x+k.z*z)/g.w>Math.cos(.342))
  if(goal){
   const q=g.players[goal.j]
   if(b.last>=0&&b.last!==goal.j){const author=g.players[b.last];add(g,author,3);author.wins++}
   q.points--;q.falls++;q.flash=.53
   g.event('burst',goal,q.id,1.33);setBall(g);return
  }
  b.x=x*(g.w-.31);b.z=z*(g.w-.31)
  const bounce=Math.max(0,b.vx*x+b.vz*z)*1.864
  b.vx-=x*bounce;b.vz-=z*bounce
 }
}
function beamStep(g,dt){
 const b=g.beam
 b.speed=1.054+.115*g.level+1.248*g.elapsed/g.length
 b.a+=b.speed*dt
 const nx=Math.cos(b.a),nz=Math.sin(b.a)
 for(const p of g.players){
  const gap=Math.abs(p.x*nz-p.z*nx)
  if(gap<.446&&p.beamLock<=g.elapsed){
   p.beamLock=g.elapsed+.91
   if(p.y>.46){add(g,p,1);p.wins++}
   else{
    p.points-=2;p.flash=.49;p.stun=.255;p.falls++;p.vx=-p.z*.84;p.vz=p.x*.84
    g.event('punch',p,p.id,.72)
   }
  }
 }
 for(const c of g.coins){
  if(c.wait){
   c.wait=Math.max(0,c.wait-dt)
   if(!c.wait)Object.assign(c,placeCoin(g))
  }else{
   const q=nearest(c,g.players)
   if(dist(q,c)<.784&&!q.stun){add(g,q,2);c.wait=1.72}
  }
 }
}
function fortsStep(g,dt){
 if(cycle(g,800))g.fortStar=(g.fortStar+1)%3
 for(const [j,f] of g.forts.entries()){
  const inRange=g.players.filter(p=>dist(p,f)<1.76&&!p.stun)
  const challenger=inRange.length===1?inRange[0].j:-1
  f.active=challenger>=0&&challenger!==f.owner
  if(f.active){
   if(challenger!==f.taker){f.taker=challenger;f.meter=0}
   f.meter+=dt/.82
   if(f.meter>=1){
    f.owner=challenger;f.meter=0;f.active=false;g.players[f.owner].wins++
    g.event('pickup',f,g.players[f.owner].id,1)
   }
  }else f.meter=Math.max(0,f.meter-dt*1.25)
  if(f.owner>=0&&cycle(g,100))g.players[f.owner].points+=j===g.fortStar?2:1
 }
}
const run={cargo:cargoStep,fuse:fuseStep,ball:ballStep,beam:beamStep,forts:fortsStep}
export function festivalStep(g,dt){(showdowns[g.mode]?.run||run[g.mode])(g,dt)}
export function statusLine(g){
 if(showdowns[g.mode])return showdowns[g.mode].rule(g)
 switch(g.mode){
 case 'cargo':return 'Груз в свой круг · +3 / +5'
 case 'ball':return g.ball.wait>.12?'Мяч в центре!':'Гол +3 · пропустил −1'
 case 'beam':return 'Прыжок +1 · монета +2'
 case 'forts':return 'Золотой форт ×2 · '+(8-Math.floor(g.elapsed)%8)+' с'
 case 'fuse':return 'Ядро у №'+(g.players[g.fuse.carrier].id+1)+' · '+Math.max(0,g.fuse.until-g.elapsed).toFixed(1)+' с'
 default:return ''
 }
}
export function ledger(g,p){
 if(showdowns[g.mode])return showdowns[g.mode].score(p)
 switch(g.mode){
 case 'cargo':return p.carry<0?'За грузом':'В порт +'+g.boxes[p.carry].value
 case 'fuse':return g.fuse.carrier===p.j?'Горит!':'Очки'
 case 'ball':return 'Голы · '+p.wins
 case 'beam':return 'Прыжки · '+p.wins
 case 'forts':return 'Форты · '+g.forts.filter(f=>f.owner===p.j).length
 }
}
// Bot reaction delay, aim and choice of target scale with the difficulty.
export function navigate(g,p){
 if(p.out||p.dash||p.stun||g.elapsed<(p.brainAt||0))return
 const r=g.random,hard=g.aiLevel===2,easy=!g.aiLevel
 p.brainAt=g.elapsed+(easy?.26:hard?.074:.137)+r()*(easy?.174:.077)
 const other=g.players.filter(q=>q!==p)
 const enemy=nearest(p,other)
 let goal={x:0,z:0},tap=false
 if(showdowns[g.mode])({goal,tap}=showdowns[g.mode].bot(g,p,r,easy,hard))
 else switch(g.mode){
 case 'cargo':{
  const open=g.boxes.filter(c=>c.holder<0&&!c.wait)
  const thief=nearest(p,other.filter(q=>q.carry>=0&&!q.guard))
  if(p.carry>=0)goal=g.ports[p.j]
  else if(thief&&(!open.length||dist(p,thief)<(hard?4:2.5)))goal=thief
  else if(open.length)goal=nearest(p,open)
  tap=(dist(p,goal)>2.58||thief===goal)&&r()<.86
  break
 }
 case 'fuse':{
  const carrier=g.players[g.fuse.carrier]
  if(carrier===p){
   goal={x:enemy.x+enemy.vx*.149,z:enemy.z+enemy.vz*.149}
   tap=dist(p,enemy)<4.41&&g.fuse.cool<.185
  }else{
   let best=-Infinity
   for(let j=0;j<12;j++){
    const v=circle(j*TAU/12,3.54),point={x:clamp(p.x+v.x,-g.w+.6,g.w-.6),z:clamp(p.z+v.z,-g.h+.6,g.h-.6)}
    const score=dist(carrier,point)+.373*dist(p,point)-Math.hypot(point.x,point.z)*.182+r()*.62
    if(score>best){best=score;goal=point}
   }
   tap=dist(carrier,p)<3.62&&dist(p,goal)>2
  }
  break
 }
 case 'ball':{
  const b=g.ball,opponents=g.goals.filter(k=>k.j!==p.j)
  const gate=nearest(b,opponents),d=dist(gate,b)||1,nx=(gate.x-b.x)/d,nz=(gate.z-b.z)/d
  const side=(b.x-p.x)*nx+(b.z-p.z)*nz
  const near=dist(p,b)<1.97
  if(near&&(side>.44||Math.hypot(b.x,b.z)>4.47)){
   goal={x:b.x+.37*nx,z:b.z+.37*nz}
   tap=r()<(easy?.45:.91)
  }else{
   const lead=clamp(dist(p,b)/g.speed,0,.24)
   goal={x:b.x+b.vx*lead-.88*nx,z:b.z+b.vz*lead-.88*nz}
   if(dist(p,goal)<.63)goal=b
  }
  break
 }
 case 'beam':{
  const prizes=g.coins.filter(c=>!c.wait)
  goal=nearest(p,prizes)||circle(g.beam.a+1.52,4.52)
  const angle=(Math.atan2(p.z,p.x)-g.beam.a+Math.PI*100)%Math.PI
  tap=(angle/g.beam.speed<(hard?.44:.355)||angle>Math.PI-.09)&&r()>(easy?.28:.062)
  break
 }
 case 'forts':{
  let best=-Infinity
  for(const [j,f] of g.forts.entries()){
   const contested=other.some(q=>dist(q,f)<1.76)
   const priority=(f.owner===p.j?(contested?4:-6):4)+(g.fortStar===j?2.45:0)+(f.active&&f.taker===p.j?3:0)-dist(p,f)*.524+r()*.55
   if(priority>best){best=priority;goal=f}
  }
  if(dist(enemy,p)<2.33&&dist(enemy,goal)<2.383){goal=enemy;tap=true}
  else tap=dist(p,goal)>3.06&&r()<.65
  break
 }
 }
 const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz)
 p.pressed.clear()
 if(d>.195){
  if(Math.abs(dx)>d*.387)p.pressed.add(dx<0?1:3)
  if(Math.abs(dz)>d*.387)p.pressed.add(dz<0?0:2)
 }
 p.tap=tap&&!p.cool&&(!easy||r()>.152)
}
