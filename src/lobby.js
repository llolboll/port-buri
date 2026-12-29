import {PIRATES,SAILS,readProfile,keepProfile,face} from './crews.js'
import {site,prettyCode,roomCode,remembered,recent,voyage} from './rooms.js'
import {COLORS,MODES,RACES} from './data.js'
import {dock,dressing,press,shipArt} from './dressing.js'
import {ic} from './icons.js'
import {esc} from './ui.js'

export const roomLink=code=>site+'?v=3.2#join='+code
export const trialOrder=[13,14,15,8,9,10,11,12,3,4,5,6,7,0,1,2]
const ai=['Лёгкий','Обычный','Сильный']
const name=p=>p.nick||PIRATES[p.skin].name
const tag=(i,text)=>'<span style="--pc:'+COLORS[i]+'">'+(i+1)+' · '+text+'</span>'
const msg='<p id="netInfo" role="status"></p>'
const gameTitle=cfg=>cfg.arena>=0?(cfg.series>1?'Кубок · '+cfg.series+' игр':'Арена · '+RACES[cfg.arena].name):(cfg.tempest?'Бурные воды · ':'')+MODES[cfg.mode].title
const details=cfg=>cfg.arena>=0?(cfg.series>1?'Первая арена — '+RACES[cfg.arena].name:'Общая мини-игра')+' · WASD и пробел':
 cfg.size+' островов · '+MODES[cfg.mode].rounds+' раундов · '+MODES[cfg.mode].time
export function share(box,value,button){
 const info=box.querySelector('#netInfo')
 const old=button.innerHTML
 function note(text){
  button.textContent=text
  setTimeout(()=>{if(button.isConnected)button.innerHTML=old},2300)
 }
 async function write(){
  try{await navigator.clipboard.writeText(value);note('Скопировано')}
  catch{
   const link=box.querySelector('#roomLink')
   if(!link)return
   const before=link.value
   link.value=value;link.focus();link.select()
   link.addEventListener('blur',()=>link.value=before,{once:true})
   info.textContent='Выделено. Нажми Ctrl+C.'
  }
 }
 write()
}

