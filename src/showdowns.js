import {clamp,S,C,TAU} from './art.js'
const range=(q,p)=>Math.hypot(q.x-p.x,q.z-p.z)
const circle=(a,r)=>({x:C(a)*r,z:S(a)*r})
const target=(g,j)=>g.players[(g.spawnShift+j)%g.players.length]
const nearest=(p,list)=>list.reduce((best,q)=>!best||range(p,q)<range(p,best)?q:best,null)
const gain=(g,p,n)=>{
 p.points+=n
 g.event(n>0?'pickup':'punch',p,p.id,.72)
}
const angle=(g,j)=>-TAU*.25+((j+g.spawnShift)%g.players.length)*TAU/g.players.length
function hit(g,p,q,n){
 if(p.guard)return
 const d=range(p,q)||1
 gain(g,p,-n)
 p.flash=.274;p.stun=.245;p.guard=1.04;p.falls++
 p.vx=(p.x-q.x)/d*7.32;p.vz=(p.z-q.z)/d*7.32
}

// The ripple moves out from the exact position shown in the warning.
// Each ring remembers who crossed it, so a single front cannot score twice.
function spawnPearl(g,j){
 let q
 for(let attempt=0;attempt<24;attempt++){
  q=circle(g.random()*TAU,1.08+Math.sqrt(g.random())*5.31)
  if(g.pearls.every((p,i)=>i===j||range(p,q)>1.78)&&g.players.every(p=>range(p,q)>1.77))break
 }
 return {...q,wait:0}
}
function startKraken(g){
 g.pearls=[];g.waves=[];g.nextWave=1;g.strikes=0
 for(let i=0;i<5;i++)g.pearls.push(spawnPearl(g,i))
 for(const p of g.players)Object.assign(p,circle(angle(g,p.j),4.4),{jumps:0})
}
function kraken(g,dt){
 const k=g.elapsed/g.length
 if(g.elapsed>=g.nextWave){
  const n=g.strikes++,p=target(g,n),rand=g.random
  const spread=n%4===3?{x:0,z:0}:{x:p.x+p.vx*.29+rand()*1.4-.7,z:p.z+p.vz*.29+rand()*1.4-.7}
  const a=Math.atan2(spread.z,spread.x),r=Math.min(Math.hypot(spread.x,spread.z),4.94)
  const delay=1.27-.42*k-.044*g.level
  g.waves.push({...circle(a,r),age:-delay,delay,speed:4.54+1.53*k+.15*g.level,hit:0,radius:0})
  g.nextWave=g.elapsed+3.16-1.38*k-.073*g.level
 }
 for(const v of g.waves){
  const before=v.age
  v.age+=dt
  if(v.age<0)continue
  if(before<0)g.event('burst',v,-1,1.06)
  v.radius=.94+v.speed*v.age
  for(const p of g.players){
   const bit=1<<p.j
   if(v.hit&bit)continue
   const d=range(p,v)
   if(before<0&&d<=1.26){
    v.hit|=bit;hit(g,p,v,2)
   }else if(d<=v.radius+.17){
    v.hit|=bit
    if(p.y>.42){p.jumps++;gain(g,p,1)}
    else hit(g,p,v,2)
   }
  }
 }
 g.waves=g.waves.filter(v=>v.radius<10.36)
 for(let i=0;i<g.pearls.length;i++){
  const q=g.pearls[i]
  if(q.wait>0){q.wait-=dt;if(q.wait<=0)g.pearls[i]=spawnPearl(g,i);continue}
  const p=nearest(q,g.players)
  if(range(p,q)<.654&&!p.stun){gain(g,p,3);q.wait=1.77;p.wins++}
 }
}
function hunt(g,p,r,easy,hard){
 let goal=nearest(p,g.pearls.filter(c=>c.wait<=0))||circle(angle(g,p.j)+g.elapsed*.26,3.8)
 let tap=false
 for(const q of g.waves){
  if(q.hit&(1<<p.j))continue
  const d=range(p,q)
  if(q.age<0&&d<1.78){
   const a=d<.02?r()*TAU:Math.atan2(p.z-q.z,p.x-q.x)
   goal={x:p.x+2.7*C(a),z:p.z+2.7*S(a)}
  }
  const time=(d-Math.max(.94,q.radius)-.17)/q.speed+Math.max(0,-q.age)
  if(d<9.92&&time>-.08&&time<(hard?.39:easy?.21:.325)&&(!easy||r()>.36))tap=true
 }
 return {goal,tap}
}

