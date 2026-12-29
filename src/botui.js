import {outlook} from './hazards.js';
import {ic} from './icons.js';
import {player,esc,btn,ib,row,panel,chip,gold,wind,star,box,dice} from './ui.js';
import {BOARD,COLORS,SOLO} from './data.js';
import {icons} from './botlog.js';

const compass=(e,style='square')=>ib('track:'+e.seq,'pin','Показать на карте · '+BOARD[e.i].name,style);
const keeper=(s,e)=>player(s.p[e.p]);
const count=v=>(v>0?'+':'−')+Math.abs(v);
const values=[gold,box,wind,star,v=>'<span class="num debt">Долг '+v+'</span>'];
const meaning=['Монеты','Груз','Ветер','Слава','Долг'];
function changes(e){
 const numbers=e.delta.map((v,i)=>v?'<span title="'+meaning[i]+'">'+values[i](count(v))+'</span>':'').join('');
 return numbers?'<div class="botdelta">'+numbers+'</div>':''
}
const privateTurn=s=>s.phase==='project'||s.phase==='vote';
export function latest(s){
 const item=s.botLog?.at(-1);
 return item?.turn===s.turn?item:null
}
export function delay(s,pace,lesson){
 if(pace===0)return Infinity;
 if(pace===2)return 390;
 const last=latest(s);
 if(privateTurn(s)||!last)return 980;
 if(last.kind==='roll')return 1230;
 if(last.kind==='move')return 1370;
 if(last.kind==='bid')return 1270;
 return lesson?2470:2260
}
function action(s){
 if(s.phase==='trial')return s.test.ids.length>1?'Абордаж':'Испытание «'+SOLO[s.test.type].name+'»';
 return ({
  danger:'Решение капитана',ready:'Бросок кубиков',course:'Выбор маршрута',land:'Решение в порту',
  auction:'Ставка или пас',manage:s.ap===2?'Первый приказ':s.ap===1?'Второй приказ':'Конец хода',
  vote:'Тайное голосование',project:'Тайный взнос'
 })[s.phase]||'Действие бота'
}
function initial(s,bot){
 const loc='Остров «'+BOARD[bot.pos].name+'»';
 if(s.phase==='auction'){
  const a=s.auction;
  return ['Торги за причал','«'+BOARD[a.i].name+'» · '+(a.top<0?'Стартовая ставка от '+(a.price+5):'Лидирует '+s.p[a.top].name+' · '+a.price)+' монет']
 }
 if(s.phase==='vote')return ['Выбирает закон','Голос каждого капитана остаётся тайным.'];
 if(s.phase==='project')return ['Готовит взнос','Суммы откроются, когда все примут решение.'];
 if(s.phase==='ready')return ['Начинает ход',loc];
 return [action(s),loc]
}
function ticket(s,e,bot){
 const h=s.phase==='danger'?outlook(s):null
 const [title,detail]=h?[h.name,h.warning+' · '+bot.name+' выбирает защиту.']:e?[e.title,e.detail]:initial(s,bot);
 return '<div class="botaction" role="status" aria-live="polite">'+
  row('<span class="botglyph">'+ic(e?icons[e.kind]:'compass',22)+'</span><h2 class="grow">'+esc(title)+'</h2>')+
  '<p>'+esc(detail)+'</p>'+(e?changes(e):'')+
  (s.phase==='course'?dice(s.dice):'')+
  (!h&&e&&e.i>=0&&!s.tutorial?btn('track:'+e.seq,'Показать остров','pin','link botlook'):'')+'</div>'
}
function small(s,e){
 return '<div class="botpast">'+ic(icons[e.kind],16)+'<div>'+keeper(s,e)+' · '+esc(e.summary||e.title)+(e.kind==='roll'?' · '+esc(e.detail):'')+'</div></div>'
}
export function panelBody(s,bot,pace,wait){
 const log=s.botLog||[],last=latest(s);
 const now=last&&last.p===bot.id&&!privateTurn(s)&&s.phase!=='auction'?last:null;
 let earlier=log.slice(-9).reverse().filter(e=>e!==now&&e.turn===s.turn&&!['project','vote'].includes(e.kind)).slice(0,4);
 let subtitle='Ранее за этот ход';
 if(!earlier.length&&!now&&!privateTurn(s)){
  earlier=log.slice(-10).reverse().filter(e=>e.summary&&e.turn===s.turn-1).slice(0,2);
  subtitle='В прошлый ход'
 }
 const context=earlier.length?'<div class="botpastlist"><small>'+subtitle+'</small>'+earlier.map(e=>small(s,e)).join('')+'</div>':'';
 const part=pace===0?'manual':'timed';
 const paceBtns=['По шагам','Авто','Быстро'].map((v,i)=>btn('pace:'+i,v,'',pace===i?'on':'')).join('');
 const caption=pace===0?'Дальше · Пробел':'Дальше';
 return row('<span class="badge">'+ic('wheel',21)+'</span><div class="pname grow"><small>Ход бота · Раунд '+s.round+'</small>'+player(bot)+'</div>'+
  (s.tutorial?btn('leaveLesson','Выйти','','link'):ib('botlog','book','Все ходы ботов','quiet')),'actor')+
  '<div class="orderbody">'+ticket(s,now,bot)+context+
  (s.tutorial?'<small>Капитаны играют сами. После хода «Янтаря» все трое встретятся на арене.</small>':'')+'</div>'+
  '<div class="botcontrols '+part+'"><small>Далее · '+esc(action(s))+'</small>'+
  '<div class="botpace" role="group" aria-label="Скорость ходов ботов">'+paceBtns+'</div>'+
  btn('botNext',caption,'right',pace===0?'primary full':'dark full')+
  (pace?'<div class="botmeter"><i style="animation-duration:'+wait+'ms"></i></div>':'')+'</div>'
}
export function brief(s){
 // Show the last two turns even when the arena changes the round number.
 const groups=new Map();
 for(const e of (s.botLog||[]).slice(-72)){
  if(e.turn>=s.turn||e.turn<s.turn-2||e.p===s.active||['vote','project'].includes(e.kind))continue;
  if(!groups.has(e.p))groups.set(e.p,[]);
  groups.get(e.p).push(e)
 }
 const rows=[];
 for(const [id,items] of groups){
  let main=items.filter(e=>e.summary);
  if(!main.length)main=items.filter(e=>e.kind==='move'||e.kind==='bid').slice(-1);
  if(!main.length)continue;
  const text=main.map((e,j)=>{
   if(e.kind==='build'&&main.slice(0,j).some(a=>a.i===e.i))return esc(e.title);
   return esc(e.summary||e.title)
  }).join('. ');
  rows.push('<div class="briefrow" style="--ink:'+COLORS[id]+'">'+player(s.p[id])+'<span>'+text+'.</span></div>')
 }
 if(!rows.length)return '';
 return '<button class="botbrief" data-act="botlog">'+row(ic('book',16)+'<b class="grow">Что сделали боты</b>'+ic('right',16))+
  rows.join('')+'</button>'
}
export function actionLink(s,e){
 return '<button data-act="botlog" class="botbrief botnotice">'+row(keeper(s,e)+'<b class="grow">'+esc(e.summary||e.title)+'</b>'+ic('right',15))+'</button>'
}
function line(s,e){
 const who=s.p[e.p];
 return '<div class="botrow" style="--ink:'+COLORS[e.p]+'"><div class="blogicon">'+ic(icons[e.kind],20)+'</div>'+
  '<div class="brieftext">'+row(player(who)+'<b>'+esc(e.title)+'</b>','wrap')+'<small>'+esc(e.detail)+'</small></div>'+
  changes(e)+(e.i>=0?compass(e,'dark square'):'<span class="pinspace"></span>')+'</div>'
}
export function journal(s,filter=3){
 const history=s.botLog||[];
 const visible=history.filter(e=>filter===3||e.p===filter).reverse();
 const tabs=[btn('botlog:3','Все','',filter===3?'primary':'dark')];
 for(const p of s.p)if(p.bot||history.some(e=>e.p===p.id)){
  tabs.push(btn('botlog:'+p.id,esc(p.name),'',filter===p.id?'primary':'dark'))
 }
 let prior=0;
 const body=visible.map(e=>{
  let heading='';
  if(e.turn!==prior){
   prior=e.turn;
   const owner=s.p[(s.first+e.turn-1)%3];
   heading='<div class="botround">Раунд '+e.r+' · Ход '+e.turn+' · '+esc(owner.name)+'</div>'
  }
  return heading+line(s,e)
 }).join('');
 const empty='<p>Здесь появятся броски, покупки, ставки, улучшения и другие действия ботов. В старых сохранениях запись начнётся со следующего действия.</p>';
 return panel('Ходы ботов',row(tabs.join(''),'wrap botfilters')+
  '<div class="botrows">'+(body||empty)+'</div>','wide botjournal',
  btn('log','Судовой журнал','book','dark')+btn('close','К игре','back','primary'),'wheel')
}
export function looking(s,e){
 return '<div class="explore botexplore">'+row(btn('view','К игре','back','primary')+
  btn('botlog','Ходы ботов','book','dark')+'<div>'+row(keeper(s,e)+'<b>'+esc(e.title)+'</b>')+
  '<small>'+esc(e.detail)+'</small></div>'+changes(e),'wrap')+'</div>'
}
