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
  const available=e=>eyes.active&&!e.target.closest('button,input,textarea,select,a,.panel,.orders,.topline,.bottomline,.ahead,.contests,#netBar,#lookout')
  document.addEventListener('pointerdown',e=>{
   if(!available(e)||e.button!==0&&e.button!==2)return
   this.drag={id:e.pointerId,x:e.clientX,y:e.clientY}
   eyes.w.canvas.setPointerCapture?.(e.pointerId)
   document.body.classList.add('lookDrag')
   e.preventDefault()
  },true)
  document.addEventListener('pointermove',e=>{
   const q=this.drag
   if(!q||e.pointerId!==q.id||!eyes.active)return
   const scale=3.65/Math.min(1300,Math.max(620,eyes.w.width))
   this.rotate((e.clientX-q.x)*scale,-(e.clientY-q.y)*scale)
   q.x=e.clientX;q.y=e.clientY
  },true)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,e=>{
   if(this.drag?.id===e.pointerId)this.end()
  },true)
  document.addEventListener('wheel',e=>{
   if(!available(e))return
   eyes.fov=clamp(eyes.fov+Math.sign(e.deltaY)*4,47,92);eyes.touch();e.preventDefault()
  },{passive:false})
  document.addEventListener('contextmenu',e=>{if(available(e))e.preventDefault()})
  window.addEventListener('blur',()=>this.reset())
 }
 end(){
  this.drag=null;document.body.classList.remove('lookDrag')
 }
 reset(){
  if(this.fire){this.publish({code:this.fire},false);this.fire=null}
  this.arrows.clear();this.end();this.down.clear()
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
  const x=pressed('ArrowRight')-pressed('ArrowLeft'),y=pressed('ArrowUp')-pressed('ArrowDown')
  if(x||y)this.rotate(x*dt*2.35,y*dt*1.52)
  if(this.fire&&this.eyes.trial?.game.mode==='cannon'&&performance.now()-this.lastAim>=94&&this.aim()!==this.sent)this.shoot()
 }
 key(ev,down){
  const e=this.eyes,c=normalizeKey(ev.code)
  if(down&&!ev.repeat&&c==='KeyV'&&e.available){e.toggle();return true}
  if(!e.active)return false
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
   if((c===e.controls[4]||c==='Space'&&e.trial.seat!=null)&&['cannon','push','paint','cargo','fuse','ball','forts'].includes(e.trial.game.mode)){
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
