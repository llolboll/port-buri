import {COLORS,BOARD,GUILDS} from './data.js'
import {TAU,S,C} from './art.js'

function spot(c,x,z,r,color,outline=false){
 c.beginPath();c.arc(x,z,r,0,TAU)
 if(outline){c.strokeStyle=color;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
function arrow(c,x,y,theta,col){
 c.save();c.translate(x,y);c.rotate(theta)
 c.fillStyle=col;c.strokeStyle='#041623';c.lineWidth=1.6
 c.beginPath();c.moveTo(0,-8);c.lineTo(5,6);c.lineTo(0,4);c.lineTo(-5,6);c.closePath();c.fill();c.stroke()
 c.restore()
}
export class Radar{
 constructor(canvas){
  this.canvas=canvas;canvas.width=360;canvas.height=260
  this.c=canvas.getContext('2d');this.c.scale(2,2)
  this.last=-500
 }
 draw(w,t,index,theta){
  const c=this.c,now=performance.now()
  if(now-this.last<47&&t===this.trial&&this.angle===theta&&index===this.index&&!w.instant)return
  this.trial=t;this.angle=theta;this.index=index;this.last=now
  c.clearRect(0,0,180,130)
  c.lineCap='round';c.lineWidth=1
  c.save();c.translate(90,65)
  if(!t)this.board(w,index,theta)
  else if(t.mode==='action')this.arena(t,index,theta)
  c.restore()
 }
 board(w,i,theta){
  const c=this.c,s=w.state,p=w.ships[i].g.position
  const proj=q=>[(q.x-p.x)*1.32,(q.z-p.z)*1.32]
  c.strokeStyle='#b5e5e01e';for(const r of [21,42,63])spot(c,0,0,r,'#b5e5e033',true)
  c.beginPath()
  for(let j=0;j<=w.n;j++){
   const xy=proj(w.islands[j%w.n]);j?c.lineTo(...xy):c.moveTo(...xy)
  }
  c.setLineDash([2,4]);c.strokeStyle='#a5dede79';c.stroke();c.setLineDash([])
  c.beginPath();c.moveTo(0,0);c.lineTo(65*S(theta-.68),-65*C(theta-.68));c.lineTo(65*S(theta+.68),-65*C(theta+.68));c.closePath();c.fillStyle='#ffcb5727';c.fill()
  c.textAlign='center';c.font='bold 10px sans-serif'
  for(const q of w.islands){
   const [x,z]=proj(q)
   if(Math.abs(x)>100||Math.abs(z)>74)continue
   const t=BOARD[q.i],v=s.tiles[q.i],cache=s.caches?.includes(q.i)
   const color=v.owner>=0?COLORS[v.owner]:GUILDS[t.g]?.hue||'#ffe4a0'
   spot(c,x,z,3.8,color)
   if(cache)spot(c,x,z,6.37,'#ffde72',true)
   c.fillStyle='#f9ffff';c.fillText(String(q.i),x,z-6.8)
  }
  for(const [j,l] of w.ships.entries())if(j!==i)spot(c,...proj(l.g.position),3.7,COLORS[j])
  arrow(c,0,0,theta,COLORS[i])
 }
 arena(t,index,theta){
  const c=this.c,g=t.game,f=Math.min(81/g.w,57/g.h)
  const point=(p,r,col)=>spot(c,p.x*f,p.z*f,r,col)
  c.strokeStyle='#84cbd3a6';c.fillStyle='#638d9d35'
  if(['push','beam','ball','kraken'].includes(g.mode)){
   spot(c,0,0,g.disc*f,'#638d9d39')
   spot(c,0,0,g.disc*f,'#d7e9fdb9',true)
  }else{
   c.fillRect(-g.w*f,-g.h*f,g.w*f*2,g.h*f*2)
   c.strokeRect(-g.w*f,-g.h*f,g.w*f*2,g.h*f*2)
  }
  for(const tile of g.tiles)if(tile.who>=0||tile.missing||tile.crack){
   c.fillStyle=tile.missing?'#021521':tile.crack?'#ff8b6155':COLORS[g.players[tile.who].id]+'85'
   c.fillRect(f*(tile.x-.48),f*(tile.z-.48),f*.96,f*.96)
  }
  for(const p of g.mines)if(!p.off)point(p,2.1,'#ff9170')
  for(const p of g.reefs)point(p,(p.r||.68)*f,'#9b9883')
  for(const p of g.bullets)point(p,1.8,'#ffde57')
  for(const p of g.ports||[])point(p,7,'#c7e9ea6a')
  if(g.course)g.course.forEach((v,j)=>point(v,j===g.players[index].gate?5.8:2.46,j===g.players[index].gate?'#ffde69':'#b0e4eb'))
  if(g.waves)for(const v of g.waves)spot(c,v.x*f,v.z*f,(v.age<0?1.26:v.radius)*f,v.age<0?'#ff5e58':'#ffc857',v.age>=0)
  if(g.pearls)for(const v of g.pearls)if(!v.wait)point(v,2.4,'#86fff3')
  if(g.drops)for(const v of g.drops)point(v,2.3,v.kind==='bomb'?'#ff6858':v.kind==='gold'?'#ffe777':'#68daff')
  if(g.ball)point(g.ball,3.7,'white')
  if(g.bonus)point(g.bonus,3.8,'#ffe45a')
  const main=g.players[index]
  for(const p of g.players)if(!p.out){
   if(g.fuse?.carrier===p.j)spot(c,p.x*f,p.z*f,8,'#ff693b',true)
   if(p.j!==index){point(p,5.7,'#051734');point(p,4.4,COLORS[p.id])}
  }
  if(main&&!main.out)arrow(c,f*main.x,f*main.z,theta,COLORS[main.id])
 }
}
