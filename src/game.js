import {readProfile,outfit,keepProfile,PIRATES} from './crews.js'
import {Lookout} from './lookout.js';
import {navigation,initialPin} from './nautical.js';
import {allowed} from './turn.js';
import {Table} from './board.js';
import {islandSpacing} from './islands.js';
import * as E from './engine.js';
import * as Bots from './robots.js';
import * as BotUI from './botui.js';
import * as Party from './party.js';
import * as Lesson from './lesson.js';
import * as U from './ui.js';
import * as P from './pages.js';
import * as G from './guide.js';
import {ic} from './icons.js';
import {createMixer} from './sound.js';
import {Challenge} from './challenge.js';
import {BOARD,COLORS,JOBS,LAWS,GUILDS,CHAPTERS,MODES,WEATHERS,STOPS,SOLO,RACES,TECH,FLEETS,CHARTERS} from './data.js';
const {btn,ib,esc,row,panel,chip,gold,wind,box,star,player}=U;
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const canvas=$('#sea'),ui=$('#ui'),layer=$('#layer'),pop=$('#pop'),map=$('#maplabels');
const prefix='buri.1.',full=(k)=>prefix+k;
const host=window.chrome?.webview,sendHost=(type,data={})=>{if(host)host.postMessage({type,...data})};
let safeStored=true;
function read(k){
 try{return JSON.parse(localStorage.getItem(full(k))||'null')}catch{return null}
}
function save(k,v){
 try{const payload=JSON.stringify(v);localStorage.setItem(full(k),payload);if(host&&/^slot[0-3]$/.test(k))sendHost('save',{key:k,payload});return true}
 catch{safeStored=false;notice('Не удалось записать в память устройства. Сохрани в файл из меню паузы.',6500);return false}
}
function slot(i){let s=read('slot'+i);return E.validateSave(s)?s:null}
let botAt=0,viewedEntry=null,practiceBots=read('practiceBots'),watchKeys=null,crew=null,cup=read('cup');
if(!Party.isCup(cup))cup=null;
if(!Array.isArray(practiceBots)||practiceBots.length!==3||practiceBots[0]||practiceBots.some(v=>typeof v!=='boolean'))practiceBots=[false,false,false];
let lesson=null,s=slot(0),mode='home',activeDialog='',previewOnly=false,busy=false,challenge=null,toastID,deal=null,prepared=null,level=1;
let pref={names:[...FLEETS],jobs:[0,2,3],bots:[false,false,false],aiLevel:1,mode:0,chartSize:60,calm:false,tempest:false};
if(s)pref={names:s.p.map(p=>p.name),jobs:s.p.map(p=>p.job),bots:s.p.map(p=>!!p.bot),aiLevel:s.aiLevel??1,mode:s.mode,chartSize:s.tiles.length,calm:s.calm,tempest:!!s.tempest};
const looks=read('looks')
pref.looks=[0,1,2].map(i=>{
 const v=i===0?readProfile():looks?.[i]
 return outfit(v?.skin,v?.sail,i)
})
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||38285;
const defaults={mouseSpeed:1,quality:1,fps:30,sound:true,music:true,volume:55,motion:1,botPace:1};
const options={...defaults,...read('options')};
for(const [k,v] of Object.entries(defaults))if(typeof options[k]!==typeof v)options[k]=v;
options.volume=E.clamp(options.volume,0,100);if(![30,60].includes(options.fps))options.fps=30;
if(![0,1,2].includes(options.botPace))options.botPace=1;
const mixer=createMixer(options),fx=mixer.fx;
let auto,world,still=__DEV__&&location.hash==='#still',ms=performance.now(),saveElapsed=0,playedAt=0,buttonTime=0,lastAction='';
function notice(message,duration=3040){
 clearTimeout(toastID);pop.innerHTML='<div class="toast" role="status">'+esc(message)+'</div>';toastID=setTimeout(()=>pop.innerHTML='',duration)
}
let net;
function store(){if(net?.active&&(net.seat!==0||net.room.fromMenu))return;if(!lesson&&s){save('slot0',s);saveElapsed=0}}
function fail(message,retryCpu=false){
 document.body.insertAdjacentHTML('beforeend','<section class="lost"><h2>Порт Бурь</h2><p>'+esc(message)+'</p>'+btn('reload',retryCpu?'Запустить без WebGL':'Перезапустить','refresh','primary big')+'</section>');
 document.querySelectorAll('.lost button').forEach(b=>b.onclick=()=>{
  if(!retryCpu)return location.reload()
  const url=new URL(location.href);url.searchParams.set('graphics','cpu');location.replace(url)
 })
}
function quality(){
 if(world.eyes)world.eyes.input.speed=[.6,1,1.5].includes(options.mouseSpeed)?options.mouseSpeed:1
 world.hq=options.quality;world.renderer.shadowMap.enabled=options.quality!==0;world.renderer.shadowMap.needsUpdate=true;
 world.updateSize();world.position();world.measure();world.dirty=true;drawOnce()
}
let drawing=false;
const drawOnce=()=>{
 if(world&&still&&!drawing){
  drawing=true;requestAnimationFrame(()=>{drawing=false;world.draw(.012)})
 }
};
function remodal(body,key=''){
 watchKeys=null;pop.innerHTML='';activeDialog=key;
 layer.innerHTML=body;
 if(body){ui.setAttribute('inert','');map.setAttribute('inert','');layer.querySelector('button')?.focus({preventScroll:true})}
 else{ui.removeAttribute('inert');map.removeAttribute('inert')}
 net?.refresh()
}
function clear(){
 watchKeys=null;activeDialog='';layer.innerHTML='';pop.innerHTML='';
 ui.removeAttribute('inert');map.removeAttribute('inert')
}
function confirmText(title,text,yes,caption='Подтвердить',cancel='close',warn=false){
 remodal(panel(title,'<p>'+text+'</p>','narrow',btn(cancel,'Отмена','','dark')+btn(yes,caption,'check',warn?'warn':'primary'),'info'),'confirm')
}
function menu(next='home'){
 if(challenge)return;
 clear();busy=false;previewOnly=false;viewedEntry=null;mode=next;
 world.setMode('home');document.body.classList.remove('busy');world.canvas.style.cursor='auto';
 ui.innerHTML=mode==='home'?U.titleScreen(s&&s.phase!=='over',s,options):U.setup(pref);
 mixer.sync(true);drawOnce();net?.refresh()
}
function learn(){
 if(challenge||busy||lesson||mode!=='home')return;
 lesson={original:s,pace:1};s=Lesson.sample();document.body.classList.add('learning');
 restoreDefaults();play()
}
function leaveLesson(start=false){
 if(!lesson)return;
 s=lesson.original;lesson=null;
 if(start){pref.bots=[false,true,true];pref.aiLevel=1;pref.calm=false}
 document.body.classList.remove('learning');
 clear();world.inspect=true;menu(start?'setup':'home')
}
function restoreDefaults(){previewOnly=false;viewedEntry=null;world.inspect=true;world.reset()}
function actingBot(){
 const found=Bots.actor(s)
 if(found)return found
 const d=net?.status()
 if(d?.away&&!d.r.offer&&['ready','course','danger','land','manage','auction','project','vote'].includes(s.phase))
  return {...s.p[d.actor],bot:true}
 return null
}
const botPace=()=>lesson?lesson.pace:net?.status()?.away?Math.max(1,options.botPace):options.botPace;
function advanceBot(){
 if(!net.canAdvance())return;
 if(mode!=='board'||busy||previewOnly||activeDialog||challenge||!actingBot())return;
 botAt=Infinity;
 try{
  let cmd=Bots.botTurn(s)
  if(net.status()?.away){
   if(['loan','sell','expedition'].includes(cmd.type))cmd={type:'end'}
   if(cmd.type==='land'){
    if(['risk','raid'].includes(cmd.what))cmd.what='pay'
    if(cmd.what==='test')cmd.what='skip'
   }
  }
  move(cmd)
 }catch(e){
  if(__DEV__)console.warn('AI fallback',e);
  if(net.active){botAt=performance.now()+2400;return}
  const bot=actingBot();
  if(bot){bot.bot=false;play();notice('Управление переходит игроку '+bot.name)}
 }
}
function returnToMap(){
 previewOnly=false;viewedEntry=null;world.reset(false);play()
}
function play(){try{return renderBoard()}finally{net?.refresh()}}
function renderBoard(){
 if(!s)return;mode='board';clear();mixer.sync(false);world.setMode('board');world.canvas.style.cursor='grab';
 ui.innerHTML=viewedEntry?BotUI.looking(s,viewedEntry):U.tableUI(s,options,world.inspect,previewOnly,busy);
 world.instant=still||options.motion===0||matchMedia('(prefers-reduced-motion: reduce)').matches;world.sync(s);drawOnce();
 if(viewedEntry){world.receipt(viewedEntry,true);return}
 if(busy||previewOnly)return;
 const bot=actingBot(),last=BotUI.latest(s);
 if(bot){
  const pace=botPace(),wait=BotUI.delay(s,pace,!!lesson);
  const el=$('.orders');el.classList.add('botpanel');el.innerHTML=BotUI.panelBody(s,bot,pace,wait);
  if(s.phase!=='danger'&&last?.i>=0)world.receipt(last,false,pace!==2);
  botAt=performance.now()+wait;
  return
 }
 if(lesson&&s.phase!=='race'){Lesson.display(s,'',ui);return}
 if(s.phase==='ready'&&s.botLog?.length){
  const brief=BotUI.brief(s);if(brief)$('.orders .coach').outerHTML=brief
 }
 if(last&&(s.phase==='auction'&&last.kind==='bid'||s.phase==='manage'&&last.kind==='won'&&s.ap===2)){
  $('.orderbody').insertAdjacentHTML('afterbegin',BotUI.actionLink(s,last));world.receipt(last)
 }
 if(s.phase==='chapter')show('report');
 if(s.phase==='project')show('project');
 if(s.phase==='vote')show('vote');
 if(s.phase==='over')show('final');
 if(['race','trial'].includes(s.phase))beginTest(s.test,false)
}
function prepDeal(other){
 let blank=()=>({cash:0,cargo:0,wind:0,i:-1});
 return {type:'trade',other:other??(s.active+1)%3,give:blank(),take:blank()}
}
let selectedPin=0,chartFilter=0
function show(k,n=0){
 let html='';
 switch(k){
 case 'settings':html=G.settingsPage(options);break;
 case 'rules':html=G.rules(n);break;
 case 'practice':html=P.practicePage(level,practiceBots,cup);break;
 case 'keys':html=Party.keyboard(n?'practice':'close');break;
 case 'standings':if(!cup)return;html=Party.cupPage(cup);break;
 case 'company':html=Party.company(s.p,crew.flags,crew.ai);break;
 case 'credits':html=G.credits();break;
 case 'saves':html=G.slotPage(s,[1,2,3].map(slot),!!s&&!net.active);break;
 case 'pause':html=G.pausePage(s,net.status());break;
 case 'portfolio':html=P.portfolio(s);break;
 case 'market':html=P.marketPage(s);break;
 case 'ship':html=P.shipPage(s);break;
 case 'contracts':html=P.contractsPage(s);break;
 case 'bank':html=P.bankPage(s);break;
 case 'trade':if(!deal)deal=prepDeal();html=P.tradePage(s,deal);break;
 case 'offer':html=P.tradeConfirm(s,deal,net.active);break;
 case 'goals':html=P.goalsPage(s);break;
 case 'atlas':selectedPin=E.cur(s).pos;chartFilter=0;html=navigation(s,selectedPin);break;
 case 'legend':html=P.atlasPage(s);break;
 case 'forecast':html=P.forecastPage(s);break;
 case 'log':html=P.logPage(s);break;
 case 'botlog':html=BotUI.journal(s,n);break;
 case 'score':case 'final':html=P.scorePage(s,k==='final');break;
 case 'tile':html=P.tilePage(s,n);break;
 case 'profile':html=P.profilePage(s,n);break;
 case 'report':html=P.reportPage(s);break;
 case 'project':html=P.projectPage(s,n===1,net.status());break;
 case 'vote':html=P.votePage(s,n===1,net.status());break;
 default:return
 }
 remodal(html,k);
 if(k==='keys')watchKeys=Party.listenKeys();
 if(lesson)Lesson.display(s,k,layer)
}
function close(){
 if(lesson)return play();
 if(activeDialog==='keys'&&mode==='home'||activeDialog==='standings')return show('practice');
 if(activeDialog==='offer'){if(!net.answer(false))show('trade');return}
 clear();
 if(mode==='board'&&!previewOnly&&actingBot())play()
}
function beginTest(test,training){
 if(challenge)return;
 clear();mixer.sync(false);
 const isCup=test.cause==='league';
 const people=isCup?cup.people:training?Party.who(pref.names,test.ids.length>1?practiceBots:[],pref.looks):s.p;
 if(training)test.aiLevel=Party.practiceSkill(test.level);
 challenge=new Challenge(world,test,people,value=>{
   challenge=null;clear();
   if(isCup){
    if(value){cup.results.push(value.scores);save('cup',cup)}
    menu();show('standings')
   }else if(training){menu();show('practice')}else if(value){try{move(value)}catch(e){play();notice(e.message)}}
 },fx,training,s,net.active?net.seat:null);net.watch(challenge);
 ui.setAttribute('inert','');map.setAttribute('inert','')
}
function training(i,multi){
 beginTest({ids:multi?[0,1,2]:[0],cause:multi?'race':'land',type:i,level,seed:seed()},true)
}
let tossStart=null
function hint(cmd,next){
 if(!cmd){tossStart=null;pop.querySelector('.rolloverlay')?.remove();return}
 if(!['roll','reroll'].includes(cmd.type)||!options.motion||still||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 tossStart={at:performance.now(),dice:next.dice.join()}
 fx('roll');toss(next.dice)
}
function toss(d,elapsed=0){
 clearTimeout(toastID)
 let c=document.createElement('div');c.className='rolloverlay';
 c.innerHTML='<div class="toss">'+d.map((n,j)=>{
  let remain=[1,2,3,4,5,6].filter(x=>x!==n&&x!==7-n);
  return '<div class="cube">'+U.dice([n,...remain,7-n])+'</div>'
 }).join('')+'</div>';
 pop.replaceChildren(c)
 for(const el of c.querySelectorAll('.cube')){if(options.motion===2)el.style.animationDuration='.39s';if(elapsed)el.style.animationDelay=-elapsed+'ms'}
}
function finishAnim(){
 clearTimeout(auto);world.moving=null;busy=false;document.body.classList.remove('busy');play()
}
function move(cmd,remote=false,authoritative=null){
 if(busy||challenge||mode!=='board')return;
 if(!remote&&net.before(cmd))return;
 let prev=s,source=s
 const d=net.status()
 if(!authoritative&&d?.away&&cmd.type!=='done'&&!d.r.offer){
  source={...s,p:s.p.map(p=>p.id===d.actor?{...p,bot:true}:p)}
 }
 const next=authoritative||E.act(source,cmd)
 if(source!==s)next.p[d.actor].bot=false
 if(!authoritative&&net.commit(next,cmd))return
 s=next;store();clear();let tell='';
 const anim=options.motion&&!still&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(['roll','reroll'].includes(cmd.type)){
  const elapsed=tossStart?.dice===s.dice.join()?performance.now()-tossStart.at:0
  tossStart=null
  const remain=(options.motion===2?417:937)-elapsed
  if(!elapsed)fx('roll')
  if(anim&&remain>20){
   busy=true;document.body.classList.add('busy');toss(s.dice,elapsed)
   auto=setTimeout(finishAnim,remain);return
  }
 }
 if(cmd.type==='move'){previewOnly=false;viewedEntry=null;world.full=false}
 if(cmd.type==='move'&&anim){
  busy=true;document.body.classList.add('busy');let length=0,distances=[];
  for(let i=0;i<cmd.n;i++){length+=world.arch.curves[(E.cur(prev).pos+i)%prev.tiles.length].getLength();distances.push(length)}
  let speed=options.motion===2?2.36:Bots.actor(prev)?(botPace()===2?2.36:1.35):1;
  let duration=(961+length*33.8/islandSpacing)/speed;
  let a={id:s.active,from:E.cur(prev).pos,t:0,steps:cmd.n,duration,start:performance.now(),sound:0,view:world.frameAt.clone().add(world.pan),pitch:world.pitch,px:world.pixels,ease:0,length,distances,speed};
  ui.innerHTML=U.tableUI(s,options,world.inspect,false,true);world.sync(s,a);world.moving=a;fx('step');
  auto=setTimeout(finishAnim,duration+100);return
 }
 if(cmd.type==='respond')fx(s.tempest.history.at(-1).won?'bell':'roll')
 if(s.phase==='manage'||cmd.type==='done'){
   tell=s.info;if(cmd.type==='done')fx(cmd.won?'bell':'tap');
   else fx(cmd.type==='build'||cmd.type==='tech'||cmd.what==='buy'?'bell':'coin')
 }
 if(cmd.type==='vote'&&s.phase==='ready'){tell='Принят закон «'+LAWS[s.law][0]+'»';fx('bell')}
 if(cmd.type==='end'&&s.phase==='ready'){
  tell='Следующий ход · '+E.cur(s).name;fx('step')
 }
 deal=null;play();if(tell&&!lesson&&s.phase!=='chapter'&&!actingBot())notice(tell,2480)
}
function newSession(){
 if(s)save('previous',s);
 s=E.createGame(pref.names,pref.jobs,pref.mode,seed(),pref);
 store();restoreDefaults();play();fx('bell');notice('Первый ход по жребию · '+E.cur(s).name)
}
function tradeRead(){
 for(let part of ['give','take'])for(let n of ['cash','wind','cargo','i']){
  const val=$('#'+part+n);deal[part][n]=Number(val.value)
 }
 E.tradeCheck(s,deal)
}
function download(v){
 if(!v)return;const str=JSON.stringify(v);let name='PortBuri-'+v.initialSeed+'-R'+v.round+'.json';
 const url=URL.createObjectURL(new Blob([str],{type:'application/json'})),a=document.createElement('a');a.download=name;a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),12000)
}
function askLoad(v){
 if(!v||!E.validateSave(v))return notice('Файл не подходит для этой версии «Порта Бурь».');
 prepared=v;
 confirmText('Открыть партию?','Будет загружен раунд '+v.round+' из '+MODES[v.mode].rounds+'. Автосохранение текущей партии заменится. Ручные копии останутся на месте.','restore','Загрузить','saves')
}
async function loadFile(f){
 if(!f)return;
 try{
  if(f.size>1500000)throw Error();
  const v=JSON.parse(await f.text());
  if(!E.validateSave(v))throw Error();askLoad(v)
 }catch{notice('Не удалось открыть сохранение. Укажи JSON, созданный в игре.')}
}
function pause(){
 if(challenge)return challenge.key({code:'Escape'});
 if(busy)return;
 if(lesson)return activeDialog?close():leaveLesson();
 if(activeDialog)close();else if(mode==='board'){if(previewOnly)returnToMap();else{store();show('pause')}}else if(mode==='setup')menu();else show('settings')
}
async function fullscreen(){
 if(host){sendHost('fullscreen');return}
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('Для полного экрана нажми F11.')}
}
function optionsChange(){
 save('options',options);mixer.unlock();mixer.sync();
 if(activeDialog==='settings')show('settings');
 else for(let node of $$('[data-act="sound"]'))node.innerHTML=ic(options.sound?'volume':'mute',19);
}
function fundUpdate(){
 const a=$('#fundCash'),b=$('#fundCargo');
 if(!a||!b)return;
 const valid=[a,b].every(t=>t.validity.valid&&t.value!==''&&Number.isInteger(+t.value));
 $('#fundSum').textContent=valid?E.projectTotal({cash:+a.value,boxes:+b.value}):'Проверь сумму';
 $('[data-act^="invest:"]').disabled=!valid
}
function command(str){
 if(!str||busy)return;
 const [a,b,c,d]=str.split(':'),i=+b,j=+c,k=+d;
 if(challenge){if(a==='ch'&&!net.action(b,j,k))challenge.action(b,j,k);return}
 const p=s?E.cur(s):null;
 if(net.active&&['restore','load','company','applyCrew','newSession','import','new','store','storeNow'].includes(a))return notice('Сначала закрой сетевую комнату.');
 if(net.active&&a==='home')return net.exit()
 if(net.active&&a==='roomMenu'){clear();net.refresh();return $('#netBar').click()}
 if(!allowed(net.status(),a))return
 if(net.active&&a==='takeTest')return;
 if(a==='learn')return learn();
 if(a==='online'&&mode==='home')return $('#netBar').click();
 if(a==='leaveLesson')return leaveLesson();
 if(a==='lessonNew')return leaveLesson(true);
 if(a==='botNext')return advanceBot();
 if(a==='pace'&&[0,1,2].includes(i)&&mode==='board'&&actingBot()&&!activeDialog&&!previewOnly){
  if(lesson)lesson.pace=i;else{options.botPace=i;save('options',options)}
  return play()
 }
 if(lesson&&s.phase!=='race'&&!['close','sound','fs',Lesson.instruction(s,activeDialog)[1]].includes(str))return;
 if(a==='close')return close();
 if(mode==='board'&&actingBot()&&['respond','item','roll','reroll','crew','repay','loan','move','land','raidOk','bid','end','endNow','takeTest','build','sell','sellNow','tech','marketDo','order','trade','partner','offer','accept','expedition','sail','council','vote','voteReveal','invest','projectReveal'].includes(a))return;
 if(a==='fs')return fullscreen();
 if(a==='sound'||a==='music'){options[a]=!options[a];return optionsChange()}
 if(a==='set'){options[b]=j;quality();return optionsChange()}
 if(a==='home'){if(mode==='board')store();return menu()}
 if(activeDialog==='atlas'&&(a==='atlasPick'||a==='atlasFilter')){
  if(a==='atlasFilter'){
   chartFilter=i;selectedPin=initialPin(s,i,selectedPin)
  }else if(s.tiles[i])selectedPin=i
  const panel=layer.querySelector('.scroll'),y=panel.scrollTop
  remodal(navigation(s,selectedPin,chartFilter),'atlas')
  layer.querySelector('.scroll').scrollTop=y
  return
 }
 if(['locate','reset','view','prices','shipview','zoom'].includes(a))world.eyes.off()
 if(a==='locate'&&s?.tiles[i]){
  close();world.full=false;world.focusOnly=true;world.inspectIsland=i;world.follow=true
  world.yaw=.18;world.tilt=-.18;world.pan.set(0,0,0);world.zoom=1.34
  world.position();world.project();world.dirty=true;drawOnce()
  return
 }
 if(a==='new')return menu('setup');
 if(a==='wardrobe'&&mode==='setup'&&pref.looks[i]){
  const old=pref.looks[i]
  return net.custom({...old,nick:pref.names[i]===FLEETS[i]||pref.names[i]===PIRATES[old.skin].name?'':pref.names[i]},i,v=>{
   pref.looks[i]=outfit(v.skin,v.sail,i);pref.names[i]=v.nick||PIRATES[v.skin].name
   save('looks',pref.looks);if(i===0)keepProfile(v)
   menu('setup')
  })
 }
 if(a==='bot'){pref.bots[i]=!pref.bots[i];if(pref.bots.every(Boolean))pref.bots[i]=false;return menu('setup')}
 if(a==='allHuman'){pref.bots=[false,false,false];return menu('setup')}
 if(a==='solo'){pref.bots=[false,true,true];return menu('setup')}
 if(a==='spar'){practiceBots=[false,i===1,i<3];save('practiceBots',practiceBots);return show('practice')}
 if(a==='botSkill'){pref.aiLevel=(pref.aiLevel+1)%3;return menu('setup')}
 if(a==='company'){crew={flags:s.p.map(p=>!!p.bot),ai:s.aiLevel??1};return show('company')}
 if(a==='swap'){crew.flags[i]=!crew.flags[i];return show('company')}
 if(a==='strength'){crew.ai=i;return show('company')}
 if(a==='applyCrew'){
  if(crew.flags.every(Boolean))return notice('Нужен хотя бы один игрок.');
  s.p.forEach((p,i)=>p.bot=crew.flags[i]);s.aiLevel=crew.ai;
  pref.bots=crew.flags.slice();pref.aiLevel=crew.ai;crew=null;store();play();notice('Состав экипажей обновлён.');return
 }
 if(a==='cup'&&Party.cupLive(cup))return confirmText('Начать новый кубок?','Счёт незавершённого кубка сбросится. Основная партия сохранится.','freshCup:'+i,'Создать','practice',true);
 if(a==='cup'||a==='freshCup'||a==='rematch'){
  const again=a==='rematch';
  cup=Party.newCup(again?cup.rounds.length:i,again?cup.people:Party.who(pref.names,practiceBots,pref.looks),again?cup.level:level,seed());save('cup',cup);return show('standings')
 }
 if(a==='nextCup'&&Party.cupLive(cup)){
  let n=cup.results.length;
  return beginTest({...cup.rounds[n],cause:'league',ids:[0,1,2],level:cup.level,stage:n+1,outOf:cup.rounds.length},true)
 }
 if(a==='waters'&&mode==='setup'){pref.tempest=i===1;return menu('setup')}
 if(a==='mode'){pref.mode=i;if(!pref.mapChosen)pref.chartSize=i===2?28:60;return menu('setup')}
 if(a==='chartSize'&&[28,36,60].includes(i)){pref.chartSize=i;pref.mapChosen=true;return menu('setup')}
 if(a==='job'){let n=pref.jobs[i];do n=(n+j+JOBS.length)%JOBS.length;while(pref.jobs.includes(n));pref.jobs[i]=n;return menu('setup')}
 if(a==='start'){
  let names=pref.names.map((v,id)=>v.trim()||FLEETS[id]);
  if(new Set(names.map(x=>x.toLowerCase())).size<3)return notice('Пусть у каждого капитана будет своё имя.');
  if(s&&s.phase!=='over')return confirmText('Новая партия','Автосохранение заменится. Чтобы не потерять партию, сделай ручную копию в меню сохранений.','newSession','Начать заново','close',true);
  return newSession()
 }
 if(a==='continue'&&s){restoreDefaults();return play()}
 if(a==='newSession')return newSession();
 if(a==='store'){
  if(slot(i))return confirmText('Перезаписать слот '+i+'?','Старая ручная копия в этом слоте будет заменена текущей партией.','storeNow:'+i,'Записать','saves',true);
  return command('storeNow:'+i)
 }
 if(a==='storeNow'){if(save('slot'+i,s)){show('saves');notice('Копия сохранена в слот '+i)}return}
 if(a==='export')return download(i===0?s:slot(i));
 if(a==='import')return $('#importfile').click();
 if(a==='load')return askLoad(i===0?s:slot(i));
 if(a==='restore'&&prepared){
  if(s)save('previous',s);s=prepared;prepared=null;store();restoreDefaults();play();return
 }
 if(a==='difficulty'){level=i;return show('practice')}
 if(a==='playTrial')return training(j,i);
 if(a==='zoom')return world.adjust(0,i*.17);
 if(a==='shipview')return world.followShip();
 if(a==='reset')return world.reset(previewOnly);
 if(a==='view'){if(previewOnly)return returnToMap();previewOnly=true;world.reset(true);play();return}
 if(a==='botlog'){
  if(viewedEntry)returnToMap();
  return show('botlog',Number.isInteger(i)?i:3)
 }
 if(a==='track'){
  let item=s.botLog?.find(e=>e.seq===i);if(!item||item.i<0)return;
  viewedEntry=item;previewOnly=true;return play()
 }
 if(a==='prices'){world.inspect=!world.inspect;world.label();let b=$('[data-act="prices"]');b?.classList.toggle('on',world.inspect);return}
 if(a==='projectReveal')return show('project',1);
 if(a==='projectBack')return show('project');
 if(a==='fundMoney'){$('#fundCash').value=i;return fundUpdate()}
 if(a==='invest')return move({type:'invest',at:i,cash:+$('#fundCash').value,boxes:+$('#fundCargo').value});
 if(a==='projectDone')return move({type:'reveal'});
 if(a==='voteReveal')return show('vote',1);
 if(a==='vote')return move({type:'vote',n:i,at:j});
 if(a==='council')return move({type:'council'});
 if(a==='respond')return move({type:'respond',choice:b,at:j})
 if(a==='item')return move({type:'item',j:i})
 if(a==='roll'||a==='reroll'||a==='crew'||a==='repay'||a==='loan')return move({type:a});
 if(a==='move')return move({type:'move',n:i});
 if(a==='land'){
  if(b==='raid')return confirmText('Вызов на абордаж','Потратишь 2 ветра. За победу выкупишь причал за '+gold(E.purchasePrice(s,p.pos))+'. При равенстве или поражении заплатишь обычную пошлину. Право на абордаж вернётся в следующей главе.','raidOk','Вызвать');
  return move({type:'land',what:b})
 }
 if(a==='raidOk')return move({type:'land',what:'raid'});
 if(a==='bid')return move({type:'bid',at:s.auction.at,amount:i});
 if(a==='end'&&s.ap>0)return confirmText('Закончить ход?','Осталось приказов · '+s.ap+'. В следующий ход они не перейдут.','endNow','Закончить');
 if(a==='end'||a==='endNow')return move({type:'end'});
 if(a==='takeTest')return beginTest(s.test,false);
 if(a==='build')return move({type:'build',i,branch:j});
 if(a==='sell')return confirmText('Продать причал?','Город заплатит '+gold(E.sellValue(s,i))+' за «'+BOARD[i].name+'». Все постройки на нём исчезнут.','sellNow:'+i,'Продать','tile:'+i,true);
 if(a==='sellNow')return move({type:'sell',i});
 if(a==='tech')return move({type:'tech',i});
 if(a==='marketDo')return move({type:'market',q:i});
 if(a==='order')return move({type:'order',i,id:j});
 if(a==='trade'||a==='partner'){deal=prepDeal(a==='trade'?undefined:i);return show('trade')}
 if(a==='decline'){if(net.answer(false))return;deal=null;clear();return notice('Обмен отклонён. Приказ сохранён.')}
 if(a==='offer'){tradeRead();if(net.offer(deal))return;if(s.p[deal.other].bot){if(Bots.accepts(s,deal))return move(deal);return notice('Бот отклонил обмен. Предложи ему больше. Приказ сохранён.')}return show('offer')}
 if(a==='accept'&&!net.answer(true))return move(deal);
 if(a==='expedition')return confirmText('Поход · '+SOLO[s.expedition].name,'Стоимость · один приказ и 1 ветер. '+SOLO[s.expedition].desc+' Награда за победу · '+gold(E.stageReward(s).cash)+' '+star(E.stageReward(s).vp)+'.','sail','Отправиться');
 if(a==='sail')return move({type:'expedition'});
 if(a==='pause'){store();return show('pause')}
 show(a,Number.isInteger(i)?i:0)
}
function dispatch(str){
 try{command(str);drawOnce()}catch(e){notice(e.message||'Это действие сейчас недоступно.');if(__DEV__)console.warn('Action',str,e.message)}finally{net?.refresh()}
}
function closeTool(){if(mode==='board'&&s?.phase==='course')world.previewRoute();pop.querySelector('.popup')?.remove();$$('.haven.hover').forEach(el=>el.classList.remove('hover'))}
function tooltip(e,t){
 if(busy||activeDialog||mode!=='board'||challenge||lesson)return;
 closeTool();const index=Number(t.dataset.tile??t.dataset.route);if(!BOARD[index])return;
 $('.haven[data-tile="'+index+'"]')?.classList.add('hover');
 if(t.dataset.route){world.previewRoute(+t.dataset.act.split(':')[1]);return}
 let b=t.getBoundingClientRect();const right=b.right+246<innerWidth;
 const d=document.createElement('div');d.className='popup';d.innerHTML=P.hoverInfo(s,index);pop.appendChild(d);
 d.style.left=(right?b.right+6:Math.max(4,b.left-242))+'px';d.style.top=E.clamp(b.top-25,5,innerHeight-d.offsetHeight-8)+'px'
}
function bind(){
 if(host)host.addEventListener('message',e=>{if(typeof e.data==='string'&&e.data==='backupError')notice('Автосохранение есть в игре, но не удалось записать копию на диск.');});
 document.addEventListener('pointerover',e=>{const t=e.target.closest('[data-tile],[data-route]');if(t&&!t.contains(e.relatedTarget))tooltip(e,t)});
 document.addEventListener('pointerout',e=>{const t=e.target.closest('[data-tile],[data-route]');if(t&&!t.contains(e.relatedTarget))closeTool()});
 document.addEventListener('click',e=>{
  if(e.target.classList.contains('scrim')&&!challenge&&activeDialog){close();return}
  let b=e.target.closest('button:not(:disabled)');if(!b)return;
  if(e.detail>1&&!challenge&&!(b.dataset.act||'').match(/^(zoom|job|reset|sound|music):?/))return;
  if(lesson&&b.dataset.tile){closeTool();if(b.dataset.tile==='2')dispatch('move:2');return}
  if(b.dataset.tile){closeTool();show('tile',Number(b.dataset.tile));fx('tap');return}
  const a=b.dataset.act;if(!a)return;
  if(performance.now()-buttonTime<245&&lastAction===a&&!a.startsWith('ch:')&&!/^(job|zoom|prices)/.test(a))return;
  lastAction=a;buttonTime=performance.now();if(!a.startsWith('ch:')||a.startsWith('ch:turn')||a.startsWith('ch:pick'))fx('tap');dispatch(a)
 });
 document.addEventListener('change',e=>{
  let t=e.target;if(t.id==='portSearch')return dispatch('atlasPick:'+t.value);if(t.id==='calm'){pref.calm=t.checked;menu('setup')}
  else if(t.id==='importfile'){let f=t.files[0];t.value='';loadFile(f)}
 });
 document.addEventListener('input',e=>{
  let t=e.target;if(t.dataset.name!=null)pref.names[+t.dataset.name]=t.value;
  if(t.id==='fundCash'||t.id==='fundCargo')fundUpdate();
  if(t.id==='volume'){options.volume=+t.value;save('options',options);mixer.sync()}
 });
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(watchKeys&&e.code!=='Escape'){
   if(!['Tab','Enter','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)watchKeys(e.code,true)}return
  }
  if(!e.target.closest?.('input,textarea,select')&&world.eyes.available&&world.eyes.input.key(e,true)){e.preventDefault();return}
  if(challenge){
   if((challenge.phase==='live'&&/^Numpad|^Digit/.test(e.code))||['Space','Enter','ArrowLeft','ArrowRight','Backspace','Escape'].includes(e.code))e.preventDefault();
   if(!e.repeat&&!net.key(e,true))challenge.key(e);return
  }
  if(e.repeat||busy)return;
  if(e.code==='Escape'){e.preventDefault();pause();return}
  if(e.target.closest?.('input,textarea,select'))return;
  if(e.code==='KeyF')dispatch('fs');else if(e.code==='KeyM')dispatch('sound');
  if(mode==='board'&&!activeDialog){
   if(e.code==='Space'&&!previewOnly&&(actingBot()||s.phase==='ready')){e.preventDefault();dispatch(actingBot()?'botNext':'roll')}
   if(e.code==='KeyR'){if(viewedEntry)world.receipt(viewedEntry,true);else world.reset(previewOnly);drawOnce()}
  }
 });
 document.addEventListener('keyup',e=>{if(watchKeys)watchKeys(e.code,false);if(world.eyes.available&&world.eyes.input.key(e,false))return;if(!net.key(e,false))challenge?.release(e)});
 window.addEventListener('resize',()=>{world.updateSize();world.position();world.measure();world.dirty=true;challenge?.resize();drawOnce()});
 window.addEventListener('blur',()=>{if(watchKeys)watchKeys();if(!net.active&&challenge?.phase==='live'&&!challenge.paused)challenge.pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='board')store();if(!net.active&&document.hidden&&challenge&&!challenge.paused)challenge.pause();ms=performance.now()});
 window.addEventListener('pagehide',()=>{if(mode==='board')store()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();store();fail('Браузер потерял связь с видеокартой. Можно продолжить в программном режиме.',true)});
}
const clamp01=n=>E.clamp(n,0,1);
function frame(now){
 requestAnimationFrame(frame);
 const fps=world.renderer.software&&!challenge?Math.min(options.fps,mode==='home'?20:30):options.fps
 let elapsed=now-ms;if(document.hidden||elapsed<1000/fps-.85)return;
 ms=now;let dt=Math.min(.135,elapsed/1000);
 if(mode==='board'&&!activeDialog&&!busy&&!challenge&&!previewOnly&&actingBot()&&performance.now()>=botAt)advanceBot();
 if(!still&&mode==='board'&&activeDialog!=='pause'&&!challenge?.paused&&s.phase!=='over'){
  playedAt+=Math.min(1,elapsed/1000);
  if(playedAt>=1){s.time++;playedAt-=1;if(++saveElapsed>=30)store()}
 }
 if(world.moving){
  let a=world.moving,f=E.clamp((now-a.start)/a.duration,0,1);const enter=clamp01((now-a.start)*a.speed/465);
  a.ease=enter*enter*(3-2*enter);
  const u=clamp01(((now-a.start)*a.speed-367)/(a.duration*a.speed-562));
  const dist=a.length*(u<.1?u*u/.18:u>.9?1-(1-u)*(1-u)/.18:(u-.05)/.9);
  let edge=a.distances.findIndex(d=>d>=dist);
  if(edge<0)edge=a.steps-1;const from=edge>0?a.distances[edge-1]:0;
  a.t=edge+clamp01((dist-from)/(a.distances[edge]-from));
  if(Math.floor(a.t)!==a.sound){a.sound=Math.floor(a.t);fx('step')}
  const bar=$('#voyageBar');if(bar)bar.style.transform='scaleX('+dist/a.length+')';
  if(f>=1)finishAnim()
 }
 world.eyes.sync(dt)
 if(still)return;
 if(challenge)net.tick(challenge,dt);
 const stop=challenge?challenge.phase!=='live'||challenge.paused||!['road','action'].includes(challenge.mode):!!activeDialog||mode==='setup';
 if((!stop&&(options.motion!==0||challenge))||world.moving||world.dirty||world.renderer.shadowMap.needsUpdate&&world.renderer.shadowMap.enabled){
  world.draw(options.motion===0&&!challenge?0:dt);world.dirty=false
 }
}
import {network} from './network.js';
export function run(){
 net=network(()=>({mode,lesson,s,busy,challenge,preview:previewOnly,dialog:activeDialog}),dispatch,{
  valid:E.validateSave,move,play,notice,hint,quit:leaveNetwork,validate:cmd=>E.act(s,cmd),
  myLook(look){pref.looks[0]=outfit(look.skin,look.sail);save('looks',pref.looks)},
  makeBoard(cfg,look){
   const options={bots:[false,false,cfg.two],aiLevel:cfg.ai,chartSize:cfg.size,tempest:cfg.arena<0&&!!cfg.tempest}
   let board=E.createGame([...FLEETS],[0,2,3],cfg.mode,seed(),options)
   if(cfg.arena<0)return board
   return E.arenaSeries(board,cfg.arena,cfg.series,seed())
  },
  friendly:index=>{
   const d=net.status()
   if(!d?.host||!d.access||d.r.offer||s.phase!=='ready'||busy||challenge||activeDialog||previewOnly)return false
   move({type:'friendly',index,seed:1+seed()%2147483645},true)
   return true
  },
  checkTrade:d=>E.tradeCheck(s,d),accepts:d=>Bots.accepts(s,d),offer:d=>{deal=d;show('offer')},
  sync(next,cmd){
   const first=mode!=='board'
   resetRemote()
   if(first)restoreDefaults()
   if(!first&&['roll','reroll','move'].includes(cmd?.type))move(cmd,true,next)
   else{tossStart=null;s=next;store();play()}
  }
 });
 try{
  world=new Table(canvas)
  world.eyes=new Lookout(world,()=>({mode,s,t:challenge,seat:net.active?net.seat:null,dialog:activeDialog,lesson,preview:previewOnly}),
   (e,down)=>{if(challenge&&!net.key(e,down)){if(down)challenge.key(e);else challenge.release(e)}},drawOnce)
  bind();quality();menu();world.draw(.016);
  if(__DEV__){
   window.portQA={get online(){
    const d=net.status()
    if(!d)return null
    return {seat:d.seat,host:d.host,leader:d.leader,can:d.can,actor:d.actor,access:d.access,epoch:d.r.epoch,rev:d.r.rev,clock:d.r.clock,goal:d.r.goal,events:d.r.events.length,roster:d.r.roster.map(x=>x.length===36?'here':x)}
   },get game(){return s},get world(){return world},get trial(){return challenge},get pref(){return pref},get opt(){return options},get dialog(){return activeDialog},call:dispatch,move,show,play,menu,
    create:(mode=0,seed=6641,chartSize)=>{s=E.createGame(['Рубин','Лазурь','Янтарь'],[0,2,3],mode,seed,{chartSize});store();play()},runTest:training,redraw:()=>world.draw(.01),
    load:v=>{if(!E.validateSave(v))throw Error('bad test fixture');restoreDefaults();s=v;play()},tick:t=>{if(challenge)for(let f=0;f<t;f+=.025)challenge.tick(.025);world.draw(.036)}
   }
  }
  document.body.dataset.ready='true';requestAnimationFrame(frame);
  document.fonts.ready.then(()=>{world.measure();drawOnce()});
  sendHost('ready');
  if(!safeStored)notice('Сохранения недоступны. Используй экспорт партии в файл.')
 }catch(e){console.error(e);fail('Не удалось запустить игру. Проверь доступность графики Canvas в браузере и перезапусти страницу.',document.body.dataset.graphics==='webgl2')}
}

function resetRemote(){
 clearTimeout(auto);world.moving=null;busy=false;previewOnly=false;viewedEntry=null;deal=null;
 challenge?.channel?.dispose();challenge=null;document.body.classList.remove('testing','busy');clear()
}
function leaveNetwork(msg,preserve=false){
 tossStart=null;resetRemote();s=slot(0);if(!preserve)history.replaceState(null,'',location.pathname+location.search);menu();if(msg)notice(msg)
}
