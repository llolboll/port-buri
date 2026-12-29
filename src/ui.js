import {outlook,eventAt,latestEvent} from './hazards.js'
import {face} from './crews.js'
import {RELICS,findAt,isGrand,shrine} from './relics.js';
import {ic,emblem} from './icons.js';
import {BOARD,COLORS,JOBS,LAWS,EVENTS,GUILDS,CHAPTERS,MODES,WEATHERS,STOPS,SOLO,RACES,TECH,FLEETS,CHARTERS} from './data.js';
import * as E from './engine.js';
export const esc=x=>String(x??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
export const btn=(id,label,icon='',cls='',disabled=false,tip='')=>'<button type="button" class="btn '+cls+'" data-act="'+id+'" '+(disabled?'disabled ':'')+(tip?'title="'+esc(tip)+'" aria-label="'+esc(tip)+'"':'')+'>'+(icon?ic(icon):'')+(label?'<span>'+label+'</span>':'')+'</button>';
export const ib=(id,icon,label,cls='')=>btn(id,'',icon,'square '+cls,false,label);
export const row=(content,cls='')=>'<div class="row '+cls+'">'+content+'</div>';
export const gold=(n)=>'<span class="num cash">'+ic('coin',16)+n+'</span>',box=(n)=>'<span class="num goods">'+ic('crate',16)+n+'</span>',wind=(n)=>'<span class="num gust">'+ic('wind',16)+n+'</span>',star=n=>'<span class="num victory">'+ic('score',16)+n+'</span>';
export const dt=(sec,full=false)=>[Math.floor(sec/3600),Math.floor(sec/60)%60,...(full?[Math.floor(sec%60)]:[])].map(x=>String(x).padStart(2,'0')).join(':');
export const cost=t=>gold(t.gold)+(t.goods?box(t.goods):'');
export const player=(p)=>'<b class="person" style="--pc:'+COLORS[p.id]+'">'+esc(p.name)+'</b>';
export const chip=(s,k='')=>'<span class="chip '+k+'">'+s+'</span>';
export const line=(a,b,cls='')=>'<div class="pair '+cls+'"><span>'+a+'</span><b>'+b+'</b></div>';
export const section=(title,body,cls='')=>'<div class="sheet '+cls+'">'+(title?'<h3>'+title+'</h3>':'')+body+'</div>';
export const panel=(name,body,cls='',end='',icon='')=>'<div class="scrim"><section role="dialog" aria-modal="true" aria-label="'+esc(name)+'" class="panel '+cls+'"><header>'+row((icon?ic(icon,24):'')+'<h2>'+esc(name)+'</h2>')+ib('close','close','Закрыть','quiet')+'</header><div class="scroll">'+body+'</div>'+(end?'<footer>'+end+'</footer>':'')+'</section></div>';
export const tileInfo=(s,i,here=false)=>{
 let t=BOARD[i],b=s.tiles[i],p=E.cur(s),d=GUILDS[t.g];
 if(!d)return chip(ic(STOPS[t.type][0],15)+STOPS[t.type][1]);
 let val=b.owner<0?gold(E.cardPrice(s,i)):gold(E.rent(s,i));
 return row('<span class="sigil" style="color:'+d.hue+'">'+ic(d.sigil,17)+d.goods+'</span>'+(here?'<span class="grow"></span>'+val:''),'wrap')
};
export const helpLink=(id,txt='Что делать?')=>btn('rules:'+id,txt,'info','link');
export function titleScreen(has,s,settings){
 return '<div class="splash"><div class="homebox">'+emblem()+'<h1>Порт Бурь</h1><p class="tagline">Три капитана. Одна корона.</p><div class="menu">'+
  (has?btn('continue','Продолжить','play','primary big')+'<div class="resume">'+(s.tempest?'Бурные воды · ':'')+'Раунд '+s.round+' из '+MODES[s.mode].rounds+' · '+esc(E.cur(s).name)+'</div>':'')+
  btn('new','Новая партия','wheel',has?'dark big':'primary big')+
  btn('online','Играть по сети','users','dark networkGame')+
  btn('learn','Пройти обучение','compass','dark trylesson')+
  row(btn('practice','Испытания','swords','dark')+btn('rules:0','Правила','book','dark'),'menurow')+
  row(btn('saves','Сохранения','save','link')+btn('settings','Настройки','toggle','link'),'center')+'</div></div>'+
  row(ib('sound',settings.sound?'volume':'mute','Звук')+ib('fs','fullscreen','На весь экран'),'tr')+
  row(ic('users',17)+'<span>1–3 игрока за одним экраном или по сети</span>','bl')+
  '<span class="version">'+(document.body.dataset.graphics==='cpu'?'3D на процессоре · ':'')+'3.2</span></div>'
}
function watersPicker(active){
 return '<div class="watersPicker" role="group" aria-label="Режим партии">'+
  '<button type="button" data-act="waters:0" aria-pressed="'+!active+'">'+ic('anchor',23)+'<span><b>Классика</b><small>Обычные правила</small></span></button>'+
  '<button type="button" data-act="waters:1" aria-pressed="'+!!active+'">'+ic('vortex',26)+'<span><b>Бурные воды</b><small>Торнадо, грозы, пираты, цунами и набеги на острова</small></span></button></div>'
}
function warning(s,short=false){
 const h=outlook(s)
 if(!h)return ''
 return '<button data-act="forecast" class="dangerNotice '+(short?'slim':'')+'">'+ic(h.icon,23)+
  '<span><b>'+h.name+'</b><small>'+h.warning+'</small></span>'+ic('info',16)+'</button>'
}
function dangerPanel(s){
 const {h,threshold,fort,part,plans,penalty}=E.dangerOptions(s)
 const site=h.target>=0?'«'+BOARD[h.target].name+'» · ур. '+s.tiles[h.target].level:'Переход +'+s.tempest.crossing.n+' · '+BOARD[E.cur(s).pos].name
 const safe=plans.map(plan=>btn('respond:'+plan.type+':'+s.turn,
  '<b>'+plan.name+'</b><small>'+(plan.cash?gold('−'+plan.cash):'')+(plan.cargo?box('−'+plan.cargo):'')+(plan.wind?wind('−'+plan.wind):'')+(plan.type==='defend'?star('+1'):'')+' · '+(plan.allowed?'Без риска':'Не хватает')+'</small>',
  plan.type==='defend'?'shield':'anchor','dark relief full',!plan.allowed)).join('')
 return '<div class="threatHeadline">'+ic(h.icon,31)+'<div><small>'+site+'</small><h2>'+h.name+'</h2></div></div>'+
  '<p>'+h.body+'</p><div class="riskBox">'+
   '<strong>'+ic('die',19)+' Бросок на '+threshold+'–6</strong>'+
   '<div>Успех '+gold('+18')+star('+3')+'</div><div class="riskLoss">Провал · '+penalty+'</div>'+
   '<small>'+(part?TECH[h.perk].name+' · бонус +'+part:'Бонус за улучшение «'+TECH[h.perk].name+'»')+(fort?' · форт +1':'')+'</small></div>'+
  btn('respond:risk:'+s.turn,h.risk,'die','primary full riskAction')+
  '<small class="orLine">Или гарантированная защита</small>'+safe
}
function dangerReceipt(s){
 const entry=latestEvent(s)
 if(!entry)return ''
 const h=eventAt(s)
 return '<div role="status" class="dangerResult '+(entry.won?'reliefWin':'reliefLost')+'">'+
  (entry.die?die(entry.die):ic('shield',22))+'<span><b>'+h.name+' · '+(entry.die?(entry.won?'Успех':'Потери'):'Защита')+
  '</b><small>'+esc(entry.result)+'</small></span></div>'
}
export function setup(pref){
 const mode=MODES[pref.mode];
 return '<div class="prematch"><div class="setup">'+
  row(ib('home','back','В главное меню')+'<div class="grow"><h2>Соберите экипажи</h2><p>Выбери роли и состав команды.</p></div>'+(pref.bots.some(Boolean)?btn('botSkill','Боты · '+['Лёгкие','Обычные','Сильные'][pref.aiLevel],'wheel','dark'):'')+(!pref.bots[0]&&pref.bots[1]&&pref.bots[2]?btn('allHuman','Без ботов','users','dark'):btn('solo','Я и два бота','users','dark'))+ib('keys:0','toggle','Проверить клавиши')+ib('rules:0','book','Правила'),'setuphead')+
  '<div class="grid3 options">'+pref.names.map((name,i)=>{
    const role=pref.jobs[i],job=JOBS[role];
    return '<div class="captainchoice" style="--pc:'+COLORS[i]+'"><button class="dressLocal" data-act="wardrobe:'+i+'" title="Выбрать пирата и паруса">'+face(pref.looks[i])+'<span>Облик</span></button>'+btn('bot:'+i,pref.bots[i]?'Бот':'Игрок',pref.bots[i]?'wheel':'users',pref.bots[i]?'primary botpick':'dark botpick')+'<label>Капитан '+(i+1)+'<input autocomplete="off" maxlength="20" class="username" data-name="'+i+'" placeholder="'+FLEETS[i]+'" value="'+esc(name)+'"></label>'+
     row(ib('job:'+i+':-1','left','Предыдущая роль','quiet')+'<b>'+job.name+'</b>'+ib('job:'+i+':1','right','Следующая роль','quiet'),'between job')+'<p>'+job.desc+'</p></div>'
  }).join('')+'</div><div class="grid3 modes">'+MODES.map((m,i)=>btn('mode:'+i,'<b>'+m.title+'</b><small>'+m.rounds+' раундов · '+m.time+' · '+m.level+'</small>',i===pref.mode?'check':'','mode '+(i===pref.mode?'sel':''))).join('')+'</div>'+
  '<div class="chooseChart"><span>'+ic('compass',19)+' Архипелаг</span>'+[28,36,60].map((n,i)=>btn('chartSize:'+n,['Малый · 28','Классика · 36','Дальние моря · 60'][i],pref.chartSize===n?'check':'',pref.chartSize===n?'primary':'dark')).join('')+'</div>'+
  watersPicker(pref.tempest)+
  row('<label class="inline"><input type="checkbox" id="calm" '+(pref.calm?'checked':'')+'> Упор на головоломки</label><span class="grow"></span><small>'+mode.level+' · 6 глав</small>'+btn('start','Начать игру','ship','primary big'),'wrap setupfoot')+
  '<p class="note">'+(pref.calm?'В одиночных испытаниях будут только задачи без таймера. Общие состязания — на меткость.':'После каждого раунда все трое играют на одной арене. Кнопки «Игрок» и «Бот» меняют управление.')+'</p></div></div>'
}
export function header(s,settings,viewOnly){
 const h=outlook(s),w=h||WEATHERS[s.weather];
 return '<div class="topline decktop">'+
  row(ib('pause','more','Меню и пауза')+'<button class="logoround" data-act="score">'+(s.tutorial?'<b>Обучение</b><small>Раунд 1 из 1</small>':'<b>Раунд '+s.round+' <em>/ '+MODES[s.mode].rounds+'</em></b><small>Глава '+E.chapter(s)+' из 6</small>')+'</button>','navtitle')+
  captainList(s)+
  '<button class="season" data-act="forecast" title="Сводка с маяка">'+ic(w.icon,24)+'<span><b>'+w.name+'</b><small>'+(h?'Бурные воды':s.law<0?'Прогноз и совет':LAWS[s.law][0])+'</small></span></button>'+
  row(ib('sound',settings.sound?'volume':'mute','Звук','hideS')+btn('rules:0','Правила','book','dark howto')+ib('fs','fullscreen','На весь экран','hideS')+ib('pause','pause','Пауза'), 'headerbuttons')+'</div>'
}
export function captainList(s){
 const acting=s.phase==='auction'?s.auction.at:s.phase==='vote'?s.vote.ids[s.vote.votes.length]:s.phase==='project'&&!s.fund.done?s.fund.ids[s.fund.bids.length]:s.active;
 return '<div class="scorestrip">'+
  s.p.map(p=>'<button data-act="profile:'+p.id+'" title="'+esc(p.name)+' · '+JOBS[p.job].name+' · открыть профиль" style="--pc:'+COLORS[p.id]+'" class="crewcell '+(acting===p.id?'acting':'')+'">'+
   '<strong class="portraitNumber">'+face(p)+'<b>'+(p.id+1)+'</b></strong><div class="whohead">'+row('<b>'+esc(p.name)+(p.bot?' · Бот':'')+'</b>'+star(E.score(s,p).total),'scores')+
   row(gold(p.cash)+box(p.cargo)+wind(p.wind)+(p.debt>0?'<span class="debt">−'+p.debt+'</span>':''),'resources')+'</div></button>').join('')+'</div>'
}
const steps=['Бросок','Курс','В порту','Приказы'];
function stepsUI(s){
 const phase=({ready:0,course:1,land:2,auction:2,manage:3})[s.phase];
 if(phase==null)return '';
 return '<div class="steps">'+steps.map((x,i)=>'<span class="'+(i===phase?'now':i<phase?'passed':'next')+'">'+(i<phase?ic('check',12):'<b>'+(i+1)+'</b>')+x+'</span>').join('')+'</div>'
}
const tip=(content)=>'<div class="coach">'+ic('info',18)+'<span>'+content+'</span></div>';
function quickTip(s){
 const p=E.cur(s),mine=E.ports(s,p),c=E.chapter(s),left=MODES[s.mode].len-E.within(s);
 if(s.tutorial)return 'Короткая глава с двумя ботами. Сначала купи и улучши причал, затем сдай заказ и сыграй на общей арене.';
 if(s.round===1)return 'Победит тот, у кого больше очков '+star('')+' после '+MODES[s.mode].rounds+' раундов. Покупай причалы, проходи испытания и сдавай заказы.';
 if(left===0&&s.campaign)return 'Последний ход главы. Сохрани монеты на общий проект. Его цель указана в прогнозе.';
 if(c===6)return 'До конца партии у тебя ходов с учётом этого — '+(left+1)+'. Проверь долги, патенты и районы перед финалом.';
 if(s.round===2||!mine.length)return 'Два причала одного цвета повышают пошлину. А с проходящих мимо соперников ты получишь плату за проход.';
 if(E.shippingFree(s,p)&&s.orders.some(o=>o.qty<=p.cargo&&o.g===-1))return 'Есть доступный заказ без привязки к району. После прибытия его можно сдать за один приказ.';
 if(p.debt>0)return 'У тебя долг. Часть можно погасить после прибытия. В конце главы банк начислит проценты.';
 if(c===2&&!p.raided)return 'Открыт абордаж. На чужом причале в своём районе можно предложить дуэль за выкуп.';
 return 'За каждую главу получаешь 3 славы за район, где сумма уровней твоих причалов больше, чем у любого соперника.'
}
function manageTip(s,p){
 if(!s.ap)return 'Оба приказа отданы. Передай управление следующему игроку.';
 const b=s.tiles[p.pos];
 if(b.owner===p.id&&b.level<4&&!s.used.includes('build'+p.pos)&&(b.level<3||E.count(s,p,BOARD[p.pos].g)>1)&&p.cash>=E.upgradeCost(s,p.pos).gold&&p.cargo>=E.upgradeCost(s,p.pos).goods)
  return 'В «Стройках» можно улучшить этот причал со скидкой в 15 монет.';
 if(!s.used.includes('order')&&E.shippingFree(s,p)&&s.orders.some(o=>o.qty<=p.cargo&&E.delivery(s,o)))return 'Ты можешь сдать заказ. Открой «Заказы» и обменяй груз на славу и монеты.';
 if(!s.used.includes('crew'))return '«Снабжение» даёт 16 монет, 1 груз и 1 ветер. Понадобится один приказ.';
 if(E.canSail(s,p)&&!s.used.includes('expedition'))return '«Поход» запускает личное испытание. Победа приносит славу и деньги.';
 return 'Каждое действие стоит один приказ. Остаток не переносится на следующий ход.'
}
function routeRow(s,o){
 const p=E.cur(s),t=BOARD[o.i],b=s.tiles[o.i],col=b.owner>=0?COLORS[b.owner]:GUILDS[t.g]?.hue||'#ffe4a5';
 const v=E.stageReward(s);
 let hint=({wonder:'Выбор реликвии',clash:'Арена на троих',trial:'Испытание',event:'Выбор события',market:'Торг или груз',dock:'Скидка на корабль',start:'Награда столицы'})[t.type]||'';
 let take=t.type==='trial'?star('+'+v.vp):t.type==='market'?box('+3'):t.type==='dock'?gold('−30'):t.type==='start'?gold('+55'):ic(STOPS[t.type][0],18);
 if(t.g>=0){
  if(b.owner<0){hint='Можно купить';take=gold(E.cardPrice(s,o.i))}
  else if(b.owner===p.id){hint='Твой доход';take=gold('+'+(24+12*b.level))}
  else{hint='Пошлина';take=gold('−'+E.rent(s,o.i))}
 }
 const j=findAt(s,o.i)
 if(j>=0)hint='✦ '+RELICS[j].name
 let extra=(o.current?' · течение':'')+(o.fee?' · путь −'+o.fee:'')+(o.lap?' · круг +'+E.lapIncome(s):'');
 return '<button data-act="move:'+o.n+'" data-route="'+o.i+'" style="--gc:'+col+'" class="route '+(o.danger?'unsafe ':s.tempest?'clearWater ':'')+(!o.offset?'standard':'')+'"><b>+'+o.n+'</b><span class="grow"><b>'+(o.danger?ic(outlook(s).icon,15):s.tempest?ic('shield',14):'')+t.name+'</b><small>'+hint+extra+'</small></span>'+(o.wind?wind(o.wind):'')+take+'</button>'
}
function die(n){return '<span class="die face'+n+'">'+Array.from({length:9},(_,i)=>'<i class="'+([[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n]?.includes(i)?'dot':'')+'"></i>').join('')+'</span>'}
export const dice=(d)=>'<div class="dice">'+d.map(die).join('')+'</div>';
const prize=o=>row((o[1]?gold(o[1]):'')+(o[2]?box(o[2]):'')+(o[3]?wind(o[3]):'')+(o[4]?star(o[4]):''),'prizes');
export function offer(s){
 const p=E.cur(s),i=p.pos,t=BOARD[i],b=s.tiles[i];
 let body='',title=t.name,sub=STOPS[t.type][1],icon=STOPS[t.type][0];
 const lbtn=(a,label,cost='',cls='',off=false,tip='')=>btn('land:'+a,'<span>'+label+'</span>'+cost,'','choice '+cls,off,tip);
 if(t.g>=0){
  sub=GUILDS[t.g].name;icon=GUILDS[t.g].sigil;
  if(b.owner<0){
   const fee=E.cardPrice(s,i);
   body='<p>Купи причал и получай пошлину, когда здесь останавливаются соперники. На торгах купить может любой.</p>'+
    line('Базовая пошлина',gold(t.base))+line('Твои в районе',E.count(s,p,t.g)+' / 3')+
    lbtn('buy','Купить',gold(fee),'primary',p.cash<fee)+lbtn('bid','Начать торги',gold(5*Math.ceil(t.price*.55/5)))+(p.cash<fee?'<small>На покупку не хватает монет. Начни торги.</small>':'')
  }else if(b.owner===p.id){
   body='<p>Твой причал. Возьми доход или припасы. В этом ходу улучшение здесь дешевле на 15 монет.</p>'+lbtn('dues','Собрать доход',gold(24+12*b.level)+(p.tech[1]?box(1):''),'primary')+lbtn('harvest','Пополнить трюм',box(p.tech[1]?3:2)+' '+wind(1))
  }else{
   const r=E.rent(s,i);
   body=line('Владелец',player(s.p[b.owner]))+'<p>'+SOLO[s.signal].name+' даст скидку 75% за победу. При поражении пошлина вырастет в полтора раза.</p>'+
    lbtn('pay','Заплатить',gold(r),'primary')+lbtn('risk','Испытание',gold(Math.ceil(.25*r))+' / '+gold(Math.ceil(1.5*r)))+
    (E.canRaid(s,i)?lbtn('raid','Выкуп в дуэли',wind(2)+' '+gold(E.purchasePrice(s,i))):'')+
    (p.cash<r?'<small>Недостающее уйдёт в долг.</small>':'')+helpLink(3,'Пошлины и абордаж')
  }
 }else if(t.type==='trial'){
  const r=E.stageReward(s);title=SOLO[s.signal].name;icon=SOLO[s.signal].icon;
  body='<p>'+SOLO[s.signal].desc+'</p>'+line('Победа',gold(r.cash)+star(r.vp)+wind(r.wind))+line('Ошибка',gold(-r.loss))+lbtn('test','Принять вызов',ic('swords',18),'primary')+lbtn('skip','Взять припасы',box(1)+wind(1))
 }else if(t.type==='wonder'){
  const r=RELICS[shrine(t.i)]
  body='<p><b>'+r.name+'</b> · '+r.desc+'</p>'+lbtn('left','Забрать реликвию',star(3),'primary')+lbtn('right','Запасы',gold(60)+box(1)+wind(2))
 }else if(t.type==='clash'){
  body='<p>Вызови обоих соперников на общую арену. За места дают 4 / 2 / 1 славы и 25 / 15 / 8 монет. После матча ты продолжаешь ход.</p>'+lbtn('left','Всех на арену',ic('trophy',18),'primary')+lbtn('right','Взять припасы',box(2)+wind(1))
 }else if(t.type==='event'){
  const e=EVENTS[s.event];title=e[0];sub=t.name;
  body='<p>'+e[1]+'</p>'+e.slice(2).map((o,j)=>lbtn(j?'right':'left',o[0],prize(o),'tall '+(!j?'primary':''),p.cash+o[1]<0||p.cargo+o[2]<0||p.wind+o[3]<0)).join('')+'<small>Излишки груза и ветра сверх вместимости пропадут.</small>'
 }else{
  const match={market:['Купля и продажа в этом порту выгоднее на 3 монеты за ящик.','Частный заказ',gold(35)+box(1),'Забрать товар',box(3)],start:['В столице можно сдать заказ любого района.','Встреча совета',gold(55)+star(1),'Военный парад',box(2)+wind(2)+star(3)],dock:['Улучшения корабля здесь стоят на 30 монет меньше.','Новые снасти',box(2)+wind(2),'Вознаграждение',gold(45)+star(1)]}[t.type];
  body='<p>'+match[0]+'</p>'+lbtn('left',match[1],match[2],'primary')+lbtn('right',match[3],match[4])
 }
 return '<div class="overline">'+ic(icon,17)+esc(sub)+'</div><h2>'+title+'</h2>'+body
}
function items(s,p){
 if(!isGrand(s))return ''
 if(s.itemUsed>=0)return '<div class="treasure">'+ic('check',16)+' '+RELICS[s.itemUsed].name+' · применено</div>'
 if(!p.items.some(Boolean))return ''
 return '<div class="itemlist"><small>Реликвии · одна за ход</small>'+p.items.map((n,j)=>n?btn('item:'+j,RELICS[j].name+(n>1?' ×'+n:'')+'<small>'+RELICS[j].desc+'</small>',RELICS[j].icon,'dark full relic'):'').join('')+'</div>'
}
export function actions(s,busy){
 const p=E.cur(s),w=WEATHERS[s.weather],tile=BOARD[p.pos],rating=E.stageReward(s);
 const last=s.turn%3===0&&(s.festival||E.within(s)===MODES[s.mode].len);
 let title='Ход капитана',body='';
 if(busy)body='<h2>Под парусами…</h2><p>Плывём к острову «'+tile.name+'»</p><div class="voyage"><i id="voyageBar"></i></div>';
 else if(s.phase==='ready'){
  title='Сейчас ходит';
  body='<h2>Брось два кубика</h2><p>Потом выбери, сколько островов пройти. Подойдёт любой из кубиков или их сумма.</p>'+
   btn('roll','Бросить кубики','die','primary big full')+
   warning(s)+items(s,p)+tip(isGrand(s)&&s.turn<=3?'Золотая звезда отмечает тайник с реликвией. Остановись на таком острове и забери её.':quickTip(s))+
   '<div class="weather">'+ic(w.icon,24)+'<span><b>'+w.name+'</b><small>'+w.desc+'</small></span></div>'+
   row(btn('portfolio','Владения','anchor','dark grow')+btn('contracts','Заказы','file','dark grow'),'center')+
   btn('atlas',isGrand(s)?'Карта и тайники':'Как читать карту','compass','link full')
 }else if(s.phase==='course'){
  title='Выбирает путь';
  body=row(dice(s.dice)+btn('reroll',s.rerolled?'Перебросил':p.wind||s.law===5?'Переброс '+(s.law===5?'':wind(1)):'Нет ветра','refresh','link',s.rerolled||(!p.wind&&s.law!==5)),'between')+'<h2>Куда плывём?</h2>'+
   warning(s,true)+items(s,p)+'<small>'+(s.tempest?'Щит — безопасный путь. Красный знак — угроза. ':'Выбери маршрут справа или остров с золотой меткой. ')+(p.job===2&&s.weather!==3?'Штурман сдвигает курс бесплатно.':wind('')+' нужен для сдвига на шаг.')+'</small><div class="routelist">'+E.courses(s).map(o=>routeRow(s,o)).join('')+'</div>'
 }else if(s.phase==='danger'){
  title='Решение капитана';body=dangerPanel(s)
 }else if(s.phase==='land'){
  title='Прибытие';body=dangerReceipt(s)+(s.found>=0?'<div class="treasure">'+ic('star',18)+' '+esc(s.info)+'</div>':'')+offer(s)
 }else if(s.phase==='auction'){
  let a=s.auction,top=a.top>=0?s.p[a.top]:null,p=s.p[a.at];title='Открытые торги';
  body='<h2>'+BOARD[a.i].name+'</h2>'+line('Номинал',gold(BOARD[a.i].price))+line('Ставка',top?player(top)+' '+gold(a.price):'Пока нет')+
  '<p>Сейчас решает '+player(p)+'. После паса вернуться в торги нельзя.</p>'+line('В казне',gold(p.cash))+
  btn('bid:'+(a.price+5),'Ставлю '+gold(a.price+5),'auction','primary big full')+
  row([15,35].map(val=>btn('bid:'+(a.price+val),gold(a.price+val),'','dark grow',a.price+val>p.cash)).join(''),'wrap')+
  btn('bid:0','Пас','','dark full')
 }else if(s.phase==='manage'){
  title='Приказы';
  const actions=[['portfolio','house','Стройки'],['ship','ship','Корабль'],['market','crate','Биржа'],['contracts','file','Заказы'],['trade','trade','Обмен'],['bank','bank','Кредит']];
  body=row('<h2>Управление</h2>'+chip('Осталось '+s.ap),'between')+'<div class="ordersgrid">'+actions.map(([key,icon,n])=>btn(key,n,icon,'dark')).join('')+'</div>'+
  row(btn('crew','Снабжение','anchor','dark grow',!s.ap||s.used.includes('crew'),'16 монет, 1 груз и 1 ветер')+btn('expedition','Поход','swords','dark grow',!s.ap||!E.canSail(s,p)||s.used.includes('expedition'),'Испытание за 1 ветер'),'wrap')+
  tip(manageTip(s,p))+
  btn('end',last?'Общее испытание':'Передать ход · '+esc(s.p[(p.id+1)%3].name),'arrow','primary big full')
 }else if(s.phase==='project'){
  title='Общий проект';body='<h2>'+(s.fund.done?'Взносы открыты':'Тайные взносы')+'</h2>'+btn('project',s.fund.done?'Итоги сбора':'К проекту','flag','primary full')
 }else if(s.phase==='over'){
  title='Экспедиция';body='<h2>Партия завершена</h2>'+btn('final','Финальный счёт','trophy','primary full')+btn('home','В главное меню','back','dark full')
 }else if(s.phase==='vote'){
  title='Совет';body='<h2>Выбор закона</h2><p>Передайте ход игроку '+player(s.p[s.vote.ids[s.vote.votes.length]])+'</p>'+btn('voteReveal','Смотреть варианты','book','primary full')
 }else if(s.phase==='trial'||s.phase==='race'){
  title='Испытание';body='<h2>'+(s.test.ids.length>1?RACES:SOLO)[s.test.type].name+'</h2>'+btn('takeTest','К испытанию','play','primary full')
 }else{title='Главы';body='<h2>Глава завершена</h2>'+btn('report','Итоги','trophy','primary full')}
 const who=s.phase==='project'&&!s.fund.done?s.p[s.fund.ids[s.fund.bids.length]]:s.phase==='auction'?s.p[s.auction.at]:s.phase==='vote'?s.p[s.vote.ids[s.vote.votes.length]]:p;
 return '<aside class="orders phase-'+s.phase+'" style="--pc:'+COLORS[who.id]+'">'+row('<span class="badge">'+ic('ship',21)+'</span><div class="pname grow"><small>'+title+'</small><b>'+esc(who.name)+'</b></div>'+(s.phase==='manage'?'<span class="ap">'+[1,2].map(n=>'<i class="'+(s.ap>=n?'fullap':'')+'"></i>').join('')+'</span>':''),'actor')+
  stepsUI(s)+'<div class="orderbody">'+body+'</div>'+(s.phase!=='auction'?'<button class="location" data-act="tile:'+p.pos+'">'+ic('pin',16)+p.pos+' · '+tile.name+ic('right',16)+'</button>':'')+'</aside>'
}
export function foot(s,priceMode){
 const bots=!s.tutorial&&(s.p.some(p=>p.bot)||s.botLog?.length);
 return '<div class="bottomline newfoot">'+row(btn('atlas','Карта','compass','dark')+btn('goals','Цели','flag','dark')+btn('score','Счёт','trophy','dark')+btn('log','Журнал','book','dark')+(bots?btn('botlog','Ходы ботов','wheel','dark botlink'):'')+'<span class="latest">'+esc(s.info)+'</span>','grow')+
  row(ib('prices','coin',priceMode?'Показать номера и уровни':'Показать цены и пошлины',priceMode?'on':'')+ib('shipview','ship','Приблизить корабль или вернуться к общему виду')+ib('zoom:-1','minus','Отдалить')+ib('reset','compass','Вернуть камеру')+ib('zoom:1','add','Приблизить')+btn('view','Всё поле','eye','dark'),'camera')+'</div>'
}
export function tableUI(s,settings,priceMode,viewOnly=false,busy=false){
 if(viewOnly)return '<div class="explore">'+row(btn('view','К игре','back','primary')+ib('prices','coin','Цены и пошлины')+ib('reset','compass','Вернуть камеру')+'<small>Тяни мышью для перемещения · Колесо меняет масштаб · Правая кнопка поворачивает карту.</small>','wrap')+'</div>';
 return header(s,settings)+actions(s,busy)+foot(s,priceMode)
}
