import {outlook,latestEvent} from './hazards.js';
import {RELICS} from './relics.js';
import {BOARD, EVENTS, GUILDS, SOLO, RACES, TECH, CHARTERS, PROJECTS} from './data.js';

// Public receipts live separately from s.log. In particular, recording more detail must
// never change a bot's decisions, which also depend on the length of the ship's journal.
export const logLimit=600;
export const icons={
 roll:'die',move:'ship',buy:'anchor',own:'crate',rent:'coin',event:'wave',trial:'swords',
 duel:'swords',bid:'auction',won:'trophy',build:'house',tech:'wheel',market:'crate',
 order:'file',crew:'users',trade:'trade',loan:'bank',project:'flag',vote:'crown',sell:'coin'
};
const fields=['cash','cargo','wind','vp','debt'];
const deltaFor=(before,after)=>fields.map(k=>after[k]-before[k]);
function money(n,acc=false){
 const t=n%10,h=n%100;
 const word=h>=11&&h<=14?'монет':t===1?(acc?'монету':'монета'):t>=2&&t<=4?'монеты':'монет';
 return n+' '+word
}
const quote=s=>'«'+s+'»',site=i=>quote(BOARD[i].name);
const compact=v=>[v.cash?v.cash+' мон.':'',v.cargo?v.cargo+' гр.':'',v.wind?v.wind+' вет.':'',v.i<0?'':site(v.i)].filter(Boolean).join(', ')||'ничего';
const optionNames={clash:['Созвал всех на арену','Загрузил припасы'],wonder:['Взял реликвию','Пополнил припасы'],market:['Взял монеты и товар','Выбрал груз'],dock:['Пополнил припасы','Взял оплату за рейс'],start:['Получил аванс','Снарядил корабль']};
export function recordBots(prev,s,x,prices){
 if(!prev.p.some(p=>p.bot))return;
 const add=(id,kind,i,title,detail='',summary='',withDelta=true)=>{
  const was=prev.p[id],now=s.p[id];
  if(!was?.bot)return;
  // No amounts or choices enter the public history for private contributions or votes.
  const delta=withDelta?deltaFor(was,now):[0,0,0,0,0];
  if(withDelta){
   for(const [j,g] of s.goals.entries())if(g.owner===id&&prev.goals[j].owner===-1){
    detail+=' · Патент '+quote(CHARTERS[g.i][0])+' (+40 монет и 8 славы)'
   }
  }
  const seq=(s.botLog.at(-1)?.seq||0)+1;
  s.botLog.push({seq,turn:prev.turn,r:prev.round,p:id,kind,i,title,detail,summary,delta});
  if(s.botLog.length>logLimit)s.botLog.shift()
 };
 if(x.type==='invest'){
  add(prev.fund.ids[x.at],'project',-1,'Запечатал взнос','Суммы откроются после третьего взноса.','',false);
  if(s.fund.done){
   // Replace only the now-public receipts. Previous saves retain their sealed entries.
   const name=quote(PROJECTS[s.projects.length-1][0]);
   s.botLog=s.botLog.map(e=>{
    if(e.turn!==s.turn||e.kind!=='project')return e;
    const b=s.fund.bids.find(a=>a.id===e.p);
    return {...e,title:s.fund.won?'Проект завершён':'Проект не собран',detail:name+' · Списано '+money(b.paid)+', груз ×'+b.spent,
     delta:deltaFor(prev.p[e.p],s.p[e.p])}
   })
  }
  return
 }
 if(x.type==='vote'){
  add(prev.vote.ids[x.at],'vote',-1,'Проголосовал','Выбор капитана остаётся тайным.','',false);return
 }
 const id=prev.active,p=prev.p[id],now=s.p[id],i=p.pos,t=BOARD[i],b=prev.tiles[i];
 if(x.type==='bid'){
  const at=prev.auction.at;
  add(at,'bid',i,x.amount?'Ставка · '+money(x.amount):'Пас на торгах',site(i)+(x.amount?' · Деньги спишутся при победе.':' · Вышел из аукциона.'),'',false);
  if(!s.auction&&s.tiles[i].owner>=0){
   const winner=s.tiles[i].owner,price=x.amount||prev.auction.price;
   add(winner,'won',i,'Выиграл аукцион',site(i)+' за '+money(price,true),'Выиграл '+site(i)+' за '+price)
  }
  return
 }
 if(x.type==='trade'){
  const trade=(a,partner,give,take)=>add(a,'trade',take.i>=0?take.i:give.i,'Обмен с '+quote(partner.name),'Отдал '+compact(give)+' · Получил '+compact(take),'Обмен с '+quote(partner.name));
  trade(id,s.p[x.other],x.give,x.take);trade(x.other,p,x.take,x.give);return
 }
 if(x.type==='done'&&prev.test.cause==='raid'){
  const enemy=prev.test.ids[1],win=x.scores[0]>x.scores[1];
  const result=site(i)+' · '+x.scores.join(' : ')+(win?' · Выкуп за '+money(prices.purchasePrice(prev,i),true):' · Пошлина '+money(prices.rent(prev,i)));
  add(id,'duel',i,win?'Взял причал на абордаж':'Проиграл абордаж',result,(win?'Выкупил ':'Не взял ')+site(i));
  add(enemy,'duel',i,win?'Уступил причал':'Отбил абордаж',result,(win?'Уступил ':'Защитил ')+site(i));return
 }
 if(!p.bot)return;
 const receipt=(...args)=>add(id,...args);
 switch(x.type){
 case 'respond':{
   const h=outlook(prev),e=latestEvent(s),result=e.die?' · выпало '+e.die:''
   receipt('event',e.site,h.name+' · '+(e.won?'справился':'потери'),e.title+result+' · '+e.result,h.name+' · '+e.result)
   break
  }
  case 'item':receipt('event',i,'Использовал реликвию',RELICS[x.j].name+' · '+RELICS[x.j].desc);break
 case 'roll':case 'reroll':{
  const [a,c]=s.dice;
  receipt('roll',-1,x.type==='roll'?'Бросил кубики':'Перебросил кубики','Выпало '+a+' и '+c+' · Сумма '+(a+c));break
 }
 case 'move':{
  const dest=now.pos,lap=now.stat.laps>p.stat.laps,fee=prev.p.reduce((n,q,j)=>n+s.p[j].stat.rent-q.stat.rent,0);
  receipt('move',dest,'Остров '+site(dest),'Из порта '+site(i)+' · Путь +'+x.n+(lap?' · Прошёл старт':'')+(fee?' · Патрулям '+money(fee):''));break
 }
 case 'land':{
  const what=x.what;
  if(what==='buy'){
   const price=prices.cardPrice(prev,i);
   receipt('buy',i,'Купил причал',site(i)+' за '+money(price,true),'Купил '+site(i)+' за '+price)
  }else if(what==='bid'){
   receipt('bid',i,s.auction?'Начал аукцион':'Торги не состоялись',site(i)+(s.auction?' · Первая ставка от '+(s.auction.price+5)+' монет':' · Нет доступных ставок'))
  }else if(what==='pay'){
   const fee=prices.rent(prev,i);
   receipt('rent',i,'Заплатил пошлину',site(i)+' · '+money(fee)+' → '+prev.p[b.owner].name,'Пошлина '+fee+' за '+site(i))
  }else if(what==='harvest'||what==='dues'){
   const title=what==='dues'?'Собрал выручку':'Пополнил припасы';
   receipt('own',i,title,site(i)+' · Свой причал',title+' · '+site(i))
  }else if(what==='raid'){
   receipt('duel',i,'Вызвал на абордаж',site(i)+' · '+RACES[s.test.type].name)
  }else if(what==='risk'||what==='test'){
   receipt('trial',i,what==='risk'?'Оспорил пошлину':'Выбрал испытание',site(i)+' · '+SOLO[s.test.type].name)
  }else if(what==='skip'){
   receipt('own',i,'Взял припасы вместо испытания',site(i),'Взял припасы')
  }else if(t.type==='event'){
   const event=EVENTS[prev.event],choice=event[what==='left'?2:3][0];
   receipt('event',i,'Событие · '+event[0],site(i)+' · Выбрал '+quote(choice),quote(choice))
  }else{
   const title=optionNames[t.type][what==='left'?0:1];
   receipt('own',i,title,site(i),title)
  }
  break
 }
 case 'done':{
  if(prev.test.ids.length>1)break;
  const risk=prev.test.cause==='risk',name=SOLO[prev.test.type].name;
  const fee=risk?Math.ceil(prices.rent(prev,i)*(x.won?.25:1.5)):0;
  const title=risk?(x.won?'Снизил пошлину на 75%':'Заплатил повышенную пошлину'):x.won?'Прошёл испытание':'Проиграл испытание';
  receipt('trial',i,title,name+(risk?' · '+money(fee)+' → '+prev.p[b.owner].name:''),risk?'Пошлина '+fee+' за '+site(i):(x.won?'Победа · ':'Поражение · ')+name);break
 }
 case 'expedition':receipt('trial',i,'Отправился в поход',SOLO[s.test.type].name);break;
 case 'build':{
  const tile=s.tiles[x.i],type=tile.level===2?'склад':tile.level===4?'форт':tile.branch===1?'таможню':'факторию';
  const cost=prices.upgradeCost(prev,x.i);
  receipt('build',x.i,'Построил '+type,site(x.i)+' · Ур. '+tile.level+' · '+money(cost.gold)+(cost.goods?', груз ×'+cost.goods:''),'Построил '+type+' · '+site(x.i));break
 }
 case 'sell':receipt('sell',x.i,'Продал причал городу',site(x.i)+' за '+money(prices.sellValue(prev,x.i),true),'Продал '+site(x.i));break;
 case 'tech':{
  const tech=TECH[x.i].name+' '+(now.tech[x.i]===2?'II':'I'),cost=prices.shipCost(prev,x.i);
  receipt('tech',-1,'Улучшил корабль',tech+' · '+money(cost.gold)+', груз ×'+cost.goods,tech+' за '+cost.gold);break
 }
 case 'market':{
  const title=x.q>0?'Купил груз':'Продал груз',qty=Math.abs(x.q),price=prices.rates(prev,p)[x.q>0?'buy':'sell'];
  receipt('market',-1,title,'Биржа · '+qty+' × '+price+' = '+money(qty*price),title+' ×'+qty+' за '+(qty*price));break
 }
 case 'order':{
  const order=prev.orders[x.i],district=order.g<0?'Любой порт':GUILDS[order.g].name;
  const pay=prices.payout(prev,order,p);
  receipt('order',i,'Выполнил заказ',district+' · Груз ×'+order.qty+' за '+money(pay.cash,true),'Заказ +'+money(pay.cash));break
 }
 case 'crew':receipt('crew',-1,'Взял снабжение','Провизия для следующего рейса','Снабжение');break;
 case 'loan':receipt('loan',-1,'Взял кредит','Банк одобрил 100 монет','Кредит +100');break;
 case 'repay':receipt('loan',-1,now.debt?'Вернул часть долга':'Погасил долг','Банку выплачено '+money(p.debt-now.debt),'Вернул банку '+(p.debt-now.debt));break
 }
}
export function validReceipts(s){
 const rows=s.botLog,integer=Number.isInteger;
 if(rows===undefined)return true;
 return Array.isArray(rows)&&rows.length<=logLimit&&rows.every((e,j)=>
  e&&integer(e.seq)&&e.seq>0&&e.seq<100000&&(!j||e.seq===rows[j-1].seq+1)&&
  integer(e.turn)&&e.turn>=1&&e.turn<=s.turn&&integer(e.r)&&e.r===Math.ceil(e.turn/3)&&
  integer(e.p)&&e.p>=0&&e.p<=2&&integer(e.i)&&e.i>=-1&&e.i<s.tiles.length&&
  typeof e.kind==='string'&&Object.hasOwn(icons,e.kind)&&
  [e.title,e.detail,e.summary].every(v=>typeof v==='string'&&v.length<=420)&&
  Array.isArray(e.delta)&&e.delta.length===fields.length&&e.delta.every(v=>integer(v)&&Math.abs(v)<1e7))
}