export function portLobby(box,session,api,leave){
 const $=q=>box.querySelector(q)
 let look=readProfile(),code='',prefer=null,invite=null,editing=false,queryId=0
 let pane='',settings={tempest:false,mode:0,size:60,arena:-1,series:1,ai:1,two:false}
 function save(p){look=p;keepProfile(p);api.myLook?.(p)}
 function error(text){
  const info=$('#netInfo')
  if(!info)return
  info.textContent=text;info.classList.add('netError')
 }
 function start(input){
  invite=input;prefer=null;code=invite||'';look=readProfile();editing=false
  if(invite&&remembered(invite))return connect()
  choose()
 }
 function choose(){
  pane='choose'
  const quick=!!invite
  dressing(box,look,{
   back:leave,
   finish:p=>{save(p);if(quick)join();else connect()},
   create:quick?null:p=>{save(p);configure()},
   primary:quick?'joinRoom':'enterCode',
   label:quick?'Войти в комнату':'Ввести код',
   info:quick?'Приглашение · '+prettyCode(invite):'Командный цвет зависит от места в комнате.'
  })
 }
 function configure(){
  pane='configure';invite=null
  const picker=(id,opts,val)=>'<div id="'+id+'" class="choices">'+opts.map(([key,text,sub])=>
   '<button type="button" value="'+key+'" aria-pressed="'+(key===val)+'"><span>'+text+'</span>'+(sub?'<small>'+sub+'</small>':'')+'</button>').join('')+'</div>'
  const caption=(q,text)=>'<label for="'+q+'">'+text+'</label>'
  const cfg=settings,arcade=cfg.arena>=0
  let body='<div class="gameSetup"><div>'+
   caption('scenario','Что играем')+picker('scenario',[[0,ic('ship',20)+' Партия на карте'],[1,ic('trophy',20)+' Мини-игры']],+arcade)+
   (arcade?caption('initialArena','Первая арена')+
     '<select id="initialArena">'+trialOrder.map(i=>'<option value="'+i+'"'+(i===cfg.arena?' selected':'')+'>'+esc(RACES[i].name)+(i>=13?' · новая':'')+'</option>').join('')+'</select>'+
     caption('playlist','Сколько игр подряд')+picker('playlist',[1,3,5,8,16].map(n=>[n,n===1?'Одна':n]),cfg.series):
    caption('campaign','Продолжительность')+picker('campaign',MODES.map((m,i)=>[i,m.title,m.rounds+' раундов · '+m.time]),cfg.mode)+
    caption('waters','Правила')+picker('waters',[[0,ic('anchor',19)+' Классика'],[1,ic('vortex',20)+' Бурные воды']],+cfg.tempest)+
    caption('islands','Размер карты')+picker('islands',[[28,'28 островов'],[36,'36 островов'],[60,'60 островов']],cfg.size))+
    caption('partySize','Состав комнаты')+picker('partySize',[[3,'Три игрока'],[2,'Два игрока и бот']],cfg.two?2:3)+
    (cfg.two?caption('botSkill','Уровень бота')+picker('botSkill',ai.map((n,i)=>[i,n]),cfg.ai):'')+'</div>'+
    '<aside class="settingSheet">'+face(look)+'<b>'+esc(name(look))+'</b><small>Создатель комнаты</small><hr><h3>'+esc(gameTitle(cfg))+'</h3><p>'+
    esc(arcade?RACES[cfg.arena].desc:details(cfg))+'</p>'+(!arcade&&cfg.tempest?'<p>Торнадо, грозы, пираты, цунами и набеги на острова.</p>':'')+(arcade&&cfg.series>1?'<p>Без повторов. За места дают 4, 2 и 1 очко.</p>':'')+'</aside></div>'+
    '<footer><p id="netInfo" role="status">Пригласи друзей в лобби. Игра начнётся, когда все нажмут «Готов».</p>'+press('hostRoom','Создать комнату','anchor','netPrimary')+'</footer>'
  dock(box,1,'Настрой комнату',body,choose,'','settingsDock')
  function bind(key,fn){
   $('#'+key).onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    fn(+b.value);configure()
   }
  }
  bind('scenario',v=>cfg.arena=v?(cfg.arena<0?13:cfg.arena):-1)
  if(arcade){
   $('#initialArena').onchange=e=>{cfg.arena=+e.target.value;configure()}
   bind('playlist',v=>cfg.series=v)
  }else{
   bind('waters',v=>cfg.tempest=!!v)
   bind('campaign',v=>{cfg.mode=v;if(!cfg.chosen)cfg.size=v===2?28:60})
   bind('islands',v=>{cfg.size=v;cfg.chosen=true})
  }
  bind('partySize',v=>cfg.two=v===2)
  if(cfg.two)bind('botSkill',v=>cfg.ai=v)
  $('#hostRoom').onclick=()=>{
   const board=api.makeBoard(cfg,look)
   if(!api.valid(board))return error('Проверь настройки партии.')
   session.start(null,null,{board,look})
  }
 }
 function join(){
  if(!code)return error('Вставь ссылку или введи обе части кода.')
  session.start(code,null,{look,prefer:remembered(code)?null:prefer})
 }
 function connect(){
  pane='connect'
  const again=code&&remembered(code),last=recent()
  const resume=last&&!again?press('recentRoom','Вернуться · '+prettyCode(last),'clock','netMinor'):''
  const body='<div class="joinDock"><div class="miniProfile">'+face(look)+'<div><b>'+esc(name(look))+'</b>'+
   '<p>'+PIRATES[look.skin].name+' · '+SAILS[look.sail].name+'</p></div>'+press('changeLook','Изменить','','netMinor')+'</div>'+
   '<label for="roomInput">Код или ссылка друга</label><div class="inviteField">'+
   '<input id="roomInput" autocomplete="off" spellcheck="false" maxlength="510" placeholder="XXXXX-XXXXX" value="'+(code?prettyCode(code):'')+'">'+
   press('pasteInvite','Вставить','file')+'</div>'+
   '<div id="invitePreview" aria-live="polite"></div>'+msg+
   '<footer>'+resume+(!again?press('newRoom','Создать комнату','add'):'')+
    press('joinRoom',again?'Вернуться за игрока №'+(again.seat+1):'Войти','arrow','netPrimary')+'</footer></div>'
  dock(box,1,again?'С возвращением!':'Войти в комнату',body,invite?leave:choose,'joinRoom','joinPage')
  const input=$('#roomInput'),preview=$('#invitePreview')
  $('#changeLook').onclick=()=>{invite=null;choose()}
  if($('#newRoom'))$('#newRoom').onclick=configure
  if($('#recentRoom'))$('#recentRoom').onclick=()=>{code=last;prefer=null;join()}
  $('#joinRoom').onclick=()=>{code=roomCode(input.value);join()}
  $('#pasteInvite').onclick=async()=>{
   try{input.value=await navigator.clipboard.readText();parse()}
   catch{input.focus();input.select();error('Нажми Ctrl+V в поле кода.')}
  }
  function parse(){
   const id=++queryId
   prefer=null;code=roomCode(input.value)
   const saved=remembered(code)
   $('#netInfo').classList.remove('netError')
   $('#netInfo').textContent=''
   $('#joinRoom').disabled=false
   $('#joinRoom').textContent=saved?'Вернуться за игрока №'+(saved.seat+1):'Войти'
   preview.innerHTML='<p>'+(input.value&&!code?'Проверь код. Подойдёт и ссылка целиком.':code?'Ищем комнату…':'Код можно скопировать из лобби создателя.')+'</p>'
   if(!code)return
   const current=code
   setTimeout(async()=>{
    if(id!==queryId||!input.isConnected)return
    try{
     const data=await voyage({code:current},'preview')
     if(id!==queryId||!input.isConnected)return
     if(data.error){
      preview.innerHTML='<p class="netError">Комната не найдена. Проверь код и уточни у друга, открыта ли она.</p>'
      return
     }
     const free=data.slots.includes('open')
     $('#joinRoom').disabled=!saved&&!free
     preview.innerHTML='<strong>'+esc(data.waiting?gameTitle(data.settings):'Партия уже идёт')+'</strong>'+
      '<p>'+(saved?'Твоё место сохранено.':free?data.waiting?'Выбери цвет или займи первое свободное место.':'Займёшь первое свободное место.':'Все места заняты.')+'</p>'+
      '<div class="dockSeats">'+data.slots.map((v,i)=>'<button type="button" aria-pressed="false" data-place="'+i+'" '+(saved||!data.waiting||v!=='open'?'disabled':'')+'>'+
      tag(i,saved?.seat===i?'Твоё место':v==='bot'?'Бот':v==='open'?'Свободно':'Занято')+'</button>').join('')+'</div>'
     for(const b of preview.querySelectorAll('button:not(:disabled)'))b.onclick=()=>{
      prefer=prefer===+b.dataset.place?null:+b.dataset.place
      for(const x of preview.querySelectorAll('button'))x.setAttribute('aria-pressed',String(+x.dataset.place===prefer))
     }
    }catch{if(id===queryId&&input.isConnected)preview.innerHTML='<p>Не удалось проверить места. Попробуй войти по коду.</p>'}
   },140)
  }
  input.oninput=parse
  parse()
  if(!again)input.focus()
 }
 function showRoom(){
  const r=session.room
  if(!r?.lobby||editing)return
  pane='lobby'
  const {settings:cfg,ready,looks}=r.lobby,roster=r.roster,me=r.seat
  const bot=roster.includes('bot'),need=bot?2:3,num=ready.filter(Boolean).length
  const codeText=prettyCode(r.code)
  const list=roster.map((status,i)=>{
   const mine=i===me,empty=status==='open',absent=status==='away',aiPlayer=status==='bot'
   const p=aiPlayer?{skin:4,sail:2,nick:'Бот Брасс'}:looks[i]
   const label=empty?'Свободно':aiPlayer?'Бот':mine?'Ты':i===0?'Создатель':'Игрок '+(i+1)
   return '<div class="crewBerth'+(mine?' myBerth':'')+(empty?' emptyBerth':'')+'" style="--pc:'+COLORS[i]+'">'+
    '<div class="berthTitle"><i>'+(i+1)+'</i>'+label+(mine&&i===0?' · создатель':'')+'</div>'+
    (p?'<div class="readyArt">'+face(p)+shipArt(p.sail)+'</div><h3>'+esc(name(p))+'</h3><span>'+PIRATES[p.skin].name+' · '+SAILS[p.sail].name+'</span>':
      '<div class="readyArt">'+ic('anchor',68)+'</div><h3>Ждём друга</h3><span>Вход по коду или ссылке</span>')+
    (absent&&me===0?press('openSlot'+i,'Освободить место','','slotFree'):
     '<strong class="statusDot '+(ready[i]||aiPlayer?'isReady':'')+'">'+
     (absent?'Вне сети':empty?'Свободно':aiPlayer?'Готов · '+ai[cfg.ai]:ready[i]?'Готов':'Не готов')+'</strong>')+'</div>'
  }).join('')
  const line='<div class="launchTitle"><div><h3>'+esc(gameTitle(cfg))+'</h3><p>'+esc(details(cfg))+'</p></div><b id="numReady">Готовы '+num+' из '+need+'</b></div>'
  const actions='<footer>'+press('leaveRoom','Выйти','','netMinor')+(me===0?press('stopRoom','Закрыть для всех','','netMinor'):'')+
   '<span class="space"></span>'+press('editCrew','Сменить облик','users')+
   press('readySeat',ready[me]?'Отменить готовность':'Готов',ready[me]?'back':'check',ready[me]?'':'netPrimary')+'</footer>'
  const body=line+
   '<div class="shareStrip"><label>Код комнаты</label><strong id="roomCode">'+codeText+'</strong>'+
   press('copyCode','Скопировать код','file')+'<input id="roomLink" aria-label="Ссылка на комнату" readonly value="'+roomLink(r.code)+'">'+
   press('copyRoom','Скопировать ссылку','arrow')+'</div>'+
   '<div id="crewList">'+list+'</div>'+msg+actions
  dock(box,2,'Лобби',body,null,'','readyRoom')
  $('#roomLink').onclick=e=>e.target.select()
  $('#copyRoom').onclick=e=>share(box,roomLink(r.code),e.currentTarget)
  $('#copyCode').onclick=e=>share(box,codeText,e.currentTarget)
  $('#leaveRoom').onclick=()=>me===0?session.exit():session.prepare('vacate')
  if(me===0){
   $('#stopRoom').onclick=()=>{editing=true;dock(box,2,'Закрыть комнату для всех?',
    '<p>Все участники вернутся в главное меню. Этот код перестанет работать.</p><footer>'+press('keepLobby','Оставить комнату','back','netPrimary')+press('confirmClose','Закрыть для всех','','netMinor')+'</footer>',cancelEdit,'','joinPage')
    $('#keepLobby').onclick=cancelEdit
    $('#confirmClose').onclick=()=>session.end()
   }
   for(let i=1;i<3;i++)if($('#openSlot'+i))$('#openSlot'+i).onclick=()=>session.prepare('release',{place:i})
  }
  $('#readySeat').onclick=()=>session.prepare('ready',{value:!ready[me]})
  $('#editCrew').onclick=async()=>{
   if(ready[me]&&!await session.prepare('ready',{value:false}))return
   if(!session.waiting)return
   editing=true
   const mine=looks[me]
   const initial={...mine,nick:mine.nick===PIRATES[mine.skin].name?'':mine.nick}
   dressing(box,initial,{label:'Сохранить облик',step:2,back:cancelEdit,finish:async p=>{
    const btn=$('#saveCrew');btn.disabled=true
    const ok=await session.prepare('dress',{look:p})
    if(!session.waiting)return
    if(!ok){btn.disabled=false;return error('Проверь связь и сохрани ещё раз.')}
    save(p);cancelEdit()
   }})
  }
  refresh()
 }
 function refresh(){
  const r=session.room
  if(!r?.lobby||!$('#readySeat'))return
  const pending=r.fitting,available=session.available
  for(const el of box.querySelectorAll('#editCrew,#readySeat,.slotFree'))el.disabled=!available
  $('#leaveRoom').disabled=!!pending
  let tip=pending?'Сохраняем…':!available?'Восстанавливаем соединение…':
   !r.permanent?'Браузер блокирует сохранение места. Не закрывай вкладку.':
   r.lobby.ready[r.seat]?'Ты готов. Игра начнётся автоматически, когда остальные подтвердят готовность.':
   'Нажми «Готов», когда будешь готов играть. Стартуем вместе.'
  if($('#netInfo').textContent!==tip)$('#netInfo').textContent=tip
 }
 function cancelEdit(){editing=false;showRoom()}
 function retry(text){
  if(session.waiting){editing=false;showRoom()}
  else if(pane==='configure')configure()
  else if(pane==='choose')choose()
  else connect()
  error(text)
 }
 return {start,showRoom,refresh,cancelEdit,retry,
  reset(){pane='';editing=false;queryId++},
  cancel(){
   if(session.waiting){
    if(editing)cancelEdit()
    return true
   }
   if(!pane)return false
   if(pane==='configure'||pane==='connect'&&!invite)choose()
   else leave()
   return true
  },
  get opened(){return !!pane}
 }
}
