import {RealtimeClient} from '@supabase/realtime-js'
import {apikey,realtime} from './rooms.js'
import {bindings} from './contests.js'
import {ic} from './icons.js'
import {register,find,revoke,site,prettyCode,validCode,roomCode,inviteCode} from './rooms.js'

export function network(state,dispatch,api){
 const bar=document.createElement('button'),box=document.createElement('dialog')
 bar.id='netBar';box.id='netBox';document.body.append(bar,box)
 let invite=inviteCode(location.hash),guestPage=!!invite
 const held=new Set()
 let session=null,preparing=false
 const $=q=>box.querySelector(q)
 const leave=()=>{if(guestPage)history.replaceState(null,'',location.pathname);guestPage=false;invite=null;box.close()}
 function refresh(){
  const {mode,lesson,challenge,s,dialog,busy}=state()
  if(session?.hosting&&mode!=='board'){stop();return}
  bar.hidden=mode!=='board'||!!challenge||!!lesson||!!dialog||!!busy
  const label=session?.seat?'Игрок '+(session.seat+1)+' · '+(turn(s)===session.seat?'твой ход':'сеть'):session?.hosting?'Сеть · '+session.links.size+'/'+s.p.slice(1).filter(p=>!p.bot).length:'По сети'
  if(label!==bar.textContent)bar.textContent=label
  if(preparing&&mode==='home')preparing=false
  if(preparing&&!bar.hidden&&!box.open){preparing=false;open()}
 }
 function drop(r,id){
  const c=r.links.get(id);if(!c)return
  r.links.delete(id)
  if(session===r&&r.offer)answer(false)
  for(const code of c.keys)state().challenge?.release({code})
  refresh()
  if(session===r&&box.open)open()
 }
 function stop(){
  const r=session
  if(r?.ready)send(r.hosting?'closed':'bye')
  session=null;held.clear()
  if(r){
   clearTimeout(r.timer);clearInterval(r.beat)
   if(r.token)revoke(r.token)
   for(const id of [...r.links.keys()])drop(r,id)
   setTimeout(()=>r.client?.disconnect(),200)
  }
  box.close();box.replaceChildren();refresh()
 }
 function fail(r,msg){
  if(session!==r)return
  if(r.seat){stop();leave();api.quit(msg);return}stop();open(msg)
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
   if(r.seat){
    title('Игрок '+(r.seat+1))
    info.textContent='Камера у каждого своя. В общих испытаниях используй WASD и пробел. Сохранения остаются у ведущего.'
    button('К карте',()=>box.close(),'netPrimary')
   }else if(r.hosting&&r.ready){
    title('Пригласи друзей')
    info.textContent='Подключено гостей · '+r.links.size+' из '+state().s.p.slice(1).filter(p=>!p.bot).length
    showCode(r.code)
    const link=document.createElement('input')
    link.id='roomLink';link.readOnly=true;link.setAttribute('aria-label','Ссылка для друзей')
    link.value=site+'#join='+r.code;link.onclick=()=>link.select();content.append(link)
    message('Приглашение действует до 8 часов. Оставь игру открытой. Каждый видит карту со своей камеры.')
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
   button(r.seat?'Выйти из партии':r.ready?'Закрыть комнату':'Отмена',()=>{stop();if(r.seat){leave();api.quit()}else if(guestPage)open()},'netMinor','stopRoom')
  }else if(board){
   title('Открыть комнату')
   info.textContent='Играй за первого капитана. Друзья займут остальные свободные места по порядку. Для игры вдвоём поставь бота на третье место.'
   message('Общая партия через Supabase. Камерой каждый управляет сам. Ведущий должен оставаться в игре.')
   button('Открыть комнату',()=>connect(),'netPrimary','hostRoom')
   button('Назад',leave)
  }else{
   title(invite?'Тебя пригласили в игру':'Игра по сети')
   info.textContent=invite?'У тебя будет своя карта и камера. В мини-играх используй WASD и пробел.':'Начни новую партию или введи код от ведущего. Для уже начатой партии нажми «По сети» на карте.'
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
  if(session?.ready)return box.close()
  if(session){stop();if(guestPage)open()}else leave()
 }
 window.addEventListener('pagehide',()=>{const guest=session?.seat;stop();if(guest)api.quit()})

 setInterval(refresh,350);refresh()
 if(invite)open()
 box.addEventListener('keydown',e=>{e.stopPropagation();if(e.target===$('input')&&e.key==='Enter')$('#joinRoom')?.click()})
 const turn=s=>s.phase==='auction'?s.auction.at:s.phase==='project'&&!s.fund.done?s.fund.ids[s.fund.bids.length]:s.phase==='vote'?s.vote.ids[s.vote.votes.length]:s.active
 function send(kind,data={}){
  const r=session
  if(!r?.connected)return
  r.channel.send({type:'broadcast',event:'game',payload:{kind,from:r.id,rev:r.rev,...data}}).catch(()=>{})
 }
 function snapshot(to,seat,cmd){
  const r=session
  send('state',{to,seat,cmd,s:state().s,offer:r.offer,clock:r.clock,events:r.events})
 }
 async function connect(code){
  if(session)return
  const hosting=!code
  if(hosting&&(state().s.p[0].bot||state().s.p.slice(1).every(p=>p.bot)))return $('#netInfo').textContent='Выбери первого и хотя бы ещё одного капитана людьми.'
  const r=session={hosting,links:new Map(),id:crypto.randomUUID(),code,rev:0,clock:0,events:[],last:Date.now()}
  open()
  try{
   const room=hosting?await register():{endpoint:await find(code)}
   if(session!==r){if(room.token)revoke(room.token);return}
   if(!room.endpoint)return fail(r,'Комната закрыта или срок приглашения истёк.')
   Object.assign(r,room)
   const client=r.client=new RealtimeClient(realtime,{params:{apikey}})
   const ch=r.channel=client.channel('port26-'+room.endpoint,{config:{broadcast:{self:false}}})
   r.timer=setTimeout(()=>fail(r,'Нет ответа от ведущего. Проверь ссылку.'),24000)
   ch.on('broadcast',{event:'game'},({payload})=>{
    if(session===r&&payload&&payload.from!==r.id)receive(r,payload)
   }).subscribe(status=>{
    if(session!==r)return
    r.connected=status==='SUBSCRIBED'
    if(!r.connected)return
    if(hosting){clearTimeout(r.timer);r.ready=true;if(box.open)open();send('ping')}
    else send('join')
   })
   r.beat=setInterval(()=>{
    if(hosting){
     for(const [seat,c] of r.links)if(Date.now()-c.last>24000)drop(r,seat)
     send('ping',{count:r.events.length,clock:r.clock})
    }else{
     if(Date.now()-r.last>25000)return fail(r,'Нет связи с ведущим. Открой приглашение заново.')
     send(r.seat?'pong':'join')
    }
   },3500)
  }catch{fail(r,'Не удалось подключиться к Supabase. Проверь интернет.')}
 }
 function receive(r,m){
  if(m.to&&m.to!==r.id)return
  const {s,challenge:t,busy}=state()
  if(r.hosting){
   let pair=[...r.links].find(([,v])=>v.id===m.from)
   if(m.kind==='join'){
    const seat=pair?.[0]??[1,2].find(i=>!s.p[i].bot&&!r.links.has(i))
    if(!seat)return send('full',{to:m.from})
    if(!pair)r.links.set(seat,{id:m.from,last:Date.now(),keys:new Set()})
    snapshot(m.from,seat)
    if(box.open)open()
    refresh();return
   }
   if(!pair)return
   const [seat,c]=pair;c.last=Date.now()
   if(m.kind==='bye')return drop(r,seat)
   if(m.kind==='pong'){if(m.rev!==r.rev)snapshot(c.id,seat);return}
   if(m.rev!==r.rev||s.p[seat].bot)return
   if(m.kind==='input'&&t&&t.t.ids.includes(seat)){
    const j=t.t.ids.indexOf(seat)
    if(typeof m.key==='string'&&/^(Key[WASDQ]|Digit[0-9]|Space|Enter|ArrowLeft|ArrowRight|Backspace)$/.test(m.key)){
     const i=m.key==='Space'?4:bindings[0].indexOf(m.key)
     if(t.multi&&i<0)return
     const code=t.multi?bindings[seat][i]:m.key
     if(m.down){c.keys.add(code);t.key({code})}else{c.keys.delete(code);t.release({code})}
    }else if(Array.isArray(m.a)){
     const [a,n,v]=m.a
     if(t.multi){
      if(n!==j||!({road:'steer',shots:'fire',react:'react'}[t.mode]===a)||a==='steer'&&Math.abs(v)!==1)return
     }else if(!['digit','erase','try','flag','turn','reset','pick','load','steer','fire'].includes(a)||!document.querySelector('[data-act="'+['ch',a,n,v].filter(x=>x!=null).map(x=>CSS.escape(String(x))).join(':')+'"]'))return
     t.action(a,n,v)
    }
    return
   }
   if(busy||t)return
   if(m.kind==='answer'&&r.offer?.other===seat)return answer(m.accept)
   if(turn(s)!==seat||r.offer)return
   if(m.kind==='offer')return offer(m.deal,true)
   if(m.kind==='move'&&m.cmd&&typeof m.cmd.type==='string'&&!['done','trade'].includes(m.cmd.type)){
    try{api.move(m.cmd,true)}catch{snapshot(c.id,seat)}
   }
   return
  }
  if(r.host&&r.host!==m.from)return
  if(m.kind==='full')return fail(r,'В комнате нет свободных мест.')
  if(m.kind==='closed')return fail(r,'Ведущий закрыл комнату.')
  if(m.kind==='state'){
   if(!r.seat&&(!m.to||![1,2].includes(m.seat)))return
   if(m.rev<r.rev||!api.valid(m.s))return
   const consecutive=r.seat&&m.rev===r.rev+1
   r.last=Date.now();r.host=m.from;r.seat=m.seat||r.seat;r.ready=true
   clearTimeout(r.timer);box.close()
   r.rev=m.rev;r.offer=m.offer;r.events=[];r.clock=0;r.used=0;r.goal=0
   api.sync(m.s,consecutive?m.cmd:null)
   if(m.events?.length)append(r,m.events,m.clock)
   if(r.offer?.other===r.seat)api.offer(r.offer)
   refresh();return
  }
  if(!r.seat)return
  r.last=Date.now()
  if(m.kind==='ping'){
   if(m.rev!==r.rev||m.count>r.events.length)send('join')
   else if(m.clock>r.goal)r.goal=m.clock
  }
  if(m.rev!==r.rev)return
  if(m.kind==='frame'){
   if(m.offset===r.events.length)append(r,m.events,m.clock)
   else if(m.offset>r.events.length)send('join')
  }
 }
 function offer(d,remote=false){
  const r=session
  if(!r?.ready)return false
  if(!remote&&((r.hosting&&r.links.has(turn(state().s)))||(r.seat&&turn(state().s)!==r.seat))){api.notice('Сейчас ход другого капитана.');return true}
  if(r.seat){send('offer',{deal:d});api.notice('Предложение отправлено.');return true}
  try{api.checkTrade(d)}catch{return true}
  if(state().s.p[d.other].bot){
   if(api.accepts(d))api.move(d,true)
   else{api.notice('Бот отклонил обмен.');snapshot()}
   return true
  }
  r.offer=d;r.rev++;snapshot()
  if(!r.links.has(d.other))api.offer(d)
  else{api.play();api.notice('Предложение отправлено. Ждём ответа.')}
  return true
 }
 function answer(yes){
  const r=session
  if(!r?.offer)return false
  if(r.seat){if(r.seat===r.offer.other)send('answer',{accept:yes});return true}
  const d=r.offer;r.offer=null
  if(yes)api.move(d,true)
  else{r.rev++;api.play();snapshot()}
  return true
 }

 // Replay ordered inputs at the exact simulation steps used by the host.
 function append(r,events,clock){
  r.events.push(...events);r.goal=clock
 }
 function watch(t){
  const r=session;if(!r?.ready)return
  r.acc=0
  if(!r.hosting)return
  let nested=false
  for(const name of ['key','release','action','pause']){
   const fn=t[name].bind(t)
   t[name]=(...args)=>{
    if(nested||session!==r)return fn(...args)
    nested=true
    try{
     if(!(name==='action'&&args[0]==='finish'))r.events.push([r.clock,name,name==='key'||name==='release'?[{code:args[0].code}]:args])
     return fn(...args)
    }finally{nested=false}
   }
  }
 }
 function tick(t,dt){
  const r=session
  if(!r?.ready)return t.tick(dt)
  if(r.hosting){
   r.acc+=dt
   while(r.acc>=1/30&&t.phase==='live'&&!t.paused){r.acc-=1/30;t.tick(1/30);r.clock++}
   if(t.phase!=='live'||t.paused)r.acc=0
   if((r.sent!==r.events.length||r.sentClock!==r.clock)&&performance.now()-(r.flush||0)>82){
    send('frame',{clock:r.clock,offset:r.sent||0,events:r.events.slice(r.sent||0)})
    r.sent=r.events.length;r.sentClock=r.clock;r.flush=performance.now()
   }
  }else{
   r.acc=Math.min(.14,r.acc+dt)
   let limit=Math.max(Math.floor(r.acc*30),Math.min(20,r.goal-r.clock-4))
   while(true){
    while(r.events[r.used]?.[0]===r.clock){
     const [,name,args]=r.events[r.used++]
     if(['action','key','release','pause'].includes(name))t[name](...args)
    }
    if(r.clock>=r.goal||limit--<=0)break
    t.tick(1/30);r.clock++;r.acc=Math.max(0,r.acc-1/30)
   }
  }
 }
 function key(e,down){
  const r=session,t=state().challenge
  if(!r?.ready||!t)return false
  if(r.hosting){
   if(t.multi&&e.code==='Space'){if(down)t.key({code:'KeyQ'});else t.release({code:'KeyQ'});return true}
   return e.code!=='Escape'&&(t.multi?[...r.links.keys()].some(i=>bindings[i].includes(e.code)):r.links.has(t.t.ids[0]))
  }
  if(!e.repeat&&t.t.ids.includes(r.seat)&&/^(Key[WASDQ]|Digit[0-9]|Space|Enter|ArrowLeft|ArrowRight|Backspace)$/.test(e.code)){
   send('input',{key:e.code,down});down?held.add(e.code):held.delete(e.code)
  }
  return true
 }
 window.addEventListener('blur',()=>{for(const code of held)key({code},false);held.clear()})
 return {
  tick,key,watch,offer,answer,
  get guest(){return !!session?.seat},
  get seat(){return session?.seat??0},
  get active(){return !!session?.ready},
  action(a,n,v){
   if(!session?.seat)return false
   if(['start','pause','quit','resume','finish','giveup'].includes(a))api.notice('Испытанием управляет ведущий.')
   else send('input',{a:[a,n,v]})
   return true
  },
  before(cmd){
   const r=session;if(!r?.ready)return false
   if(r.offer){api.notice('Дождись ответа на обмен.');return true}
   const actor=turn(state().s)
   if(r.seat){
    if(actor===r.seat){api.validate(cmd);send('move',{cmd})}
    else api.notice('Сейчас ход другого капитана.')
    return true
   }
   if(cmd.type!=='done'&&r.links.has(actor)){api.notice('Сейчас ход другого капитана.');return true}
   return false
  },
  changed(cmd){
   const r=session;if(!r?.hosting||!r.ready)return
   r.rev++;r.events=[];r.clock=r.sent=r.sentClock=0;r.offer=null
   for(const c of r.links.values())c.keys.clear()
   snapshot(null,null,cmd)
  },
  exit(){if(session)stop();leave()}
 }
}
