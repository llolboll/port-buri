import {LocalMotion} from './prediction.js'
import {bindings,normalizeKey} from './contests.js'

// A checkpoint is the test seed (in the board), step number and ordered inputs.
// No Three.js objects or peer credentials are sent to the database.
const permitted=/^(Key[WASDQ]|Digit[0-9]|Space|Enter|ArrowLeft|ArrowRight|Backspace)$/
const controls=new Set(['start','pause','resume','finish','quit','cancel','giveup'])
export function clearRace(r,trial=null){
 r.goal=trial?.clock||0
 r.events=trial?.events?.slice()||[]
 r.elapsed=r.used=r.clock=r.flush=r.offset=r.sentClock=0
 r.savedClock=r.goal
 r.savedCount=r.events.length
 r.fast=!!trial
 r.needControl=true
}
export function attach(r,t){
 if(!r)return
 if(t.multi&&t.mode==='action'&&t.t.ids.includes(r.seat))t.forecast=new LocalMotion(r.seat)
 let nested=false
 for(const name of ['key','release','action','pause']){
  const original=t[name].bind(t)
  t[name]=(...args)=>{
   if(nested||!r.hosting||r.replaying||r.ended)return original(...args)
   nested=true
   try{
    if(!(name==='action'&&args[0]==='finish')){
     const clean=name==='key'||name==='release'?[{code:args[0].code,seq:args[0].seq,aim:args[0].aim}]:args
     r.events.push([r.clock,name,clean])
     if(name==='pause'||name==='action'&&controls.has(args[0]))r.urgent=true
    }
    return original(...args)
   }finally{nested=false}
  }
 }
}
function pilot(t,seat,on){
 const j=t.t.ids.indexOf(seat)
 if(j<0||!t.multi)return
 t.ai[j]=on
 if(t.mode==='action'&&t.game){
  const p=t.game.players[j]
  p.bot=on;p.pressed.clear();p.pending.clear();p.tap=false;p.aim=null
  p.brainAt=0
 }
}
function resetKeys(t){
 if(t.mode==='action'&&t.game)t.game.clear()
}
function replay(t,event){
 const [,name,args]=event
 if(name==='key'||name==='release')t.forecast?.echo(args[0])
 if(name==='clear'||name==='pause'||name==='action'&&controls.has(args[0]))t.forecast?.reset()
 if(name==='pilot')pilot(t,...args)
 else if(name==='clear')resetKeys(t)
 else if(['action','key','release','pause'].includes(name)&&!(name==='action'&&args[0]==='finish'))t[name](...args)
}
export function catchUp(r,t,dt){
 r.replaying=true;t.muted=r.fast
 try{
  r.elapsed=Math.min(.14,r.elapsed+dt)
  let steps=r.fast?180:Math.max(Math.floor(r.elapsed*30),Math.min(14,r.goal-r.clock))
  while(true){
   while(r.events[r.used]?.[0]===r.clock)replay(t,r.events[r.used++])
   if(r.clock>=r.goal||steps--<=0)break
   t.tick(1/30,true)
   r.clock++;r.elapsed=Math.max(0,r.elapsed-1/30)
  }
  if(r.clock>=r.goal&&r.fast){r.fast=false;r.elapsed=0}
 }finally{r.replaying=false;t.muted=false}
}
function assumeControl(r,t){
 if(r.needControl){
  resetKeys(t);t.forecast?.reset()
  r.events.push([r.clock,'clear',[]]);r.needControl=false
 }
 if(t.multi)for(const id of t.t.ids){
  const on=['bot','away','open'].includes(r.roster[id])
  if(t.ai[t.t.ids.indexOf(id)]!==on){
   pilot(t,id,on);r.events.push([r.clock,'pilot',[id,on]])
  }
 }
}
export function flushInputs(r,send){
 if(!r.hosting||r.fast)return
 const changed=r.offset!==r.events.length
 const next=r.sentClock!==r.clock,now=performance.now()
 if(!changed&&!next)return
 // Flush changes immediately. In quiet stretches send compact clock updates.
 if(!changed&&!r.afterInput&&!r.urgent&&now-r.flush<62)return
 send('frame',{clock:r.clock,offset:r.offset,events:r.events.slice(r.offset)})
 r.offset=r.events.length;r.sentClock=r.clock;r.flush=now;r.afterInput=changed
}
export function advance(r,t,dt,send,save){
 const before=r.clock,phase=t.phase,paused=t.paused
 simulate(r,t,dt,send,save)
 if(t.phase!=='live'||r.fast||!t.channel)return
 const changed=before!==r.clock||phase!==t.phase||paused!==t.paused
 if(t.mode==='action'){
  const preview=!r.hosting&&!t.paused&&t.countdown<=0&&t.forecast?.view(t.game)
  if(changed||preview||t.projected){t.channel.paint(preview||null);t.projected=!!preview}
  if(changed)t.actionStatus()
 }else if(changed&&t.mode==='road'){
  t.channel.paint(t.time,t.runners);t.raceStatus()
 }
}
function simulate(r,t,dt,send,save){
 if(!r.hosting||r.fast){catchUp(r,t,dt);return}
 assumeControl(r,t)
 if(t.series&&t.phase==='intro'&&!document.querySelector('#quitLayer')){
  // The host logs a single start event, so reconnects can replay it.
  t.introRemaining=(t.introRemaining??6)-dt
  const label=document.querySelector('.autoSeries')
  if(label)label.textContent='Автостарт через '+Math.max(1,Math.ceil(t.introRemaining))+' с'
  if(t.introRemaining<=0)t.action('start')
 }
 r.elapsed+=dt
 while(r.elapsed>=1/30&&t.phase==='live'&&!t.paused&&t.timer){
  r.elapsed-=1/30;t.tick(1/30,true);r.clock++
 }
 if(t.phase!=='live'||t.paused||!t.timer)r.elapsed=0
 const now=performance.now()
 flushInputs(r,send)
 const changed=r.savedClock!==r.clock||r.savedCount!==r.events.length
 if(changed&&!r.savingTrial&&!r.pending&&(r.urgent||now-(r.lastCheckpoint||0)>1700)){
  r.urgent=false;r.lastCheckpoint=now
  save({clock:r.clock,events:r.events.slice()})
 }
}
export function follow(r,m,repair){
 if(!Number.isInteger(m.clock)||m.clock<r.goal||m.clock>90000)return
 if(m.kind==='ping'){
  if(m.count>r.events.length)return repair()
 }else{
  if(!Array.isArray(m.events)||!Number.isInteger(m.offset))return
  if(m.offset>r.events.length)return repair()
  for(let i=r.events.length-m.offset;i<m.events.length;i++){
   const ev=m.events[i]
   if(!Array.isArray(ev)||ev[0]<r.clock||ev[0]>m.clock||!Array.isArray(ev[2]))return repair()
   r.events.push(ev)
  }
 }
 r.goal=m.clock
}
export function mapKey(t,seat,code){
 const key=normalizeKey(code)
 if(!permitted.test(key))return null
 if(!t.multi)return key
 const n=key==='Space'?4:bindings[0].indexOf(key)
 return n<0?null:bindings[seat][n]
}
export function canPlay(r,t,id){
 if(t.multi)return t.t.ids.includes(id)
 const actor=t.t.ids[0]
 return actor===id||r.leader===id&&['away','open'].includes(r.roster[actor])
}
export function trialInput(r,t,id,m){
 if(!t||r.fast||!canPlay(r,t,id))return
 if(typeof m.key==='string'&&typeof m.down==='boolean'){
  const code=mapKey(t,id,m.key)
  if(code&&t.phase==='live'&&!t.paused){
   const seq=Number.isSafeInteger(m.seq)&&m.seq>0?m.seq:undefined
   const aim=Number.isInteger(m.aim)&&m.aim>=0&&m.aim<360?m.aim:undefined
   if(m.down)t.key({code,seq,aim});else t.release({code,seq})
  }
 }else if(Array.isArray(m.a)){
  const [a,n,v]=m.a
  if(t.multi){
   if(t.t.ids[n]!==id||({road:'steer',shots:'fire',react:'react'})[t.mode]!==a||a==='steer'&&Math.abs(v)!==1)return
  }else if(!['digit','erase','try','flag','turn','reset','pick','load','steer','fire'].includes(a))return
  if(![n,v].every(x=>x==null||Number.isInteger(x)))return
  const label=['ch',a,n,v].filter(x=>x!=null).join(':')
  const el=document.querySelector('[data-act="'+label+'"]')
  if(!el||el.disabled&&el.dataset.locked!=='turn')return
  t.action(a,n,v)
 }
}
export const isControl=a=>controls.has(a)
