import {intercept,outlook,response,settle,validTempest} from './hazards.js'
import {RELICS,shrine,discover,scatter,canUse,isGrand,validItems,stash} from './relics.js';
import {BOARD,PORTS,GUILDS,EVENTS,MODES,WEATHERS,CHARTERS,SOLO,RACES,LAWS,TECH,CHAPTERS,JOBS,FLEETS,PROJECTS} from './data.js';
import {recordBots,validReceipts} from './botlog.js';
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),sum=a=>a.reduce((x,y)=>x+y,0);
export const expect=(ok,why='Сейчас это действие недоступно.')=>{if(!ok)throw Error(why)};
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
function rng(s){let x=s.seed|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=(x>>>0)||1337;return s.seed/4294967296}
function rnd(s,n){return Math.floor(rng(s)*n)}
function draw(s,key,n){
 let deck=s.decks[key];if(!deck?.length){deck=s.decks[key]=Array.from({length:n},(_,i)=>i);
 for(let i=n-1;i>0;i--){let j=rnd(s,i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}}
 return deck.pop()
}
export const chapter=s=>Math.ceil(s.round/MODES[s.mode].len);
export const within=s=>1+(s.round-1)%MODES[s.mode].len;
export const cur=s=>s.p[s.active];
export const capacity=p=>9+(p.job===4?2:0)+(p.tech[1]?4:0);
export const maxWind=p=>p.tech[0]?7:5;
export const dangerOptions=s=>response(s,capacity,maxWind);
export const routeMap=s=>BOARD.slice(0,s.tiles.length);
export const districts=s=>GUILDS.slice(0,isGrand(s)?12:s.tiles.length===28?6:8);
export const ports=(s,p)=>PORTS.filter(t=>s.tiles[t.i]?.owner===p.id);
export const count=(s,p,g)=>ports(s,p).filter(t=>t.g===g).length;
export const complete=(s,p)=>districts(s).filter((_,g)=>count(s,p,g)===3).length;
export const areas=(s,p)=>new Set(ports(s,p).map(t=>t.g)).size;
export const cardPrice=(s,i)=>BOARD[i].price-(s.weather===9?20:0);
export const upgradeCost=(s,i)=>{
 const b=s.tiles[i],base=BOARD[i],p=cur(s);
 return {gold:Math.max(14,[0,55,94,137][b.level]+base.g*5-(p.job===1?18:0)-(s.weather===5?20:0)-(p.pos===i?15:0)),goods:Math.max(0,b.level-(s.law===1?1:0))}
};
export const shipCost=(s,idx)=>{const a=cur(s).tech[idx];return {gold:(a===0?78:125)-(BOARD[cur(s).pos].type==='dock'?30:0),goods:a===0?1:2}};
export const sellValue=(s,i)=>Math.floor(BOARD[i].price*.6)+(s.tiles[i].level-1)*32;
export const rent=(s,i,who=cur(s))=>{
 let b=s.tiles[i],t=BOARD[i];if(!b||b.owner<0)return 0;
 let boss=s.p[b.owner],group=count(s,boss,t.g);
 return Math.max(4,Math.round(t.base*[0,1,1.52,2.14,2.82][b.level]*(b.branch===1?1.32:1)*[1,1,1.22,1.57][group]*
  (s.weather===2?.65:s.weather===4?1.3:1)*(s.law===2?.8:s.law===3?1.2:1)*(who.tech[2]&&who.id!==b.owner?.8:1)*(boss.tech[2]===2?1.30:1)))
};
export const purchasePrice=(s,i)=>BOARD[i].price+45*s.tiles[i].level+(s.p[s.tiles[i].owner]?.tech[2]===2?40:0);
export const canRaid=(s,i)=>{const p=cur(s),b=s.tiles[i];return b.owner>=0&&b.owner!==p.id&&!p.raided&&p.wind>=2&&p.cash>=purchasePrice(s,i)&&b.safe<s.round&&s.law!==2&&chapter(s)>=2&&b.level<4&&count(s,p,BOARD[i].g)>0};
export const rates=(s,p=cur(s))=>{let perk=(p.job===0?3:0)+(BOARD[p.pos].type==='market'?3:0);return {buy:s.price+7-perk,sell:s.price-7+perk}};
export const shippingLimit=(s,p=cur(s))=>s.rules===2?Math.ceil(MODES[s.mode].len/2):99;
export const shippingFree=(s,p=cur(s))=>(p.delivered||0)<shippingLimit(s,p);
export const delivery=(s,o,p=cur(s))=>o.g<0||o.g===BOARD[p.pos].g||p.pos===0||count(s,p,o.g)>=2;
export const payout=(s,o,p=cur(s))=>({cash:o.cash+(p.tech[1]===2?20:0)+(s.weather===1?30:0),vp:o.vp+(p.job===5?2:0)+(s.law===4?1:0)});
export function order(s){
 let count=districts(s).length,g=rnd(s,Math.round(count*1.65));if(g>=count)g=-1;let qty=2+rnd(s,chapter(s)>2?4:3);
 return {g,qty,cash:qty*(g<0?20:25)+rnd(s,13),vp:qty+(g<0?0:4),due:s.round+3+rnd(s,3),id:++s.serial}
}
export const ranking=s=>s.p.map(p=>score(s,p)).sort((a,b)=>b.total-a.total||b.vp-a.vp||b.cash-a.cash||b.contracts-a.contracts||a.id-b.id);
export function score(s,p){
 let estate=sum(ports(s,p).map(t=>(s.rules===2?[0,5,9,16,25]:[0,4,8,14,21])[s.tiles[t.i].level])),district=complete(s,p)*11,
 tech=sum(p.tech)*4,resources=Math.floor((p.cash+p.cargo*13+p.wind*5)/21),debt=Math.ceil(p.debt/12);
 return {id:p.id,vp:p.vp,estate,district,tech,resources,debt,total:p.vp+estate+district+tech+resources-debt,cash:p.cash,contracts:p.stat.orders}
}
export function credit(p,cash=0,cargo=0,wind=0,vp=0){
 if(p.cash+cash<0){p.debt+=-(p.cash+cash);p.cash=0}else p.cash+=cash;
 p.cargo=clamp(p.cargo+cargo,0,capacity(p));p.wind=clamp(p.wind+wind,0,maxWind(p));p.vp=Math.max(0,p.vp+vp)
}
function pay(p,cost=0,boxes=0,wind=0){
 expect(p.cash>=cost,'Не хватает монет.');expect(p.cargo>=boxes,'Не хватает груза.');expect(p.wind>=wind,'Не хватает ветра.');credit(p,-cost,-boxes,-wind)
}
function payFull(p,cost){
 pay(p,cost.gold,cost.goods)
}
export function log(s,text,id=s.active){
 s.log.push({r:s.round,p:id,text});if(s.log.length>600)s.log.shift();s.info=text
}
export function charters(s,p){
 return [areas(s,p)>=5,p.stat.wins>=6,p.stat.orders>=5,p.stat.builds>=5,p.stat.laps>=5,sum(p.tech)>=4,complete(s,p)>0,p.stat.bids>=3]
}
function verifyGoals(s){
 for(let q=0;q<3;q++){
  const p=s.p[(s.active+q)%3],h=charters(s,p);
  for(const g of s.goals)if(g.owner===-1&&h[g.i]){
   g.owner=p.id;credit(p,40,0,0,8);log(s,p.name+' получает патент «'+CHARTERS[g.i][0]+'» · +8 славы и 40 монет.',p.id)
  }
 }
}
function nextWeather(s){
 if(s.round===1)s.weather=0;
 else {let w=draw(s,'weather',WEATHERS.length);if(w===s.weather)w=draw(s,'weather',WEATHERS.length);s.weather=w}
 if(s.round>1){
  s.price=clamp(Math.round(s.price*.65+25*.35)+rnd(s,15)-7,13,39);
  s.orders=s.orders.map(o=>o.due<s.round?order(s):o)
 }
}
function begin(s){
 if(isGrand(s))s.found=s.itemUsed=-1;
 s.phase='ready';s.dice=null;s.rerolled=false;s.ap=2;s.used=[];s.event=-1;s.signal=-1;s.auction=null;s.test=null;s.vote=null;s.report=null;
 let p=cur(s),r=ranking(s),aid=r[0].total-r[2].total>=18&&r[2].id===p.id;
 let cargo=(s.weather===8?1:0)+(p.job===4&&s.round%3===1?1:0);
 let wind=(s.weather===0?1:0)+(p.tech[0]&&s.round%2===0?1:0)+(s.round%3===0?1:0);
 let cash=(aid?17:0)+(p.cash<25?16:0);
 if(aid)wind++;
 credit(p,cash,cargo,wind);
 s.info='Выбери курс, займи причал и отдай два приказа.';
 if(aid||cash){log(s,(aid?'Поддержка отстающему':'Субсидия флота')+' · +'+cash+' монет'+(aid?', +1 ветер.':'.'))}
}
export function createGame(names,jobs,mode=0,seed=Date.now(),options={}){
 expect(int(mode,0,2)&&jobs.length===3&&names.length===3&&new Set(jobs).size===3&&jobs.every(x=>int(x,0,JOBS.length-1)));
 const s={v:1,rules:2,aiLevel:options.tutorial?0:int(options.aiLevel,0,2)?options.aiLevel:1,tutorial:!!options.tutorial,festival:!options.calm,cups:[],projects:[],campaign:mode===0&&!options.tutorial,mode,round:1,seed:seed>>>0||1,initialSeed:seed>>>0||1,serial:0,time:0,turn:1,active:0,law:-1,weather:0,price:24,
   log:[],botLog:[],trace:[],decks:{},calm:!!options.calm,p:names.map((name,id)=>({id,skin:int(options.looks?.[id]?.skin,0,5)?options.looks[id].skin:[0,1,4][id],sail:int(options.looks?.[id]?.sail,0,3)?options.looks[id].sail:0,bot:!!options.bots?.[id],name:String(name).trim().slice(0,20)||FLEETS[id],job:jobs[id],
    cash:mode===2?380:325,wind:2,cargo:3,debt:0,vp:0,pos:0,tech:[0,0,0,0],raided:false,sailed:0,delivered:0,stat:{laps:0,bids:0,builds:0,orders:0,wins:0,losses:0,rent:0,duels:0}})),
   tiles:BOARD.slice(0,!options.tutorial&&[28,36,60].includes(options.chartSize)?options.chartSize:MODES[mode].stops).map(()=>({owner:-1,level:0,branch:0,safe:0})),orders:[],goals:[]};
 if(options.tempest===true&&!s.tutorial){s.v=2;s.tempest={history:[]}}
 if(isGrand(s))scatter(s);
 for(let i=0;i<5;i++)s.goals.push({i:draw(s,'goals',CHARTERS.length),owner:-1});
 for(let i=0;i<4;i++){let o=order(s);if(i===0)o.g=-1;s.orders.push(o)}
 s.first=s.active=rnd(s,3);nextWeather(s);log(s,'Начало экспедиции · '+CHAPTERS[0]+'.',-1);begin(s);return s
}
export const lapIncome=s=>(isGrand(s)?163:s.tiles.length===36?105:83)+(s.weather===6?50:0)+(s.law===0?35:0);
export function patrol(s,n){
 const p=cur(s),fees=[];if(s.rules!==2||s.law===2||n<=1)return fees;
 for(let j=1;j<n;j++){
  const i=(p.pos+j)%s.tiles.length,owner=s.tiles[i].owner,g=BOARD[i].g;
  if(owner<0||owner===p.id||fees.some(f=>f.g===g)||(BOARD[(p.pos+n)%s.tiles.length].g===g&&s.tiles[(p.pos+n)%s.tiles.length].owner===owner))continue;
  const held=count(s,s.p[owner],g);if(held<2)continue;
  fees.push({g,owner,price:Math.ceil((held===2?9:16)*(p.tech[2]?0.8:1))})
 }
 return fees
}
export function courses(s){
 if(!s.dice)return [];
 const p=cur(s),[a,b]=s.dice,base=[a,b,a+b],options=new Map;
 for(let v of base)for(let k of [0,1,-1]){
   let n=v+k,w=k===0?0:(p.job===2?0:1)+(s.weather===3?1:0);
   if(n<1||w>p.wind)continue;
   if(!options.has(n)||options.get(n).wind>w||!k)options.set(n,{n,wind:w,i:(p.pos+n)%s.tiles.length,lap:p.pos+n>=s.tiles.length,offset:k,base:v})
 }
 if(isGrand(s)){
  // Ocean current and the astrolabe are independent options, even on doubles.
  const n=a+b+5,wind=p.tech[0]?1:2
  if(p.wind>=wind)options.set(n,{n,wind,i:(p.pos+n)%60,lap:p.pos+n>=60,offset:5,base:a+b,current:true})
  if(s.itemUsed===3)for(let k=1;k<=12;k++)options.set(k,{n:k,wind:0,i:(p.pos+k)%60,lap:p.pos+k>=60,offset:0,base:k,charted:true})
 }
 const hazard=outlook(s)
 return [...options.values()].map(o=>{const fees=s.itemUsed===3?[]:patrol(s,o.n);return {...o,...(hazard?{danger:o.n>=hazard.gate}:{}),fees,fee:sum(fees.map(f=>f.price))}}).sort((a,b)=>a.n-b.n)
}
export function slotTrial(s){return s.calm?[2,3,5][draw(s,'calm',3)]:draw(s,'trial',SOLO.length)}
export const level=s=>clamp(Math.floor((chapter(s)-1)/2)+(s.mode===0?1:0),0,3);
export const stageReward=(s,who=cur(s))=>({cash:40+(who.job===3?24:0)+(s.weather===7?30:0),vp:5+(who.tech[3]===2?2:0)+(s.weather===3?2:0)+(s.law===3?1:0),wind:who.job===3?2:1,loss:s.weather===7?25:15});
export const canSail=(s,p)=>p.sailed<1+(p.tech[3]?1:0)&&p.wind>=1;
function startTest(s,cause,type,ids){
 s.phase=cause==='race'||cause==='cup'||cause==='clash'?'race':'trial';s.test={cause,type,ids,level:level(s),seed:1+rnd(s,2147483645)}
}
function arrive(s){
 s.phase='land';let p=cur(s),t=BOARD[p.pos],b=s.tiles[p.pos];
 if(isGrand(s)){
  const discovery=discover(s,p)
  if(discovery)log(s,discovery+' · «'+t.name+'».')
 }
 if(t.type==='event')s.event=draw(s,'events',EVENTS.length);
 if(t.type==='trial'||(b.owner>=0&&b.owner!==p.id))s.signal=slotTrial(s);
}
function assign(s,i,to){
 let b=s.tiles[i];if(b.level===0)b.level=1;b.owner=to;b.safe=s.round+2
}
function afterLand(s,msg){
 s.phase='manage';s.auction=null;s.test=null;
 if(msg)log(s,msg)
}
function payRent(s,factor=1){
 const p=cur(s),other=s.p[s.tiles[p.pos].owner],fee=Math.ceil(rent(s,p.pos)*factor);
 let old=p.debt;credit(p,-fee);credit(other,fee);other.stat.rent+=fee;
 return 'Пошлина · '+fee+' монет → '+other.name+'.'+(old<p.debt?' Нехватка записана в долг.':'')
}
function land(s,what){
 let p=cur(s),t=BOARD[p.pos],b=s.tiles[p.pos];
 if(t.type==='port'){
  if(b.owner<0){
   if(what==='buy'){
    const cost=cardPrice(s,t.i);pay(p,cost);assign(s,t.i,p.id);return afterLand(s,'Куплен причал «'+t.name+'» за '+cost+'.')
   }
   expect(what==='bid');let min=5*Math.ceil(t.price*.55/5);
   s.auction={i:t.i,price:min-5,top:-1,at:p.id,passes:[]};s.phase='auction';return stepBid(s)
  }
  if(b.owner===p.id){
   expect(['harvest','dues'].includes(what));let boxes=(what==='harvest'?2:0)+(p.tech[1]?1:0),amount=what==='dues'?24+12*b.level:0;
   credit(p,amount,boxes,what==='harvest'?1:0);return afterLand(s,amount?'Собрано со складов · '+amount+' монет.':'Загружены припасы и пополнен ветер.')
  }
  if(what==='pay')return afterLand(s,payRent(s));
  if(what==='risk')return startTest(s,'risk',s.signal,[s.active]);
  if(what==='raid'){
   expect(canRaid(s,p.pos));pay(p,0,0,2);p.raided=true;return startTest(s,'raid',s.calm?1:draw(s,'raid',3),[p.id,b.owner])
  }
 }else if(t.type==='wonder'){
  if(what==='left'){credit(p,0,0,0,3);return afterLand(s,stash(p,shrine(t.i))+' · святилище +3 славы.')}
  expect(what==='right');credit(p,60,1,2);return afterLand(s,'Запасы хранителя · +60 монет, 1 груз и 2 ветра.')
 }else if(t.type==='clash'){
  if(what==='left')return startTest(s,'clash',s.calm?1:draw(s,'clash',RACES.length),[0,1,2])
  expect(what==='right');credit(p,0,2,1);return afterLand(s,'Мирная стоянка · +2 груза и 1 ветер.')
 }else if(t.type==='trial'){
  if(what==='test')return startTest(s,'land',s.signal,[s.active]);
  expect(what==='skip');credit(p,0,1,1);return afterLand(s,'Безопасный путь · +1 груз и +1 ветер.')
 }else if(t.type==='event'){
  let o=EVENTS[s.event][what==='left'?2:3];expect(['left','right'].includes(what));
  pay(p,Math.max(0,-o[1]),Math.max(0,-o[2]),Math.max(0,-o[3]));credit(p,Math.max(0,o[1]),Math.max(0,o[2]),Math.max(0,o[3]),o[4]);return afterLand(s,EVENTS[s.event][0]+' · '+o[0]+'.')
 }else{
  let gift={market:[[35,1,0,0],[0,3,0,0]],start:[[55,0,0,1],[0,2,2,3]],dock:[[0,2,2,0],[45,0,0,1]]}[t.type];
  expect(gift&&['left','right'].includes(what));
  let g=gift[what==='left'?0:1];credit(p,...g);return afterLand(s,t.name+' · награда получена.')
 }
 expect(false)
}
function stepBid(s){
 let a=s.auction;
 for(let j=0;j<4;j++){
  a.at=(a.at+1)%3;if(a.at===a.top||a.passes.includes(a.at))continue;
  if(s.p[a.at].cash>=a.price+5)return;
  a.passes.push(a.at)
 }
 if(a.top<0)return afterLand(s,'Никто не сделал ставку. Причал остался свободным.');
 let winner=s.p[a.top];pay(winner,a.price);assign(s,a.i,a.top);winner.stat.bids++;
 return afterLand(s,winner.name+' выигрывает аукцион · «'+BOARD[a.i].name+'» за '+a.price+' монет.')
}
// A room playlist is stored in the save. Changing host never redraws a round.
export function arenaSeries(board,index,total,seed){
 expect([1,3,5,8,16].includes(total)&&int(index,0,RACES.length-1))
 const state={seed}
 const take=()=>1+rnd(state,2147483645)
 const s=act(board,{type:'friendly',index,seed:take()})
 const candidates=RACES.map((_,i)=>i).filter(i=>i!==index&&(i>=3||total===16))
 const rounds=[{type:index,seed:s.test.seed}]
 while(rounds.length<total){
  const [type]=candidates.splice(rnd(state,candidates.length),1)
  rounds.push({type,seed:take()})
 }
 s.series={total,rounds,results:[]}
 return s
}
function testDone(s,x){
 const p=cur(s),{ids,cause,type}=s.test;
 if(cause==='friendly'){
  expect(Array.isArray(x.scores)&&x.scores.length===3&&x.scores.every(n=>int(n,-1000,100000)))
  if(s.series){
   const series=s.series
   series.results.push(x.scores.slice())
   const next=series.rounds[series.results.length]
   if(next&&!x.abandon){s.test={...s.test,...next};return}
   delete s.series
  }
  s.phase='ready';s.test=null
  return
 }
 if(cause==='race'||cause==='raid'||cause==='cup'||cause==='clash'){
  expect(Array.isArray(x.scores)&&x.scores.length===ids.length&&x.scores.every(n=>int(n,-1000,100000)));
  if(cause==='raid'){
   const t=BOARD[p.pos],enemy=s.p[ids[1]];
   if(x.scores[0]>x.scores[1]){
    let price=purchasePrice(s,p.pos);pay(p,price);credit(enemy,price,0,0,2);assign(s,p.pos,p.id);
    p.stat.duels++;credit(p,0,0,0,3);return afterLand(s,'Абордаж удался! «'+t.name+'» переходит к '+p.name+' за '+price+'.')
   }
   enemy.stat.duels++;credit(enemy,0,0,0,3);
   return afterLand(s,'Оборона устояла. '+payRent(s))
  }
  if(cause==='cup'||cause==='clash'){
   const gift=cupAwards(x.scores);
   gift.forEach((v,i)=>credit(s.p[i],v.cash,0,0,v.vp));
   if(cause==='clash')return afterLand(s,RACES[type].name+' · '+gift.map((g,i)=>s.p[i].name+' +'+g.vp+' славы').join(' · '))
   s.cups.push({round:s.round,type,scores:[...x.scores],cause});
   log(s,RACES[type].name+' · '+gift.map((g,i)=>s.p[i].name+' +'+g.vp+' славы').join(' · '),-1);
   s.test=null;s.active=(s.active+1)%3;s.turn++;s.round++;nextWeather(s);return begin(s)
  }
  return endChapter(s,x.scores)
 }
 const detail=SOLO[type].name,bonus=stageReward(s,p);expect(typeof x.won==='boolean');
 if(x.won){
  p.stat.wins++;
  if(cause==='risk'){
   credit(p,p.job===3?24:0,0,p.job===3?1:0,bonus.vp-3);
   return afterLand(s,detail+' · скидка 75%. '+payRent(s,.25))
  }
  credit(p,bonus.cash,0,bonus.wind,bonus.vp);
  return afterLand(s,detail+' · победа! +'+bonus.vp+' славы, +'+bonus.cash+' монет, +'+bonus.wind+' ветер.')
 }
 p.stat.losses++;
 if(cause==='risk')return afterLand(s,detail+' · неудача. '+payRent(s,1.5));
 credit(p,-bonus.loss);return afterLand(s,detail+' · неудача, −'+bonus.loss+' монет.')
}
function spend(s,flag){
 expect(s.ap>0,'Все приказы отданы.');
 if(flag){expect(!s.used.includes(flag),'Этот приказ уже отдан.');s.used.push(flag)}
 s.ap--
}
export function tradeCheck(s,x){
 const a=cur(s),b=s.p[x.other];expect(b&&b!==a,'Выбери партнёра.');
 let any=false;
 for(const [src,dst,k,j] of [[a,b,'give','take'],[b,a,'take','give']]){
  const side=x[k],rev=x[j];expect(side&&rev);
  for(let field of ['cash','cargo','wind']){
   expect(int(side[field],0,src[field]),'Недостаточно ресурсов у '+src.name+'.');
   if(side[field])any=true
  }
  for(const [field,fn] of [['cargo',capacity],['wind',maxWind]])expect(dst[field]+side[field]-rev[field]<=fn(dst),'Переполнение запаса у '+dst.name+'.');
  if(side.i!==-1){expect(int(side.i,0,s.tiles.length-1)&&s.tiles[side.i].owner===src.id,'Проверь владельца.');any=true}
 }
 expect(any,'Укажи предмет сделки.');
 expect(x.give.i!==x.take.i||['cash','wind','cargo'].some(f=>x.give[f]!==x.take[f]),'Обе стороны предлагают одинаковые условия.')
}
function manage(s,x){
 const p=cur(s),i=x.i,b=s.tiles[i];
 switch(x.type){
 case 'end':return endTurn(s);
 case 'build':{
  expect(b&&b.owner===p.id&&b.level<4);expect(!s.used.includes('build'+i));
  if(b.level===3)expect(count(s,p,BOARD[i].g)>=2,'Для форта нужны два причала района.');
  if(b.level===2)expect(x.branch===1||x.branch===2,'Выбери специализацию.');
  let c=upgradeCost(s,i);spend(s,'build'+i);payFull(p,c);b.level++;
  if(b.level===3)b.branch=x.branch;
  b.safe=Math.max(b.safe,s.round+1);p.stat.builds++;
  return log(s,'«'+BOARD[i].name+'» · уровень '+b.level+'.')
 }
 case 'sell':{
  expect(b&&b.owner===p.id);spend(s);let n=sellValue(s,i);
  credit(p,n);Object.assign(b,{owner:-1,branch:0,level:0,safe:0});return log(s,'Причал возвращён городу за '+n+'.')
 }
 case 'tech':{
  expect(int(i,0,3)&&p.tech[i]<2&&sum(p.tech)<5,'Корабль принимает до пяти улучшений.');
  spend(s,'tech');payFull(p,shipCost(s,i));p.tech[i]++;return log(s,TECH[i].name+' · уровень '+p.tech[i]+'.')
 }
 case 'market':{
  expect(int(x.q,-5,5)&&x.q!==0);spend(s,'market');const q=x.q,r=rates(s,p);
  if(q>0){expect(p.cargo+q<=capacity(p),'Недостаточно места в трюме.');pay(p,r.buy*q);credit(p,0,q)}
  else{pay(p,0,-q);credit(p,-r.sell*q)}
  s.price=clamp(s.price+q,13,39);return log(s,(q>0?'Куплено':'Продано')+' ящиков · '+Math.abs(q)+' по '+(q>0?r.buy:r.sell)+'.')
 }
 case 'order':{
  let o=s.orders[i];expect(o&&o.id===x.id&&delivery(s,o));expect(shippingFree(s,p),'В караване этой главы нет свободных мест.');spend(s,'order');pay(p,0,o.qty);
  let prize=payout(s,o);credit(p,prize.cash,p.tech[1]===2?1:0,s.law===4?1:0,prize.vp);
  p.stat.orders++;p.delivered=(p.delivered||0)+1;s.orders[i]=order(s);return log(s,'Заказ сдан · +'+prize.vp+' славы, +'+prize.cash+' монет.')
 }
 case 'crew':{
  spend(s,'crew');credit(p,16,1,1);return log(s,'Снабжение · +16 монет, +1 груз, +1 ветер.')
 }
 case 'expedition':{
  expect(canSail(s,p));spend(s,'expedition');p.sailed++;pay(p,0,0,1);
  return startTest(s,'expedition',s.expedition,[s.active])
 }
 case 'trade':{
  tradeCheck(s,x);spend(s,'trade');let b=s.p[x.other];
  for(let field of ['cash','cargo','wind']){let delta=x.take[field]-x.give[field];p[field]+=delta;b[field]-=delta}
  if(x.give.i>=0)assign(s,x.give.i,b.id);if(x.take.i>=0)assign(s,x.take.i,p.id);
  let fmt=v=>[v.cash?v.cash+' мон.':'',v.cargo?v.cargo+' гр.':'',v.wind?v.wind+' вет.':'',v.i<0?'':BOARD[v.i].name].filter(Boolean).join(', ')||'—';
  return log(s,'Обмен · '+p.name+' ('+fmt(x.give)+') ↔ '+b.name+' ('+fmt(x.take)+').')
 }
 case 'loan':{
  spend(s,'bank');expect(p.debt<=200,'Лимит кредита исчерпан.');p.debt+=100;credit(p,100);
  return log(s,'Взята ссуда · +100 монет.')
 }
 case 'repay':{
  expect(p.debt>0&&p.cash>0);spend(s,'bank');let n=Math.min(p.cash,p.debt);pay(p,n);p.debt-=n;
  return log(s,'Погашено '+n+' монет долга.')
 }
 default:expect(false)
 }
}
export function chapterAwards(scores){
 const allSame=scores.every(v=>v===scores[0]);
 return scores.map(v=>({vp:allSame?6:[12,7,3][scores.filter(x=>x>v).length],cash:0}))
}
export function cupAwards(scores){
 const tie=scores.every(v=>v===scores[0]);
 return scores.map(v=>{let i=tie?1:scores.filter(x=>x>v).length;return {vp:[4,2,1][i],cash:[25,15,8][i]}})
}
function nextContest(s){
 if(s.tutorial)return 3;
 if(s.calm)return 1;
 if(!s.festival)return (chapter(s)-1)%3;
 if(!s.decks.cup?.length){
  const bag=Array.from({length:RACES.length},(_,i)=>i);
  for(let i=bag.length-1;i>0;i--){let j=rnd(s,i+1);[bag[i],bag[j]]=[bag[j],bag[i]]}
  const index=bag.findIndex(v=>v>=(s.cups?.length?3:13)&&v!==s.lastRace);
  if(index>=0)[bag[bag.length-1],bag[index]]=[bag[index],bag[bag.length-1]];
  s.decks.cup=bag
 }
 return s.lastRace=s.decks.cup.pop()
}
function endTurn(s){
 verifyGoals(s);
 const last=s.turn%3===0;
 if(last&&(s.tutorial||within(s)===MODES[s.mode].len))return startTest(s,'race',nextContest(s),[0,1,2]);
 if(last&&s.festival)return startTest(s,'cup',nextContest(s),[0,1,2])
 s.active=(s.active+1)%3;s.turn++;
 if(last){s.round++;nextWeather(s)}
 begin(s)
}
export const income=(s,p)=>(s.law===6?2:1)*sum(ports(s,p).map(t=>{let b=s.tiles[t.i];return 4+b.level*2+(b.branch===2?23:0)}));
export const interest=(s,p)=>s.law===6?0:Math.ceil(p.debt*(s.mode===0?.18:.12));
export function control(s,g){
 let a=s.p.map(p=>sum(ports(s,p).filter(t=>t.g===g).map(t=>s.tiles[t.i].level)));
 let best=Math.max(...a);return best>0&&a.filter(x=>x===best).length===1?a.indexOf(best):-1
}
function endChapter(s,scores){
 const gift=chapterAwards(scores);
 (s.cups??=[]).push({round:s.round,type:s.test.type,scores:[...scores],cause:'race'});
 s.report={race:s.test.type,players:s.p.map((p,i)=>{
  let influence=districts(s).filter((g,j)=>control(s,j)===i).length;
  let merit=influence*3+(s.law===7?areas(s,p)*2:0);
  let prize=gift[i].vp,pay=income(s,p),tax=interest(s,p);
  credit(p,pay,1,2,prize+merit);p.debt+=tax;p.raided=false;p.sailed=0;p.delivered=0;
  return {prize,pay,tax,merit,influence,points:scores[i]}
 })};
 s.test=null;s.trace.push(ranking(s));s.phase='chapter';
 log(s,'Глава '+chapter(s)+' завершена · '+RACES[s.report.race].name+'.',-1)
}
function council(s){
 if(!s.campaign||s.projects.length>=chapter(s))return changeChapter(s);
 s.phase='project';s.fund={ids:ranking(s).reverse().map(v=>v.id),bids:[],done:false}
}
export const projectTotal=b=>b.cash+25*b.boxes;
export const projectCap=(s)=>100+chapter(s)*50;
function invest(s,x){
 const fund=s.fund;
 expect(!fund.done&&x.at===fund.bids.length);
 const p=s.p[fund.ids[x.at]],c=chapter(s);
 expect(int(x.cash,0,Math.min(projectCap(s),p.cash))&&int(x.boxes,0,Math.min(3,p.cargo)),'Проверь сумму взноса.');
 fund.bids.push({id:p.id,cash:x.cash,boxes:x.boxes});
 if(fund.bids.length<3)return;
 const amounts=fund.bids.map(projectTotal),sumAll=sum(amounts),best=Math.max(...amounts),ok=sumAll>=PROJECTS[c-1][2],special=amounts.filter(v=>v===best).length===1;
 fund.total=sumAll;fund.won=ok;fund.done=true;
 for(let [j,b] of fund.bids.entries()){
   const q=s.p[b.id],amount=amounts[j];
   b.paid=ok?b.cash:Math.ceil(b.cash*.5);b.spent=ok?b.boxes:0;
   pay(q,b.paid,b.spent);
   b.bonus=ok&&amount>0?Math.min(12,Math.floor(amount/20))+(best===amount&&special?8:0):0;
   b.prize=ok?(c===3?areas(s,q)*2:c===5?ports(s,q).filter(t=>s.tiles[t.i].level===4).length*4:c===6?s.goals.filter(a=>a.owner===q.id).length*3:0):0;
   if(ok)credit(q,c===4?70:0,c===2?3:0,c===1?2:0,b.bonus+b.prize);if(ok&&c===4)q.wind=maxWind(q)
 }
 s.projects.push(ok);s.trace[c-1]=ranking(s);
 log(s,'Проект «'+PROJECTS[c-1][0]+'» · '+(ok?'завершён':'не хватило средств')+' · '+sumAll+' из '+PROJECTS[c-1][2]+'.',-1)
}
function changeChapter(s){
 s.fund=null;
 if(chapter(s)>=6){s.phase='over';log(s,'Итоги экспедиции подведены.',-1);return}
 let a=draw(s,'laws',LAWS.length);
 while(a===s.law)a=draw(s,'laws',LAWS.length);
 let b=draw(s,'laws',LAWS.length);while(b===a||b===s.law)b=draw(s,'laws',LAWS.length);
 s.vote={opts:[a,b],votes:[],ids:ranking(s).reverse().map(v=>v.id)};s.phase='vote'
}
function vote(s,n){
 expect(n===0||n===1);let v=s.vote;v.votes.push(n);
 if(v.votes.length<3)return;
 s.law=v.opts[sum(v.votes)>=2?1:0];s.round++;s.turn++;s.active=(s.active+1)%3;
 log(s,'Совет принял закон «'+LAWS[s.law][0]+'».',-1);nextWeather(s);begin(s)
}
function execute(s,x){
 let p=cur(s);
 switch(s.phase){
 case 'ready':case 'course':
  if(x.type==='item'){
   expect(canUse(s,x.j),'Реликвию можно применить раз за ход до отплытия.')
   p.items[x.j]--;s.itemUsed=x.j;credit(p,...RELICS[x.j].gift)
   log(s,'Использована реликвия «'+RELICS[x.j].name+'».')
   return
  }
  if(x.type==='friendly'){
   expect(s.phase==='ready'&&int(x.index,0,RACES.length-1)&&int(x.seed,1,2147483645))
   s.phase='race'
   s.test={cause:'friendly',type:x.index,ids:[0,1,2],level:level(s),seed:x.seed}
   return
  }
  if(x.type==='roll'||x.type==='reroll'){
   if(s.phase==='course'){expect(x.type==='reroll'&&!s.rerolled);pay(p,0,0,s.law===5?0:1);s.rerolled=true}
   else expect(x.type==='roll');
   s.dice=[1+rnd(s,6),1+rnd(s,6)];s.phase='course';return
  }
  if(x.type==='move'&&s.phase==='course'){
   const from=p.pos;let route=courses(s).find(z=>z.n===x.n);expect(route,'Курс недоступен.');pay(p,0,0,route.wind);
   p.pos=route.i;
   let coins=0;if(route.lap){
    coins=lapIncome(s);credit(p,coins,s.law===0?2:1,p.tech[0]===2?2:1,p.tech[0]===2?2:0);p.stat.laps++
   }
   for(const f of route.fees){
     const q=s.p[f.owner];credit(p,-f.price);credit(q,f.price);q.stat.rent+=f.price;
     log(s,'За проход · '+GUILDS[f.g].name+' · '+f.price+' монет → '+q.name+'.')
   }
   log(s,'Курс +'+route.n+' · '+BOARD[p.pos].name+(route.fee?' · патруль −'+route.fee:'')+(route.lap?' · за круг +'+coins+' монет.':'.'));
   s.expedition=slotTrial(s);if(intercept(s,from,route.n))return
   return arrive(s)
  }
  break;
 case 'danger':{
  expect(x.type==='respond');const message=settle(s,x,dangerOptions(s),()=>1+rnd(s,6),credit)
  log(s,message);return arrive(s)
 }
 case 'land':if(x.type==='land')return land(s,x.what);break;
 case 'auction':{
  let a=s.auction;expect(x.type==='bid'&&x.at===a.at);
  if(x.amount===0)a.passes.push(a.at);
  else{
   expect(int(x.amount,a.price+5,s.p[a.at].cash),'Недопустимая ставка.');a.price=x.amount;a.top=a.at
  }
  return stepBid(s)
 }
 case 'manage':return manage(s,x);
 case 'race':case 'trial':if(x.type==='done'&&x.seed===s.test.seed)return testDone(s,x);break;
 case 'chapter':if(x.type==='council')return council(s);break;
 case 'project':if(x.type==='invest')return invest(s,x);if(x.type==='reveal'&&s.fund.done)return changeChapter(s);break;
 case 'vote':if(x.type==='vote'&&x.at===s.vote.votes.length)return vote(s,x.n);break
 }
 expect(false,'Фаза хода уже изменилась.')
}
const prices={rates,cardPrice,shipCost,upgradeCost,purchasePrice,rent,payout,sellValue};
export function act(prev,cmd){
 const s={...JSON.parse(JSON.stringify({...prev,log:[],trace:[],botLog:[]})),log:prev.log.slice(),trace:prev.trace.slice(),botLog:(prev.botLog||[]).slice()};
 execute(s,cmd);verifyGoals(s);
 recordBots(prev,s,cmd,prices);
 if(s.phase==='manage'&&s.ap===0)s.info=s.info||'Приказы отданы.';
 return s
}
export const isFinal=s=>chapter(s)===6&&['chapter','over'].includes(s.phase);
const captainOrder=a=>Array.isArray(a)&&a.length===3&&a.every(i=>int(i,0,2))&&new Set(a).size===3;
const optionalFlag=v=>v===undefined||typeof v==='boolean';
export function validateSave(s){
 try{
  expect((s?.v===1||s?.v===2)&&int(s.mode,0,2)&&int(s.round,1,MODES[s.mode].rounds)&&int(s.active,0,2)&&int(s.first,0,2)&&int(s.turn,s.round*3-2,s.round*3)&&s.active===(s.first+s.turn-1)%3&&int(s.ap,0,2));
  expect(!s.tutorial&&[s.campaign,s.calm,s.festival,s.rerolled].every(optionalFlag)&&(s.aiLevel===undefined||int(s.aiLevel,0,2)));
  expect((s.rules===undefined||int(s.rules,1,2))&&int(s.initialSeed,1,4294967295));
  if(s.festival||s.cups!==undefined){
   expect(Array.isArray(s.cups)&&s.cups.length<=s.round&&s.cups.every((c,j)=>int(c.round,1,s.round)&&(!j||s.cups[j-1].round<c.round)&&int(c.type,0,RACES.length-1)&&[undefined,'cup','race'].includes(c.cause)&&Array.isArray(c.scores)&&c.scores.length===3&&c.scores.every(x=>int(x,-1000,100000))));
  }
  expect(int(s.weather,0,WEATHERS.length-1)&&int(s.law,-1,LAWS.length-1)&&int(s.price,13,39)&&int(s.seed,1,4294967295)&&int(s.serial,0,5000));
  expect(['ready','course','danger','land','auction','manage','race','trial','vote','chapter','project','over'].includes(s.phase));
  expect(Array.isArray(s.p)&&s.p.length===3&&s.p.every((p,i)=>p.id===i&&typeof p.name==='string'&&p.name.length<=20&&int(p.pos,0,s.tiles.length-1)&&int(p.job,0,5)&&p.tech.length===4&&p.tech.every(n=>int(n,0,2))&&sum(p.tech)<=5&&int(p.cargo,0,capacity(p))&&int(p.wind,0,maxWind(p))&&[p.cash,p.debt,p.vp,p.sailed,...['laps','bids','builds','orders','wins','losses','rent','duels'].map(k=>p.stat[k])].every(k=>int(k,0,1e7))));
  expect(s.p.every(p=>(p.skin===undefined||int(p.skin,0,5))&&(p.sail===undefined||int(p.sail,0,3))))
  if(s.series!==undefined){
   const {total,rounds,results}=s.series
   expect(s.phase==='race'&&s.test.cause==='friendly'&&[1,3,5,8,16].includes(total))
   expect(Array.isArray(rounds)&&rounds.length===total&&new Set(rounds.map(t=>t.type)).size===total&&rounds.every(t=>int(t.type,0,RACES.length-1)&&int(t.seed,1,2147483645)))
   expect(Array.isArray(results)&&results.length<total&&results.every(v=>Array.isArray(v)&&v.length===3&&v.every(n=>int(n,-1000,100000))))
   expect(s.test.seed===rounds[results.length].seed&&s.test.type===rounds[results.length].type)
  }
  expect(s.p.some(p=>!p.bot)&&s.p.every(p=>optionalFlag(p.bot)&&optionalFlag(p.raided)&&(p.delivered===undefined||int(p.delivered,0,200))));
  expect(Array.isArray(s.tiles)&&[28,36,60].includes(s.tiles.length)&&validItems(s)&&s.tiles.every((b,i)=>int(b.owner,-1,2)&&int(b.level,0,4)&&int(b.branch,0,2)&&int(b.safe,0,999)&&((b.owner===-1&&b.level===0)||(BOARD[i].g>=0&&b.level>0&&b.owner>=0))));
  expect(Array.isArray(s.orders)&&s.orders.length===4&&s.orders.every(o=>int(o.qty,1,10)&&int(o.g,-1,districts(s).length-1)&&int(o.id,1,5000)&&int(o.cash,0,500)&&int(o.vp,0,30)&&int(o.due,0,100)));
  expect(Array.isArray(s.goals)&&s.goals.length===5&&s.goals.every(g=>int(g.owner,-1,2)&&int(g.i,0,CHARTERS.length-1)));
  expect(Array.isArray(s.log)&&s.log.length<=600&&s.log.every(l=>int(l.p,-1,2)&&typeof l.text==='string'&&int(l.r,1,36)));
  expect(validReceipts(s));
  expect(Array.isArray(s.trace)&&s.trace.length<=6&&s.trace.every(t=>Array.isArray(t)&&t.length===3&&t.every(o=>int(o.id,0,2)&&int(o.total,-1e7,1e7))));
  expect(s.decks&&Object.entries(s.decks).every(([k,d])=>Array.isArray(d)&&d.length<=32&&d.every(i=>int(i,0,({cup:RACES.length,clash:RACES.length,laws:8,raid:3,goals:8,events:16,weather:10,trial:6,calm:3}[k]||0)-1))));
  expect(int(s.time,0,1e9)&&Array.isArray(s.used)&&s.used.every(i=>typeof i==='string')&&typeof s.info==='string');
  if(s.phase==='course')expect(s.dice?.length===2&&s.dice.every(n=>int(n,1,6)));
  expect(validTempest(s));
  if(['danger','land','auction','trial','manage'].includes(s.phase))expect(int(s.expedition,0,SOLO.length-1));
  const stop=BOARD[cur(s).pos],dock=s.tiles[cur(s).pos];
  if(s.phase==='land'&&(stop.type==='trial'||dock.owner!==-1&&dock.owner!==s.active))expect(int(s.signal,0,SOLO.length-1));
  if(s.phase==='land'&&BOARD[cur(s).pos].type==='event')expect(int(s.event,0,15));
  if(s.phase==='auction')expect(int(s.auction?.at,0,2)&&int(s.auction.top,-1,2)&&int(s.auction.price,0,1e7)&&s.auction.i===cur(s).pos&&stop.g>=0&&dock.owner===-1&&s.auction.at!==s.auction.top&&Array.isArray(s.auction.passes)&&s.auction.passes.length<=2&&s.auction.passes.every(i=>int(i,0,2)&&i!==s.auction.at)&&s.p[s.auction.at].cash>=s.auction.price+5&&(s.auction.top<0||s.p[s.auction.top].cash>=s.auction.price));
  if(['trial','race'].includes(s.phase))expect(['risk','raid','race','cup','expedition','land','friendly','clash'].includes(s.test?.cause)&&int(s.test.type,0,s.test.ids.length>1?RACES.length-1:5)&&int(s.test.level,0,3)&&int(s.test.seed,1,2147483645)&&s.test.ids.length>0&&s.test.ids.length<=3&&s.test.ids.every(i=>int(i,0,2)));
  if(s.phase==='race')expect(s.test.ids.join()==='0,1,2'&&(s.test.cause==='friendly'||s.test.cause==='clash'&&BOARD[cur(s).pos].type==='clash'||s.turn%3===0&&(s.test.cause==='race'||s.test.cause==='cup'&&s.festival&&s.round<MODES[s.mode].rounds)));
  if(s.phase==='trial'){
   const t=s.test;
   expect(t.ids[0]===s.active&&['raid','land','risk','expedition'].includes(t.cause));
   if(t.cause==='raid'||t.cause==='risk')expect(dock.owner!==s.active&&dock.owner>=0&&stop.g>=0);
   if(t.cause==='raid')expect(t.ids.length===2&&t.ids[1]===dock.owner&&cur(s).cash>=purchasePrice(s,cur(s).pos));
   else expect(t.ids.length===1)
  }
  if(s.campaign)expect(s.rules===2&&Array.isArray(s.projects)&&s.projects.length<=chapter(s)&&s.projects.every(v=>typeof v==='boolean'));
  if(s.phase==='project'){
   const f=s.fund;expect(s.campaign&&f&&f.ids.length===3&&new Set(f.ids).size===3&&f.ids.every(i=>int(i,0,2))&&Array.isArray(f.bids)&&f.bids.length<=3&&f.done===(f.bids.length===3));
   expect(f.bids.every((b,j)=>b.id===f.ids[j]&&int(b.cash,0,projectCap(s))&&int(b.boxes,0,3)&&(f.done?['paid','spent','bonus','prize'].every(k=>int(b[k],0,500)):b.cash<=s.p[b.id].cash&&b.boxes<=s.p[b.id].cargo)));
   if(f.done)expect(int(f.total,0,2000)&&typeof f.won==='boolean')
  }
  if(s.phase==='vote')expect(s.round<MODES[s.mode].rounds&&s.vote.opts.length===2&&s.vote.opts.every(i=>int(i,0,LAWS.length-1))&&Array.isArray(s.vote.votes)&&s.vote.votes.length<=2&&s.vote.votes.every(v=>int(v,0,1))&&captainOrder(s.vote.ids));
  if(['chapter','project','vote','over'].includes(s.phase))expect(s.turn%3===0&&within(s)===MODES[s.mode].len);
  if(['chapter','over'].includes(s.phase))expect(int(s.report.race,0,RACES.length-1)&&s.report.players.length===3&&s.report.players.every(a=>['prize','pay','tax','merit','influence','points'].every(k=>int(a[k],-1e4,1e7))));
  return true
 }catch{return false}
}
