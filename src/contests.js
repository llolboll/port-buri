import {festival,prepare,festivalStep,contact,navigate,fence} from './festival.js';
import {drive} from './robots.js';
import {clamp,randgen,TAU,C,S} from './art.js';

export const bindings=[['KeyW','KeyA','KeyS','KeyD','KeyQ'],['Digit8','Digit4','Digit5','Digit6','Digit7'],['KeyI','KeyJ','KeyK','KeyL','KeyU']];
export const keyNames=bindings.map(v=>v.map(t=>t.slice(-1)));
export const normalizeKey=key=>key?.replace(/^Numpad([0-9])$/,'Digit$1');
export const modes=['paint','cannon','ice','gates','push',...Object.keys(festival)];
export const duration={paint:40,cannon:52,ice:45,gates:44,push:45,...Object.fromEntries(Object.entries(festival).map(([m,c])=>[m,c[5]]))};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const conf={
 ...festival,
 paint:[8.5,5.5,.319,4.78,1.93],
 cannon:[12.32,7.23,.719,5.94,.52],
 ice:[8.5,5.5,.284,4.75,.727],
 gates:[10,5.78,.372,5.73,.788],
 push:[7.26,7.26,.604,5.71,1.43]
};
const cols=17,rows=11;
export class Contest{
 constructor(type,seed,level,ids,fx=()=>{},aiLevel=1){
  this.aiLevel=aiLevel;
  this.mode=modes[type-3];this.festival=!!festival[this.mode];this.ids=ids;this.seed=seed;this.level=level;this.fx=fx;this.random=randgen(seed);
  this.elapsed=0;this.length=duration[this.mode];this.frac=0;this.done=false;this.events=[];this.stepIndex=0;
  [this.w,this.h,this.radius,this.speed,this.reload]=conf[this.mode];
  this.bullets=[];this.mines=[];this.reefs=[];this.tiles=[];this.gates=[];this.nextGate=.1;this.bonus=null;this.nextGold=1.42;this.disc=this.w;
  this.players=ids.map((id,j)=>({id,j,x:0,z:0,y:0,dx:0,dz:1,vx:0,vz:0,vy:0,face:0,cool:0,dash:0,flash:0,guard:0,stun:0,out:0,run:0,hp:3,
    points:0,falls:0,wins:0,lastBy:-1,lastAt:0,pressed:new Set(),pending:new Set(),tap:false,ground:true,streak:0}));
  this.cols=cols;this.rows=rows;
  if(this.mode==='cannon'){
   this.reefs=[[-6.3,-2.16,1.125],[6.3,-2.16,1.125],[-3.72,2.38,1.158],[3.72,2.38,1.158],[0,-1.03,1.486],[-8.976,2.686,.947],[8.976,2.686,.947]].map(([x,z,r])=>({x,z,r}));
   this.mines=[[-2.8,-3.96],[2.8,-3.96],[-6.425,.675],[6.425,.675],[0,4.13]].map(([x,z])=>({x,z,off:0}))
  }
  if(['paint','ice'].includes(this.mode)){
   for(let z=0;z<rows;z++)for(let x=0;x<cols;x++)this.tiles.push({x:x-8,z:z-5,who:-1,crack:0,missing:0,born:0,stamp:-3,pattern:this.random()})
  }
  this.spawnShift=Math.floor(this.random()*ids.length);
  for(const p of this.players)this.spawn(p,true)
  if(this.festival)prepare(this)
 }
 get remaining(){return Math.max(0,this.length-this.elapsed)}
 get scores(){return this.players.map(p=>p.points)}
 tileAt(x,z){let a=Math.floor(x+8.5),b=Math.floor(z+5.5);return a<0||b<0||a>=cols||b>=rows?null:this.tiles[a+b*cols]}
 event(kind,p,col=-1,amount=1){
  if(this.events.length<110)this.events.push({kind,x:p.x,z:p.z,y:p.y||0,col,amount});
  const sound=({fire:'cannon',burst:'crash',fall:'splash',jump:'jump',dash:'dash',pickup:'coin',punch:'crash'})[kind];
  if(sound)this.fx(sound)
 }
 spawn(p,initial=false){
  const i=(p.j+this.spawnShift)%this.players.length;
  const spawn=this.players.length===2?[[-.757,0],[.757,0]]:[[-.723,.544],[.723,.544],[0,-.726]];
  let [x,z]=spawn[i];x*=this.w;z*=this.h;
  if(this.mode==='cannon'&&this.players.length===3&&i!==2){x=Math.sign(x)*9.574;z=5.26}
  if(this.mode==='gates'){x=this.players.length===2?(i?4:-4):(i-1)*5.5;z=2.81}
  if(this.mode==='push'){let a=TAU*i/this.players.length-.5*Math.PI;x=C(a)*this.disc*.592;z=S(a)*this.disc*.592}
  if(!initial&&this.mode!=='gates'){
   let best=-Infinity;
   for(let k=0;k<52;k++){
    let a=(this.random()-.5)*this.w*1.72,b=(this.random()-.5)*this.h*1.7,t={x:a,z:b};
    if(this.mode==='push'&&Math.hypot(a,b)>this.disc*.582)continue;
    if(this.mode==='cannon'&&(this.reefs.some(v=>dist(t,v)<v.r+1.14)||this.mines.some(v=>!v.off&&dist(t,v)<2.57)))continue;
    if(this.mode==='ice'){let cell=this.tileAt(a,b);if(!cell||cell.missing||cell.crack)continue}
    const value=Math.min(14,...this.players.filter(b=>p!==b&&!b.out).map(w=>dist(w,t)))-Math.hypot(a,b)*.16+this.random();
    if(value>best){best=value;x=a;z=b}
   }
  }
  const r=Math.hypot(x,z)||1;
  Object.assign(p,{x,z,y:0,vx:0,vz:0,vy:0,dx:-x/r,dz:-z/r,face:Math.atan2(-x,-z),stun:0,guard:initial?0:1.55,dash:0,cool:0,out:0,flash:0,hp:3,lastBy:-1,tap:false,ground:true});
  if(this.mode==='ice'&&!initial)for(const t of this.tiles)if(dist(p,t)<1.86){t.missing=0;t.crack=0}
  if(!initial)this.event('rise',p,p.id,1)
 }
 input(code,down,aim){
  const key=normalizeKey(code);
  for(const p of this.players){
   if(p.bot)continue;const k=bindings[p.id].indexOf(key);if(k<0)continue;
   if(down){if(k===4)p.aim=Number.isInteger(aim)&&aim>=0&&aim<360?aim*Math.PI/180:null;if(!p.pressed.has(k)&&k===4)p.tap=true;if(k<4)p.pending.add(k);p.pressed.add(k)}
   else p.pressed.delete(k)
  }
 }
 clear(){for(let p of this.players){p.pressed.clear();p.pending.clear();p.tap=false;p.aim=null}}
 advance(dt){
  this.frac+=dt;const quantum=1/100;
  while(this.frac>=quantum-1e-8&&!this.done){
   this.frac-=quantum;this.stepIndex++;this.elapsed=this.stepIndex*.01;
   this.step(quantum);if(this.remaining<1e-6)this.done=true
  }
  return this.done
 }
 fall(p,attacker=null){
  if(p.out)return;
  p.out=1.217;p.falls++;p.stun=0;p.dash=0;p.tap=false;
  this.event('fall',p,p.id);
  if(this.mode==='ice')p.points-=4;
  if(this.mode==='push'){
   if(p.lastBy>=0&&this.elapsed-p.lastAt<3.45){let q=this.players[p.lastBy];q.points+=3;q.wins++;this.event('pickup',q,q.id)}
   p.points-=1
  }
  if(this.mode==='cannon'&&attacker&&attacker!==p){attacker.points+=2;attacker.wins++}
 }
 damage(p,attacker,dx,dz){
  if(p.out||p.guard>0)return;
  const n=Math.hypot(dx,dz)||1;
  p.vx+=dx/n*6;p.vz+=dz/n*6;p.stun=.135;p.flash=.256;p.guard=.695;p.hp--;
  if(attacker&&attacker!==p)attacker.points++;
  this.event('burst',p,p.id,.67);
  if(p.hp<=0)this.fall(p,attacker)
 }
 fire(p){
  let dx=p.dx,dz=p.dz,best=.927;
  for(let v of this.players)if(v!==p&&!v.out&&v.guard<.41){
   let r=dist(p,v)||1,c=(dx*(v.x-p.x)+dz*(v.z-p.z))/r;
   if(c>best){dx=(v.x-p.x)/r;dz=(v.z-p.z)/r;best=c}
  }
  this.bullets.push({id:p.j,x:p.x+dx*.673,z:p.z+dz*.673,vx:dx*15.3,vz:dz*15.3,life:2.16,bounce:1});
  p.vx-=dx*1.13;p.vz-=dz*1.13;this.event('fire',{x:p.x+dx,z:p.z+dz,y:.486},p.id)
 }
 mine(m,attacker){
  if(m.off)return;
  m.off=8.1+this.random()*4;this.event('burst',m,-1,1.63);
  for(let v of this.players)if(dist(m,v)<2.48)this.damage(v,attacker,v.x-m.x,v.z-m.z)
 }
 shotStep(dt){
  for(let m of this.mines){
   m.off=Math.max(0,m.off-dt);
   if(m.off<=0&&this.players.some(p=>!p.guard&&!p.out&&dist(m,p)<1.043))this.mine(m,null)
  }
  this.bullets=this.bullets.filter(b=>{
   b.life-=dt;b.x+=b.vx*dt;b.z+=b.vz*dt;
   if(b.life<=0)return false;
   if(Math.abs(b.x)>this.w||Math.abs(b.z)>this.h){
    if(!b.bounce--)return false;
    if(Math.abs(b.x)>this.w)b.vx*=-1;if(Math.abs(b.z)>this.h)b.vz*=-1;
    b.x=clamp(b.x,-this.w,this.w);b.z=clamp(b.z,-this.h,this.h)
   }
   for(let m of this.mines)if(!m.off&&dist(b,m)<.667){this.mine(m,this.players[b.id]);return false}
   if(this.reefs.some(v=>dist(v,b)<v.r+.109)){this.event('chip',b,-1,.3);return false}
   for(let p of this.players)if(p.j!==b.id&&!p.out&&dist(p,b)<.927){
    this.damage(p,this.players[b.id],b.vx,b.vz);return false
   }
   return true
  })
 }
 jump(p){
  if(!p.ground)return;
  p.vy=8.213;p.ground=false;p.cool=this.reload;p.y=.01;this.event('jump',p,p.id)
 }
 move(p,dt){
  if(p.out){
   p.out=Math.max(0,p.out-dt);if(!p.out)this.spawn(p);return
  }
  for(const key of ['stun','cool','flash','guard','dash'])p[key]=Math.max(0,p[key]-dt);
  const keys=p.pressed,m=this.mode;
  if(p.magnet)p.magnet=Math.max(0,p.magnet-dt);
  const held=i=>keys.has(i)||p.pending.has(i);
  let x=held(3)-held(1),z=held(2)-held(0),d=Math.hypot(x,z)||1;
  p.pending.clear();
  x/=d;z/=d;
  if(!p.stun&&!p.dash&&(x||z)){p.dx=x;p.dz=z}
  if(Number.isFinite(p.aim)&&!p.stun&&(p.tap||m==='cannon'&&keys.has(4))){p.dx=S(p.aim);p.dz=-C(p.aim)}
  const angle=Math.atan2(p.dx,p.dz),diff=Math.atan2(S(angle-p.face),C(angle-p.face));
  p.face+=diff*Math.min(1,dt*22);
  if((p.tap||m==='cannon'&&keys.has(4))&&!p.cool&&!p.stun){
   if(m==='cannon'){p.cool=this.reload;this.fire(p)}
   else if(m==='gates'||m==='ice'||m==='beam'||m==='kraken')this.jump(p);
   else if(m==='stars'){p.cool=this.reload;p.magnet=.92;this.event('dash',p,p.id,.69)}
   else if(m==='regatta'){p.cool=this.reload;p.dash=.197;this.event('dash',p,p.id)}
   else{p.cool=this.reload;p.dash=m==='push'?.219:m==='ball'?.146:this.festival?.197:.25;this.event('dash',p,p.id)}
  }
  p.tap=false;
  const grip=m==='push'?5.72:m==='ice'?11.65:m==='regatta'?8.41:m==='cannon'?9:20;
  if(p.dash){p.vx=p.dx*(m==='push'?15.91:m==='regatta'?18.9:13.21);p.vz=p.dz*(m==='push'?15.91:m==='regatta'?18.9:13.21)}
  else if(!p.stun){
   const speed=this.speed*(m==='fuse'&&p.j===this.fuse.carrier?1.13:m==='cargo'&&p.carry>=0?.87:1)
   p.vx+=(x*speed-p.vx)*dt*grip;p.vz+=(z*speed-p.vz)*dt*grip
  }
  else {p.vx*=1-dt*1.84;p.vz*=1-dt*1.84}
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.run+=Math.hypot(p.vx,p.vz)*dt*2.39;
  if(!p.ground){
   p.vy-=22.6*dt;p.y+=p.vy*dt;
   if(p.y<=0){p.y=p.vy=0;p.ground=true;this.event('dust',p,p.id)}
  }
  if(m==='cannon'||m==='regatta')for(let t of this.reefs){
   const d=dist(p,t),r=this.radius+t.r;if(d<r&&d>0){p.x=t.x+(p.x-t.x)/d*r;p.z=t.z+(p.z-t.z)/d*r}
  }
  this.bounds(p)
 }
 bounds(p){
  if(this.festival&&fence(this,p))return;
  if(this.mode==='push'){if(Math.hypot(p.x,p.z)>this.disc+.18)this.fall(p);return}
  let x=this.w-this.radius,z=this.h-this.radius;p.x=clamp(p.x,-x,x);p.z=clamp(p.z,-z,z)
 }
 bump(a,b){
  if(a.out||b.out||Math.abs(a.y-b.y)>.67)return;
  let dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz),push=this.mode==='push';
  let overlap=2*this.radius-d;
  if(overlap<=0)return;
  if(d<.0001){dx=1;dz=0}else{dx/=d;dz/=d}
  let va=a.vx*dx+a.vz*dz,vb=b.vx*dx+b.vz*dz;
  a.x+=dx*overlap*.5;a.z+=dz*overlap*.5;b.x-=dx*overlap*.5;b.z-=dz*overlap*.5;
  if(push&&va-vb<-.22){
   const slam=(from,to,nx,nz)=>{
    if(to.guard)return;
    const power=from.dash?17.87:Math.min(11.9,3.8+(vb-va)*.61);
    to.stun=from.dash?.37:.16;to.vx=nx*power;to.vz=nz*power;to.flash=.214;to.lastBy=from.j;to.lastAt=this.elapsed;to.guard=.326;
    if(from.dash)this.event('punch',to,from.id)
   };
   const ad=a.dash,bd=b.dash;
   if(ad||!bd)slam(a,b,-dx,-dz);
   if(bd||!ad)slam(b,a,dx,dz);
   if(ad&&!bd){a.vx*=.08;a.vz*=.08}
   if(bd&&!ad){b.vx*=.08;b.vz*=.08}
   a.dash=b.dash=0
  }
  if(this.festival)contact(this,a,b);
  this.bounds(a);this.bounds(b)
 }

 gridStep(dt){
  const ice=this.mode==='ice',paint=!ice;
  if(ice)for(let t of this.tiles){
   if(t.crack){
    t.crack=Math.max(0,t.crack-dt);
    if(!t.crack){t.missing=5.91+.64*this.level+this.random()*2.458;t.stamp=this.elapsed;this.event('chip',t,-1,.307)}
   }else if(t.missing){
    t.missing=Math.max(0,t.missing-dt);if(!t.missing)t.born=this.elapsed
   }
  }
  for(const p of this.players){
   if(p.out||!p.ground)continue;
   const cell=this.tileAt(p.x,p.z);if(!cell)continue;
   if(ice){
    if(cell.missing){this.fall(p);continue}
    if(!cell.crack)cell.crack=.824-this.level*.106;
    if(this.stepIndex%100===0)p.points++
   }else{
    if(cell.who!==p.j){
     cell.who=p.j;cell.stamp=this.elapsed;this.event('splash',cell,p.id,.586)
    }
    if(p.dash)for(let i of [-1,1]){
     const t=this.tileAt(p.x-p.dz*i*.941,p.z+p.dx*i*.941);
     if(t&&t.who!==p.j){t.who=p.j;t.stamp=this.elapsed}
    }
   }
  }
  if(paint){
   for(let p of this.players)p.points=0;
   for(let t of this.tiles)if(t.who>=0)this.players[t.who].points++
  }else if(this.stepIndex%100===0)for(let p of this.players)if(!p.out&&!p.ground)p.points++
 }
 gateStep(dt){
  if(this.elapsed>=this.nextGate){
   const t=this.elapsed/this.length;
   let high=this.elapsed>4&&this.random()<.30,gap=(this.random()-.5)*12.86;
   this.gates.push({speed:4.79+this.level*.528+3.173*t,z:-7.65,gap,half:high?2.447:1.474,high,passed:[],hit:[]});
   this.nextGate+=2.885-t*.973-this.level*.12+this.random()*.614
  }
  this.gates=this.gates.filter(g=>{
   g.z+=g.speed*dt;
   for(let p of this.players){
    if(p.out||g.passed.includes(p.j))continue;
    const d=p.z-g.z;
    if(!g.hit.includes(p.j)&&Math.abs(d)<.49&&Math.abs(p.x-g.gap)>g.half-.228&&(g.high||p.y<.722)){
     p.flash=.45;p.stun=.26;p.vz=4;p.points-=2;p.falls++;
     g.hit.push(p.j);this.event('punch',p,p.id,.51)
    }
    if(d<-.56){g.passed.push(p.j);if(!g.hit.includes(p.j)){p.points+=2;p.wins++;this.event('good',p,p.id)}}
   }
   return g.z<7.67
  })
 }
 goldStep(){
  if(!this.bonus&&this.elapsed>=this.nextGold){
   let a=this.random()*TAU,r=(this.mode==='push'?this.disc*.746:4.643)*(.62+this.random()*.379);
   this.bonus={x:C(a)*r*(this.mode==='gates'?1.84:1),z:S(a)*r}
  }
  if(this.bonus)for(let p of this.players){
   if(!p.out&&dist(this.bonus,p)<.969){p.points+=1;this.bonus=null;this.nextGold=this.elapsed+1.91;this.event('pickup',p,p.id);break}
  }
 }
 step(dt){
  if(this.mode==='push')this.disc=this.w-3.27*Math.pow(this.elapsed/this.length,1.49);
  for(let p of this.players){if(p.bot)(this.festival?navigate:drive)(this,p);this.move(p,dt)}
  for(let i=0;i<this.players.length;i++)for(let j=i+1;j<this.players.length;j++)this.bump(this.players[i],this.players[j]);
  if(this.festival)festivalStep(this,dt);
  else if(this.mode==='paint'||this.mode==='ice')this.gridStep(dt);
  else if(this.mode==='cannon')this.shotStep(dt);
  else{
   if(this.mode==='gates')this.gateStep(dt);
   this.goldStep()
  }
 }
}
