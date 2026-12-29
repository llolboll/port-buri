import {RealtimeClient} from '@supabase/realtime-js'
import {apikey,realtime,voyage,remember,remembered,forget} from './rooms.js'
import {advance,attach,clearRace,follow,trialInput,canPlay,isControl,flushInputs,mapKey} from './timeline.js'
import {replayable,mark,confirmed,intent} from './receipts.js'
import {decision} from './turn.js'

const errors={
 occupied:'Это место уже заняли. Выбери другое свободное место.',
 update:'В комнате новая версия игры. Обнови страницу.',
 full:'Места уже заняты. Для возврата открой ссылку в том же браузере, где играл.',
 denied:'Не удалось подтвердить место. Проверь профиль браузера.',
 replaced:'Твоё место открыли в другой вкладке. Здесь игра остановлена.',
 missing:'Комната закрыта или прошло больше восьми часов без игроков.',
 invalid_board:'Не удалось записать партию. Попробуй загрузить сохранение.',
 invalid_trial:'Не удалось сохранить испытание.',
 capacity:'Служба комнат занята. Попробуй чуть позже.'
}
const now=()=>Date.now()
export function fleet(state,api,display){
 let room=null
 const held=new Set()
 const online=r=>r?.connected&&r.ready&&!r.uncertain&&now()-r.ack<10000
 function send(kind,data={}){
  const r=room
  if(!r?.connected)return
  r.channel.send({type:'broadcast',event:'game',payload:{kind,from:r.tab,rev:r.rev,epoch:r.epoch,...data}}).catch(()=>{})
 }
 function abandon(r,detach=true){
  if(room!==r)return
  if(detach&&r.code)voyage(r,'detach').catch(()=>{})
  if(r.ready&&detach)send('leaving')
  room=null;r.ended=true;held.clear()
  clearInterval(r.beat);clearTimeout(r.startup)
  setTimeout(()=>r.client?.disconnect(),250)
 }
 function fail(r,msg){
  if(room!==r)return
  const was=r.ready
  abandon(r,false)
  if(was){display('exit');api.quit(msg)}
  else display('error',msg)
 }
 function signal(r){
  if(room!==r)return
  send('ping',{count:r.events.length,clock:r.clock})
 }
 function status(){
  const {s,challenge,busy}=state(),r=room
  if(!r?.ready||r.lobby||!s)return null
  const actor=r.offer?.other??decision(s,r.leader)
  const member=r.roster[actor]
  const access=!busy&&online(r)&&!r.fast&&!r.pending&&!r.sending
  const can=access&&(actor===r.seat||member==='open'&&r.hosting)
  return {r,actor,can,access,member,leader:r.leader,seat:r.seat,away:member==='away',host:r.hosting,
   disconnected:!online(r),controls:!!challenge&&canPlay(r,challenge,r.seat)}
 }
 function apply(r,reply,op,request,sentRev){
  if(room!==r)return
  if(reply.error){
   if(reply.error==='missing')forget(r.code)
   fail(r,errors[reply.error]||'Комната временно недоступна.')
   return
  }
  if(reply.serial<=r.serial)return
  const first=!r.ready,transfer=!first&&r.epoch!==reply.epoch
  const wasWaiting=!!r.lobby,launch=wasWaiting&&!reply.lobby
  const outfitChanged=!!reply.lobby&&JSON.stringify(reply.lobby)!==JSON.stringify(r.lobby)
  // A heartbeat may have left just before a more recent receipt arrived.
  if(r.relayed&&reply.rev<r.rev&&sentRev<r.rev&&!transfer){r.again=true;return}
  const reconcile=r.relayed&&reply.board&&reply.rev===r.rev&&!confirmed(reply.board,state().s)
  const change=r.rev!==reply.rev||reconcile
  if(reply.board||transfer)r.relayed=false
  const same=!change&&reply.board&&state().challenge
  const rosterChanged=JSON.stringify(reply.roster)!==JSON.stringify(r.roster)
  const board=reply.board||(op==='write'&&!reply.rejected?request.board:null)
  if(board&&!api.valid(board.s)){fail(r,'Состояние партии не подходит для этой версии. Обнови страницу.');return}
  const prev=r.roster
  const wasHosting=r.hosting
  const oldRev=r.rev
  Object.assign(r,{roster:reply.roster,leader:reply.leader,seat:reply.seat,rev:reply.rev,
   lobby:reply.lobby||null,serial:reply.serial,epoch:reply.epoch,hosting:reply.seat===reply.leader,ack:now(),ready:true,uncertain:false})
  if(first){
   clearTimeout(r.startup)
   r.permanent=remember(r)
   history.replaceState(null,'',location.pathname+location.search+'#join='+r.code)
  }
  if(r.lobby){
   if(first||transfer||rosterChanged||outfitChanged)display('lobby')
   if(first||['ready','dress','release'].includes(op))send('lobby')
   return
  }
  if(launch)display('launch')
  if(change||transfer||launch||op==='read'||reply.rejected){
   held.clear();r.sending=false;r.pending=false;r.intent=''
   if(board){
    let trial=reply.trial
    if(same&&!transfer&&!r.hosting&&op==='read'&&r.events.length&&
       r.events.length>=(trial?.events.length||0)&&r.goal>=(trial?.clock||0)&&
       (!trial||JSON.stringify(trial.events)===JSON.stringify(r.events.slice(0,trial.events.length)))){
     trial={clock:Math.max(r.clock,r.goal),events:r.events}
    }
    // A surviving replica may have received inputs since the last durable tick.
    // Only the elected writer can promote that suffix into the next term.
    if(same&&r.hosting&&(transfer||wasHosting)&&r.goal>=(trial?.clock||0)&&r.events.length>=(trial?.events.length||0)){
     trial={clock:Math.max(r.clock,r.goal),events:r.events}
    }
    const previousTrial=r.events
    const keep=same&&trial&&trial.clock>=r.clock&&previousTrial.length<=trial.events.length&&
     JSON.stringify(previousTrial)===JSON.stringify(trial.events.slice(0,previousTrial.length))
    if(keep){
     r.goal=trial.clock;r.events=trial.events.slice();r.fast=true;r.needControl=true
     r.offset=r.events.length;r.sentClock=0
    }else clearRace(r,trial)
    r.offer=board.offer||null
    if(!keep){
     const cmd=oldRev>=0&&oldRev+1===r.rev&&!transfer?board.cmd:null
     api.sync(board.s,cmd)
    }
    if(transfer&&r.hosting){r.savedCount=-1;r.urgent=true}
    if(r.offer&&(r.offer.other===r.seat||r.hosting&&r.roster[r.offer.other]==='open'))api.offer(r.offer)
   }
  }else if(rosterChanged&&!state().challenge&&!state().busy){
   const actor=decision(state().s,r.leader)
   if((!state().dialog||['project','vote','report'].includes(state().dialog))&&!r.offer&&(prev[actor]!==r.roster[actor]||wasHosting!==r.hosting))api.play()
  }
  if(first||launch)display('ready')
  if(first||transfer||rosterChanged)display('members')
  if(op==='write'&&!reply.rejected&&!transfer&&board&&!board.offer&&replayable(board.s,board.cmd)&&r.hosting){
   send('played',{cmd:board.cmd,stamp:mark(board.s),time:board.s.time})
  }
  if(first||launch||transfer||op==='write')signal(r)
  if(launch)send('lobby')
  if(!first&&!launch&&(transfer||rosterChanged)){
   const s=state().s
   let msg=transfer?(r.hosting?'Ты теперь ведущий':'Ведущий — '+s.p[r.leader]?.name):''
   for(let i=0;i<3;i++){
    if(r.roster[i]==='away'&&prev[i]!=='away')msg+=(msg?'. ':'')+s.p[i].name+' вне сети. На замене бот'
    if(prev[i]==='away'&&r.roster[i]!=='away')msg+=(msg?'. ':'')+s.p[i].name+' снова в игре'
   }
   if(msg)api.notice(msg,4500)
  }
  if(r.offer&&r.hosting&&!r.pending&&[r.offer.other,state().s.active].some(id=>r.roster[id]==='away'))answer(false)
  api.refresh()
 }
 // Serialize RPCs within a tab. The row lock, epoch and revision provide the
 // cross-tab fence, including after a lost response or a partition.
 function exchange(r,op,data={}){
  const rev=r.rev,epoch=r.epoch
  const run=async()=>{
   if(room!==r||!r.connected)return false
   if((op==='write'||op==='checkpoint')&&(r.rev!==rev||r.epoch!==epoch||!r.hosting))return false
   const payload={...data,hidden:document.hidden}
   try{
    const reply=await voyage(r,op,payload)
    if(room!==r)return false
    apply(r,reply,op,payload,rev)
    return !reply.rejected&&!reply.error
   }catch(e){
    if(__DEV__)console.warn('voyage',op,e.message)
    if(room===r){
     r.uncertain=true;r.repair=true
     api.refresh()
    }
    return false
   }
  }
  r.queue=r.queue.then(run,run)
  return r.queue
 }
 function pull(r,force=false){
  if(room!==r||!r.connected)return
  if(force)r.repair=true
  if(r.polling){r.again=true;return}
  r.polling=true
  const op=r.repair?'read':'pulse'
  r.repair=false
  exchange(r,op,r.relayed?{rev:-1}:{}).finally(()=>{
   r.polling=false
   if(r.again){r.again=false;setTimeout(()=>pull(r),150)}
  })
 }
 async function start(code,keyOverride,options={}){
  const {board,look,prefer}=options
  if(room)return
  const create=!code
  const s=board||state().s
  if(create&&!s)return display('error','Сначала выбери режим комнаты.')
  if(create&&(s.p[0].bot||s.p.slice(1).every(p=>p.bot)))return display('error','Выбери первого и хотя бы ещё одного капитана людьми.')
  const r=room={code,creating:create,fromMenu:state().mode==='home',tab:crypto.randomUUID(),key:keyOverride||remembered(code)?.key||crypto.randomUUID(),
   rev:-1,epoch:-1,serial:-1,seat:null,leader:-1,hosting:false,ready:false,connected:false,
   roster:[],queue:Promise.resolve(),ack:0,waiting:0,repair:true}
  clearRace(r)
  display('starting')
  try{
   const first=await voyage(r,create?'create':'enter',create?{board:{s},waiting:!!board,look}:{look,prefer})
   if(first.error){
    if(first.error==='missing')forget(code)
    return fail(r,errors[first.error]||'Не удалось открыть комнату.')
   }
   r.code=first.code;r.seat=first.seat
   if(room!==r){voyage(r,'detach').catch(()=>{});return}
   remember(r)
   const client=r.client=new RealtimeClient(realtime,{params:{apikey}})
   const ch=r.channel=client.channel('port27-'+first.endpoint,{config:{broadcast:{self:false}}})
   r.startup=setTimeout(()=>{if(room===r&&!r.ready){abandon(r);display('error','Нет соединения с Supabase. Попробуй войти ещё раз.')}},28000)
   ch.on('broadcast',{event:'game'},({payload})=>{
    if(room===r&&r.ready&&payload&&payload.from!==r.tab)receive(r,payload)
   }).subscribe(status=>{
    if(room!==r)return
    r.connected=status==='SUBSCRIBED'
    if(!r.connected){r.uncertain=true;api.refresh();return}
    if(!r.ready&&(first.lobby||first.board)){
     apply(r,first,create?'create':'enter',{},-1)
     if(room===r)pull(r)
    }else pull(r,true)
   })
   r.beat=setInterval(()=>{
    if(room!==r)return
    if(r.sending&&now()-r.waiting>4000){r.sending=false;r.repair=true}
    pull(r)
    if(r.hosting&&online(r))signal(r)
    if(r.ready)api.refresh()
   },3000)
  }catch{fail(r,'Нет связи с Supabase. Проверь интернет и повтори вход.')}
 }

 function saveBoard(next,cmd,offer=null){
  const r=room
  if(!r?.ready)return false
  if(!online(r)||!r.hosting||r.pending){api.notice('Ожидаем синхронизации с комнатой.');return true}
  const actor=status().actor
  r.pending=true;r.intent=intent(cmd);api.hint(cmd,next);api.refresh()
  const board={s:next,cmd,offer}
  const guard=cmd?.type==='done'?{}:{actor,member:r.roster[actor]}
  exchange(r,'write',{board,...guard}).then(ok=>{
   if(room!==r)return
   if(!ok){
    r.pending=false
    pull(r,true)
    api.notice('Проверяем последнее действие по сохранению комнаты.')
   }
  })
  return true
 }
 function checkpoint(r,trial){
  if(r.savingTrial)return
  const rev=r.rev
  r.savingTrial=true
  exchange(r,'checkpoint',{trial}).then(ok=>{
   r.savingTrial=false
   if(ok&&r.rev===rev){r.savedClock=trial.clock;r.savedCount=trial.events.length}
  })
 }
 function submit(kind,data){
  const r=room
  if(!online(r)||r.sending)return
  r.sending=true;r.waiting=now()
  r.intent=intent(data.cmd)
  send(kind,{...data,to:r.roster[r.leader]})
  api.refresh()
 }
 function receive(r,m){
  if(m.to&&m.to!==r.tab)return
  const seat=r.roster.indexOf(m.from)
  if(m.kind==='lobby'){if(r.lobby)pull(r);return}
  if(r.lobby){
   if(m.kind==='leaving'||m.kind==='closed'||m.kind==='ping'&&m.rev>r.rev)pull(r)
   return
  }
  if(m.kind==='played'&&seat===r.leader&&seat>=0&&!r.hosting&&r.epoch===m.epoch&&r.rev+1===m.rev&&online(r)){
   const {challenge,s}=state()
   if(challenge||r.offer||!replayable(s,m.cmd)||!Number.isInteger(m.time))return pull(r)
   let next
   try{next=api.validate(m.cmd)}catch{return pull(r)}
   next.time=m.time
   if(!replayable(next,m.cmd)||!api.valid(next)||mark(next)!==m.stamp)return pull(r)
   r.rev=m.rev;r.relayed=true;r.sending=false;r.intent=''
   held.clear();clearRace(r)
   api.sync(next,m.cmd);api.refresh()
   return
  }
  if(m.kind==='leaving'||m.kind==='closed'||m.kind==='ping'&&(seat<0||m.epoch>r.epoch||m.rev>r.rev)){
   pull(r);return
  }
  if(seat<0||m.epoch!==r.epoch||m.rev!==r.rev||!online(r))return
  const {s,challenge:t,busy}=state()
  if(!r.hosting){
   if(seat!==r.leader)return
   if(m.kind==='reload'){pull(r,true);return}
   if(m.kind==='reject'){r.sending=false;r.intent='';api.hint(null);api.refresh();api.notice('Действие недоступно. Проверь, чей сейчас ход.');return}
   if((m.kind==='frame'||m.kind==='ping')&&t)follow(r,m,()=>{
    // A broadcast can be dropped, including while a returning captain replays the save.
    // Ask for only the missing inputs, so nobody rewinds to an older checkpoint.
    if(now()-(r.lastGap||0)<420)return
    r.lastGap=now()
    send('gap',{to:m.from,offset:r.events.length})
   })
   return
  }
  if(m.kind==='gap'&&t&&!r.fast&&Number.isInteger(m.offset)&&m.offset>=0){
   if(m.offset>r.events.length||r.events.length-m.offset>160)send('reload',{to:m.from})
   else send('frame',{to:m.from,clock:r.clock,offset:m.offset,events:r.events.slice(m.offset)})
   return
  }
  if(m.kind==='input'){trialInput(r,t,seat,m);flushInputs(r,send);return}
  if(!['move','offer','answer'].includes(m.kind))return
  const reject=()=>send('reject',{to:m.from})
  if(r.pending||busy||t||status().actor!==seat)return reject()
  if(r.offer){
   if(m.kind==='answer'&&r.offer.other===seat)return answer(m.accept===true)
   return reject()
  }
  if(m.kind==='offer'&&m.deal?.type==='trade')return offer(m.deal,true)
  const cmd=m.cmd
  if(m.kind!=='move'||!cmd||!['respond','item','invest','reveal','vote','council','roll','reroll','crew','repay','loan','move','land','bid','end','build','sell','tech','market','order','expedition'].includes(cmd.type))return reject()
  try{api.move(cmd,true)}catch{reject()}
 }
 function offer(d,remote=false){
  const r=room
  if(!r?.ready)return false
  const {s}=state()
  if(r.offer||!remote&&!status().can)return true
  try{api.checkTrade(d)}catch(e){if(remote)send('reject',{to:r.roster[s.active]});else api.notice(e.message||'Проверь условия обмена.');return true}
  if(!r.hosting){submit('offer',{deal:d});return true}
  if(s.p[d.other].bot||r.roster[d.other]==='away'){
   if(s.p[d.other].bot&&api.accepts(d))api.move(d,true)
   else{
    if(remote)send('reject',{to:r.roster[s.active]})
    api.notice('Обмен недоступен или отклонён.')
   }
   return true
  }
  return saveBoard(s,null,d)
 }
 function answer(yes){
  const r=room
  if(!r?.offer)return false
  if(!r.hosting){if(status().can)submit('answer',{accept:yes});return true}
  if(yes)api.move(r.offer,true)
  else saveBoard(state().s,null)
  return true
 }
 function tick(t,dt){
  const r=room
  if(!r?.ready)return t.tick(dt)
  if(online(r))advance(r,t,dt,send,trial=>checkpoint(r,trial))
 }
 function key(e,down){
  const r=room,t=state().challenge
  if(!r?.ready||!t)return false
  if(!online(r)||r.fast)return true
  if(e.code==='Escape'){
   if(down&&r.hosting&&!e.repeat)t.key(e)
   return true
  }
  if(e.repeat||!canPlay(r,t,r.seat)||!/^(Key[WASDQ]|Digit[0-9]|Numpad[0-9]|Space|Enter|ArrowLeft|ArrowRight|Backspace)$/.test(e.code))return true
  down?held.add(e.code):held.delete(e.code)
  const data={key:e.code,down,aim:e.aim}
  if(r.hosting){trialInput(r,t,r.seat,data);flushInputs(r,send)}
  else{
   if(t.forecast&&t.phase==='live'&&!t.paused&&t.countdown<=0){
    data.seq=t.forecast.note(mapKey(t,r.seat,e.code),down,performance.now(),e.aim)
   }
   send('input',data)
  }
  return true
 }
 function action(a,n,v){
  const r=room,t=state().challenge
  if(!r?.ready)return false
  if(!online(r)||r.fast)return true
  if(isControl(a))return !r.hosting
  const data={a:[a,Number.isFinite(n)?n:null,Number.isFinite(v)?v:null]}
  if(r.hosting)trialInput(r,t,r.seat,data)
  else if(canPlay(r,t,r.seat))send('input',data)
  return true
 }
 function before(cmd){
  const r=room
  if(!r?.ready)return false
  if(cmd.type==='done')return !r.hosting
  const {can,member,access}=status()
  if(r.hosting&&access&&['bot','away'].includes(member)&&!r.offer)return false
  if(!can||r.offer)return true
  if(!r.hosting){const next=api.validate(cmd);api.hint(cmd,next);submit('move',{cmd});return true}
  return false
 }
 async function prepare(op,data={}){
  const r=room
  if(!r?.lobby||r.fitting||!online(r)||!['ready','dress','release','vacate'].includes(op))return false
  r.fitting=true;api.refresh()
  const ok=await exchange(r,op,data)
  if(room!==r)return false
  r.fitting=false
  if(ok&&op==='vacate'&&r.lobby){
   send('lobby')
   forget(r.code);abandon(r,false);display('exit');api.quit()
   return true
  }
  if(!ok)pull(r,true)
  api.refresh()
  return ok
 }
 function exit(){
  const r=room
  if(!r)return
  const joined=r.ready
  abandon(r)
  display('exit')
  if(joined)api.quit()
 }
 async function end(){
  const r=room
  if(!r?.ready||r.seat!==0)return
  try{
   const reply=await voyage(r,'close')
   if(r!==room)return
   if(reply.closed){
    send('closed');forget(r.code);abandon(r,false);display('exit')
    api.quit('Комната закрыта. Ссылка больше не действует.')
   }else fail(r,errors[reply.error]||'Комната недоступна.')
  }catch{display('error','Не удалось закрыть комнату. Проверь связь и повтори.')}
 }
 window.addEventListener('blur',()=>{for(const code of held)key({code},false);held.clear()})
 window.addEventListener('pagehide',()=>{
  if(!room)return
  const r=room
  abandon(r)
  // Keep the game tab's invitation in history. pagehide never revokes a room.
  if(r.ready)api.quit(null,true)
 })
 document.addEventListener('visibilitychange',()=>{if(room?.ready)pull(room)})
 window.addEventListener('online',()=>{if(room)pull(room,true)})
 return {
  get room(){return room},get guest(){return room?.ready&&!room.hosting},
  get active(){return !!room?.ready},get seat(){return room?.seat??0},
  start,exit,end,status,prepare,
  get available(){return online(room)&&!room.fitting},get waiting(){return !!room?.lobby},
  watch:t=>attach(room,t),tick,key,action,before,offer,answer,commit:saveBoard,
  canAdvance(){return !room||room.hosting&&status()?.access&&!room.offer}
 }
}
