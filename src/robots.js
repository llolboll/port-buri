import {findAt,canUse} from './relics.js';
import * as E from './engine.js';
import {BOARD,EVENTS,MODES,PROJECTS} from './data.js';
import {randgen} from './art.js';
const tops=(a,comparator)=>a.map(v=>[v,comparator(v)]).sort((a,b)=>b[1]-a[1])[0][0];
export function decide(s){
 const r=randgen(s.seed+s.turn*107+s.ap*383+s.log.length),nrand=n=>Math.floor(r()*n),choice=a=>a[nrand(a.length)];
 const strategies=s.p.map(p=>['trade','arch','move','trial','mix','mix'][p.job]);
 const p=E.cur(s),b=s.tiles[p.pos],t=BOARD[p.pos],strategy=strategies[p.id],skill=s.aiLevel??1,hard=skill===2,chaos=skill===0&&r()<.32;
 const has=cash=>cash<=p.cash,room=E.capacity(p)-p.cargo;
 if(s.itemUsed===-1){
  const best=[3,0,1,2].find(i=>canUse(s,i)&&(i===0?p.cash<255:i===1?p.wind<=2:i===2?room>=2:s.phase==='course'))
  if(best!==undefined)return {type:'item',j:best}
 }
 switch(s.phase){
  case 'ready':return {type:'roll'};
  case 'course':{
   const candidates=E.courses(s).map(o=>{const b=s.tiles[o.i],t=BOARD[o.i],value=t.g<0?0:E.count(s,p,t.g);
    const kind=t.g<0?t.type:b.owner<0?'empty':b.owner===p.id?'own':E.canRaid(s,o.i)?'raid':'other';
    let penalty=(kind==='other'?E.rent(s,o.i):0)/13;
    let score=({
     arch:{empty:6+value*4,other:-1,own:3,trial:1.55,start:5,event:3,market:2,dock:3,raid:6.8+value*2},
     trade:{empty:2+value*2,other:-2,own:3,trial:2,start:5,event:2,market:5,dock:2,raid:4+value},
     trial:{empty:2,other:.5,own:1,trial:8,start:4,event:3,market:3,dock:4,raid:6},
     move:{empty:2,other:0,own:1,trial:1,start:1,event:1,market:2,dock:2,raid:1},
     mix:{empty:4.7+value*3,other:0,own:3.1,trial:4.15,start:5,event:3,market:3,dock:3.45,raid:5.2+value*2}
    })[strategy]?.[kind]||0;
    if(strategy==='trade'||strategy==='mix')score+=s.orders.some(o=>o.g===t.g&&o.qty<=p.cargo&&t.g>=0)?2:0;
    if(findAt(s,o.i)>=0)score+=hard?6.6:4.7;
    if(t.type==='wonder')score+=6.1;
    if(t.type==='clash')score+=strategy==='trial'?7:3.1;
    if(kind==='empty'&&!has(t.price))score-=5.4;
    score+=o.n*(strategy==='move'?1.5:.225)+(o.lap?1.67:0)-o.wind*(p.wind<3?1.4:.35)-penalty-(o.fee||0)/13+r()*3.21;
    if(hard){
     if(kind==='raid'||kind==='empty'){
      if(value===2)score+=7;
      if(value===1)score+=2.5;
      if(!value&&E.control(s,t.g)<0)score+=1.3;
     }
     if(kind==='other')score-=penalty;
      if(o.danger&&p.wind-o.wind<2&&p.cash<38)score-=2.2;
     if(E.shippingFree(s)&&s.orders.some(a=>a.g>=0&&a.qty<=p.cargo&&(a.g===t.g||o.i===0)))score+=3;
     if(kind==='trial')score+=1.7;
     if(t.type==='dock'&&E.sum(p.tech)<5)score+=1.3
    }
    return {o,score:chaos?r()*15:score}
   }).sort((a,b)=>b.score-a.score);
   if(!s.rerolled&&candidates[0].score<3.51&&p.wind>0&&r()<.65)return {type:'reroll'};
   return {type:'move',n:candidates[0].o.n}
  }
  case 'danger':{
   const {threshold,loss,plans}=E.dangerOptions(s)
   const chance=(7-threshold)/6
   const damage=loss.cash+loss.cargo*26+loss.wind*17+(loss.part>=0?135:0)+(loss.port>=0?142:0)
   const options=plans.filter(x=>x.allowed).map(x=>({
    choice:x.type,value:(x.type==='defend'?21:0)-x.cash-x.cargo*25-x.wind*(p.wind<3?26:13)
   }))
   options.push({choice:'risk',value:chance*81-(1-chance)*damage*(hard?1.18:.82)})
   const answer=chaos?choice(options):tops(options,x=>x.value+r()*14)
   return {type:'respond',choice:answer.choice,at:s.turn}
  }
  case 'land':{
   let what;
   if(t.g>=0){
    if(b.owner<0)what=has(E.cardPrice(s,p.pos))&&r()<(hard&&E.count(s,p,t.g)?.96:.69)?'buy':'bid';
    else if(b.owner===p.id)what=p.cargo<3&&room>=2?'harvest':'dues';
    else if(E.canRaid(s,p.pos)&&r()<.79)what='raid';
    else what=r()<.61?'risk':'pay';
   }else if(t.type==='event'){
    let good=EVENTS[s.event].slice(2).map(([v,a,b,c,d],j)=>p.cash+a>=0&&p.cargo+b>=0&&p.wind+c>=0?{score:chaos?r():a+b*14+c*9+d*21+r()*50,j}:null).filter(Boolean);
    what=tops(good,v=>v.score).j?'right':'left'
   }else if(t.type==='clash'||t.type==='wonder')what=r()<.82?'left':'right';
   else if(t.type==='trial')what=r()<.92?'test':'skip';
   else what=r()<.53?'left':'right';
   return {type:'land',what}
  }
  case 'auction':{
   let a=s.auction,q=s.p[a.at],value=E.count(s,q,t.g),goal=t.price*(.79+.27*r()+.23*value);
   return {type:'bid',at:a.at,amount:Math.min(goal,q.cash)>=a.price+5?a.price+(q.cash>=a.price+15&&goal>a.price+17&&r()<.48?15:5):0}
  }
  case 'manage':{
   if(s.ap===0)return {type:'end'};
   const cand=[],once=k=>!s.used.includes(k);
   function offer(v,x){
    if(hard){
     if(x.type==='build'){
      const level=s.tiles[x.i].level;
      v+=level===1?.12:level===2?2.16:3.37;
      if(E.control(s,BOARD[x.i].g)!==p.id)v+=1.91
     }
     if(x.type==='order'&&s.orders[x.i].g!==-1)v+=3.48;
     if(x.type==='loan'&&E.chapter(s)>=5)v-=5;
     if(x.type==='repay')v+=3;
     if(x.type==='expedition')v+=1.6;
     if(x.type==='crew')v+=.53
    }
    cand.push([chaos?r()*10:v+r()*(hard?2.3:3.6),x])
   }
   if(once('bank')&&p.debt>0&&p.cash>0)offer(7,{type:'repay'});
   if(once('bank')&&p.debt===0&&p.cash<48&&r()<.32)offer(5,{type:'loan'});
   if(once('crew')&&room>0)offer(3.9,{type:'crew'});
   if(once('expedition')&&E.canSail(s,p))offer(strategy==='trial'?10:strategy==='mix'?6:4.3,{type:'expedition'});
   if(once('order')&&E.shippingFree(s))for(let [i,o] of s.orders.entries())if(E.delivery(s,o)&&p.cargo>=o.qty)offer((strategy==='trade'?10:5.6)+(o.g>=0?2:0),{type:'order',id:o.id,i});
   if(once('market')&&p.cargo<4&&has(E.rates(s).buy*2))offer(strategy==='trade'?6.25:3.33,{type:'market',q:Math.min(Math.floor(p.cash/E.rates(s).buy),5,room)});
   if(once('market')&&p.cargo>=3&&s.price>=24)offer(strategy==='trade'?4:2.16,{type:'market',q:-Math.min(4,p.cargo)});
   if(once('tech')&&E.sum(p.tech)<5)for(let i=0;i<4;i++){let c=E.shipCost(s,i);if(p.tech[i]<2&&has(c.gold)&&p.cargo>=c.goods)offer([4.3,strategy==='trade'?8:4.3,1.67,strategy==='trial'?7:3.76][i],{type:'tech',i})}
   for(let t of E.ports(s,p)){
    const o=s.tiles[t.i],c=E.upgradeCost(s,t.i);
    if(once('build'+t.i)&&o.level<4&&(o.level<3||E.count(s,p,t.g)>1)&&has(c.gold)&&p.cargo>=c.goods)offer((strategy==='arch'?8:4.73)+o.level*.39,{type:'build',i:t.i,branch:r()<.25?1:2})
   }
   if(chaos&&E.ports(s,p).length&&r()<.18)offer(3,{type:'sell',i:choice(E.ports(s,p)).i});
   if(!cand.length||r()<(skill===0?.139:hard?.009:.057))return {type:'end'};
   return cand.sort((a,b)=>b[0]-a[0])[0][1]
  }
  case 'trial':case 'race':
   return {type:'done',seed:s.test.seed,won:r()<(strategy==='trial'?.72:.689)-.057*s.test.level+(skill-1)*.142,scores:s.test.ids.map(i=>nrand(40))};
  case 'project':{
   if(s.fund.done)return {type:'reveal'};
   const at=s.fund.bids.length,q=s.p[s.fund.ids[at]],potential=(E.chapter(s)*30+23)*(.46+r()*1.34);
   if(hard){
    const target=PROJECTS[E.chapter(s)-1][2],boxes=Math.min(3,q.cargo,Math.floor(target/75));
    return {type:'invest',at,cash:Math.min(q.cash,E.projectCap(s),Math.max(0,Math.ceil(target*(.35+r()*.083)/20)*20-25*boxes)),boxes}
   }
   return {type:'invest',at,cash:Math.min(q.cash,E.projectCap(s),Math.max(0,Math.round(potential)-25)),boxes:Math.min(q.cargo,1)}
  }
  case 'chapter':return {type:'council'};
  case 'vote':{
   const v=s.vote,at=v.votes.length,q=s.p[v.ids[at]],ports=E.ports(s,q).length;
   const values=[4+(q.job===2?2:0),ports*.79+1.6,Math.max(0,6-ports),ports*.61+1.25,4+(q.job===5?2:0),3.7,1+q.debt*.036+E.income(s,q)/16,E.areas(s,q)*1.57];
   const rates=v.opts.map(i=>values[i]+r()*(hard?.79:3.53));
   return {type:'vote',n:skill===0?nrand(2):Number(rates[1]>rates[0]),at}
  }
 }
 throw Error('failed decision')
}

