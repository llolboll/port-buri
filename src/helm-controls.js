import {bindings,normalizeKey} from './contests.js'
import {clamp} from './art.js'

// Rotate a pressed key set into the eight legal movement directions. The engine
// and its replay log get the usual four buttons, including over the network.
export function relativeKeys(keys,angle){
 const x=Number(keys.has(3))-Number(keys.has(1)),z=Number(keys.has(2))-Number(keys.has(0))
 if(!x&&!z)return []
 const a=Math.round((angle+Math.atan2(x,-z))*4/Math.PI)
 const east=Math.round(Math.sin(a*Math.PI/4)),north=Math.round(Math.cos(a*Math.PI/4))
 return [...(north?[north>0?0:2]:[]),...(east?[east>0?3:1]:[])]
}
export class HelmControls{
 constructor(eyes,publish){
  this.eyes=eyes;this.publish=publish;this.arrows=new Set();this.down=new Set();this.virtual=[];this.fire=null;this.lastAim=-Infinity
  this.canvas=eyes.w.canvas
  this.speed=1;this.relative=false;this.edge=0;this.capturePending=false;this.ticket=0
  const usable=e=>eyes.active&&eyes.available&&!e.target.closest?.('button,input,textarea,select,a,.panel,.orders,.topline,.bottomline,.ahead,.contests,#netBar,#lookout,dialog')
  document.addEventListener('pointerlockchange',()=>{
   this.capturePending=false;this.relative=false;this.edge=0
   if(this.locked&&(!eyes.active||!eyes.available)){this.unlock();return}
   if(!this.locked){this.releaseAction();this.ignoreEscape=performance.now()+220}
   this.status()
  })
  document.addEventListener('pointerlockerror',()=>{if(this.capturePending)this.free()})
  document.addEventListener('mousemove',e=>{
   if(!eyes.active||!eyes.available)return
   if(!this.locked&&!this.relative)return
   if(this.relative&&!usable(e)){this.edge=0;return}
   const x=e.movementX||0,y=e.movementY||0
   const speed=this.speed*3.5/Math.min(1300,Math.max(800,eyes.w.width))
   if(x||y)this.rotate(x*speed,-y*speed)
   if(this.relative)this.edge=e.clientX<6?-1:e.clientX>=innerWidth-6?1:0
  },true)
  document.addEventListener('mousedown',e=>{
   if(!eyes.active||!eyes.available||e.button!==0&&e.button!==2)return
   if(!this.locked&&!usable(e))return
   if(e.button===2){this.unlock();e.preventDefault();return}
   if(!this.locked&&!this.relative){this.grab();e.preventDefault();return}
   const code=eyes.controls?.[4]
   if(!code||this.mouseAction||this.fire)return
   this.mouseAction=code
   if(!this.key({code},true))this.publish({code},true)
   e.preventDefault()
  },true)
  document.addEventListener('mouseup',e=>{if(e.button===0)this.releaseAction()},true)
  document.addEventListener('wheel',e=>{
   if(!usable(e))return
   eyes.fov=clamp(eyes.fov+Math.sign(e.deltaY)*4,47,92);eyes.touch();e.preventDefault()
  },{passive:false})
  document.addEventListener('contextmenu',e=>{if(this.locked||usable(e))e.preventDefault()})
  window.addEventListener('blur',()=>{this.unlock();this.reset()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.unlock()})
 }
 get locked(){return document.pointerLockElement===this.canvas}
 releaseAction(){
  if(!this.mouseAction)return
  const code=this.mouseAction
  this.mouseAction=null
  if(!this.key({code},false))this.publish({code},false)
 }
 status(){
  const e=this.eyes
  if(!e.mouse)return
  const on=this.locked||this.relative
  const arena=e.kind==='action',racing=arena&&e.trial?.game?.mode==='regatta'
  const caption=this.capturePending?'Подключаем мышь…':on?'Esc · курсор':'Включить мышь'
  e.mouse.textContent=caption
  e.mouse.setAttribute('aria-pressed',String(on))
  e.mouse.title=on?'Освободить курсор — Esc или правая кнопка мыши':'Нажми один раз, чтобы осмотреться без зажатия кнопки'
  e.hud.classList.toggle('freeLook',on)
  const hint=on?(this.relative?'У края экрана обзор продолжает поворачиваться':arena?'ЛКМ — действие · Esc — курсор':'Осмотр мышью · Esc — курсор')+
   (racing?' · R — к воротам':' · R — по центру'):'Щёлкни по игре для свободного обзора'
  e.hint.textContent=hint
  e.hint.classList.remove('hintNow')
  if(e.active){void e.hint.offsetHeight;e.hint.classList.add('hintNow')}
 }
 grab(){
  const e=this.eyes
  if(!e.available||!e.active||this.locked||this.capturePending)return
  const ticket=++this.ticket
  this.relative=false;this.capturePending=true
  if(!this.canvas.requestPointerLock)return this.free()
  this.status()
  try{
   const promise=this.canvas.requestPointerLock()
   promise?.catch(()=>{if(this.ticket===ticket&&this.capturePending)this.free()})
   setTimeout(()=>{if(this.ticket===ticket&&this.capturePending&&!this.locked)this.free()},1550)
  }catch{this.free()}
 }
 free(){
  // Embedded browsers can disable pointer lock. Keep free look with edge turning.
  this.capturePending=false
  this.relative=this.eyes.active&&this.eyes.available&&!this.locked
  this.status()
 }
 unlock(){
  ++this.ticket
  this.capturePending=false;this.relative=false;this.edge=0;this.releaseAction()
  if(this.locked)document.exitPointerLock()
  this.status()
 }
 reset(){
  if(this.fire){this.publish({code:this.fire},false);this.fire=null}
  this.releaseAction()
  this.arrows.clear();this.down.clear();this.edge=0
  this.translate()
 }
 translate(){
  const e=this.eyes
  const next=this.down.size&&e.controls?relativeKeys(this.down,e.angle+e.look).map(i=>e.controls[i]):[]
  for(const code of this.virtual)if(!next.includes(code))this.publish({code},false)
  for(const code of next)if(!this.virtual.includes(code))this.publish({code},true)
  this.virtual=next
 }
 rotate(x,y){
  const e=this.eyes
  e.look+=x;e.pitch=clamp(e.pitch+y,-1.23,.99)
  this.translate();e.touch()
 }
 aim(){
  const e=this.eyes
  return ((Math.round((e.angle+e.look)*180/Math.PI)%360)+360)%360
 }
 shoot(){
  this.sent=this.aim();this.lastAim=performance.now()
  this.publish({code:this.fire,aim:this.sent},true)
 }
 update(dt){
  const pressed=k=>Number(this.arrows.has(k))
  const x=(this.relative?this.edge:0)+pressed('ArrowRight')-pressed('ArrowLeft'),y=pressed('ArrowUp')-pressed('ArrowDown')
  if(x||y)this.rotate(x*dt*2.35,y*dt*1.52)
  if(this.fire&&this.eyes.trial?.game.mode==='cannon'&&performance.now()-this.lastAim>=94&&this.aim()!==this.sent)this.shoot()
 }
 key(ev,down){
  const e=this.eyes,c=normalizeKey(ev.code)
  if(down&&!ev.repeat&&c==='KeyV'&&e.available){e.toggle();return true}
  if(!e.active)return false
  if(c==='Escape'&&(this.locked||this.relative||this.capturePending||performance.now()<(this.ignoreEscape||0))){
   if(down&&!ev.repeat)this.unlock()
   return true
  }
  if(c==='KeyR'){
   if(down&&!ev.repeat)e.recenter()
   return true
  }
  if(c.startsWith('Arrow')&&e.kind!=='road'){
   if(down)this.arrows.add(c)
   else this.arrows.delete(c)
   return true
  }
  if(e.controls){
   if((c===e.controls[4]||c==='Space'&&e.trial.seat!=null)&&['cannon','push','paint','cargo','fuse','ball','forts','regatta'].includes(e.trial.game.mode)){
    if(down&&!ev.repeat&&!this.fire){this.fire=c;this.shoot()}
    if(!down&&this.fire===c){this.publish({code:c},false);this.fire=null}
    return true
   }
   const i=e.controls.indexOf(c)
   if(i>=0&&i<4){
    down?this.down.add(i):this.down.delete(i)
    this.translate()
    return true
   }
  }
  return false
 }
 configure(t,index){
  const e=this.eyes
  e.controls=t?.mode==='action'&&!t.ai[index]&&(t.seat===null||t.captains[index].id===t.seat)?
   bindings[t.seat===null?t.controls[index]:0]:null
 }
}
