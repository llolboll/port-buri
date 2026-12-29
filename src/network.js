import {ic} from './icons.js'
import {prettyCode,inviteCode} from './rooms.js'
import {portLobby,roomLink,trialOrder,share} from './lobby.js'
import {dressing} from './dressing.js'
import {fleet} from './fleet.js'
import {identify} from './turn.js'
import {COLORS,RACES} from './data.js'

export function network(state,dispatch,api){
 const bar=document.createElement('button'),box=document.createElement('dialog')
 bar.id='netBar';box.id='netBox';document.body.append(bar,box)
 let invite=inviteCode(location.hash)
 const $=q=>box.querySelector(q)
 const session=fleet(state,api,display)
 const lobby=portLobby(box,session,api,leave)
 session.custom=(p,n,done)=>dressing(box,p,{step:-1,title:'Капитан '+(n+1),label:'Сохранить',back:leave,finish:v=>{leave();done(v)}})
 api.refresh=session.refresh=refresh
 function leave(){
  if(invite)history.replaceState(null,'',location.pathname+location.search)
  invite=null;lobby.reset();box.close();box.replaceChildren();box.className='';box.onkeydown=null
 }
 function redrawRoster(){
  const list=$('#netRoster'),r=session.room
  if(!list||!r?.ready)return
  list.replaceChildren()
  state().s.p.forEach((p,i)=>{
   const row=document.createElement('div'),id=document.createElement('b'),name=document.createElement('strong'),tag=document.createElement('span')
   row.style.setProperty('--pc',COLORS[i]);id.textContent=i+1;name.textContent=p.name
   const other={bot:'Бот',away:'Вне сети · бот',open:'Свободно'}[r.roster[i]]
   tag.textContent=[i===r.seat?'Ты':'',i===r.leader?'Ведущий':'',other].filter(Boolean).join(' · ')||'В игре'
   row.append(id,name,tag);list.append(row)
  })
 }
 function display(event,msg){
  const r=session.room
  if(event==='lobby'){lobby.showRoom();return}
  if(event==='launch'){lobby.reset();box.close();box.replaceChildren();box.className='';box.onkeydown=null;return}
  if(event==='error'&&lobby.opened){lobby.retry(msg);return}
  if(event==='starting'||event==='error')open(msg)
  if(event==='exit')leave()
  if(event==='ready'){
   if(r.creating&&!r.fromMenu)open()
   else{box.close();api.notice('Ты играешь за №'+(r.seat+1)+' · '+state().s.p[r.seat].name,3700)}
  }
  if(event==='members')redrawRoster()
  refresh()
 }
 function refresh(){
  if(session.waiting){bar.hidden=true;lobby.refresh();return}
  const st=state(),d=session.status()
  const {mode,lesson,challenge,s,dialog,busy}=st
  bar.hidden=mode!=='board'||!!challenge||!!lesson||!!dialog||!!busy||!!st.preview
  const label=d?'Игрок '+(d.seat+1)+' · '+(d.disconnected?'связь…':d.can?(d.r.offer?'обмен':d.actor!==d.seat?'за №'+(d.actor+1):'твой ход'):d.host?'ведущий':'сеть'):'По сети'
  if(label!==bar.textContent)bar.textContent=label
  bar.classList.toggle('canAct',!!d?.can)
  bar.title=d?'Комната, ссылка и состав игроков':'Пригласить друзей'
  if(d&&box.open){
   if(challenge)box.close()
   const btn=$('#arcadeRoom'),go=$('#goArena')
   const ready=d.host&&d.access&&s.phase==='ready'&&!busy&&!dialog&&!d.r.offer
   if(btn){
    btn.hidden=!d.host
    btn.disabled=!ready
    btn.textContent=ready?'Общая арена':'Арена · до броска'
   }
   if(go){
    go.disabled=!ready
    if(!ready)$('#netInfo').textContent='Карта изменилась. Выберите арену перед следующим броском.'
   }
  }
  identify(st,d)
 }
 function open(error='',confirm=false,arcade=false){
  const r=session.room,board=state().mode==='board'
  if(session.waiting)return lobby.showRoom()
  if(!r&&!board&&!error)return lobby.start(invite)
  box.className='';box.onkeydown=null
  box.innerHTML='<header>'+ic('anchor',23)+'<span>Порт Бурь</span></header><h2 id="netTitle"></h2><p id="netInfo" role="status"></p><div class="netContent"></div><div class="netButtons"></div>'
  box.setAttribute('aria-labelledby','netTitle')
  const info=$('#netInfo'),content=$('.netContent')
  const title=text=>$('#netTitle').textContent=text
  function button(label,fn,cls='',id=''){
   const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;b.className=cls;b.id=id;$('.netButtons').append(b)
   return b
  }
  function showCode(code){
   const b=document.createElement('strong');b.id='roomCode';b.textContent=prettyCode(code);content.append(b)
  }
  function message(text){const p=document.createElement('small');p.textContent=text;content.append(p)}
  if(r?.ready){
   if(arcade){
    title('Общая арена')
    info.textContent='Все трое играют одновременно. После финиша вернёмся к тому же ходу без потери ресурсов.'
    const pick=document.createElement('select')
    pick.id='roomArena';pick.setAttribute('aria-label','Выбор арены')
    for(const i of trialOrder){
     const opt=document.createElement('option')
     opt.textContent=RACES[i].name+(i>=13?' · новая':'');opt.value=i;pick.add(opt)
    }
    const card=document.createElement('section');card.className='netDescription'
    const hint=document.createElement('small')
    pick.onchange=()=>{
     const race=RACES[+pick.value]
     card.textContent=race.desc
     hint.textContent=race.rules||'Управление показано перед началом.'
    }
    pick.onchange();content.append(pick,card,hint)
    button('Всех на арену',()=>{
     if(api.friendly(Number(pick.value)))box.close()
     else info.textContent='Подожди следующего броска или проверь связь.'
    },'netPrimary','goArena')
    button('Назад',()=>open())
   }else if(confirm){
    title('Закрыть комнату для всех?')
    info.textContent='После закрытия никто не сможет вернуться по ссылке. Чтобы оставить игру друзьям, выбери «Выйти» в меню комнаты.'
    button('Оставить комнату',()=>open(),'netPrimary')
    button('Закрыть для всех',()=>session.end(),'netMinor','confirmClose')
   }else{
    title(r.creating?'Пригласи друзей':'Ваша команда')
    info.textContent='Камера у каждого своя. В общих испытаниях у каждого WASD и пробел или Q.'
    const list=document.createElement('section');list.id='netRoster';content.append(list);redrawRoster()
    showCode(r.code)
    const link=document.createElement('input')
    link.id='roomLink';link.readOnly=true;link.setAttribute('aria-label','Ссылка для друзей')
    link.value=roomLink(r.code);link.onclick=()=>link.select();content.append(link)
    message(r.permanent?'Если кто-то вылетит, игра продолжится. Открой эту же ссылку в прежнем браузере, чтобы вернуть свой корабль. Пустая комната хранится 8 часов.':'Браузер блокирует сохранение места. При закрытии вкладки вернуться за тот же корабль может не получиться.')
    button('Скопировать ссылку',async e=>{
     const b=e.currentTarget
     try{await navigator.clipboard.writeText(link.value);b.textContent='Ссылка скопирована'}
     catch{link.focus();link.select();info.textContent='Ссылка выделена. Нажми Ctrl+C.'}
    },'netPrimary','copyRoom')
    button('Скопировать код',e=>share(box,prettyCode(r.code),e.currentTarget),'','copyCode')
    button('К карте',()=>box.close(),'','toBoard')
    const btn=button('Общая арена',()=>open('',false,true),'','arcadeRoom')
    btn.hidden=!r.hosting
    btn.disabled=state().s.phase!=='ready'||!session.status()?.access||!!r.offer
    if(btn.disabled)btn.textContent='Арена · до броска'
    button('Выйти',()=>session.exit(),'netMinor','leaveRoom')
    if(r.seat===0)button('Закрыть для всех',()=>open('',true),'netMinor','stopRoom')
   }
  }else if(r){
   title(r.creating?'Открываем комнату':'Входим в комнату')
   info.textContent='Синхронизируем карту и места игроков…'
   button('Отмена',()=>{session.exit();if(!board)open()},'netMinor','stopRoom')
  }else if(board){
   title('Открыть комнату')
   info.textContent='Ты играешь за первого капитана. Друзья займут остальные свободные места. Для игры вдвоём поставь бота на третье место.'
   message('Ведущий меняется автоматически. Если игрок вылетит, его место сохранится, а за штурвал временно встанет бот.')
   button('Открыть комнату',()=>session.start(),'netPrimary','hostRoom')
   button('Назад',leave)
  }else{
   return lobby.start(invite)
  }
  if(error){info.textContent=error;info.classList.add('netError')}
  if(!box.open)box.showModal()
 }
 bar.onclick=()=>open()
 box.oncancel=e=>{
  e.preventDefault()
  if(!session.room?.ready&&session.room){session.exit();return}
  if(lobby.cancel())return
  if(session.active)return box.close()
  if(session.room)session.exit()
  else leave()
 }
 window.addEventListener('pageshow',e=>{
  if(e.persisted&&!session.room){invite=inviteCode(location.hash);if(invite)open()}
 })
 setInterval(()=>{if(session.room)refresh()},330)
 refresh()
 if(invite)open()
 box.addEventListener('keydown',e=>e.stopPropagation())
 return session
}
