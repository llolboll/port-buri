import {outlook,eventAt} from './hazards.js'
import {RELICS,findAt,shrine} from './relics.js';
import * as E from './engine.js';
import {ic} from './icons.js';
import {player,esc,btn,row,ib,chip,gold,wind,star,box,dt,cost,section,panel,line,helpLink,tileInfo} from './ui.js';
import {BOARD,COLORS,JOBS,LAWS,GUILDS,CHAPTERS,MODES,WEATHERS,STOPS,SOLO,RACES,TECH,FLEETS,CHARTERS,PROJECTS} from './data.js';
const note=txt=>'<p class="note">'+txt+'</p>';
const frame=(body,cl='grid2')=>'<div class="'+cl+'">'+body+'</div>';
const inline=txt=>'<p>'+txt+'</p>';
const enabled=(s,id)=>s.phase==='manage'&&s.ap>0&&!s.used.includes(id);
const budget=(p,c)=>p.cash>=c.gold&&p.cargo>=c.goods;
export const honor=(s,p)=>row(player(p)+'<span class="grow"></span>'+gold(p.cash)+box(p.cargo+'/'+E.capacity(p))+wind(p.wind+'/'+E.maxWind(p))+star(E.score(s,p).total),'wrap who');
const area=g=>g===-1?'Любая точка':GUILDS[g].name;
const toolbar=(s,id)=>s.phase!=='manage'?'Приказы доступны после прибытия.':!s.ap?'Все приказы уже отданы.':s.used.includes(id)?'В этом ходу приказ уже отдан.':'Доступно приказов · '+s.ap;
const lvl=(b)=>['Свободен','Пристань','Склад',b.branch===1?'Таможня':'Фактория','Форт'][b.level];
const typeDescr={
 wonder:'Здесь можно взять реликвию со славой или пополнить запасы корабля.',
 clash:'По желанию открой всем троим дополнительную арену. Награду получают все, дальше твой ход продолжается.',
 market:'При посещении получишь товар или монеты. Обмен каждого ящика на бирже здесь на 3 монеты выгоднее.',
 start:'При проходе через столицу начисляется аванс. Если остановишься прямо здесь, получишь ещё одну награду и сможешь сдать любой заказ.',
 dock:'Даёт припасы или деньги. В этом ходу улучшить корабль можно со скидкой в 30 монет.',
 trial:'Выбирай между личным испытанием и небольшим безопасным запасом. Перед стартом увидишь правила и награду.',
 event:'Получи случайное событие. Выбери один из двух исходов, учитывая ресурсы команды.'
};
function cacheNote(s,i){
 const j=findAt(s,i),r=RELICS[j>=0?j:BOARD[i].type==='wonder'?shrine(i):-1]
 return r?'<div class="gridRelic"><b>'+ic(r.icon,17)+(j>=0?' Тайник · ':' ')+r.name+'</b><p>'+r.desc+'</p></div>':''
}
export function hoverInfo(s,i){
 const t=BOARD[i],b=s.tiles[i],o=s.phase==='course'?E.courses(s).find(l=>l.i===i):null;
 return '<b>'+i+' · '+t.name+'</b>'+tileInfo(s,i)+cacheNote(s,i)+
  (t.g<0?'<small>'+typeDescr[t.type]+'</small>':b.owner<0?line('Купить',gold(E.cardPrice(s,i)))+line('Пошлина от',gold(t.base)):line('Владелец',player(s.p[b.owner]))+line(lvl(b)+' · '+b.level,gold(E.rent(s,i))))+
  (o?row(chip('Курс +'+o.n)+(o.wind?wind(o.wind):'')+(o.fee?chip('За путь −'+o.fee):'')+(o.lap?chip('Полный круг'):'')):'')
}
export function tilePage(s,i){
 const t=BOARD[i],b=s.tiles[i],p=E.cur(s),route=s.phase==='course'?E.courses(s).find(l=>l.i===i):null,owner=s.p[b.owner];
 let body=tileInfo(s,i)+cacheNote(s,i),end=btn('close','Закрыть','','dark');
 if(t.g<0)body+=inline(typeDescr[t.type]);
 else{
  const c=E.upgradeCost(s,i);
  body+=section('',line('Район',GUILDS[t.g].name)+line('Номинал',gold(t.price))+line('Владелец',owner?player(owner):'Город')+line('Уровень',b.level?lvl(b)+' · '+b.level:'Свободен')+line('Пошлина',gold(owner?E.rent(s,i):t.base))+(b.branch?line('Специализация',b.branch===1?'Таможня · +32%':'Фактория · +23 за главу'):'')+(b.owner>=0&&b.safe>=s.round?line('Защита от выкупа','до конца раунда '+b.safe):''));
  body+=section('Соседние причалы',BOARD.filter(q=>q.g===t.g).map(q=>line(q.name,s.tiles[q.i].owner===-1?'город':player(s.p[s.tiles[q.i].owner]))).join(''));
  if(owner===p&&!p.bot){
   body+=honor(s,p);end=btn('portfolio','Все владения','anchor','dark');
   if(b.level<4){const ok=b.level<3||E.count(s,p,t.g)>1;
    body+=section('Улучшить до уровня '+(b.level+1),line('Требуется',cost(c))+
     (!ok?'<small>Для форта нужно не меньше двух причалов этого района.</small>':'')+
     (b.level===2?'<small>Таможня повышает пошлину на 32%. Фактория даёт 23 монеты в конце главы. При постройке форта этот эффект сохранится.</small>':'')+
     (!enabled(s,'build'+i)?'<small>'+toolbar(s,'build'+i)+'</small>':'')+
     (b.level===2?row([['Таможня',1],['Фактория',2]].map(([label,v])=>btn('build:'+i+':'+v,label,'','primary grow',!enabled(s,'build'+i)||!budget(p,c))).join(''),'wrap'):btn('build:'+i+':0','Улучшить','house','primary',!enabled(s,'build'+i)||!budget(p,c)||!ok)))
   }
   end+=btn('sell:'+i,'Продать за '+gold(E.sellValue(s,i)),'','warn',!enabled(s,'sell'))
  }else if(owner&&s.phase==='land'&&p.pos===i){
   body+='<small>Право на выкуп появляется со второй главы. Нужен причал этого района и 2 ветра. Форт или защита блокируют выкуп.</small>'
  }
 }
 if(route?.fee)body+=section('Патруль за проход',route.fees.map(f=>line(GUILDS[f.g].name,player(s.p[f.owner])+' '+gold(f.price))).join(''));
 if(route&&!p.bot)end+=btn('move:'+route.n,'Плыть сюда +'+route.n+(route.wind?wind(route.wind):''),'ship','primary');
 return panel(i+' · '+t.name,body,'',ib('locate:'+i,'eye','Рассмотреть в 3D','dark')+end,STOPS[t.type][0])
}
export function portfolio(s){
 const p=E.cur(s),own=E.ports(s,p);
 const body=honor(s,p)+
  row(chip(own.length+' из '+(E.districts(s).length*3))+chip('Районов · '+E.areas(s,p))+chip('За главу · '+E.income(s,p)+' монет'),'wrap')+
  inline(own.length?'Улучшай причалы в любом районе. На месте стоянки строительство дешевле на 15 монет.':'Причалов пока нет. Остановись у свободной пристани или перебей ставку на аукционе.')+
  frame(own.map(t=>{
   const b=s.tiles[t.i],g=GUILDS[t.g],active=t.i===p.pos;
   return section('',row('<b class="grow" style="color:'+g.hue+'">'+ic(g.sigil,17)+' '+t.name+'</b>'+chip(lvl(b)+' · '+b.level),'wrap')+line('Пошлина',gold(E.rent(s,t.i)))+(b.level<4?line('Улучшение',cost(E.upgradeCost(s,t.i))):line('Оборона','Защищён'))+
    (b.level===1&&enabled(s,'build'+t.i)&&budget(p,E.upgradeCost(s,t.i))?btn('build:'+t.i+':0','Построить склад','house','primary'):'')+
    btn('tile:'+t.i,'Управлять','right','dark'))}).join(''))+
  toolbar(s,'')+note('Два причала одного района увеличивают пошлину на 22%, три — на 57%. За полный район дополнительно 11 очков.')
 return panel('Владения',body,own.length>1?'wide':'',row(btn('ship','Корабль','ship','dark')+btn('trade','Обмен','trade','dark',!enabled(s,'trade')),'wrap')+helpLink(3,'Пошлины'),'anchor')
}
export function shipPage(s){
 const p=E.cur(s);return panel('Корабль',honor(s,p)+line('Улучшения на борту',E.sum(p.tech)+' / 5')+frame(TECH.map((t,i)=>{
  const rank=p.tech[i],price=E.shipCost(s,i);
  return section(ic(t.icon,19)+t.name+' · '+rank+'/2',t.text.map((line,j)=>row('<b class="'+(rank>j?'green':'soft')+'">'+(rank>j?ic('check',16):'I'.repeat(j+1))+'</b><span>'+line+'</span>','benefit')).join('')+(rank===2?chip('Максимум'):btn('tech:'+i,'Улучшить '+cost(price),'','primary full',!enabled(s,'tech')||!budget(p,price)||E.sum(p.tech)>=5)))
 }).join(''))+note('За один ход можно купить одно улучшение. На верфи цена ниже на 30. Бонусы первого уровня сохраняются.'),'wide',toolbar(s,'tech')+helpLink(2,'Ресурсы'),'ship')
}
export function marketPage(s){
 const p=E.cur(s),r=E.rates(s),ok=enabled(s,'market');
 return panel('Биржа грузов',honor(s,p)+inline('Одна сделка за ход. Каждая покупка сдвигает рыночную цену вверх на число ящиков, продажа — вниз. Пределы индекса от 13 до 39.')+line('Рыночная цена',gold(s.price))+
  frame([1,-1].map(d=>{
   let q=d>0?r.buy:r.sell;
   return section(d===1?'Купить':'Продать',line('За ящик',gold(q))+[1,2,3,4,5].map(n=>btn('marketDo:'+n*d,'<span>'+box(n)+'</span>'+gold(n*q),'','choice',!ok||(d>0?(p.cargo+n>E.capacity(p)||p.cash<n*q):p.cargo<n))).join(''))
  }).join(''))+note('Цены уже учитывают скидку Купца и выгоду торгового порта.'),'',toolbar(s,'market')+btn('contracts','К заказам','file','dark'),'crate')
}
export function contractsPage(s){
 const p=E.cur(s);
 return panel('Заказы гильдий',honor(s,p)+(s.rules===2?line('Места в караване главы',chip((p.delivered||0)+' / '+E.shippingLimit(s,p)+' занято')):'')+inline('Сдавай заказы в указанном районе, в столице или при владении двумя его причалами. Заказы с пометкой «Любая точка» принимают везде.')+
 frame(s.orders.map((o,i)=>{
  const reach=E.delivery(s,o),fee=E.payout(s,o),enough=p.cargo>=o.qty;
  return section('<span style="color:'+(GUILDS[o.g]?.hue||'#ffebbc')+'">'+ic(GUILDS[o.g]?.sigil||'compass')+' '+area(o.g)+'</span>',line('Срок включительно','Раунд '+Math.min(o.due,MODES[s.mode].rounds))+line('Условие',box(o.qty))+line('Награда',gold(fee.cash)+star(fee.vp))+
  btn('order:'+i+':'+o.id,!E.shippingFree(s,p)?'Караван заполнен':!reach?'Вне района':!enough?'Не хватает груза':'Сдать заказ',reach?'check':'pin',reach&&enough?'primary':'dark',!enabled(s,'order')||!enough||!reach||!E.shippingFree(s,p)))
 }).join(''))+note('У всех общие заказы. После сдачи или окончания срока свободное место занимает новый заказ.'),'wide',toolbar(s,'order')+btn('market','На биржу','crate','dark'),'file')
}
export function bankPage(s){
 let p=E.cur(s);
 return panel('Портовый банк',honor(s,p)+section('',line('Твой долг',gold(p.debt))+line('Ближайшие проценты',gold(E.interest(s,p)))+line('Штраф к счёту',star(-Math.ceil(p.debt/12))))+
  inline('Ссуда даёт 100 монет сразу. Погашение списывает доступную сумму в пределах долга. На главу начисляется '+(s.mode===0?18:12)+'% с округлением вверх. Каждый приказ банка можно отдать только один раз за ход.')+
  row(btn('loan','Взять 100','','dark grow',!enabled(s,'bank')||p.debt>200)+btn('repay','Вернуть '+Math.min(p.debt,p.cash),'','primary grow',!enabled(s,'bank')||!p.debt||!p.cash),'wrap')+
  note('Недостача при обязательных выплатах переходит в долг автоматически. Выбывания из игры нет.'),'',toolbar(s,'bank'),'bank')
}
export function tradePage(s,x){
 const p=E.cur(s);
 const block=(q,prefix)=>{
  const side=x[prefix];
  return section('Передаёт '+player(q),honor(s,q)+['cash','cargo','wind'].map((k,i)=>'<label>'+['Монеты','Ящики','Ветер'][i]+'<input type="number" step="1" min="0" max="'+q[k]+'" id="'+prefix+k+'" value="'+side[k]+'"></label>').join('')+
   '<label>Причал<select id="'+prefix+'i"><option value="-1">Без причала</option>'+E.ports(s,q).map(t=>'<option value="'+t.i+'" '+(side.i===t.i?'selected':'')+'>'+t.name+' · '+s.tiles[t.i].level+' ур.</option>').join('')+'</select></label>')
 };
 return panel('Предложить обмен',row('<span>Партнёр</span>'+s.p.filter(q=>q!==p).map(q=>btn('partner:'+q.id,esc(q.name),'',x.other===q.id?'primary grow':'dark grow')).join(''),'wrap')+
  frame(block(p,'give')+block(s.p[x.other],'take'))+note('Условия открыты. Обмен вступит в силу после подтверждения партнёром. Уровень и специализация причала сохраняются. Ресурсы должны помещаться в трюм.'),'wide',toolbar(s,'trade')+btn('offer','Показать предложение','trade','primary',!enabled(s,'trade')),'trade')
}
export function tradeConfirm(s,x,online){
 const side=(p,v)=>section('Передаёт '+player(p),row(gold(v.cash)+box(v.cargo)+wind(v.wind))+(v.i>=0?inline(BOARD[v.i].name+' · ур. '+s.tiles[v.i].level):''));
 return panel('Подтверждение сделки',inline((online?'Решение принимает ':'Передайте управление игроку ')+player(s.p[x.other])+'. Внимательно проверьте обе стороны обмена.')+frame(side(E.cur(s),x.give)+side(s.p[x.other],x.take)),'',btn('decline','Отклонить','','dark')+btn('accept','Принять обмен','check','primary'),'trade')
}
export function goalsPage(s){
 return panel('Патенты короны',inline('Кто первым выполнит условие, сразу получит '+star(8)+' и '+gold(40)+'. Каждую награду забирают один раз за партию.')+
  frame(s.goals.map(g=>{
   let q=CHARTERS[g.i];
   return section(ic(q[2])+' '+q[0],inline(q[1])+ (g.owner>=0?row(ic('check')+player(s.p[g.owner])):chip('Ещё доступен')))
  }).join('')+section('Контроль районов','<small>В конце главы у кого больше сумма уровней — тот получает по 3 славы за район. При ничьей награды нет.</small>'+E.districts(s).map((g,i)=>{let n=E.control(s,i);return line(g.name,n<0?'—':player(s.p[n]))}).join(''))),'wide',btn('score','Текущий счёт','trophy','dark'),'flag')
}
export function profilePage(s,i){
 let p=s.p[i],job=JOBS[p.job],stat=p.stat,owned=E.ports(s,p);
 return panel(p.name,honor(s,p)+section(ic(job.icon)+' '+job.name,job.desc)+
  frame(section('Результаты',line('Побед в испытаниях',stat.wins)+line('Полных кругов',stat.laps)+line('Торги выиграны',stat.bids)+line('Заказы',stat.orders)+line('Постройки',stat.builds)+line('Сбор пошлин',gold(stat.rent))+line('Долг',gold(p.debt)))+
  section('Корабль',TECH.map((t,i)=>line(t.name,p.tech[i]+'/2')).join('')+line('Потрачено походов',p.sailed+'/'+(1+(p.tech[3]?1:0)))+line('Выкуп в этой главе',p.raided?'Был':'Не было')))+
  (owned.length?row(owned.map(t=>btn('tile:'+t.i,t.name+' · '+s.tiles[t.i].level,'house','dark')).join(''),'wrap'):note('Причалов пока нет.')),'wide',btn('score','Подсчёт очков','chart','dark')+helpLink(3),'ship')
}
function stormForecast(s){
 if(!s.tempest)return ''
 const h=outlook(s),turns=MODES[s.mode].rounds-s.round
 const future=Array.from({length:Math.min(3,turns)},(_,j)=>{
  const r=s.round+j+1,t=eventAt(s,r)
  return line('Раунд '+r,ic(t.icon,17)+' '+t.name)
 }).join('')
 return section(ic(h.icon,22)+' Бурные воды · '+h.name,
  '<b>'+h.warning+'</b><p>'+h.rule+'</p>'+line('Поможет',ic(TECH[h.perk].icon,16)+' '+TECH[h.perk].name)+future+helpLink(8,'Как защититься'))
}
export function forecastPage(s){
 let w=WEATHERS[s.weather],l=LAWS[s.law];
 return panel('Сводка с маяка',stormForecast(s)+section(ic(w.icon)+' '+w.name,w.desc)+
  section(l?'Закон · '+l[0]:'Совет капитанов',l?l[1]:'В конце главы каждый тайно проголосует за один из двух законов. Победит большинство.')+
  line('Глава '+E.chapter(s),CHAPTERS[E.chapter(s)-1])+line('Раунд главы',E.within(s)+' / '+MODES[s.mode].len)+
  line('Впереди',RACES[s.calm?1:(E.chapter(s)-1)%3].name)+
  (s.campaign?section('Проект главы · '+PROJECTS[E.chapter(s)-1][0],line('Цель сбора',gold(PROJECTS[E.chapter(s)-1][2]))+inline(PROJECTS[E.chapter(s)-1][4])):'')+note('Погода меняется каждый раунд. Закон действует до следующего совета.'),'',helpLink(5,'Конец главы'),'sun')
}
export function logPage(s){
 const botLog=s.p.some(p=>p.bot)||s.botLog?.length?btn('botlog','Ходы ботов','wheel','dark'):'';
 return panel('Судовой журнал','<div class="history">'+[...s.log].reverse().map(l=>row('<small>'+String(l.r).padStart(2,'0')+'</small><div>'+(l.p>=0?player(s.p[l.p])+' · ':'')+esc(l.text)+'</div>')).join('')+'</div>','wide',botLog+line('Время за столом',dt(s.time,true)),'book')
}
export function scorePage(s,done=false){
 const rank=E.ranking(s),champ=s.p[rank[0].id],same=rank.filter(a=>['total','vp','cash','contracts'].every(t=>rank[0][t]===a[t]));
 const countThreats=id=>{const a=s.tempest.history.filter(e=>(s.first+e.turn-1)%3===id);return a.filter(e=>e.won).length+' из '+a.length}
 let table=frame(rank.map((v,i)=>{
  let p=s.p[v.id];
  return '<div class="sheet scorecard" style="--pc:'+COLORS[p.id]+'">'+row(chip((i+1)+' место')+player(p),'wrap')+'<div class="total">'+star(v.total)+'</div>'+
  line('Слава',v.vp)+line('Причалы',v.estate)+line('Полные районы',v.district)+line('Корабль',v.tech)+line('Запасы',v.resources)+line('Долг',v.debt?'−'+v.debt:'0')+
  (s.tempest?line('Угроз отражено',countThreats(v.id)):'')+
  (done?'<hr>'+line('Побед',p.stat.wins)+line('Заказов',p.stat.orders)+line('Монеты',p.cash):btn('profile:'+p.id,'Подробнее','info','link'))+'</div>'
 }).join(''),'grid3 scorecards');
 let lead=done?'<div class="winner">'+ic('trophy',51)+'<h2>'+(same.length>1?'Корона разделена':'Победитель · '+esc(champ.name))+'</h2><p>'+MODES[s.mode].title+' · '+s.round+' раундов · '+dt(s.time,true)+'</p></div>':'';
 let history=s.trace.length?section('Счёт по главам',row('<small class="grow">Капитан</small>'+s.trace.map((t,i)=>'<b class="tracecol">'+(i+1)+'</b>').join(''))+s.p.map(p=>row('<span class="grow">'+player(p)+'</span>'+s.trace.map(t=>'<span class="tracecol">'+t.find(x=>x.id===p.id)?.total+'</span>').join(''))).join('')):'';
 return panel(done?'Финал экспедиции':'Турнирная таблица',lead+table+history+
  note('Итог включает всё имущество. При равенстве решают слава, затем монеты, потом число заказов. При полном совпадении титул делится.'),'wide '+(done?'final':''),done?btn('home','В меню','back','dark')+btn('new','Сыграть ещё','wheel','primary'):helpLink(6,'Формула счёта')+btn('goals','Патенты','flag','dark'),'trophy')
}
export function reportPage(s){
 const k=E.chapter(s),done=k===6;
 return panel('Глава '+k+' · '+CHAPTERS[k-1],inline('Завершено состязание «'+RACES[s.report.race].name+'». Каждый получает 2 ветра и 1 груз. Проценты добавляются к долгу.')+
  frame(s.report.players.map((t,i)=>section(player(s.p[i]),line('Очки в игре',t.points)+line('За состязание',star(t.prize))+line('Районов',t.influence)+line('За земли',star(t.merit))+line('Доход',gold(t.pay))+line('Проценты',gold(t.tax))+line('Всего очков',star(E.score(s,s.p[i]).total)))).join(''),'grid3')+
  note(s.campaign?'Впереди общий проект. Договоритесь о долях, а затем внесите каждый свою сумму втайне от соперников.':done?'Все шесть глав сыграны. Пора вручить корону.':'Следующий закон примут трое капитанов. На голосовании остальные отворачиваются от экрана.'),'wide',btn('log','Журнал','book','dark')+btn('council',s.campaign?'К общему проекту':done?'К финалу':'Собрать совет','crown','primary big'),'trophy')
}
export function votePage(s,reveal,online){
 const v=s.vote,p=s.p[v.ids[v.votes.length]];
 return panel('Совет капитанов',row(chip('Голос '+(v.votes.length+1)+' из 3')+player(p),'wrap')+
  (!reveal?inline(online?(online.can?'Твой голос выбирает закон на следующую главу.':'Ожидаем голос этого капитана. Голоса откроются после решения всех троих.'):'Передайте управление этому капитану. Двое других отворачиваются. Голоса предыдущих игроков скрыты.')+btn('voteReveal',online?'Перейти к голосованию':'Я за экраном','eye','primary big'):
  inline('Выбери закон на следующую главу. Действие распространится на всех. После выбора экран закроется.')+v.opts.map((n,i)=>section(LAWS[n][0],LAWS[n][1]+btn('vote:'+i+':'+v.votes.length,'Голосовать','check','dark full'))).join('')),'','','crown')
}
export function practicePage(level,bots=[],cup=null){
 const humans=3-bots.filter(Boolean).length;
 const race=i=>btn('playTrial:1:'+i,RACES[i].name,RACES[i].icon,'dark practice');
 const tab=(n,txt)=>btn('spar:'+n,txt,'',humans===n?'primary grow':'dark grow');
 return panel('Испытания',
  row(tab(3,'Три игрока')+tab(2,'Двое + бот')+tab(1,'Я и два бота')+btn('keys:1','Проверить клавиши','toggle','dark'),'wrap')+
  row(['Лёгкое','Сложное','Мастер','Легенда'].map((label,i)=>btn('difficulty:'+i,label,'',(i===level?'primary':'dark')+' grow')).join(''),'wrap')+
  '<div class="cupchoice">'+row(ic('trophy',25)+'<div class="grow"><h3>Кубок архипелага</h3><small>Серия арен с общим счётом</small></div>'+[3,5,8,RACES.length].map(n=>btn('cup:'+n,n+(n===3?' арены':' арен'),'','dark')).join(''),'wrap')+
  (cup?btn('standings',cup.results.length<cup.rounds.length?'Продолжить кубок · '+cup.results.length+' / '+cup.rounds.length:'Итоги кубка','flag','link full'):'')+'</div>'+
  '<h3>Новинки · все играют одновременно</h3>'+frame([13,14,15].map(race).join(''),'grid3 festivalChoices newSeas')+
  '<h3>Общие арены</h3>'+frame([8,9,10,11,12].map(race).join(''),'grid5 festivalChoices')+frame([3,4,5,6,7,0,1,2].map(race).join(''),'grid4')+
  '<h3>Один за штурвалом</h3>'+frame(SOLO.map((test,i)=>btn('playTrial:0:'+i,test.name,test.icon,'dark practice')).join(''),'grid3')+
  '<small>Тренировки и кубок не влияют на партию. Сложность определяет и силу ботов.</small>','wide practicepanel',helpLink(4,'Об испытаниях')+btn('close','В меню','back','dark'),'swords')
}

