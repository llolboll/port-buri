import {ic} from './icons.js';
import {player,esc,btn,row,chip,star,section,panel} from './ui.js';
import {FLEETS,COLORS,RACES} from './data.js';
import {bindings,keyNames,normalizeKey} from './contests.js';
import {cupAwards} from './engine.js';
import {shuffle} from './puzzles.js';
import {randgen} from './art.js';

export const skillLabels=['Лёгкие','Обычные','Сильные'];
export const practiceSkill=d=>[0,1,1,2][d]??1;
export const who=(names,bots,looks=[])=>FLEETS.map((fallback,id)=>({id,...looks[id],name:names[id]?.trim()||fallback,bot:!!bots[id]}));
export function company(crew,flags,ai){
 return panel('Экипажи', '<p>Здесь можно передать управление другу или боту. Монеты, владения и роль останутся у капитана.</p>'+
 crew.map((p,i)=>row('<span class="grow">'+player(p)+'</span>'+btn('swap:'+i,flags[i]?'Бот':'Игрок',flags[i]?'wheel':'users',flags[i]?'primary':'dark',!flags[i]&&flags.filter(Boolean).length===2),'between')).join('')+
 section('Сила ботов',row(skillLabels.map((t,i)=>btn('strength:'+i,t,'',i===ai?'primary grow':'dark grow')).join('')))+
 '<small>Сила влияет на выбор маршрутов и сделок, меткость и скорость реакции на аренах.</small>',
 '',btn('pause','Назад','back','dark')+btn('applyCrew','Применить','check','primary'),'users')
}
export function keyboard(back){
 const make=(key,i,j)=>'<kbd data-bind="'+key+'" class="bind'+j+'"><span>'+keyNames[i][j]+'</span><small>'+['↑','←','↓','→','Действие'][j]+'</small></kbd>';
 return panel('Проверка клавиш','<p>Зажмите направления и действия одновременно. Подсветка показывает, какие клавиши получает игра. Попробуйте удержать по диагонали и по действию для каждого игрока.</p>'+
 '<div class="grid3 keysdemo">'+bindings.map((arr,i)=>section('Капитан '+(i+1),'<div class="bindgrid" style="--pc:'+COLORS[i]+'">'+arr.map((key,j)=>make(key,i,j)).join('')+'</div>')).join('')+'</div>'+
 row('<b id="keyCount">Нажато · 0</b><span id="keyMax">Рекорд · 0</span>','between')+
 '<small>Второму игроку подходят цифровой блок и верхний ряд. Если часть клавиш не загорается, попробуйте другой ряд цифр или подключите дополнительную клавиатуру. Русская раскладка тоже работает.</small>',
 'wide',btn(back,'Готово','check','primary'),'toggle')
}
export function listenKeys(){
 const keys=new Set();let top=0;
 const marks=[...document.querySelectorAll('[data-bind]')];
 return (code,down)=>{
  if(code){if(down)keys.add(code);else keys.delete(code)}else keys.clear();
  const on=new Set(Array.from(keys,normalizeKey));
  let n=0;for(let el of marks){let ok=on.has(el.dataset.bind);el.classList.toggle('hot',ok);if(ok)n++}
  top=Math.max(n,top);
  document.getElementById('keyCount').textContent='Нажато · '+n;
  document.getElementById('keyMax').textContent='Рекорд · '+top;
 }
}
export function newCup(n,people,level,seed){
 const r=randgen(seed),types=shuffle(r,RACES.map((_,i)=>i).slice(3)).slice(0,n);
 if(n===RACES.length)for(const mode of shuffle(r,[0,1,2]))types.splice(1+Math.floor(r()*types.length),0,mode);
 return {people,level,rounds:types.map(type=>({type,seed:1+Math.floor(r()*2147483645)})),results:[]}
}
export const cupLive=c=>c&&c.results.length<c.rounds.length;
export function isCup(c){
 try{
  return Array.isArray(c.people)&&c.people.length===3&&c.people.every((p,i)=>p.id===i&&typeof p.name==='string'&&p.name.length<=20&&typeof p.bot==='boolean')&&
   !c.people[0].bot&&[0,1,2,3].includes(c.level)&&Array.isArray(c.rounds)&&[3,5,8,13,RACES.length].includes(c.rounds.length)&&c.rounds.every(t=>Number.isInteger(t.type)&&RACES[t.type]&&Number.isInteger(t.seed)&&t.seed>0&&t.seed<=2147483646)&&
   Array.isArray(c.results)&&c.results.length<=c.rounds.length&&c.results.every(v=>Array.isArray(v)&&v.length===3&&v.every(z=>Number.isInteger(z)&&Math.abs(z)<20000))
 }catch{return false}
}
export function cupPage(c){
 const live=cupLive(c),n=c.results.length;
 const totals=c.people.map(p=>({p,sum:0,firsts:0,last:0}));
 for(const results of c.results){
  const gifts=cupAwards(results);
  gifts.forEach(({vp},j)=>{totals[j].sum+=vp;totals[j].last=vp;if(vp===4)totals[j].firsts++})
 }
 totals.sort((a,b)=>b.sum-a.sum||b.firsts-a.firsts);
 const winners=totals.filter(v=>v.sum===totals[0].sum&&v.firsts===totals[0].firsts);
 const last=live?c.rounds[n]:null;
 return panel('Кубок архипелага',
  (live?row(chip('Арена '+(n+1)+' / '+c.rounds.length)+'<h2>'+RACES[last.type].name+'</h2>','wrap'):'<div class="winner">'+ic('trophy',46)+'<h2>'+(winners.length>1?'Делят кубок':'Кубок получает')+' · '+winners.map(q=>esc(q.p.name)).join(' и ')+'</h2></div>')+
  '<div class="grid3 cup-score">'+totals.map(({p,last,sum,firsts})=>section(player(p)+(p.bot?' · Бот':''),'<div class="total">'+star(sum)+'</div><small>'+(n?'За последнюю арену +'+last+' · Побед '+firsts:'Пока нет очков')+'</small>')).join('')+'</div>'+
  '<div class="cuplist">'+c.rounds.map(({type},i)=>row(ic(RACES[type].icon,19)+'<span class="grow">'+RACES[type].name+'</span>'+(i<n?c.results[i].map((v,id)=>'<b style="color:'+COLORS[id]+'">'+v+'</b>').join(''):i===n?chip('Далее'):'<small>'+(i+1)+'</small>'),i===n?'current':'')).join('')+'</div>'+
  '<small>За места начисляем 4, 2 и 1 очко. При равном счёте на арене делите лучшую награду, при общей ничьей получаете по 2. В финале при равенстве решает число побед. Этот кубок сохраняется отдельно от партии.</small>',
  'wide',btn('practice','К испытаниям','back','dark')+btn(live?'nextCup':'rematch',live?'Играть':'Реванш',live?'play':'refresh','primary big'),'trophy')
}