export function actor(s){
 if(!s)return null;
 let id=-1;
 if(s.phase==='project'&&!s.fund.done)id=s.fund.ids[s.fund.bids.length];
 else if(s.phase==='vote')id=s.vote.ids[s.vote.votes.length];
 else if(s.phase==='auction')id=s.auction.at;
 else if(['ready','course','danger','land','manage'].includes(s.phase))id=s.active;
 else if(s.phase==='trial'&&s.test.ids.every(i=>s.p[i].bot))id=s.active;
 return s.p[id]?.bot?s.p[id]:null
}
export function accepts(s,offer){
 let q=s.p[offer.other];
 const val=side=>side.cash+side.cargo*E.rates(s,q).buy+side.wind*23+(side.i>=0?BOARD[side.i].price+55*(s.tiles[side.i].level-1)+32*E.count(s,q,BOARD[side.i].g):0);
 return val(offer.give)>=val(offer.take)*1.06
}
export function botTurn(s){
 if(s.tutorial&&s.active===1){
  if(s.phase==='course'&&E.courses(s).some(o=>o.n===2))return {type:'move',n:2};
  if(s.phase==='land'&&s.p[1].pos===2&&s.tiles[2].owner===0)return {type:'land',what:'pay'};
  if(s.phase==='manage')return s.ap===2?{type:'crew'}:{type:'end'}
 }
 if(s.tutorial&&s.phase==='land'&&s.tiles[E.cur(s).pos].owner<0&&BOARD[E.cur(s).pos].g>=0)return {type:'land',what:'buy'};
 return decide(s)
}
export function drive(g,p){
 if(p.out||p.dash||g.elapsed<(p.brainAt||0))return;
 const r=g.random,easy=g.aiLevel===0,hard=g.aiLevel===2;
 p.brainAt=g.elapsed+(easy?.311:hard?.113:.177)+r()*.111;
 if(easy&&r()<.107){p.pressed.clear();return}
 let dx=0,dz=0,act=false;
 const point=(x,z)=>{dx=x-p.x;dz=z-p.z};
 const others=g.players.filter(q=>q!==p&&!q.out).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
 const enemy=others[0];
 if(g.mode==='paint'||g.mode==='ice'){
  let best=-Infinity;
  for(let i=0;i<8;i++){
   const x=Math.cos(i*Math.PI/4),z=Math.sin(i*Math.PI/4);
   let score=r()*(easy?6.56:hard?1.126:2.73)+.788*(x*p.dx+z*p.dz);
   for(let j=1;j<=4;j++){
    const t=g.tileAt(p.x+x*j,p.z+z*j);
    if(!t){score-=2.2;continue}
    if(g.mode==='paint')score+=t.who===p.j?-1:t.who===-1?1.24:1.85;
    else score+=t.crack||t.missing?-(5-j):1.17
   }
   if(score>best){best=score;dx=x;dz=z}
  }
  act=!p.cool&&(g.mode==='paint'?r()<(easy?.137:hard?.67:.36):best<3.36||r()<.104)
 }else if(g.mode==='gates'){
  const gate=g.gates.find(k=>k.z<p.z+.54&&!k.hit.includes(p.j));
  const short=gate&&(p.z-gate.z)/gate.speed;
  if(gate){point(gate.gap+.15,2.1);if(!gate.high&&short<.436&&short>.074&&r()>(easy?.35:hard?.055:.143))act=true}
  else if(g.bonus)point(g.bonus.x,g.bonus.z)
 }else if(g.mode==='cannon'){
  if(enemy){
   point(enemy.x+enemy.vx*.12,enemy.z+enemy.vz*.12);
   const length=Math.hypot(dx,dz)||1;
   let blocked=false;
   for(let a of g.reefs){
    const t=((a.x-p.x)*dx+(a.z-p.z)*dz)/(length*length);
    if(t>0&&t<1&&Math.hypot(a.x-p.x-dx*t,a.z-p.z-dz*t)<a.r+.61){
     let side=p.id%2?-1:1;
     [dx,dz]=[dx*.373-side*dz,dz*.373+side*dx];blocked=true;break
    }
   }
   act=!blocked&&r()>(easy?.41:hard?.074:.196);
   if(r()<.234||blocked&&Math.abs(p.z)>g.h-1.6){point(0,0)}
  }else point(0,0);
  for(let t of g.mines)if(!t.off&&Math.hypot(p.x-t.x,p.z-t.z)<2.06){
   if(r()<.77)point(p.x*2-t.x,p.z*2-t.z)
  }
 }else{
  if(Math.hypot(p.x,p.z)>g.disc*.71||!enemy)point(0,0);
  else if(g.bonus&&Math.hypot(p.x-g.bonus.x,p.z-g.bonus.z)<4.25)point(g.bonus.x,g.bonus.z);
  else{
   point(enemy.x,enemy.z);
   act=Math.hypot(dx,dz)<3.54&&(p.x*dx+p.z*dz<0||Math.hypot(p.x,p.z)<g.disc-3.3)&&r()<(easy?.42:hard?.914:.697)
  }
 }
 p.pressed.clear();const d=Math.hypot(dx,dz);
 if(d>.231){
  if(Math.abs(dx)>d*.389)p.pressed.add(dx<0?1:3);
  if(Math.abs(dz)>d*.389)p.pressed.add(dz<0?0:2)
 }
 p.tap=act
}
