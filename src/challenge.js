import {face} from './crews.js'
import {statusLine} from './festival.js';
import * as L from './puzzles.js';
import {Contest,keyNames,bindings,normalizeKey} from './contests.js';
import {MarineArena} from './arenas.js';
import {ic} from './icons.js';
import {player,esc,btn,row,ib,chip,gold,wind,star,box,dt} from './ui.js';
import {COLORS,SOLO,RACES,BOARD} from './data.js';
import {TAU,clamp} from './art.js';
import {Channel} from './channel.js';
import {cupAwards,chapterAwards,stageReward,purchasePrice,rent,cur} from './engine.js';
const $=s=>document.querySelector(s),keycap=key=>'<kbd>'+key+'</kbd>',dots=n=>'●'.repeat(n);
const kmap=bindings.map(k=>[k[1],k[3]]),labels=keyNames.map(k=>[k[1],k[3]]);
const flags=[['sun','Солнце','#fac65c'],['anchor','Якорь','#6be8d6'],['bolt','Молния','#ff866e'],['moon','Луна','#c7a6ff']];
const get=(i,arr)=>arr[i];
const flagName=i=>ic(flags[i][0],28)+flags[i][1];
export function instructions(test,mode,s){
 const {cause,type,level,seed,ids}=test,multi=ids.length>1;
 if(multi){
  if(type>=3)return RACES[type].rules;
  if(type===0)return 'Золотой буй даёт 3 очка. Столкновение с рифом отнимает 3. За каждую линию без столкновения ещё 1 очко. Короткое нажатие сдвигает корабль на одну дорожку.';
  if(type===1)return 'Восемь залпов. За попадание в сектор даётся 1 очко, в его центр — 2. У каждого одна попытка на залп.';
  return 'Восемь сигналов. Первое попадание даёт 3 очка, второе 2, третье 1. Ранний старт стоит 2 очка и пропуск сигнала.'
 }
 switch(type){
  case 0:return 'Набери '+L.road(seed,level,false).goal+' очков. Буй +3, чистый проход +1, столкновение −3. Одно нажатие сдвигает на одну дорожку.';
  case 1:return 'Повтори 3 серии. У тебя '+(level<2?'3 попытки':'2 попытки')+' на ошибки. Неверный ответ повторяет текущую серию.';
  case 2:return (level===0?'Восемь':'Семь')+' догадок и одна готовая подсказка. Цифры не повторяются, нулей нет. Время не ограничено.';
  case 3:return 'Уложись в лимит вращений. Тупики на боковых ответвлениях допускаются. Клик поворачивает секцию на 90°.';
  case 4:return 'У тебя 6 выстрелов. Набери '+L.shots(seed,level,false).goal+' очк. В каждый сектор можно выстрелить только один раз.';
  case 5:return 'Подбери указанное количество ящиков. Суммы их веса и цены должны в точности совпасть с заказом.'
 }
}
export class Challenge{
 constructor(world,test,people,finish,fx,practice=false,s=null,seat=null){
  this.seat=seat;
  this.w=world;this.holder=$('#layer');this.t=test;this.people=people;this.finish=finish;this.fx=(...a)=>{if(!this.muted)fx(...a)};this.practice=practice;
  this.series=test.cause==='friendly'?s?.series:null
  this.s=s;this.multi=test.ids.length>1;this.captains=test.ids.map(id=>people[id]);
  this.mode=this.multi?(test.type>=3?'action':['road','shots','react'][test.type]):['road','flags','lock','pipe','shots','load'][test.type];
  this.data=(this.multi?RACES:SOLO)[test.type];this.phase='intro';this.time=0;this.paused=false;
  this.aiLevel=test.aiLevel??s?.aiLevel??1;this.league=test.cause==='league';
  this.ai=this.captains.map(p=>!!p.bot);this.controls=this.captains.map((p,j)=>this.multi?p.id:0);
  this.holder.innerHTML=this.intro();document.body.classList.add('testing')
 }
 keys(j,full=false){
  if(this.ai[j])return 'Бот';
  if(this.multi&&this.seat!==null){if(this.controls[j]!==this.seat)return 'Другой капитан';return this.mode==='action'?'WASD · пробел':this.mode==='road'?'A · D':'Пробел'}
  if(!this.multi)return this.mode==='road'?keycap('A')+' '+keycap('D')+' или '+keycap('←')+' '+keycap('→'):this.mode==='shots'?keycap('Пробел'):'';
  const i=this.controls[j];return this.mode==='action'?keyNames[i].slice(0,4).map(keycap).join(' ')+' · '+keycap(keyNames[i][4]):this.mode==='road'?labels[i].map(keycap).join(' '):keycap(keyNames[i][4])
 }
 intro(){
  const {cause,ids}=this.t,s=this.s,d=this.data,market=this.practice;
  let description=market?'Тренировка без последствий для партии.':'';
  if(this.league)description='Кубок архипелага · '+this.t.stage+' / '+this.t.outOf+'. За места дают 4, 2 и 1 очко в общий зачёт.';
  if(!market){
   const b=stageReward(s),p=cur(s);
   if(this.series){
    const c=this.series
    description=(c.total>1?'Кубок · '+(c.results.length+1)+' из '+c.total+'. За места дают 4, 2 и 1 очко. ':'')+
     (this.seat!==null?'<span class="autoSeries">Автостарт через несколько секунд</span>':'')
   }else if(cause==='friendly')description='Товарищеская игра втроём. После финиша вернёмся на карту. Ход, деньги и слава останутся у капитанов.'
   else if(cause==='cup'||cause==='clash')description='За места дают 4 / 2 / 1 славы и 25 / 15 / 8 монет. При общей ничьей все получают вторую награду.';
   else if(cause==='race')description='Награды за места · '+star(12)+' '+star(7)+' '+star(3)+'. При полном равенстве все получают по 6 славы.';
   else if(cause==='raid')description='Победи в дуэли и выкупи причал за '+gold(purchasePrice(s,p.pos))+'. Ничья в пользу защитника. При поражении уплатишь обычную пошлину.';
   else if(cause==='risk')description='Победа снизит платёж до '+gold(Math.ceil(rent(s,p.pos)*.25))+'. Поражение увеличит его до '+gold(Math.ceil(rent(s,p.pos)*1.5))+'.';
   else description='Победа · '+gold(b.cash)+' '+star(b.vp)+' '+wind(b.wind)+' &nbsp; Поражение · '+gold(-b.loss)
  }
  return '<div class="scrim"><section class="panel testintro"><div class="scroll"><div class="testcrest">'+ic(d.icon,45)+'</div><div class="overline center">'+(this.league?'Кубок архипелага':market?'Тренировка':cause==='raid'?'Абордаж':cause==='race'?'Финал главы':cause==='friendly'?'Общая арена':cause==='clash'?'Кубок острова':cause==='cup'?'Арена раунда':'Личное испытание')+' · '+['Лёгкое','Сложное','Мастер','Легенда'][this.t.level]+'</div><h2>'+d.name+'</h2><p>'+d.desc+'</p><div class="sheet">'+instructions(this.t,this.mode,s)+'</div>'+
   (this.mode==='action'?'<small>Первые четыре клавиши — движение. Последняя — '+d.verb.toLowerCase()+'.</small>':'')+row(this.captains.map((p,j)=>'<div class="keyinfo">'+face(p,'trialBust')+player(p)+'<div>'+this.keys(j)+'</div></div>').join(''),'center wrap')+
   '<p class="stakes">'+description+'</p>'+
   row(btn('ch:quit',market?'Назад':'Отказаться','','link')+btn('ch:start','Начать','play','primary big grow'),'wrap')+'</div></section></div>'
 }
 start(){
  if(this.phase!=='intro')return;
  this.phase='live';const t=this.t,seed=t.seed,lev=t.level;
  this.time=0;this.paused=false;
  this.pts=this.captains.map(()=>0);this.timer=['road','shots','react','flags','action'].includes(this.mode);
  this.countdown=this.timer?3:0;this.started=performance.now();
  this.holder.innerHTML='<div class="arena '+this.mode+'"><div class="ahead">'+row(ic(this.data.icon,26)+'<h2>'+this.data.name+'</h2>')+'<div class="meter" id="arenaStatus"></div>'+ib('ch:pause','pause','Поставить на паузу')+'</div><div class="arenaBody"></div><div id="countdown"></div><div id="pauseLayer"></div></div>';
  this.root=$('.arenaBody');this.status=$('#arenaStatus');this.count=$('#countdown');
  if(this.timer)this.count.innerHTML='<b>3</b>';else this.count.hidden=true;
  switch(this.mode){
   case 'action':{
    this.game=new Contest(t.type,seed,lev,t.ids,this.fx,this.aiLevel);
    this.game.players.forEach((v,j)=>v.bot=this.ai[j]);this.channel=new MarineArena(this.w,this.game,this.root,this.captains,this.seat);
    this.actionStatus();break
   }
   case 'road':{
    this.game=L.road(seed,lev,this.multi);
    this.runners=this.pts.map(()=>({x:1,lane:1,next:0,picked:[],hit:-1,flash:0}));
    this.channel=new Channel(this.w,t.ids,this.game,this.captains);
    this.root.innerHTML='<div class="seaRace">'+this.captains.map((p,j)=>'<div class="course" style="--pc:'+COLORS[p.id]+'">'+row(player(p)+'<b id="pts'+j+'">0</b>','racer')+'<div class="laneFlash" id="lane'+j+'"></div>'+row(btn('ch:steer:'+j+':-1',labels[this.controls[j]][0],'left','dark')+btn('ch:steer:'+j+':1',labels[this.controls[j]][1],'right','dark'),'center steering')+'</div>').join('')+'</div>';
    this.channel.paint(0,this.runners);this.resize();this.raceStatus();break
   }
   case 'lock':this.game=L.lockPick(seed,lev);this.showLock();break;
   case 'pipe':this.game=L.canals(seed,lev);this.showPipe();break;
   case 'load':this.game=L.cargoPuzzle(seed,lev);this.showGoods();break;
   case 'flags':this.game=L.flags(seed,lev);this.flagStart();break;
   case 'shots':this.game=L.shots(seed,lev,this.multi);this.stage=0;this.shotStart();break;
   case 'react':this.game=L.reaction(seed);this.stage=0;this.reactionStart();break
  }
  this.c=-1;this.fx('start')
 }
 actionStatus(){
  const g=this.game,rule=statusLine(g)
  const controls=this.seat!==null?'Q / пробел':g.ids.filter((id,j)=>!this.ai[j]).map(id=>keyNames[id][4]).join(' / ')
  this.status.textContent=Math.ceil(g.remaining)+' с · '+(rule||this.data.verb+' · '+controls)
 }
 resize(){if(this.channel){
  this.channel.position();this.root.style.setProperty('--channel',this.channel.spacing*innerHeight/this.channel.space+'px')
 }}
 raceStatus(){let g=this.game;this.status.textContent=(this.multi?'Финиш':'Цель · '+g.goal+' очк.')+'  /  '+Math.ceil(Math.max(0,g.duration-this.time))+' с'}
 updateRoad(dt,fast=false){
  const g=this.game;
  for(let j=0;j<this.runners.length;j++){
   let p=this.runners[j];
   let next=g.gates[p.next];if(this.ai[j]&&next&&next.time-this.time<.65&&!p.auto){p.auto=true;p.lane=(this.t.seed+j*103+p.next*53)%100<[54,75,90][this.aiLevel]?next.lane:clamp(p.lane+((j+p.next)%2?1:-1),0,2)}
   p.x+=clamp(p.lane-p.x,-dt*8.6,dt*8.6);
   let gate=g.gates[p.next];
   if(gate&&this.time>=gate.time){
    const l=Math.round(p.x),rock=gate.rocks.includes(l),won=l===gate.lane,delta=rock?-3:won?4:1;
    this.pts[j]+=delta;p.picked[p.next]=l;
    if(rock){p.hit=this.time;this.fx('crash')}else if(won)this.fx('coin');
    $('#pts'+j).textContent=this.pts[j];
    let a=$('#lane'+j);a.textContent=(delta>0?'+':'')+delta;a.className='laneFlash '+(rock?'miss':'ok');p.flash=this.time+.49;p.next++;p.auto=false
   }
   if(p.flash&&this.time>=p.flash){$('#lane'+j).textContent='';p.flash=0}
  }
  if(!fast){this.channel.paint(this.time,this.runners);this.raceStatus()}
  if(this.time>=g.duration)this.result(this.pts[0]>=g.goal,'Цель · '+g.goal+' очк.')
 }
 flagStart(){
  const g=this.game;g.k=0;g.start=this.time+.58;g.last=-1;g.input=false;g.flash=-1;
  this.root.innerHTML='<div class="activity"><h3 id="signal">Смотри на флаги</h3><div class="memory">'+flags.map(([icn,name,col],i)=>'<button data-act="ch:flag:'+i+'" class="signal" id="flag'+i+'" style="--f:'+col+'">'+ic(icn,44)+name+keycap(i+1)+'</button>').join('')+'</div><div class="sequence" id="sequence"></div></div>';this.flagStatus()
 }
 flagStatus(){
  let g=this.game;this.status.textContent='Серия '+(g.seq+1)+' / 3  ·  '+dots(g.lives);
  $('#sequence').innerHTML=g.items[g.seq].map((x,i)=>'<span style="color:'+(i<g.k?flags[x][2]:'#a8bec8')+'">'+(i<g.k?ic(flags[x][0],23):'·')+'</span>').join('')
 }
 updateFlags(){
  const g=this.game;
  if(g.notice){if(this.time>g.notice){g.notice=0;this.flagStart()}return}
  if(g.input){if(g.flash>=0&&this.time>g.until){$('#flag'+g.flash)?.classList.remove('lit');g.flash=-1}return}
  const elapsed=this.time-g.start,index=Math.floor(elapsed/g.cycle),seq=g.items[g.seq];
  if(index>=seq.length){g.input=true;$('#signal').textContent='Повтори по порядку';this.root.querySelectorAll('.signal').forEach(e=>e.classList.remove('lit'));return}
  if(index<0)return;
  if(index!==g.last){g.last=index;this.fx('tap');$('#flag'+seq[index]).classList.add('lit')}
  if((elapsed/g.cycle)%1>.68)$('#flag'+seq[index]).classList.remove('lit')
 }
 flagInput(i){
  const g=this.game;if(!g.input||g.notice)return;
  const right=g.items[g.seq][g.k]===i;
  if(!right){
   this.fx('crash');g.lives--;if(!g.lives)return this.result(false,'Верная серия · '+g.items[g.seq].map(x=>flags[x][1]).join(' → '));
   $('#signal').textContent='Ошибка. Посмотри ещё раз';g.notice=this.time+1.25;g.input=false;this.flagStatus();return
  }
  if(g.flash>=0)$('#flag'+g.flash).classList.remove('lit');
  g.flash=i;g.until=this.time+.22;$('#flag'+i).classList.add('lit');
  this.fx('tap');g.k++;this.flagStatus();
  if(g.k===g.items[g.seq].length){
   if(g.seq===2)return this.result(true,'Все три серии пройдены!');
   g.seq++;g.notice=this.time+1;g.input=false;$('#signal').textContent='Верно! Следующая серия'
  }
 }
 showLock(){
  const g=this.game;this.status.textContent='Попыток осталось · '+g.left;
  const digits=values=>'<div class="digits">'+Array.from({length:g.size},(_,i)=>'<span>'+(values[i]||'·')+'</span>').join('')+'</div>';
  this.root.innerHTML='<div class="activity lockbox"><div class="clickpad"><h3>Открой сейф</h3><p>Код из '+g.size+' разных цифр. Маяк — точные совпадения. Якорь — верная цифра на другом месте.</p>'+digits(g.row)+
   row(g.digits.map(n=>btn('ch:digit:'+n,n,'','key dark',g.row.includes(n)||g.row.length===g.size)).join(''),'center wrap')+
   row(btn('ch:erase','Стереть','back','dark',!g.row.length)+btn('ch:try','Проверить','lock','primary',g.row.length!==g.size),'center')+
   '<small>Цифры · Backspace · Enter</small></div><div class="tries"><h3>Подсказки</h3>'+
   g.tries.map(a=>{let [x,y]=L.compare(g.key,a);return row(digits(a)+'<span class="green">'+ic('sun')+' '+x+'</span><span class="gold">'+ic('anchor')+' '+y+'</span>','tryline')}).join('')+'</div></div>'
 }
 lockInput(a,n){
  const g=this.game;
  if(a==='digit'&&g.digits.includes(n)&&!g.row.includes(n)&&g.row.length<g.size)g.row.push(n);
  else if(a==='erase')g.row.pop();
  else if(a==='try'&&g.row.length===g.size){
   if(L.compare(g.key,g.row)[0]===g.size)return this.result(true,'Код · '+g.key.join(' '));
   if(g.tries.some(r=>r.join('')===g.row.join(''))){g.row=[];this.showLock();this.status.textContent='Эта комбинация уже проверена';return}
   g.tries.push(g.row);g.row=[];g.left--;this.fx('tap');
   if(!g.left)return this.result(false,'Код · '+g.key.join(' '))
  }
  this.showLock()
 }
 showPipe(){
  const g=this.game,{open,win}=L.flow(g.size,g.src,g.tiles);this.status.textContent='Осталось поворотов · '+g.steps;
  if(win)return this.result(true,'Фарватер открыт. Осталось поворотов · '+g.steps);
  if(!g.steps)return this.result(false,'Попробуй проложить путь от обоих берегов навстречу.');
  this.root.innerHTML='<div class="activity"><p>Клик поворачивает звено. Соедини две золотые стрелки.</p><div class="pipes" style="--n:'+g.size+'">'+g.tiles.map((m,i)=>{
   let shape='<path d="'+L.vec.map(([x,y],j)=>(m&(1<<j))?'M50 50L'+(50+x*51)+' '+(50+y*51):'').join(' ')+'"/>';
   return '<button aria-label="Секция '+(i+1)+'" data-act="ch:turn:'+i+'" class="pipe '+(open.has(i)?'filled':'')+'">'+(i===g.src*g.size?'<b class="inlet">'+ic('arrow',32)+'</b>':'')+(i===g.size*(g.size-g.src)-1?'<b class="outlet">'+ic('arrow',32)+'</b>':'')+'<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><g stroke-width="31" stroke="#061a2a">'+shape+'</g><g stroke-width="23">'+shape+'</g><circle cx="50" cy="50" r="13" fill="currentColor"/></svg></button>'
  }).join('')+'</div></div>'
 }
 showGoods(){
  const g=this.game,[a,b]=L.totals(g.cargo,g.chosen);
  this.status.textContent='Проверок осталось · '+g.left;
  const criteria=(text,v,n)=>'<div class="loadstat '+(v===n?'green':v>n?'red':'')+'"><small>'+text+'</small><b>'+v+' / '+n+'</b></div>';
  this.root.innerHTML='<div class="activity freight">'+row(criteria('Ящиков',g.chosen.length,g.qty)+criteria('Вес',a,g.target[0])+criteria('Цена',b,g.target[1]),'center')+
   '<div class="cargoChoices" style="--n:'+(g.cargo.length===9?3:4)+'">'+g.cargo.map(([w,c],i)=>'<button class="cargoBox '+(g.chosen.includes(i)?'sel':'')+'" data-act="ch:pick:'+i+'">'+ic('crate',30)+'<b>'+w+' кг</b>'+gold(c)+'</button>').join('')+'</div>'+
   row(btn('ch:reset','Сбросить','refresh','dark')+btn('ch:load','Отправить груз','ship','primary',g.chosen.length!==g.qty),'center')+'</div>'
 }
 shotStart(){
  const g=this.game;
  g.fired=this.pts.map(()=>false);g.start=this.time;g.until=0;
  let target=g.waves[this.stage];
  this.status.textContent='Залп '+(this.stage+1)+' / '+g.waves.length+(this.multi?'':'  ·  Цель '+g.goal);
  this.root.innerHTML='<div class="activity shooting"><p>Стреляй в золотой сектор. За светлый центр — два очка.</p><div class="shooters">'+
   this.captains.map((p,j)=>'<div class="shooter" style="--pc:'+COLORS[p.id]+'">'+row(player(p)+'<b id="pts'+j+'">'+this.pts[j]+'</b>','racer')+
    '<div class="scope" style="--at:'+target.target+'turn;--arc:'+target.arc+'turn"><div class="dial"></div><div class="needle" id="needle'+j+'"></div><div class="pivot">'+ic('target',22)+'</div></div>'+
    btn('ch:fire:'+j,'Огонь '+this.keys(j),'','primary full')+'</div>').join('')+'</div><div class="bar"><i id="bar"></i></div></div>';
  this.updateShots()
 }
 turn(t){
  const v=this.game.waves[this.stage];return (v.phase+t*v.speed*v.dir)/TAU
 }
 updateShots(){
  let g=this.game,t=this.time-g.start;
  if(g.until){
   if(this.time>=g.until){this.stage++;if(this.stage===g.waves.length)return this.result(this.pts[0]>=g.goal,'Цель · '+g.goal+' очк.');this.shotStart()}return
  }
  for(let i=0;i<g.fired.length;i++)if(!g.fired[i])$('#needle'+i).style.transform='rotate('+this.turn(t)+'turn)';
  $('#bar').style.transform='scaleX('+clamp(1-t/g.duration,0,1)+')';
  this.ai.forEach((bot,i)=>{if(!bot||g.fired[i])return;const error=(((this.t.seed+this.stage*337+i*251)%97)/96-.5)*[1.9,1.26,.79][this.aiLevel];
   const aim=g.waves[this.stage],a=this.turn(t)-aim.target-aim.arc*error;
   if(t>.28&&(Math.abs(a-Math.round(a))<aim.arc*.128||t>g.duration-.251))this.shoot(i)});
  if(t>=g.duration||g.fired.every(Boolean))g.until=this.time+.8
 }
 shoot(j){
  const g=this.game,wave=g.waves[this.stage];
  if(g.fired[j]||g.until||this.time-g.start>g.duration)return;
  let delta=this.turn(this.time-g.start)-wave.target;
  const a=Math.abs(delta-Math.round(delta));
  const score=a<=wave.arc*.192?2:a<=wave.arc*.501?1:0;g.fired[j]=true;this.pts[j]+=score;
  $('#pts'+j).textContent=this.pts[j];const b=$('[data-act="ch:fire:'+j+'"]');
  b.innerHTML=score?'+'+score:'Мимо';b.disabled=true;this.fx(score?'coin':'crash')
 }
 reactionStart(){
  const g=this.game;g.start=this.time;g.until=0;g.fired=this.pts.map(()=>false);g.place=0;g.last='';
  this.status.textContent='Сигнал '+(this.stage+1)+' / '+g.length;
  this.root.innerHTML='<div class="activity"><div class="beacon" id="beacon">'+ic('sun',85)+'</div><h3 id="lightText">Жди золота…</h3><div class="reactors">'+this.captains.map((p,j)=>'<div style="--pc:'+COLORS[p.id]+'">'+row(player(p)+'<b id="pts'+j+'">'+this.pts[j]+'</b>','racer')+btn('ch:react:'+j,'Сигнал '+this.keys(j),'','dark big full')+'</div>').join('')+'</div></div>'
 }
 updateReaction(){
  const g=this.game,w=g[this.stage],t=this.time-g.start;
  if(g.until){if(this.time>=g.until){this.stage++;if(this.stage===g.length)return this.result(true,'');this.reactionStart()}return}
  const color=t>=w.at?'on':w.trap&&t>=w.feint&&t<w.feint+.42?'bad':'off';
  if(color!==g.last){g.last=color;$('#beacon').className='beacon '+color;$('#lightText').textContent=color==='on'?'Сигнал!':color==='bad'?'Красный!':'Жди золота…';if(color==='on')this.fx('tap')}
  this.ai.forEach((bot,i)=>{if(bot&&t>w.at+[.43,.284,.172][this.aiLevel]+((this.t.seed+this.stage*83+113*i)%263)*[.00145,.001,.00058][this.aiLevel])this.react(i)});
  if(t>w.at+1.44||g.fired.every(Boolean))g.until=this.time+.785
 }
 react(j){
  const g=this.game;if(g.fired[j]||g.until)return;
  const value=g.last==='on'?3-g.place++:-2;
  this.pts[j]+=value;g.fired[j]=true;$('#pts'+j).textContent=this.pts[j];
  let b=$('[data-act="ch:react:'+j+'"]');b.innerHTML=value>0?'+'+value:'Фальстарт −2';b.disabled=true
 }
 tick(dt,fast=false){
  if(this.paused||this.phase!=='live'||!this.timer)return;
  if(this.countdown>0){
   this.countdown=Math.max(0,this.countdown-dt);let c=Math.ceil(this.countdown);if(this.c!==c){this.c=c;this.count.innerHTML=c?'<b>'+c+'</b>':'';if(c===0){this.count.hidden=true;this.fx('bell')}}return
  }
  this.time+=dt;
  if(this.mode==='action'){
   const over=this.game.advance(dt);if(!fast){this.channel.paint();this.actionStatus()}this.pts=this.game.scores;
   if(over)this.result(true,'')
  }else if(this.mode==='road')this.updateRoad(dt,fast);
  else if(this.mode==='flags')this.updateFlags();
  else if(this.mode==='shots')this.updateShots();
  else if(this.mode==='react')this.updateReaction()
 }
 pause(on=true){
  if(this.phase!=='live')return;
  if(this.mode==='action')this.game.clear();
  this.paused=on;const el=$('#pauseLayer');
  el.innerHTML=on?'<div class="scrim"><div class="panel narrow"><div class="scroll"><h2>Пауза</h2><p>'+this.data.desc+'</p><p>'+instructions(this.t,this.mode,this.s)+'</p>'+btn('ch:resume','Продолжить','play','primary')+btn('ch:quit',this.league?'Вернуться к кубку':this.practice?'Выйти из тренировки':'Отказаться от испытания','','link')+'</div></div></div>':'';
  if(!on&&this.timer&&this.countdown<=0&&this.mode!=='react'){this.countdown=2;this.count.hidden=false;this.c=-1}
 }
 confirmQuit(){
  if(this.practice){this.end(null);return}
  if(this.phase==='live')this.paused=true;
  this.holder.insertAdjacentHTML('beforeend','<div id="quitLayer" class="scrim"><div class="panel narrow"><div class="scroll"><h2>Отказаться?</h2><p>'+(this.series?.total>1?'Прервать кубок для всех и перейти на карту?':this.t.cause==='friendly'?'Вернуться на карту без наград?':['cup','clash'].includes(this.t.cause)?'Все получат 2 славы и 15 монет.':this.t.cause==='race'?'Все получат по 6 славы. Пропускайте только с согласия троих.':this.t.cause==='raid'?'Оборона победит. Пошлину придётся заплатить.':'Отказ считается поражением.')+'</p>'+row(btn('ch:cancel','Вернуться','','primary grow')+btn('ch:giveup','Отказаться','','warn grow'))+'</div></div></div>')
 }
 action(a,n,v){
  if($('#quitLayer')){
   if(a==='cancel'){$('#quitLayer').remove();if(this.phase==='live')this.pause(false)}
   else if(a==='giveup'){this.abandoned=!!this.series;this.pts=this.captains.map(()=>0);this.result(false,'Отказ от испытания.')}
   return
  }
  if(a==='quit')return this.confirmQuit();
  if(a==='start')return this.start();
  if(a==='finish'&&this.phase==='result')return this.end(this.final);
  if(a==='resume')return this.pause(false);
  if(a==='pause')return this.pause();
  if(a==='retry'&&this.phase==='result'&&this.practice&&!this.league){this.channel?.dispose();this.channel=null;this.t.seed=(this.t.seed+829)&0x7fffffff;this.phase='intro';this.start();return}
  if(this.phase!=='live'||this.paused||this.countdown>0)return;
  let g=this.game;
  if(['steer','react','fire'].includes(a)&&this.ai[n])return;
  switch(a){
   case 'steer':{const p=this.runners[n];p.lane=clamp(p.lane+v,0,2);break}
   case 'digit':case 'erase':case 'try':this.lockInput(a,n);break;
   case 'turn':g.tiles[n]=L.turnMask(g.tiles[n]);g.steps--;this.showPipe();break;
   case 'flag':this.flagInput(n);break;
   case 'pick':if(g.chosen.includes(n))g.chosen=g.chosen.filter(x=>x!==n);else if(g.chosen.length<g.qty)g.chosen.push(n);this.showGoods();break;
   case 'reset':g.chosen=[];this.showGoods();break;
   case 'load':{
    let t=L.totals(g.cargo,g.chosen);if(t[0]===g.target[0]&&t[1]===g.target[1])return this.result(true,'Груз совпал с накладной.');
    if(--g.left===0)return this.result(false,'Верный набор по номерам слева направо · '+g.answer.map(i=>i+1).sort((a,b)=>a-b).join(', ')+'.');
    this.showGoods();this.fx('crash');break
   }
   case 'fire':this.shoot(n);break;
   case 'react':this.react(n);break
  }
 }
 release(e){if(this.mode==='action'&&this.phase==='live')this.game.input(e.code,false)}
 key(e){
  let key=normalizeKey(e.code);
  if(key==='Escape'){
   if($('#quitLayer'))this.action('cancel');else if(this.phase==='live')this.pause(!this.paused);else if(this.phase==='intro')this.confirmQuit();
   return
  }
  if(this.phase!=='live'||this.paused||e.repeat)return;
  if(this.mode==='action'){this.game.input(key,true,e.aim);return}
  if(this.countdown>0)return;
  if(key.startsWith('Digit')||key.startsWith('Numpad')){
   const i=+key.at(-1);if(this.mode==='flags'&&i>=1&&i<=4)this.action('flag',i-1);if(this.mode==='lock')this.action('digit',i)
  }
  if(this.mode==='lock'){if(key==='Backspace')this.action('erase');if(['Enter','NumpadEnter'].includes(key))this.action('try')}
  if(this.mode==='shots'&&!this.multi&&key==='Space')this.action('fire',0);
  for(let j=0;j<this.controls.length;j++){
   if(this.ai[j])continue;const keys=kmap[this.controls[j]],d=keys.indexOf(key);
   if(this.mode==='road'&&d>=0)this.action('steer',j,d?1:-1);
   if(this.mode==='shots'&&this.multi&&key===bindings[this.controls[j]][4])this.action('fire',j);
   if(this.mode==='react'&&key===bindings[this.controls[j]][4])this.action('react',j)
  }
  if(this.mode==='road'&&!this.multi&&['ArrowLeft','ArrowRight'].includes(key))this.action('steer',0,key==='ArrowRight'?1:-1)
 }
 result(won,text){
  if(this.phase==='result')return;
  this.phase='result';this.paused=false;
  this.final={type:'done',seed:this.t.seed,won,scores:this.pts};
  if(this.abandoned)this.final.abandon=true
  const series=this.series,next=series?.rounds[series.results.length+1],tour=series?.total>1&&!this.abandoned
  const multi=this.multi,score=this.mode==='road'||this.mode==='shots';
  const title=multi?this.t.cause==='raid'?(this.pts[0]>this.pts[1]?'Абордаж удался':'Оборона устояла'):'Итоги состязания':won?'Испытание пройдено':'Испытание не пройдено';
  const awards=tour||this.league||this.t.cause==='cup'||this.t.cause==='clash'?cupAwards(this.pts):!this.practice&&this.t.cause==='race'?chapterAwards(this.pts):null;
  const order=this.captains.map((p,i)=>({p,i,value:this.pts[i]})).sort((a,b)=>b.value-a.value);
  const rows=order.map(({p,i,value})=>{
   const rank=1+this.pts.filter(x=>x>value).length;
   const gift=awards?.[i];
   return row('<span class="rankmedal">'+rank+'</span><span class="grow">'+player(p)+'</span><b>'+value+' очк.</b>'+(gift?star('+'+gift.vp)+(gift.cash&&!this.league&&!tour?gold('+'+gift.cash):''):''),'prizerow')
  }).join('');
  this.holder.innerHTML='<div class="scrim"><section class="panel testintro"><div class="scroll">'+ic(won||multi?'trophy':'anchor',46,'gold')+'<h2>'+title+'</h2><p>'+this.data.name+'</p>'+
   (multi||score?'<div class="sheet">'+rows+'</div>':'')+
   (!multi&&text?'<p>'+esc(text)+'</p>':'')+
   row(this.league?btn('ch:finish','К зачёту кубка','trophy','primary big full'):this.practice?btn('ch:retry','Повторить','refresh','dark grow')+btn('ch:finish','К испытаниям','arrow','primary grow'):btn('ch:finish','Продолжить','arrow','primary big full'))+'</div></section></div>';
  this.fx(won||multi?'bell':'crash')
 }
 ranking(next){
  const c=this.series,legs=c.results.concat([this.pts])
  const totals=[0,0,0]
  for(const leg of legs)cupAwards(leg).forEach(({vp},id)=>totals[id]+=vp)
  const sorted=this.captains.slice().sort((a,b)=>totals[b.id]-totals[a.id])
  return '<div class="seriesStand"><h3>'+(next?'Кубок · '+legs.length+' из '+c.total:'Итоги кубка')+'</h3>'+
   row(sorted.map(p=>'<div>'+face(p,'trialBust')+player(p)+' '+star(totals[p.id])+'</div>').join(''),'center wrap')+
   '<p>'+(next?'Дальше · '+esc(RACES[next.type].name):'Победа · '+sorted.filter(p=>totals[p.id]===totals[sorted[0].id]).map(p=>esc(p.name)).join(' и '))+'</p></div>'
 }
 end(value){
  this.channel?.dispose();this.channel=null;this.phase='end';this.holder.innerHTML='';document.body.classList.remove('testing');this.finish(value)
 }
}