export function projectPage(s,view=false,online=null){
 const f=s.fund,c=E.chapter(s),[name,icon,goal,intro,gift]=PROJECTS[c-1],ix=f.bids.length,p=s.p[f.ids[ix]];
 const description=section(ic(icon)+' '+name,row(chip('Глава '+c)+chip('Цель · '+goal))+
   '<p>'+intro+' За ящик засчитают 25 монет. Обсудите общий план и сделайте взносы по очереди. Суммы откроются после третьего взноса.</p>'+
   '<p class="gold">Общая награда при успехе · '+gift+'</p>');
 const terms='<p>При успехе каждые 20 вложенных монет дают 1 славу, максимум 12. За единственный самый большой взнос ещё 8 славы. При провале спишут половину обещанных монет с округлением вверх, ящики оставят в трюме.</p>';
 if(f.done){
  return panel(f.won?'Проект завершён':'Сбор провалился',row(ic(icon,28)+'<h2 class="grow">'+name+'</h2>'+chip('Собрано '+f.total+' / '+goal),'wrap')+
   '<div class="fundbar"><i style="width:'+Math.min(100,f.total*100/goal)+'%"></i></div>'+
   (f.won?inline(gift):inline('Общей награды нет. Участники вернули груз и потеряли половину обещанных монет.'))+
   frame(f.bids.map(b=>section(player(s.p[b.id]),line('Взнос',gold(b.cash)+box(b.boxes))+line('В зачёт',E.projectTotal(b))+line('Списано',gold(b.paid)+box(b.spent))+line('Личная слава',star(b.bonus))+line('За проект',star(b.prize)))).join(''),'grid3')+
   note('Слава за проект зависит от общей награды. Личные очки зависят от размера взноса.'),'wide',chip('Глава '+c+' / 6')+btn('projectDone',c===6?'К финалу':'Собрать совет','crown','primary big'),icon)
 }
 if(!view)return panel('Общий проект',description+terms+
  '<p>Сейчас решает '+player(p)+(online?'.</p>':'. Остальные отвернитесь.</p>')+
  btn('projectReveal','Открыть свой конверт','lock','primary big'),'','Взнос '+(ix+1)+' из 3','flag');
 const money=Math.min(p.cash,E.projectCap(s)),goods=Math.min(p.cargo,3);
 return panel('Тайный взнос',honor(s,p)+row(chip(name)+chip('Цель · '+goal),'wrap')+
  '<label>Монеты · до '+money+'<input autocomplete="off" type="number" step="1" id="fundCash" min="0" max="'+money+'" value="0"></label>'+
  row([0,Math.ceil(goal/3),money].map((n,i)=>btn('fundMoney:'+Math.min(n,money),['Ничего','Треть','Максимум'][i],'','dark grow')).join(''))+
  '<label>Ящики · до '+goods+'<input autocomplete="off" type="number" step="1" id="fundCargo" min="0" max="'+goods+'" value="0"></label>'+
  row('<span class="grow">Итого с учётом груза</span><strong id="fundSum" class="gold">0</strong>')+terms,
  '',btn('projectBack','Назад','back','link')+btn('invest:'+ix,'Запечатать','check','primary big'),'lock')
}

