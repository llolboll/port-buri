import {setHazard} from './storm-art.js'
import * as T from 'three';
import {PI,TAU,S,C,clamp,Kit,tree,ship,house,flag,lit,dark,brass,edge,sail,timber,wood,plank,paint} from './art.js';
import {World,paintShips,shadow,haze} from './world.js';
import {GUILDS,COLORS,BOARD,STOPS} from './data.js';
import {cur,chapter,courses,rent,cardPrice} from './engine.js';
import {ic} from './icons.js';
import {chart,approach,fairways,shoreline,seaport,expansion,routeMesh,harbourUpgrade,boundsOf} from './islands.js';
const $=s=>document.querySelector(s),V=T.Vector3;
function dispose(g){
 for(let m of [...g.children]){
  if(m.geometry)m.geometry.dispose();
  if(m.material&&m.material!==lit&&m.material!==paint)m.material.dispose();
  g.remove(m)
 }
}
const center=new V(),labelPoint=new V();
function pinStatic(m){
 m.updateMatrix();m.matrixAutoUpdate=false;return m
}
export class Table extends World{
 constructor(canvas){
  super(canvas);this.el=$('#maplabels');this.inspect=true;this.board=new T.Group();this.pieces=new T.Group();
  this.routes=new T.Group();this.works=new T.Group();this.scene.add(this.board);this.board.add(this.pieces,this.works,this.routes);
  this.ships=[];this.stops=[];this.lights=[];this.layouts={};this.follow=true;this.full=false;this.lock=false;
  this.frameAt=new V();this.goalAt=new V();this.frameZoom=1;this.goalZoom=1;
  this.makeShips();this.board.visible=false;this.gui=null;this.mode='home';this.orbitDrag()
  this.marker=new T.Mesh(new T.RingGeometry(1,1.056,64),new T.MeshBasicMaterial({transparent:true,opacity:.87,depthWrite:false}));
  this.marker.rotation.x=-PI/2;this.marker.visible=false;this.board.add(this.marker);
 }
 layout(n){
  if(this.n===n)return;
  this.n=n;this.modelKey=this.upgradeKey=this.pathKey=null;this.lock=false;
  dispose(this.pieces);this.buildings=[];this.routeCache?.forEach(m=>m.geometry.dispose());this.routes.clear();this.routeCache=new Map()
  if(this.arch)this.arch.group.visible=false;
  if(!this.layouts[n]){
   const group=new T.Group(),islands=chart(n),curves=fairways(islands),lights=[],plumes=[],beacons=[];
   const bounds=boundsOf(islands);
   const map=this.layouts[n]={group,islands,curves,lights,plumes,beacons,bounds,tex:shoreline(islands,bounds.span)};
   this.board.add(group);
   for(const t of islands){
    const g=new T.Group(),obj=seaport(t),v=approach(t);
    g.position.set(t.x,0,t.z);g.add(pinStatic(obj));group.add(pinStatic(g));t.obj=g;
    let gl=haze(0xffce56,.38);gl.scale.setScalar(8.56);gl.position.y=1.64;gl.visible=false;g.add(gl);lights.push(gl);
    if(t.type==='start'||t.type==='event'){
     const e=haze(t.i?0xff4920:0xffe185,.93);
     e.scale.setScalar(t.i?2.54:3.1);e.position.set(t.i?0:-.34,t.i?2.73:4.82,t.i?0:-.48);g.add(e);beacons.push(e)
    }
    if(t.type==='event'){
     const k=new Kit();k.gem(0,0,0,.4,.42,.424,0x684d51);
     const ash=k.mesh(paint,false);
     for(let j=0;j<5;j++){let m=ash.clone();g.add(m);plumes.push([j+t.i,m])}
    }
   }
   // Group nearby geometry for frustum culling. The same models are used at every zoom.
   map.base=new T.Group();group.add(map.base)
   for(let j=0;j<curves.length;j+=4)map.base.add(pinStatic(routeMesh(curves.slice(j,j+4))))
   let land=new Kit();const count=Math.ceil((bounds.x+bounds.z)*.4);
   for(let j=0;j<count;j++){
    const a=TAU*j/count,x=(bounds.x+19)*Math.sign(C(a))*Math.pow(Math.abs(C(a)),.46),z=(bounds.z+17)*Math.sign(S(a))*Math.pow(Math.abs(S(a)),.46);
    let sz=1.3+.67*C(j*1.72);
    land.sub(x,.02,z,a,sz,()=>{
     for(let l=0;l<7;l++){let r=l===0?0:1.04;land.gem(C(l)*r,.01,S(l)*r,l===0?2:1.31,l===0?1.86:.774,1.53,l===0?0x587152:0x96715a,j)}
     tree(land,-.32,1.03,0,2.1,j%3);tree(land,.624,.76,.32,1.82,(j+1)%3)
    })
    if(j%5===4||j===count-1){group.add(pinStatic(land.mesh(paint,false)));land=new Kit()}
   }
  }
  this.arch=this.layouts[n];this.arch.group.visible=true;this.lights=this.arch.lights;this.islands=this.arch.islands;
  this.water.material.uniforms.shore.value=this.arch.tex;
  this.water.material.uniforms.shoreSpan.value=this.arch.bounds.span;
  this.lightMap();
  this.renderer.shadowMap.needsUpdate=true
 }
 lightMap(){
  const edge=this.mode==='board'&&this.arch?Math.ceil(this.arch.bounds.radius):14;
  const k=edge/58;
  if(this.mode==='board')this.sun.position.set(-26*k,61*k,29*k);
  else this.sun.position.set(-11,20,10);
  Object.assign(this.sun.shadow.camera,{left:-edge,right:edge,top:edge,bottom:-edge,near:1,far:Math.max(69,154*k)});
  this.sun.shadow.camera.updateProjectionMatrix()
 }
 makeShips(){
  for(let i=0;i<3;i++){
   let g=new T.Group(),boat=ship(paintShips[i],i,false),sh=shadow(4.44,2.01,.92);g.scale.setScalar(.76);
   let glow=haze(paintShips[i],.42);glow.scale.setScalar(4.44);glow.position.y=1.13;
   let ring=new T.Mesh(new T.RingGeometry(1.892,2.025,44),new T.MeshBasicMaterial({color:paintShips[i],transparent:true,opacity:.91,side:T.DoubleSide}));
   ring.rotation.x=-PI/2;ring.scale.y=.68;ring.position.y=.158;
   const k=new Kit();
   for(let d of [-1,1])for(let l=0;l<10;l++){
    k.tri([-.793-l*.427,.16,(.44+l*.134)*d],[-1.42-l*.423,.16,(.44+l*.16)*d],[-1.164-l*.423,.19,(.282+l*.166)*d],l%2?0xa9ffff:0xe9ffff)
   }
   const wake=k.mesh(lit,false);wake.visible=false;
   g.add(sh,glow,ring,boat,wake);this.ships.push({g,boat,ring,glow,wake});this.board.add(g)
  }
 }
 setMode(key){
  if(this.mode===key)return;
  this.dirty=true;
  const on=key==='board';this.mode=key;this.core.visible=key==='home';this.board.visible=on;this.home.visible=key==='home';
  this.el.hidden=!on;this.far.visible=key==='home';
  this.lightMap();
  if(!on){this.water.scale.set(1,1,1);this.water.position.set(0,0,0);this.camera.far=350}
  this.renderer.shadowMap.needsUpdate=true;
  this.water.material.uniforms.storm.value=0;this.water.material.uniforms.night.value=0;
  if(on){this.reset();this.lock=false}
 }
 reset(whole=false){
  this.yaw=0;this.tilt=0;this.pitch=.91;this.pan.set(0,0,0);this.zoom=1;this.full=whole;
  this.follow=true;this.focusOnly=false;this.watchIsland=null;this.inspectIsland=null;this.lock=false;this.position();this.project()
 }
 adjust(angle=0,zoom=0){
  this.yaw+=angle;this.zoom=clamp(this.zoom*(1+zoom),.42,3.98);
  this.position();this.project()
 }
 travelPoint(x){
  const n=this.n,j=(Math.floor(x)%n+n)%n;
  return this.arch.curves[j].getPointAt(clamp(x-Math.floor(x),0,1))
 }
 fit(){
  const {left,right,top,bottom}=this.gui||{left:10,right:296,top:68,bottom:56};
  let usable=Math.max(this.width*.41,this.width-left-right),vh=Math.max(200,this.height-top-bottom);
  const closeUp=this.threat&&this.state?.phase==='danger'&&!this.full&&!this.moving&&!this.focusOnly&&this.inspectIsland==null;
  const a=this.full?1.013:closeUp?.536:.94;
  this.goalPitch=clamp(a+(this.tilt||0),.481,1.5);
  if(this.moving){
   const m=this.moving;
   this.pitch=m.pitch+(.764-m.pitch)*m.ease
  }else if(!this.lock||this.instant)this.pitch=this.goalPitch;
  const s=this.state;if(!s||!this.islands)return;
  const watching=this.watchIsland!=null&&!this.full&&!this.focusOnly;
  const pos=this.inspectIsland??(watching?this.watchIsland:this.threat&&this.raidSite>=0&&!this.focusOnly?this.raidSite:cur(s).pos),overview=this.full||!watching&&!this.focusOnly&&['land','manage','auction','chapter','project','vote','over'].includes(s.phase);
  const all=this.islands,range=i=>all[(i+this.n)%this.n];
  let picks=all;
  if(this.focusOnly&&!this.full)picks=[range(pos)];
  else if(!overview){
   if(s.phase==='course'&&!this.moving){
    let n=Math.max(1,...(this.moves||[]).map(o=>o.n));
    picks=Array.from({length:n+1},(_,i)=>range(pos+i))
   }else{
    picks=[range(pos)];
    if(s.phase==='ready')picks.push(range(pos+1))
   }
  }
  const ca=C(this.yaw),sa=S(this.yaw);
  let lo=Infinity,hi=-Infinity,minz=Infinity,maxz=-Infinity;
  for(let t of picks){
   const x=t.x*ca-t.z*sa,z=t.x*sa+t.z*ca;
   lo=Math.min(lo,x);hi=Math.max(hi,x);minz=Math.min(minz,z);maxz=Math.max(maxz,z)
  }
  // Keep the coast at a playable scale while leaving screen space for labels at either end.
  const border=overview||s.phase==='course'?32:10;
  let px=Math.min((usable-border)/(hi-lo+11),(vh-border)/((maxz-minz+11.93)*S(this.pitch)+3.71*C(this.pitch)+1.7));
  if(!overview)px=Math.min(px,usable/(this.focusOnly?23.95:watching?37:34.2),vh/(this.focusOnly?15.7:watching?23:22.3));
  let xx=(lo+hi)*.5,zz=(minz+maxz)*.5+.369;
  let x=xx*ca+zz*sa,z=zz*ca-xx*sa;
  if(closeUp){
   const t=this.islands[pos];x=t.x+2.58;z=t.z+.49
   px=Math.min(usable/23.6,vh/14.5)
  }else if(this.moving){
   const m=this.moving,at=m.from+m.t;
   const v=this.travelPoint(at),future=this.travelPoint(Math.min(m.from+m.steps,at+.096));v.lerp(future,.345);
   const nearby=Math.min(usable/30.1,vh/19.68);
   const f=clamp(m.ease??1,0,1),k=1-f;
   x=(v.x-1.56*sa)*f+m.view.x*k;z=(v.z-1.56*ca)*f+m.view.z*k;
   px=nearby*f+m.px*k
  }else if(!overview&&!this.focusOnly&&!watching&&this.yaw===0){
   const {west,east,north,south}=this.arch.bounds;
   const margin=Math.min(usable/px/2-6,(east-west)/2),span=Math.min(vh/px/S(this.pitch)*.5-7.5,(south-north)/2);
   x=clamp(x,west+margin,east-margin);z=clamp(z,north+span,south-span)
  }
  this.goalAt.set(x,0,z);this.goalZoom=px;
  if(!this.lock||this.instant||this.moving){this.frameAt.copy(this.goalAt);this.frameZoom=px;this.lock=true}
 }
 position(){
  if(this.mode==='trial'&&this.channel){this.channel.position();return}
  this.dirty=true;
  if(this.mode!=='board'||!this.state||!this.arch){super.position();return}
  let a=this.width/this.height,cam=this.camera;
  let {left,right,top,bottom}=this.gui||{left:10,right:296,top:68,bottom:56};
  this.fit();
  const px=this.pixels=this.frameZoom*this.zoom;
  const height=this.height/px,slide=(right-left)/px*.5,ys=(top-bottom)/px*.5+.628*C(this.pitch);
  cam.left=-height*a*.5+slide;cam.right=height*a*.5+slide;cam.top=height*.5+ys;cam.bottom=-height*.5+ys;
  // Project the whole window (including the sidebar) onto sea level. The water and depth
  // range cover that footprint even on ultrawide screens, at low pitch and at the map edges.
  const look=this.frameAt.clone().add(this.pan),depth=(height*.5+Math.abs(ys))/S(this.pitch)+3;
  const sea=Math.max(.4,Math.hypot(height*a*.5+Math.abs(slide)+3,depth)/110),distance=Math.max(133,depth+24);
  this.water.scale.set(sea,sea,1);this.water.position.copy(look);
  cam.far=Math.max(350,2*distance+32);
  cam.position.set(S(this.yaw)*C(this.pitch)*distance,S(this.pitch)*distance,C(this.yaw)*C(this.pitch)*distance).add(look);cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 measure(){
  if(!this.board.visible)return;
  const rb=$('.orders'),tb=$('.topline'),bb=$('.bottomline');
  this.gui={left:10,right:rb?innerWidth-rb.getBoundingClientRect().left+6:10,top:tb?tb.getBoundingClientRect().bottom+3:8,bottom:bb?innerHeight-bb.getBoundingClientRect().top+3:$('.explore')?.offsetHeight+18||8};
  this.position();this.project()
 }
 sync(s,moving=null){
  this.setMode('board');this.layout(s.tiles.length);
  for(const p of s.p){
   const vessel=this.ships[p.id],design=p.sail??0
   if((vessel.design??0)===design)continue
   const old=vessel.boat.geometry
   vessel.boat.geometry=ship(paintShips[p.id],p.id,false,design).geometry
   old.dispose();vessel.design=design;this.renderer.shadowMap.needsUpdate=true
  }
  const moved=!this.state||this.state?.active!==s.active||this.state?.phase!==s.phase||!!moving||s.phase==='course';
  this.state=s;this.moving=moving;
  if(moved&&this.follow){this.pan.set(0,0,0);this.zoom=1;this.focusOnly=false;this.watchIsland=null;this.inspectIsland=null}
  if(s.phase!=='manage'||!cur(s).bot)this.watchIsland=null;
  this.moves=s.phase==='course'?courses(s):[];
  this.water.material.uniforms.storm.value=([2,3,7].includes(s.weather)?.8:.072);
  this.water.material.uniforms.night.value=chapter(s)===5?.657:0;
  setHazard(this,s);
  const key=s.tiles.map(b=>b.owner+','+b.level+','+b.branch).join('/');
  if(key!==this.modelKey){
   this.modelKey=key;
   s.tiles.forEach((b,i)=>{
    const old=this.buildings[i],stamp=[b.owner,b.level,b.branch].join('/')
    if(old?.userData.stamp===stamp)return
    if(old){this.pieces.remove(old);old.geometry.dispose();this.buildings[i]=null}
    if(b.owner>=0){
     const t=this.islands[i],m=expansion(t,b)
     m.position.set(t.x,0,t.z);m.userData.stamp=stamp;this.pieces.add(pinStatic(m));this.buildings[i]=m
    }
   });
   this.renderer.shadowMap.needsUpdate=true
  }
  if(String(s.projects)!==this.upgradeKey){
   this.upgradeKey=String(s.projects);dispose(this.works);
   (s.projects||[]).forEach((built,i)=>{if(built){let t=this.islands[[0,14,7,21,5,0][i]],obj=harbourUpgrade(i,t);obj.position.x+=t.x;obj.position.z+=t.z;this.works.add(obj)}})
  }
  this.label();this.measure();this.tick(0)
 }
 previewRoute(steps=0){
  if(!this.state)return;
  const s=this.state,n=steps||(s.phase==='course'?Math.max(1,...(this.moves||[]).map(o=>o.n)):0);
  const from=cur(s).pos,key=from+'_'+n;
  if(this.pathKey===key)return;this.pathKey=key;this.routes.clear()
  for(let i=0;i<n;i++){
   const j=(from+i)%this.n
   if(!this.routeCache.has(j))this.routeCache.set(j,pinStatic(routeMesh([this.arch.curves[j]],true)))
   this.routes.add(this.routeCache.get(j))
  }
  this.dirty=true
 }


 label(){
  const s=this.state;if(!s)return;
  this.marker.visible=false;
  let opts=this.moves||[];this.previewRoute();
  this.el.innerHTML=BOARD.slice(0,this.n).map(t=>{
   const b=s.tiles[t.i],focus=cur(s).pos===t.i,route=opts.find(l=>l.i===t.i);
   const raided=this.threat?.target===t.i;
   const col=route?.danger||raided?'#ff7258':route?'#ffde87':b.owner<0?t.g<0?'#ffe9ac':GUILDS[t.g].hue:COLORS[b.owner];
   this.lights[t.i].visible=!!(route||focus||raided);this.lights[t.i].material.color.set(col);
   let val=b.owner<0?cardPrice(s,t.i):rent(s,t.i);
   let kind={wonder:'Реликвия',clash:'Все трое',trial:'Арена',start:'Старт',market:'Торг',event:'Событие',dock:'Верфь'}[t.type]||'';
   let text=t.g<0?'<span class="stoptype">'+kind+'</span>':this.inspect?(b.owner===s.active?ic('flag',12)+(s.p[s.active].bot?'Бот '+(s.active+1):'Мой'):(b.owner<0?ic('coin',12):'−')+val):b.owner>=0?('♦'.repeat(b.level)):'№ '+t.i;
   const cache=s.caches?.includes(t.i)
   let badge=route?'<strong class="lnum">'+(route.danger?ic(this.threat.icon,15):s.tempest?ic('shield',14):'')+(route.wind?ic('wind',13):'')+'+'+route.n+'</strong>':raided?ic('raid',14)+' Набег':text;
   return '<button data-tile="'+t.i+'" class="haven '+(raided?'raidTarget ':'')+(route?.danger?'unsafe ':'')+(t.type==='wonder'?'landmark ':'')+(cache?'hascache ':'')+(t.g<0?'special ':'')+(route?'option ':'')+(focus?'here ':'')+(b.owner>=0?'claimed':'')+'" style="--h:'+col+'" aria-label="'+t.i+'. '+t.name+(route?.danger?' · '+this.threat.name:raided?' · Набег':'')+'"><span class="seltag"><span class="mapname">'+t.name+'</span><span class="tagcost">'+badge+'</span></span></button>'
  }).join('')+s.p.map((p,i)=>'<div aria-hidden="true" class="shipbadge '+(i===s.active?'on':'')+'" style="--h:'+COLORS[i]+'">'+(i+1)+'</div>').join('');
  this.stops=[...this.el.querySelectorAll('.haven')];this.boatLabels=[...this.el.querySelectorAll('.shipbadge')];
  this.project()
 }
 receipt(e,focus=false,watch=false){
  const stop=this.stops[e.i];
  if(!stop)return;
  stop.classList.add('botspot');stop.style.setProperty('--receipt',COLORS[e.p]);
  this.lights[e.i].visible=true;this.lights[e.i].material.color.set(COLORS[e.p]);
  // A sea-level ring cannot obscure the buildings or their nameplates at high zoom.
  const island=this.islands[e.i];
  this.marker.visible=true;this.marker.material.color.set(COLORS[e.p]);
  this.marker.position.set(island.x,.182,island.z);this.marker.scale.set(island.r+.57,island.d+.53,1);
  if(focus){
   this.inspectIsland=e.i;this.full=false;this.focusOnly=true;
   this.yaw=0;this.tilt=0;this.pan.set(0,0,0);this.zoom=1;
   this.position();this.project();this.dirty=true
  }else if(watch&&this.state.phase==='manage'&&cur(this.state).bot&&!this.full&&!this.focusOnly){
   this.watchIsland=e.i;
   this.position();this.project();this.dirty=true
  }
 }
 place(el,v,dx=0){
  center.copy(v).project(this.camera);
  let x=(center.x+1)*this.width*.5+dx,y=(1-center.y)*this.height*.5;
  let off=x < -130||x>this.width+130||y<-87||y>this.height+124;
  const vis=off?'hidden':'';if(el.style.visibility!==vis)el.style.visibility=vis;
  if(!off){
   x=Math.round(x);y=Math.round(y)
   if(el._mapX!==x||el._mapY!==y){
    el._mapX=x;el._mapY=y
    el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';
    el.style.zIndex=Math.round(200+y/10)
   }
  }
 }
 project(){
  if(!this.board?.visible||!this.state||!this.arch||!this.pixels)return;
  this.el.style.setProperty('--diam',Math.max(31,Math.min(364,this.pixels*6.02))+'px');
  this.el.classList.toggle('distant',this.pixels<21.6||this.pitch<.65||!!this.moving);
  this.el.classList.toggle('tiny',this.pixels<8.5);
  for(let [i,e] of this.stops.entries()){
   const t=this.islands[i];this.place(e,labelPoint.set(t.x,t.i===0?1.938:1.027,t.z))
  }
  this.shipLabels()
 }
 shipAt(i){
  if(this.moving?.id===i)return this.travelPoint(this.moving.from+this.moving.t);
  const pos=this.state.p[i].pos,players=this.state.p.filter(p=>p.pos===pos&&p.id!==this.moving?.id),j=players.findIndex(p=>p.id===i);
  const v=approach(this.islands[pos]);v.x+=(j-(players.length-1)/2)*2.68;v.z+=players.length===1?.26:.27*Math.abs(j-1);return v
 }
 shipLabels(){
  if(!this.state)return;
  for(let i=0;i<3;i++){
   const pt=this.shipAt(i);pt.y=this.pixels<22?.04:1.04;pt.z+=this.pixels<22?.83:1.46;
   const together=this.state.p.filter(p=>p.pos===this.state.p[i].pos&&p.id!==this.moving?.id);
   const off=together.findIndex(p=>p.id===i)-(together.length-1)/2;
   const dx=i===this.moving?.id?0:off*Math.max(0,24-this.pixels*2.68*Math.abs(C(this.yaw)))*(C(this.yaw)>=0?1:-1);
   if(this.boatLabels?.[i])this.place(this.boatLabels[i],pt,dx)
  }
 }
 tick(dt=0){
  if(!this.state||!this.board.visible)return;
  let delta=this.frameAt.distanceTo(this.goalAt)+Math.abs(this.goalZoom-this.frameZoom)+Math.abs(this.goalPitch-this.pitch)*7;
  if(!this.instant&&!this.moving&&delta>.002){
   let a=delta<.04?1:1-Math.exp(-dt*6.53);
   this.frameAt.lerp(this.goalAt,a);this.frameZoom+=(this.goalZoom-this.frameZoom)*a;this.pitch+=(this.goalPitch-this.pitch)*a;
   this.position();this.project();this.dirty=true
  }else if(this.moving)this.project();
  const tm=this.time;
  if(this.eventScene?.visible&&!this.instant)this.eventScene.userData.animate(tm)
  if(this.marker.visible)this.marker.material.opacity=.8+.18*S(tm*4.18);
  for(let [i,{g,boat,ring,glow,wake}] of this.ships.entries()){
   let on=i===this.state.active;const v=this.shipAt(i);g.position.copy(v);
   if(this.moving?.id===i){
    const t=this.moving.from+this.moving.t,b=this.travelPoint(t+.013);g.rotation.y=Math.atan2(v.z-b.z,b.x-v.x)
   }else g.rotation.y=i===1?.136:-.177;
   wake.visible=this.moving?.id===i&&this.moving.t>.04&&this.moving.t<this.moving.steps-.03;wake.scale.z=1+.088*C(tm*5);boat.position.y=.077+.067*C(tm*1.5+i);boat.rotation.z=.052*S(tm*1.7+i);
   boat.rotation.x=.114*S(tm*.93+i);ring.visible=glow.visible=on;ring.material.opacity=.834+.147*S(tm*2.7);glow.material.opacity=.35+.11*S(tm*2)
  }
  for(const light of this.lights)if(light.visible)light.material.opacity=.214+.094*S(tm*3.1);
  for(let [j,m] of this.arch.plumes){let u=(tm*.417+j*.2)%1;m.position.set(.9*u,2.77+2.199*u,.061*C(j));m.scale.setScalar(.626*S(u*PI))}
  for(let gl of this.arch.beacons)gl.material.opacity=.83+.154*C(tm*2.6)
 }
 followShip(){
  if(!this.state)return;
  this.full=false;this.focusOnly=!this.focusOnly;this.inspectIsland=null;this.pan.set(0,0,0);this.zoom=1;this.yaw=this.tilt=0;
  this.position();this.project()
 }
 panBy(dx,dz){
  const {west,east,north,south}=this.arch.bounds;
  this.pan.x=clamp(this.pan.x+dx,west-6-this.frameAt.x,east+6-this.frameAt.x);
  this.pan.z=clamp(this.pan.z+dz,north-6-this.frameAt.z,south+6-this.frameAt.z)
 }
 orbitDrag(){
  const canvas=this.canvas;let drag;
  const on=()=>!this.eyes?.active&&this.mode==='board'&&!document.querySelector('#layer > *')&&!document.body.matches('.testing,.busy,.learning')&&!this.moving;
  const surface=t=>t.matches('#sea,#maplabels,#maplabels *');
  document.addEventListener('contextmenu',e=>{if(surface(e.target))e.preventDefault()});
  document.addEventListener('pointerdown',e=>{
   if(!on()||!surface(e.target))return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,tilt:e.button===2||e.shiftKey,pulled:false};
  });
  document.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||!on())return;
   let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.pulled&&Math.abs(dx)+Math.abs(dy)<5)return;
   if(!drag.pulled){canvas.setPointerCapture(e.pointerId);drag.pulled=true;canvas.style.cursor='grabbing';$('.popup')?.remove()}
   drag.x=e.clientX;drag.y=e.clientY;
   if(!drag.tilt){
    const c=C(this.yaw),s=S(this.yaw);dy/=S(this.pitch);
    this.panBy(-(dx*c+dy*s)/this.pixels,-(dy*c-dx*s)/this.pixels)
   }else{this.yaw-=dx*.006;this.tilt=clamp((this.tilt||0)+dy*.004,-.55,.61);this.lock=false}
   this.position();this.project()
  });
  for(let k of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(k,e=>{if(drag?.id===e.pointerId){drag=undefined;canvas.style.cursor='grab'}});
  window.addEventListener('wheel',e=>{
   if(!on()||e.ctrlKey||!surface(e.target))return;
   e.preventDefault();
   const cx=(this.width+this.gui.left-this.gui.right)*.5,cy=(this.height+this.gui.top-this.gui.bottom)*.5;
   let px=this.pixels;this.adjust(0,-Math.sign(e.deltaY)*.144);
   let k=1/px-1/this.pixels,dx=(e.clientX-cx)*k,dy=(e.clientY-cy)*k/S(this.pitch);
   this.panBy(dx*C(this.yaw)+dy*S(this.yaw),-dx*S(this.yaw)+dy*C(this.yaw));
   this.position();this.project()
  },{passive:false});
  canvas.addEventListener('dblclick',e=>{if(on())this.reset(!!$('.explore'))})
 }
}
