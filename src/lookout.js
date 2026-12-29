import {PIRATES,skinId,sailId} from './crews.js'
import * as T from 'three'
import {PI,TAU,S,C,clamp} from './art.js'
import {BOARD,COLORS} from './data.js'
import {paintShips} from './world.js'
import {quarterdeck,gloves} from './quarterdeck.js'
import {horizon} from './horizon.js'
import {ic} from './icons.js'
import {HelmControls} from './helm-controls.js'
import {Radar} from './radar.js'

const angle=(x,z)=>Math.atan2(x,-z)
const arc=a=>Math.atan2(S(a),C(a))
const sides=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ']
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}

export class Lookout{
 constructor(w,read,publish,redraw){
  this.w=w;this.read=read;this.redraw=redraw;this.shift=null
  this.first=false;this.active=false;this.available=false;this.kind=''
  this.fov=73;this.index=0;this.pinned=null;this.look=0;this.pitch=0;this.angle=0
  this.cam=new T.PerspectiveCamera(73,1,.028,184);this.cam.rotation.order='YXZ'
  this.berth=new T.Vector3();this.models=new Map()
  this.input=new HelmControls(this,publish)
  const hud=this.hud=document.createElement('div')
  hud.id='lookout';hud.hidden=true
  hud.innerHTML='<div class="povTools"><button type="button" class="povToggle" aria-label="Вид от первого лица" aria-keyshortcuts="V" aria-pressed="false">'+ic('eye',18)+'<span>От первого лица</span><kbd>V</kbd></button>'+
   '<button type="button" class="povName" title="Переключить капитана">'+ic('ship',16)+'<span></span>'+ic('refresh',14)+'</button><button type="button" class="povMouse">Мышь</button></div>'+
   '<div class="povExtras"><div class="povBearing"><i></i><b></b><small></small><span class="gateNeedle" hidden aria-label="Направление к воротам">'+ic('arrow',18)+'</span></div><canvas class="povRadar" aria-label="Радар"></canvas>'+
   '<span class="povHint">Свободный обзор мышью · Esc — курсор</span><div class="povAim"></div></div>'
  document.body.append(hud)
  const element=s=>hud.querySelector(s)
  this.button=element('.povToggle');this.label=element('.povToggle span')
  this.caption=element('.povName');this.name=element('.povName span')
  this.bearing=element('.povBearing b');this.island=element('.povBearing small')
  this.needle=element('.gateNeedle');this.hint=element('.povHint')
  this.mouse=element('.povMouse')
  this.mouse.onclick=()=>{this.mouse.blur();if(this.input.locked||this.input.relative)this.input.unlock();else this.input.grab()}
  this.radar=new Radar(element('canvas'))
  this.button.addEventListener('click',()=>{this.toggle();this.button.blur()})
  this.caption.addEventListener('click',()=>{this.cycle();this.caption.blur()})
 }
 touch(){
  this.w.dirty=true;this.redraw()
 }
 modelsFor(i,type){
  const key=i+type,person=this.trial?.captains[this.index]||this.w.state?.p[i]
  const outfit=type==='feet'?skinId(person?.skin,i):sailId(person?.sail)
  const prior=this.models.get(key)
  if(prior&&prior.userData.outfit!==outfit){
   prior.traverse(o=>o.geometry?.dispose());prior.removeFromParent();this.models.delete(key)
  }
  if(!this.models.has(key)){
   const group=new T.Group()
   group.userData.outfit=outfit
   if(type==='feet'){
    group.add(...gloves(paintShips[i],PIRATES[outfit]));this.cam.add(group)
   }else{
    group.add(quarterdeck(paintShips[i],type==='gun',outfit));group.children[0].visible=true
    this.w.scene.add(group)
   }
   group.visible=false;this.models.set(key,group)
  }
  return this.models.get(key)
 }
 toggle(){
  if(!this.available&&!this.first)return
  this.first=!this.first;this.pinned=null;this.subject=null
  this.input.reset()
  this.sync(0)
  if(this.active)this.input.grab()
  this.touch()
 }
 off(){
  if(!this.first)return
  this.first=false;this.input.reset();this.sync(0);this.touch()
 }
 cycle(){
  if(!this.active||this.caption.disabled)return
  const n=this.trial?.captains.length||3
  this.pinned=(this.index+1)%n;this.subject=null
  this.sync(0);this.touch()
 }
 recenter(){
  this.look=0;this.fov=this.kind==='action'?82:77
  this.pitch=this.kind==='action'?(['cannon','regatta'].includes(this.trial?.game.mode)?-.175:-.344):this.kind==='road'?-.134:.034
  if(this.kind==='action'){
   const p=this.trial.game.players[this.index]
   const g=this.trial.game,gate=g.course?.[p.gate]
   this.angle=g.mode==='gates'?0:gate?angle(gate.x-p.x,gate.z-p.z):angle(-p.x,-p.z)
  }
  this.input.translate();this.touch()
 }
 sync(dt){
  const {mode,s,t,seat,dialog,lesson,preview}=this.read(),w=this.w
  const kind=t?(t.phase==='live'&&t.channel&&['road','action'].includes(t.mode)?t.mode:''):mode==='board'&&s&&!lesson&&!preview&&s.phase!=='over'?'board':''
  const allowed=!!kind&&!dialog&&!t?.paused&&(!t||!document.getElementById('quitLayer'))
  const active=this.first&&!!kind
  const changed=t!==this.trial||kind!==this.kind
  if((!active||!allowed||changed)&&(this.input.locked||this.input.relative||this.input.capturePending))this.input.unlock()
  if(changed||!allowed&&this.available){
   this.input.reset()
   if(changed){this.pinned=null;this.subject=null;this.kind=kind;this.trial=t}
  }
  if(!kind&&!t&&mode!=='board')this.first=false
  if(this.available!==allowed||changed||this.active!==active){
   this.active=active;this.available=allowed
   this.hud.hidden=!allowed
   this.hud.dataset.kind=kind
   const racing=kind==='action'&&t?.game?.mode==='regatta'
   this.needle.hidden=!racing
   this.input.status()
   this.hud.classList.toggle('enabled',active)
   document.body.classList.toggle('aboard',active)
   this.button.setAttribute('aria-pressed',String(active))
   this.button.setAttribute('aria-label',active?'Вернуть вид сверху':'Вид от первого лица')
   set(this.label,active?'Вид сверху':'От первого лица')
   w.dirty=true
  }
  if(!active)return
  const people=t?t.captains:s.p
  const local=t?t.captains.findIndex(q=>q.id===seat):seat
  const fixed=Number.isInteger(local)&&local>=0
  const automatic=t?Math.max(0,t.ai.findIndex(bot=>!bot)):s.active
  const j=fixed?local:Math.min(this.pinned??automatic,people.length-1)
  const subject=people[j]
  if(j!==this.index||this.subject!==subject.id||changed){
   this.input.reset();this.index=j;this.subject=subject.id
   this.caption.disabled=fixed||people.length===1
   this.caption.title=this.caption.disabled?'Твоя камера':'Переключить капитана'
   set(this.name,'№'+(subject.id+1)+' · '+subject.name)
   this.hud.style.setProperty('--pc',COLORS[subject.id])
   this.input.configure(t,j);this.recenter()
  }
  if(this.trial&&this.kind==='action')this.input.configure(t,j)
  if(allowed)this.input.update(dt)
 }
 board(dt){
  const w=this.w,i=this.index,ship=w.ships[i].g,p=w.state.p[i]
  const peril=i===w.state.active&&w.threat&&w.state.phase==='danger'&&!w.moving
  const remote=peril&&w.raidSite>=0&&w.raidSite!==p.pos
  const target=w.islands[remote?w.raidSite:p.pos]
  const origin=remote?{x:target.x,y:.02,z:target.z+4.4}:ship.position
  const motion=w.moving?.id===i?w.moving:null
  let heading=angle(target.x-origin.x,target.z-origin.z)
  if(motion){
   const u=motion.from+motion.t,q=w.travelPoint(Math.min(motion.from+motion.steps,u+.067))
   const gaze=angle(q.x-origin.x,q.z-origin.z)
   const mix=clamp((motion.steps-motion.t)*4,0,1)
   heading+=arc(gaze-heading)*mix
   this.angle+=arc(heading-this.angle)*(1-Math.exp(-dt*9.3))
  }else this.angle=heading
  // Moor outside the pier. Blend this local offset away over the first and
  // last few metres so the bow never occupies the jetty during inspection.
  const pad=target.i===0?4.7:4.08
  this.berth.copy(origin)
  if(!motion){
   this.berth.x-=S(heading)*pad;this.berth.z+=C(heading)*pad
  }else{
   const first=w.islands[motion.from]
   const leave=clamp(1-motion.t*3.35,0,1),arrive=clamp(1-(motion.steps-motion.t)*3.35,0,1)
   this.berth.z+=(first.i===0?4.7:4.08)*leave*leave+pad*arrive*arrive
  }
  if(peril){
   const hazard=w.eventScene.position
   this.angle=angle((target.x+hazard.x)*.5-this.berth.x,target.z-this.berth.z)
  }
  this.takeDeck(this.berth,i,false,motion?1:0)
  this.hidden=[ship]
  this.cam.position.x-=S(this.angle)*.52;this.cam.position.z+=C(this.angle)*.52
  const text=remote?'Дозор · '+BOARD[w.raidSite].name:motion?'В пути · '+BOARD[p.pos].name:BOARD[p.pos].name
  set(this.island,text)
  return motion?-.08:0
 }
 takeDeck(pos,id,gun,speed){
  const t=this.w.time
  const deck=this.model=this.modelsFor(id,gun?'gun':'deck')
  const bob=.031*S(t*1.41)+.018*speed*C(t*4.25)
  deck.position.set(pos.x,.02+bob,pos.z)
  deck.rotation.order='YXZ'
  deck.rotation.set(.013*S(t*1.22),-this.angle,.019*S(t*1.49))
  const wheel=deck.children[0].userData.wheel
  if(wheel)wheel.rotation.z=.064*S(t*1.4)+speed*.23*S(t*2.15)
  this.cam.position.set(pos.x,1.421+bob,pos.z)
 }
 road(){
  const t=this.trial,q=t.channel.boats[this.index]
  this.angle=0;this.hidden=[q.mesh]
  this.takeDeck(q.mesh.position,t.captains[this.index].id,false,1)
  set(this.island,'Фарватер')
  return 0
 }
 action(){
  const t=this.trial,j=this.index,g=t.game,m=g.mode,p=g.players[j],actor=t.channel.cast[j],pos=actor.root.position
  this.hidden=[actor.root,actor.halo,actor.sh]
  if(m==='cannon'||m==='regatta'){
   this.takeDeck(pos,p.id,m==='cannon',m==='regatta'?1:0)
   this.model.scale.setScalar(.656)
   this.model.rotation.y=-this.angle-this.look
   this.cam.position.y=pos.y+1.23
  }else{
   const walk=clamp(Math.hypot(p.vx,p.vz)/4.2,0,1),height=actor.root.scale.y*1.465
   this.cam.position.set(pos.x,pos.y+height+(this.w.instant?0:walk*.025*S(p.run*2)),pos.z)
   const rig=this.model=this.modelsFor(p.id,'feet')
   for(const [i,hand] of rig.children.entries()){
    const d=i===0?-1:1,ph=S(p.run)*walk*d
    hand.position.set(.248*d,(-.232+.018*ph)+(p.dash?.067:p.y>0?.033:0),-.253-.034*ph)
    hand.rotation.set(-.19-.097*ph,-d*.28,d*.45)
   }
  }
  if(m==='regatta'){
   const q=g.course[p.gate],dir=angle(q.x-pos.x,q.z-pos.z)
   this.needle.style.transform='rotate('+(arc(dir-this.angle-this.look)-PI/2)+'rad)'
  }
  set(this.island,p.out?'Возвращение…':p.y>.1?'В прыжке':m==='cannon'?'Канонир':m==='regatta'?'Ворота '+(p.gate+1)+' · R':'На арене')
  return p.out?-.1:0
 }
 render(dt){
  if(!this.active)return false
  const w=this.w,t=this.trial,cam=this.cam,a=this.kind,scene=w.scene
  if(!this.sky){this.sky=horizon(w);w.scene.add(cam)}
  this.model=null;this.hidden=[]
  const extra=a==='board'?this.board(dt):a==='road'?this.road():this.action()
  const yaw=this.angle+this.look
  cam.rotation.set(this.pitch+extra,-yaw,0)
  const shift=a==='board'?Math.max(0,(w.gui?.right||0)-(w.gui?.left||0)):0
  const aspect=w.width/w.height
  cam.aspect=aspect;cam.fov=this.fov;cam.updateProjectionMatrix()
  cam.projectionMatrix.elements[8]=shift/w.width
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld(true)
  if(shift!==this.shift){
   this.shift=shift;this.hud.style.setProperty('--offset',shift*.5+'px')
  }
  const degrees=Math.round((yaw%TAU+TAU)%TAU*180/PI)%360
  set(this.bearing,sides[Math.round(degrees/45)%8]+'  '+String(degrees).padStart(3,'0')+'°')
  if(a!=='road')this.radar.draw(w,t,this.index,yaw)
  const old=scene.fog,sky=this.sky
  sky.position(cam.position,w.time)
  this.hidden.push(w.water)
  const visible=this.hidden.map(m=>m.visible)
  try{
   this.hidden.forEach(m=>m.visible=false)
   sky.group.visible=sky.ocean.visible=this.model.visible=true
   scene.fog=sky.fog
   w.renderer.render(scene,cam)
  }finally{
   scene.fog=old;sky.group.visible=sky.ocean.visible=this.model.visible=false
   this.hidden.forEach((m,i)=>m.visible=visible[i])
  }
  return true
 }
}
