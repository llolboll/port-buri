import {bindings} from './contests.js'
import {clamp} from './art.js'

// The prediction object is for drawing the local captain only. It never writes
// to the actual simulation, RNG, tiles, scores or input log.
export class LocalMotion{
 constructor(id){
  this.id=id;this.next=0;this.delay=.121;this.reset()
 }
 reset(){
  this.queue=[];this.last=null;this.lastTime=0;this.lastEcho=0
 }
 note(code,down,now=performance.now(),aim){
  const key=bindings[this.id].indexOf(code)
  if(key<0)return
  const seq=++this.next
  this.queue.push({key,code,down,seq,aim,at:now})
  if(this.queue.length>40)this.queue.shift()
  return seq
 }
 echo(input,now=performance.now()){
  if(!input?.seq)return
  const i=this.queue.findIndex(e=>e.seq===input.seq&&e.code===input.code)
  if(i<0)return
  const age=clamp((now-this.queue[i].at)/1000,.016,.32)
  this.delay=this.lastEcho?this.delay*.66+age*.34:age
  this.lastEcho=now
  this.queue.splice(0,i+1)
 }
 view(g,now=performance.now()){
  const p=g.players.find(q=>q.id===this.id)
  if(!p||p.bot||p.out||p.stun>.002||p.flash>.12){this.last=null;return null}
  while(this.queue.length&&now-this.queue[0].at>1200)this.queue.shift()
  const idle=!p.pressed.size&&!p.pending.size&&!p.tap&&!p.dash&&p.ground&&Math.abs(p.vx)+Math.abs(p.vz)<.035
  if(!this.queue.length&&idle&&(!this.last||Math.hypot(p.x-this.last.x,p.z-this.last.z)<.023)){this.last=null;return null}
  const age=this.queue.length?(now-this.queue[0].at)/1000:0
  const lead=Math.min(.325,Math.max(age,this.delay))
  const steps=Math.max(1,Math.round(lead*100))
  const q={...p,pressed:new Set(p.pressed),pending:new Set(p.pending)}
  // Reuse the exact movement/collision code without triggering side effects.
  const scene=Object.create(g)
  scene.event=()=>{}
  scene.fire=v=>{v.vx-=v.dx*1.13;v.vz-=v.dz*1.13}
  scene.fall=v=>{const scale=g.disc/(Math.hypot(v.x,v.z)||1);v.x*=scale;v.z*=scale}
  let index=0
  const recent=this.queue.at(-1)
  for(let i=0;i<steps;i++){
   const stamp=now-(steps-i-1)*10
   while(index<this.queue.length&&this.queue[index].at<=stamp+.5){
    const {key,down,aim}=this.queue[index++]
    if(down){
     if(key===4){q.aim=Number.isInteger(aim)?aim*Math.PI/180:null;if(!q.pressed.has(key))q.tap=true}
     if(key<4)q.pending.add(key)
     q.pressed.add(key)
    }else q.pressed.delete(key)
   }
   scene.move(q,.01)
   if(g.mode==='ice'&&q.ground&&g.tileAt(q.x,q.z)?.missing)break
  }
  // Corrections are bounded to avoid moving the camera after a long outage.
  const dx=q.x-p.x,dz=q.z-p.z,offset=Math.hypot(dx,dz)
  const max=g.mode==='push'||g.mode==='ball'?1.04:g.mode==='ice'?.79:g.mode==='cannon'||g.mode==='regatta'?1.23:1.55
  if(offset>max){q.x=p.x+dx*max/offset;q.z=p.z+dz*max/offset}
  const elapsed=clamp((now-this.lastTime)/1000,.003,.083)
  if(this.last&&now-this.lastTime<190&&(!recent||now-recent.at>68)){
   const d=Math.hypot(q.x-this.last.x,q.z-this.last.z)
   if(d>.03&&d<2.32){
    const fraction=Math.min(1,elapsed*(q.dash?21:13)/d)
    q.x=this.last.x+(q.x-this.last.x)*fraction;q.z=this.last.z+(q.z-this.last.z)*fraction
   }
  }
  this.last=q;this.lastTime=now
  return q
 }
}