// A closed circuit. Each boat keeps its own ordered sequence of marks.
// The three start lanes converge on the first mark after the gun.
function startRegatta(g){
 g.course=[[1.24,5.08],[7.72,4.38],[10.07,-.63],[6.79,-4.73],[-.59,-5.24],[-7.6,-4.32],[-10.17,.12],[-7.05,4.52]].map(([x,z])=>({x,z}))
 g.reefs=[[-5.7,.1,1.332],[-1.85,-.37,1.9],[1.53,.29,1.63],[5.87,-.51,1.48]].map(([x,z,r])=>({x,z,r}))
 for(const p of g.players){
  const row=((p.j+g.spawnShift)%g.players.length)-(g.players.length-1)*.5
  Object.assign(p,{x:-3.86,z:5.08+row*1.41,dx:1,dz:0,face:Math.PI*.5,gate:0,lap:0})
 }
}
function sail(g){
 for(const p of g.players){
  const q=g.course[p.gate]
  if(range(q,p)<1.76){
   p.wins++;p.gate=(p.gate+1)%g.course.length
   if(!p.gate){p.lap++;g.event('good',p,p.id)}
   gain(g,p,p.gate?1:4)
  }
 }
}
function helm(g,p,r,easy,hard){
 const q=g.course[p.gate],next=g.course[(p.gate+1)%g.course.length]
 const d=range(p,q)
 const cut=(hard?.155:easy?.025:.085)*clamp((5.56-d)*.37,0,1)
 const goal={x:q.x+(next.x-q.x)*cut,z:q.z+(next.z-q.z)*cut}
 for(const reef of g.reefs){
  if(range(p,reef)<reef.r+.91){
   goal.z+=Math.sign(p.z-reef.z||1)*1.6
  }
 }
 return {goal,tap:d>4.18&&r()<(hard?.93:easy?.19:.51)}
}

// Falling stars have a short landing warning and a finite time on the ground.
// Sum every magnetic force before integrating a drop, including opposing pulls.
function meteor(g,j,landed=false){
 const r=g.random
 const x=(r()*2-1)*(g.w-.84),z=(r()*2-1)*(g.h-.82)
 const kind=!landed&&j%4===2?'bomb':j%7===0?'gold':'blue'
 return {x,z,age:landed?0:-.86,vx:0,vz:0,kind}
}
function startStars(g){
 g.drops=[];g.spawned=0;g.nextStar=.18
 for(let j=0;j<7;j++)g.drops.push(meteor(g,g.spawned++,true))
 for(const p of g.players)p.magnet=0
}
function stars(g,dt){
 if(g.elapsed>=g.nextStar){
  if(g.drops.length<30)g.drops.push(meteor(g,g.spawned++))
  g.nextStar=g.elapsed+.452-.164*g.elapsed/g.length
 }
 for(const q of g.drops){
  q.age+=dt
  if(q.age<0)continue
  let ax=0,az=0
  for(const p of g.players)if(p.magnet&&!p.stun){
   const d=range(p,q)
   if(d<3.86&&d>.01){
    ax+=27.2*(p.x-q.x)/d;az+=27.2*(p.z-q.z)/d
   }
  }
  q.vx+=dt*(ax-q.vx*2.85);q.vz+=dt*(az-q.vz*2.85)
  q.x=clamp(q.x+dt*q.vx,-g.w+.21,g.w-.21)
  q.z=clamp(q.z+dt*q.vz,-g.h+.21,g.h-.21)
  const p=nearest(q,g.players)
  if(range(p,q)<.673&&!p.stun){
   if(q.kind==='bomb'){
    g.event('burst',q,-1,.76);hit(g,p,q,3)
   }else{gain(g,p,q.kind==='gold'?4:1);p.wins++}
   q.age=20
  }
 }
 g.drops=g.drops.filter(q=>q.age<(q.kind==='bomb'?5.77:6.66))
}
function gather(g,p,r,easy,hard){
 let goal=circle(g.elapsed+angle(g,p.j),2.88),best=-Infinity
 let close=0,risk=0
 for(const q of g.drops){
  const d=range(q,p)
  if(q.kind==='bomb'){
   if(d<=3.97&&q.age>-.46)risk++
   continue
  }
  const v=(q.kind==='gold'?4:1)/(d+1.76)+r()*(easy?.39:hard?.017:.123)
  if(v>best){best=v;goal=q}
  if(d<3.77&&q.age>-.3)close+=q.kind==='gold'?3:1
 }
 const bomb=nearest(p,g.drops.filter(q=>q.kind==='bomb'&&q.age>-.26))
 if(bomb&&range(p,bomb)<(hard?1.52:1)&&!easy){
  goal={x:p.x+(p.x-bomb.x)*2.5,z:p.z+(p.z-bomb.z)*2.5}
 }
 return {goal,tap:close>=2&&(!risk||easy&&r()<.4||!hard&&close>4)}
}
export const showdowns={
 kraken:{init:startKraken,run:kraken,bot:hunt,rule:g=>'Жемчуг +3 · прыжок +1 · волна −2',score:p=>'Прыжки · '+p.jumps},
 regatta:{init:startRegatta,run:sail,bot:helm,rule:g=>'Буи по стрелкам · полный круг +3',score:p=>'Круги · '+p.lap+'  ·  Буй '+(p.gate+1)},
 stars:{init:startStars,run:stars,bot:gather,rule:g=>'Синяя +1 · золотая +4 · бомба −3',score:p=>p.magnet?'Магнит!':'Звёзды · '+p.wins}
}