export function atlasPage(s){
 const p=E.cur(s),opts=E.courses(s);
 const place=t=>{
  const b=s.tiles[t.i],route=s.phase==='course'?opts.find(v=>v.i===t.i):null;
  return '<button data-act="tile:'+t.i+'"><span style="color:'+(b.owner<0?'#ffecc7':COLORS[b.owner])+'">'+t.i+' · '+t.name+'</span>'+(route?chip('+'+route.n):t.g<0?ic(STOPS[t.type][0],16):b.owner===p.id?ic('flag',17):gold(b.owner<0?E.cardPrice(s,t.i):-E.rent(s,t.i)))+'</button>'
 };
 return panel('Карта и обозначения',row(chip(s.tiles.length+' точек')+chip(E.districts(s).length+' районов')+chip('Сейчас · '+BOARD[p.pos].name),'wrap')+
  '<p>Плыви по стрелкам на воде. Корабль отмечен твоим номером и цветом. Золотые метки показывают, до каких островов ты можешь дойти. Нажми на остров, чтобы узнать подробности.</p>'+
  frame(section('Ресурсы',line(gold('80'),'Цена покупки')+line(gold('−18'),'Пошлина сопернику')+line(wind('1'),'Сдвиг курса на 1 шаг')+line(box('1'),'Ящик для стройки или заказа')+line(star('1'),'Очки для победы'))+
   section('Особые точки',line(ic('swords',16)+' Вызов','Испытание или припасы')+line(ic('crown',16)+' Старт','За круг +'+E.lapIncome(s)+' монет')+line(ic('wave',16)+' Событие','Выбор из двух исходов')+line(ic('anchor',16)+' Верфь','Скидка на корабль')+line(ic('crate',16)+' Торг','Выгодный курс биржи')))+
  '<div class="atlasgrid">'+E.districts(s).map((g,i)=>section('<span style="color:'+g.hue+'">'+g.name+'</span>',E.routeMap(s).filter(q=>q.g===i).map(place).join(''))).join('')+'</div>'+
  note('Собери два причала с одинаковой крышей для платы за проход. Три дадут ещё 11 очков. Цвет флага показывает владельца. Список цен доступен каждому.'),
  'wide',btn('atlas','Морская карта','compass','dark')+btn('rules:1','Навигация','book','dark')+btn('close','К игре','back','primary'),'compass')
}
