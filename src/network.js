import Peer from 'peerjs'
import {bindings} from './contests.js'
import {ic} from './icons.js'
import {register,find,revoke,site,prettyCode,validCode,roomCode,inviteCode} from './rooms.js'

const actions=new Set('close zoom shipview reset prices portfolio ship contracts bank profile goals atlas forecast log score report tile project projectReveal projectBack fundMoney invest projectDone voteReveal vote council roll reroll crew repay loan move land raidOk bid end endNow takeTest build sell sellNow tech marketDo order trade partner decline offer accept expedition sail market orders fleet research ports guild finance warehouse upgrades'.split(' '))
export function network(state,dispatch,invite=null){
 const bar=document.createElement('button'),box=document.createElement('dialog')
 bar.id='netBar';box.id='netBox';document.body.append(bar,box)
 const guestPage=state().mode==='invite', held=new Set()
 let session=null,preparing=false,handle=''
 const $=q=>box.querySelector(q)
 const leave=()=>{if(guestPage)location.replace(location.href.split('#')[0]);else box.close()}
 function refresh(){
  const {mode,lesson,challenge,s,dialog,busy}=state()
  if(session?.hosting&&mode!=='board'){stop();return}
  bar.hidden=mode!=='board'||!!challenge||!!lesson||!!dialog||!!busy
  const label=session?.hosting?'Сеть · '+session.links.size+'/'+s.p.slice(1).filter(p=>!p.bot).length:'По сети'
  if(label!==bar.textContent)bar.textContent=label
  if(preparing&&mode==='home')preparing=false
  if(preparing&&!bar.hidden&&!box.open){preparing=false;open()}
 }
 function drop(r,id){
  const c=r.links.get(id);if(!c)return
  r.links.delete(id)
  for(const code of c.keys)state().challenge?.release({code})
  c.call?.close();c.close();refresh()
  if(session===r&&box.open)open()
 }
 function stop(){
  const r=session;session=null;held.clear()
  if(r){
   clearTimeout(r.timer)
   if(r.token)revoke(r.token)
   for(const id of [...r.links.keys()])drop(r,id)
   r.stream?.getTracks().forEach(t=>t.stop());r.peer?.destroy()
  }
  box.close();box.replaceChildren();refresh()
 }
 function fail(r,msg){
  if(session!==r)return
  stop();open(msg)
 }
 function open(error=''){
  const r=session,board=state().mode==='board'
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
  if(r){
   if(r.hosting&&r.ready){
    title('Пригласи друзей')
    info.textContent='Подключено гостей · '+r.links.size+' из '+state().s.p.slice(1).filter(p=>!p.bot).length
    showCode(r.code)
    const link=document.createElement('input')
    link.id='roomLink';link.readOnly=true;link.setAttribute('aria-label','Ссылка для друзей')
    link.value=site+'#join='+r.code;link.onclick=()=>link.select();content.append(link)
    message((r.token?'Код действует до 8 часов. ':'Резервное подключение. ')+'Оставь вкладку открытой. Поделись ссылкой только с друзьями — они увидят всё на этой вкладке.')
    button('Скопировать ссылку',async e=>{
     const b=e.currentTarget
     try{await navigator.clipboard.writeText(link.value);b.textContent='Ссылка скопирована'}
     catch{link.focus();link.select();info.textContent='Ссылка выделена. Нажми Ctrl+C.'}
    },'netPrimary','copyRoom')
    button('К карте',()=>box.close(),'','toBoard')
   }else{
    title(r.hosting?'Открываем комнату':'Входим в комнату')
    info.textContent=r.hosting?'Подключаемся к сети…':'Ищем ведущего…'
   }
   button(r.ready?'Закрыть комнату':'Отмена',()=>{stop();if(guestPage)open()},'netMinor','stopRoom')
  }else if(board){
   title('Открыть комнату')
   info.textContent='Играй за первого капитана. Друзья займут остальные свободные места по порядку. Для игры вдвоём поставь бота на третье место.'
   message('В Chrome выбери только эту вкладку «Порт Бурь». Гости увидят всё на вкладке, включая голосования. Звук и микрофон не передаются.')
   button('Открыть комнату',()=>connect(),'netPrimary','hostRoom')
   button('Назад',leave)
  }else{
   title(invite?'Тебя пригласили в игру':'Игра по сети')
   info.textContent=invite?'Ты подключишься к вкладке ведущего. В мини-играх используй WASD и пробел.':'Начни новую партию или введи код от ведущего. Для уже начатой партии нажми «По сети» на карте.'
   let input
   if(invite)showCode(invite)
   else{
    input=document.createElement('input');input.placeholder='Код комнаты или ссылка';input.autocomplete='off'
    input.spellcheck=false;input.maxLength=180;input.setAttribute('aria-label','Код комнаты или ссылка')
    content.append(input)
   }
   const join=()=>{
    const raw=input?.value||''
    const code=invite||inviteCode(raw.slice(raw.indexOf('#')))||roomCode(raw)
    if(validCode(code))connect(code)
    else info.textContent='Проверь код из комнаты или вставь ссылку целиком.'
   }
   button(invite?'Присоединиться':'Войти',join,'netPrimary','joinRoom')
   if(!guestPage)button('Создать партию',()=>{box.close();dispatch('new');preparing=true},'','newRoom')
   button(guestPage?'Главное меню':'Назад',leave,'netMinor')
  }
  if(error){info.textContent=error;info.classList.add('netError')}
  if(!box.open)box.showModal()
 }
 bar.onclick=()=>open()
 box.oncancel=e=>{
  e.preventDefault()
  if(session?.hosting&&session.ready)return box.close()
  if(session){stop();if(guestPage)open()}else leave()
 }
 window.addEventListener('pagehide',stop)
 if(guestPage){
  open(invite?'':'В ссылке нет действительного кода. Запроси новую ссылку у ведущего.')
  window.addEventListener('hashchange',()=>location.reload())
  window.addEventListener('pageshow',()=>{if(!box.open)open()})
 }else{
  setInterval(refresh,350);refresh()
  if(location.protocol==='https:'||location.hostname==='localhost'){
   try{
    const id=crypto.randomUUID()
    navigator.mediaDevices.setCaptureHandleConfig({handle:id,permittedOrigins:[location.origin]})
    handle=id
   }catch{}
  }
 }
 function receive(c,m){
  const {s,mode,busy,challenge:t,dialog,partner}=state(),id=c.seat
  if(!s||mode!=='board'||busy||s.p[id].bot||!m||box.open||['pause','settings','saves','company'].includes(dialog))return
  if(m.key&&!m.down&&c.mapping?.has(m.key)){const key=c.mapping.get(m.key);c.mapping.delete(m.key);c.keys.delete(key);t?.release({code:key});return}
  const turn=dialog==='offer'?partner:s.phase==='auction'?s.auction.at:s.phase==='project'&&!s.fund.done?s.fund.ids[s.fund.bids.length]:s.phase==='vote'?s.vote.ids[s.vote.votes.length]:s.active
  if(t?!t.t.ids.includes(id):turn!==id)return
  if(m.key){
   if(typeof m.key!=='string'||typeof m.down!=='boolean'||!t||!/^((Key[WASDQ])|Space|Digit[0-9]|Backspace|Enter|ArrowLeft|ArrowRight)$/.test(m.key))return
   let code=m.key
   if(t.multi){
    const i=code==='Space'?4:bindings[0].indexOf(code)
    if(i<0)return
    code=bindings[id][i]
   }
   if(m.down){if(!c.keys.has(code)){c.mapping.set(m.key,code);c.keys.add(code);t.key({code})}}
   else{c.keys.delete(code);t.release({code})}
   return
  }
  if(!(m.x>=0&&m.x<=1&&m.y>=0&&m.y<=1)||box.open)return
  const el=document.elementFromPoint(m.x*innerWidth,m.y*innerHeight)
  if(!el||el.closest('[inert]'))return
  if(m.scroll){el.closest('.scroll,.orders')?.scrollBy(0,Math.sign(m.scroll)*120);return}
  if(dialog==='trade'&&el.matches('select')&&el.options.length){el.selectedIndex=(el.selectedIndex+(m.minus?-1:1)+el.options.length)%el.options.length;return}
  if(el.matches('input[type=number]')&&el.closest('#layer')&&['project','trade'].includes(dialog)){
   el.value=String(Math.max(+el.min,Math.min(+el.max,+el.value+(m.minus?-1:1))));el.dispatchEvent(new Event('input',{bubbles:true}));return
  }
  const tile=el.closest('[data-tile]');if(!t&&tile)return dispatch('tile:'+tile.dataset.tile)
  const b=el.closest('[data-act]');if(!b||b.disabled)return
  const a=b.dataset.act,[name,what,j]=a.split(':')
  if(t){
   if(name!=='ch'||t.multi&&(!['steer','fire','react'].includes(what)||t.t.ids[+j]!==id))return
  }else if(!actions.has(name))return
  dispatch(a)
 }
 async function connect(code){
  if(session)return
  const hosting=!code
  if(hosting&&(state().s.p[0].bot||state().s.p.slice(1).every(p=>p.bot)))return $('#netInfo').textContent='В меню паузы сделай первого и хотя бы ещё одного капитана людьми.'
  const r=session={hosting,links:new Map(),code}
  open()
  try{
   if(hosting){
    $('#netInfo').textContent='Выбери вкладку «Порт Бурь»…'
    const stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser',frameRate:30},audio:false,preferCurrentTab:true,monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude'})
    if(session!==r){stream.getTracks().forEach(t=>t.stop());return}
    r.stream=stream
    const track=stream.getVideoTracks()[0]
    if(track.getSettings().displaySurface!=='browser'||(handle&&track.getCaptureHandle&&track.getCaptureHandle()?.handle!==handle))
     return fail(r,'Выбери именно эту вкладку игры. Экран целиком и другие вкладки не подходят.')
    track.onended=()=>{if(session===r)stop()}
    if(handle&&track.getCaptureHandle)track.oncapturehandlechange=()=>{if(session===r&&track.getCaptureHandle()?.handle!==handle)stop()}
    $('#netInfo').textContent='Создаём приглашение…'
    try{
     const room=await register()
     if(session!==r){revoke(room.token);return}
     Object.assign(r,room)
    }catch{
     if(session!==r)return
     // The original 2.4 code format still works when the directory is offline.
     r.code=crypto.randomUUID().slice(0,13).replace('-','').toUpperCase()
    }
   }else if(code.startsWith('P')){
    try{r.endpoint=await find(code)}
    catch{return fail(r,'Нет связи со службой комнат. Проверь интернет и попробуй снова.')}
    if(session!==r)return
    if(!r.endpoint)return fail(r,'Комната закрыта или срок приглашения истёк. Попроси у ведущего новую ссылку.')
   }
   const addr=r.endpoint?'port25-'+r.endpoint:'port24-'+r.code
   const peer=r.peer=new Peer(hosting?addr:undefined,{secure:true})
   r.timer=setTimeout(()=>fail(r,'Нет соединения с ведущим. Проверь интернет и доступ к PeerJS.'),35000)
   peer.on('error',e=>{
    if(hosting&&r.ready&&['peer-unavailable','webrtc'].includes(e.type))return
    fail(r,e.type==='peer-unavailable'?'Ведущий отключился. Попроси его открыть новую комнату.':'Ошибка сети · '+e.type+'. Проверь код и интернет.')
   })
   peer.on('open',()=>{
    if(session!==r)return
    if(hosting){clearTimeout(r.timer);r.ready=true;open();return}
    const c=r.client=peer.connect(addr,{reliable:true,serialization:'json'})
    c.on('data',m=>{
     if(session!==r||!m)return
     if(m.full)return fail(r,'Свободных мест нет.')
     if(m.seat===1||m.seat===2){r.seat=m.seat;showSeat(r)}
    })
    c.on('close',()=>fail(r,'Ведущий отключился.'))
    c.on('error',()=>fail(r,'Связь с ведущим потеряна.'))
   })
   peer.on('connection',c=>{
    if(!hosting||session!==r)return c.close()
    c.on('open',()=>{
     if(session!==r)return c.close()
     const seat=[1,2].find(i=>!state().s.p[i].bot&&!r.links.has(i))
     if(!seat){c.send({full:true});setTimeout(()=>c.close(),600);return}
     c.seat=seat;c.mapping=new Map();c.keys=new Set();r.links.set(seat,c)
     c.send({seat});c.call=peer.call(c.peer,r.stream)
     c.on('data',m=>{if(r.links.get(seat)===c)receive(c,m)})
     const end=()=>{if(r.links.get(seat)===c)drop(r,seat)}
     c.on('close',end);c.on('error',end);c.call?.on('close',end)
     if(box.open)open();refresh()
    })
   })
   peer.on('call',call=>{
    if(hosting||session!==r||call.peer!==addr)return call.close()
    call.on('stream',stream=>{
     if(session!==r)return
     box.innerHTML='<video autoplay muted playsinline></video><footer></footer><button id="leaveRoom">Выйти</button>'
     $('button').onclick=()=>{stop();if(guestPage)open()}
     const v=$('video')
     v.onloadedmetadata=()=>{clearTimeout(r.timer);showSeat(r)}
     v.srcObject=stream
     showSeat(r)
     const point=e=>{
      const b=v.getBoundingClientRect(),k=Math.min(b.width/v.videoWidth,b.height/v.videoHeight)
      return {x:.5+(e.clientX-b.left-b.width/2)/(k*v.videoWidth),y:.5+(e.clientY-b.top-b.height/2)/(k*v.videoHeight)}
     }
     v.onclick=e=>r.client?.send(point(e))
     v.oncontextmenu=e=>{e.preventDefault();r.client?.send({...point(e),minus:true})}
     v.onwheel=e=>r.client?.send({...point(e),scroll:e.deltaY})
    })
    call.on('close',()=>fail(r,'Трансляция завершена.'));call.answer()
   })
  }catch(e){fail(r,hosting?'Открой игру в Chrome и разреши показ этой вкладки.':'Не удалось подключиться. Попробуй Chrome на компьютере.')}
 }
 function showSeat(r){
  if($('footer'))$('footer').textContent=r.seat?'Игрок '+(r.seat+1)+' · WASD + пробел / Q · числа − ПКМ, + ЛКМ':'Подключение…'
 }
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(!box.open)return
  if(!$('video')){
   if(e.target===$('input')&&e.type==='keydown'&&e.key==='Enter'&&$('#joinRoom')){e.preventDefault();$('#joinRoom').click()}
   e.stopImmediatePropagation();return
  }
  e.stopImmediatePropagation()
  if(!session?.client?.open||e.code==='Escape'||e.ctrlKey||e.altKey||e.metaKey)return
  if(!/^((Key[WASDQ])|Space|Digit[0-9]|Backspace|Enter|ArrowLeft|ArrowRight)$/.test(e.code))return
  e.preventDefault();if(e.repeat)return
  const down=type==='keydown'
  down?held.add(e.code):held.delete(e.code)
  session.client.send({key:e.code,down})
 },true)
 window.addEventListener('blur',()=>{for(const key of held)if(session?.client?.open)session.client.send({key,down:false});held.clear()})
}
