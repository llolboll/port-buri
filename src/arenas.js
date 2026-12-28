import {floorArt,FestivalArt} from './fairground.js';
import {ledger as festivalLedger,roundDeck} from './festival.js';
import * as T from 'three';
import {PI,TAU,S,C,clamp,Kit,tree,flag,lit,dark,brass,edge,sail,timber,wood,plank,paint,randgen} from './art.js';
import {paintShips,shadow,haze} from './world.js';
import {palm,boulder} from './islands.js';
import {COLORS} from './data.js';
import {keyNames} from './contests.js';
import {row,player,esc} from './ui.js';

const $=q=>document.querySelector(q);
const paintColors=[0xf64e4a,0x1ac9ea,0xffbb1d];
const rgb=(hex)=>new T.Color(hex);
const ledger={paint:'Плитки',cannon:'Очки',ice:'Очки',gates:'Очки',push:'Очки'};
const verb={paint:'Рывок',cannon:'Огонь',ice:'Прыжок',gates:'Прыжок',push:'Толчок',cargo:'Рывок',ball:'Удар',fuse:'Рывок',beam:'Прыжок',forts:'Толчок'};
const shipColors=[0xaf201d,0x106699,0xb85a14];
function sailor(id){
 const col=paintColors[id],shade=shipColors[id],skin=[0xffb881,0xce8551,0xf5b569][id],hair=[0x532633,0x272233,0x773226][id];
 const root=new T.Group(),body=new T.Group(),k=new Kit(),arm=[],feet=[];
 root.add(body);
 k.cyl(0,.348,0,.249,.34,.538,col,10);
 k.cyl(0,.349,0,.268,.286,.149,shade,10);
 k.box(0,.436,.281,.154,.114,.044,edge);
 k.cyl(0,.849,0,.347,.216,.1,sail,11);
 k.cyl(0,.92,0,.294,.437,.193,skin,11);
 k.cyl(0,1.108,0,.437,.411,.379,skin,11);
 for(let d of [-1,1]){
  k.box(d*.171,1.214,.398,.086,.133,.067,0x16273d);
  k.box(d*.152,1.249,.435,.032,.04,.019,0xffffff);
  k.box(d*.28,1.121,.329,.108,.053,.058,0xf57b5d);
  k.gem(d*.433,1.221,0,.097,.119,.099,skin);
  k.box(d*.079,.723,.344,.048,.045,.043,edge)
 }
 k.box(.012,1.085,.408,.107,.026,.03,hair);
 k.cyl(0,1.33,-.057,.467,.446,.238,hair,11);
 k.gem(0,1.201,-.287,.437,.356,.267,hair);
 k.cyl(0,1.413,0,.547,.556,.085,dark,12,PI/12);
 k.cyl(0,1.498,0,.54,.456,.208,col,12);
 k.cyl(0,1.706,0,.456,.269,.093,col,12);
 k.box(0,1.642,.467,.31,.169,.056,shade);
 k.gem(0,1.645,.497,.09,.117,.038,sail);
 k.cyl(0,1.792,0,.109,.099,.063,edge,9);
 k.line([-.29,1.634,-.163],[-.568,1.991,-.176],.089,sail,6,.05);
 k.line([-.462,1.818,-.183],[-.57,2.01,-.176],.091,sail,6,.006);
 k.gem(-.036,.825,-.37,.318,.245,.144,shade);
 k.tri([-.061,.858,-.402],[.388,.739,-.904],[.17,.588,-.847],col);
 body.add(k.mesh());
 for(let d of [-1,1]){
  const a=new Kit();a.cyl(0,-.256,0,.129,.143,.316,col,8);
  a.cyl(0,-.292,0,.127,.137,.08,sail,8);a.gem(0,-.369,.045,.149,.143,.151,skin);
  let am=a.mesh();am.position.set(d*.351,.804,0);arm.push(am);body.add(am);
  const f=new Kit();f.cyl(0,-.329,0,.123,.123,.329,dark,8);
  f.box(0,-.339,.065,.247,.18,.341,timber);
  let ft=f.mesh();ft.position.set(d*.152,.433,0);feet.push(ft);body.add(ft)
 }
 return {root,body,arm,feet}
}
function gunboat(id){
 const color=paintColors[id],shade=shipColors[id],root=new T.Group(),body=new T.Group(),k=new Kit();
 root.add(body);
 const verts=[[0,1.217],[.592,.516],[.612,-.523],[.412,-1.02],[-.412,-1.02],[-.612,-.523],[-.592,.516]];
 const ring=(y,sc)=>verts.map(([x,z])=>[x*sc,y,z*sc]);
 k.shape(ring(-.067,.81),ring(.227,1),shade);
 k.shape(ring(.227,1),ring(.336,1.014),edge);
 k.shape(ring(.336,1.014),ring(.455,1.01),color);
 k.shape(ring(.456,.91),ring(.473,.913),plank);
 for(let j of [-1,1])k.line([j*.511,.49,-.593],[j*.489,.49,.438],.037,sail,5);
 k.box(0,.62,-.486,.804,.319,.721,sail);
 k.box(0,.743,-.417,.818,.18,.628,0x15344a);
 k.box(0,.891,-.508,.937,.146,.792,color);
 k.cyl(0,.925,-.698,.144,.139,.408,dark,10);k.cyl(0,1.168,-.698,.156,.165,.096,edge,10);
 k.cyl(0,1.29,-.698,.027,.022,.478,timber,6);flag(k,0,1.747,-.698,.542,.267,color);
 k.cyl(0,.482,.321,.338,.235,.284,dark,10);
 k.line([0,.638,.394],[0,.725,1.352],.134,0x1b2c3d,9,.109);k.line([0,.711,1.257],[0,.734,1.373],.148,brass,9,.146);
 k.line([0,.719,1.367],[0,.727,1.406],.105,dark,8);
 body.add(k.mesh());
 return {root,body,arm:[],feet:[]}
}
function tileShape(){
 const k=new Kit(),mesh=(half,y)=>[[half,y,.4],[.4,y,half],[-.4,y,half],[-half,y,.4],[-half,y,-.4],[-.4,y,-half],[.4,y,-half],[half,y,-.4]];
 k.shape(mesh(.475,-.443),mesh(.494,-.055),0xbfcbd6,0xcad4d9);
 k.shape(mesh(.494,-.055),mesh(.466,0),0xe8eff4,0xffffff);
 return k.mesh(paint,false)
}
function deck(k,w,h){
 k.box(0,.248,0,2*w+.42,.594,2*h+.28,wood,dark);
 for(let a of [-1,1]){
  k.box(0,.49,a*(h+.16),w*2+.513,.337,.316,wood,plank);
  k.box(a*(w+.162),.49,0,.316,.337,h*2+.236,wood,plank);
  for(let t=-w;t<=w+.01;t+=2*w/6){
   k.cyl(t,.044,a*(h+.21),.192,.18,.817,timber,8,0,plank);
   k.cyl(t,.56,a*(h+.21),.207,.204,.107,brass,8)
  }
  for(let t=-h;t<=h+.01;t+=2*h/4){
   k.box(a*(w+.16),.489,t,.377,.42,.193,timber,brass);
  }
 }
}
function buoy(k,x,z,col,r=.23){
 k.cyl(x,.012,z,r,r*.79,.39,col,8);k.cyl(x,.218,z,r*.956,r*.91,.091,sail,8);k.cyl(x,.382,z,r*.79,0,.23,col,8)
}
function arenaScene(g,sim){
 const m=sim.mode,w=sim.w,h=sim.h,k=new Kit(),r=randgen(sim.seed+543),ice=m==='ice';
 const bx=m==='push'?10.56:w+2.35,bz=h+2.14;
 for(let j of [-1,1])for(let f of [-1,1]){
  let x=bx*j,z=f*bz;
  k.sub(x,0,z,0,1,()=>{
   k.cyl(0,-.42,0,2.066,1.994,.602,ice?0x8ddcec:0xffcc79,10,.18);
   k.cyl(0,.181,0,1.893,1.665,.34,ice?0x80b5d0:0xc38653,10,.18,ice?0xf9fcff:0x84b547);
   for(let i=0;i<9;i++){
    let a=r()*TAU,sz=.21+r()*.464;k.gem(C(a)*2.12,.03,S(a)*2.051,sz,sz*.79,sz*.939,ice?0x497eaa:0x886354)
   }
   if(ice){
    boulder(k,0,.425,0,1.575,1.441,3.8,0x7594bc,0xf7fcff,j);
    for(let i=0;i<4;i++){let x=r()*2.2-1.1;k.cyl(x,.41,1.126,.396,.026,1.317+r()*1.14,0xebfcff,6)}
   }else{
    palm(k,j*.6,.453,.22,2.037+r()*.59,j*2.091);
    palm(k,-j*.76,.443,-.375,1.815+r()*.179,f*.52);
    for(let l=0;l<3;l++)k.gem(l*.32-.4,.586,.69,.328,.473,.322,l===1?0x65b442:0x448934)
   }
  })
 }
 if(m==='cannon'){
  for(let r of sim.reefs){
   let a=r.x+r.z;k.cyl(r.x,-.43,r.z,r.r*1.14,r.r*1.05,.593,0x8a674e,10,a,0xffdaa1);
   boulder(k,r.x,.12,r.z,r.r,r.r,1.56*r.r,0x715b5a,0x7d9957,a);
   k.gem(r.x+.368,.734,r.z+.172,.457,.497,.45,0x578846);
   k.gem(r.x-.296,.699,r.z-.131,.61,.388,.63,0x7cb645)
  }
  for(let i=0;i<=16;i++)for(let d of [-1,1])buoy(k,(i/8-1)*w,d*(h+.247),i%2?0xdf4e36:0xffbd3f,.164);
  for(let i=0;i<9;i++)for(let d of [-1,1])buoy(k,d*(w+.32),(i/5-.8)*h,i%2?0xdf4e36:0xffbd3f,.164)
 }
 if(m==='paint'||m==='gates'||sim.festival&&!roundDeck(m))deck(k,w,h);
 if(sim.festival)floorArt(k,sim);
 if(m==='gates'){
  for(let j=0;j<20;j++){
   let x=j-9.5;k.box(x,.512,0,.977,.197,h*2,wood,j%2?0xba8150:0xd29154);
   for(let side of [-1,1]){k.cyl(x,.611,side*(h-.26),.046,.044,.027,timber,6)}
  }
  for(let side of [-1,1]){
   k.box(0,.618,side*4.935,w*2,.021,.111,edge);
   for(let z=0;z<5;z++)buoy(k,side*(w+1.903),-4.9+z*2.45,0xe85030,.247)
  }
 }
 if(ice||m==='paint'||m==='cannon'||m==='gates')for(let a of [-1,1]){
  const x=a*(w+2.75);
  for(let i=0;i<5;i++){
   let z=(i-2)*h/2.5;
   k.gem(x+r()*.63,.075,z,.548+r()*.552,.285+.67*r(),.941,ice?0xbeedfa:0x6a6363);
   if(i%2===1&&m!=='cannon'){
    k.cyl(x,.064,z,.089,.073,1.772,wood,6);flag(k,x,1.839,z,-a*.874,.536,a<0?0xf75630:0xffbd30)
   }
  }
 }
 return k.mesh(paint,false)
}

const caps=arr=>arr.map(a=>'<kbd>'+a+'</kbd>').join('');
const matrix=new T.Object3D(),tmpC=new T.Color(),origin=new T.Vector3();
export class MarineArena{
 constructor(w,sim,root,captains,seat=null){
  this.seat=seat;
  this.w=w;this.sim=sim;this.mode=sim.mode;this.n=sim.players.length;this.g=new T.Group();this.r=randgen(sim.seed+9728);
  this.spacing=5;w.channel=this;w.setMode('trial');w.scene.add(this.g);this.root=root;this.captains=captains;
  this.waterSpeed=w.water.material.uniforms.race;
  this.floor=this.mode==='cannon'?0:this.mode==='gates'?.615:.748;
  this.g.add(arenaScene(this.g,sim));
  this.cast=sim.players.map(p=>{
   let item=this.mode==='cannon'?gunboat(p.id):sailor(p.id),sh=shadow(2.102,1.42,.817);
   let halo=new T.Mesh(new T.RingGeometry(.508,.566,32),new T.MeshBasicMaterial({color:paintColors[p.id],side:T.DoubleSide}));
   halo.rotation.x=-PI/2;
   if(this.mode==='cannon'){halo.scale.setScalar(2.246);sh.scale.set(1.38,1.88,1)}
   else {item.root.scale.setScalar(this.mode==='push'?1.053:.795)}
   this.g.add(item.root,sh,halo);
   return {...item,sh,halo}
  });
  if(sim.festival)this.fair=new FestivalArt(this.g,sim,this.floor);
  this.gfx=[];this.makeStage();this.makeHud();this.fxPool();
  this.position();this.paint();w.renderer.shadowMap.needsUpdate=true;w.dirty=true
 }
 makeHud(){
  const m=this.mode;
  this.root.innerHTML='<div class="contests '+m+'">'+this.captains.map((p,j)=>{
   const mine=this.seat===p.id,keys=keyNames[this.seat!==null?0:p.id];return '<div class="competitor'+(mine?' myCaptain':'')+'" style="--pc:'+COLORS[p.id]+'"><div class="avatarRank">'+(p.id+1)+'</div><div class="playerbody"><div>'+player(p)+' <span class="sk">'+(m==='cannon'?'':ledger[m]||'Очки')+'</span></div><div class="ctrl">'+(p.bot?'Бот':this.seat!==null&&!mine?'Соперник':caps(keys.slice(0,4))+' <span class="do">'+caps([keys[4]])+(mine?' / пробел':'')+' '+verb[m]+'</span>')+'</div></div><span class="ctLead"></span><b class="pts">0</b><div class="charge"></div></div>'
  }).join('')+'</div><div class="arenaPins">'+this.captains.map(p=>'<span style="--pc:'+COLORS[p.id]+'">'+(p.id+1)+'</span>').join('')+'</div>';
  const all=sel=>[...this.root.querySelectorAll(sel)];
  this.ctrl=all('.ctrl');this.ctrlBase=this.ctrl.map(e=>e.innerHTML);this.scores=all('.pts');this.caps=all('.competitor');this.health=all('.sk');this.bars=all('.charge');this.pins=all('.arenaPins span')
 }
 position(){
  const a=this.w.width/this.w.height,cam=this.w.camera,m=this.mode;
  const [ww,hh,angle]=m==='cannon'?[27.98,15.72,1.114]:m==='push'?[21.9,14.295,1.014]:m==='gates'?[21.4,11.38,.865]:roundDeck(m)?[18.5,m==='beam'?14.18:13.33,1.022]:[19.8,11.63,.994];
  const view=this.w.height,top=$('.arena .ahead')?.offsetHeight||62,bottom=this.root.querySelector('.contests')?.offsetHeight+14||88;
  const height=this.space=Math.max(hh/(1-(top+bottom)/view),ww/a);
  let dy=height*(top-bottom)/view*.5;
  cam.left=-height*a*.5;cam.right=height*a*.5;cam.top=height*.5+dy;cam.bottom=-height*.5+dy;
  const y=m==='cannon'?.573:1.04;
  cam.position.set(0,y+S(angle)*52,C(angle)*52);cam.lookAt(0,y,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 makeStage(){
  const m=this.mode,sim=this.sim;
  if(m==='paint'||m==='ice'){
   const tile=tileShape();this.field=new T.InstancedMesh(tile.geometry,paint,sim.tiles.length);this.field.frustumCulled=false;this.g.add(this.field);
   this.field.instanceMatrix.setUsage(T.DynamicDrawUsage);
   this.tints=paintColors.map(rgb);this.air=rgb(0xff7357);this.thin=rgb(0xf39a66);
   this.empty=(m==='ice'?[0xd8f7ff,0xd1e8fa,0xbfe9f8,0xe5faff]:[0xd7cfb7,0xd1c9b4,0xe3dbc1,0xdcd5bb]).map(rgb)
  }
  if(m==='cannon'){
   const ball=new Kit();ball.gem(0,0,0,.187,.187,.187,0x321f26);ball.gem(0,.022,.054,.106,.114,.162,0xff9832);
   const item=ball.mesh(lit,false);
   this.balls=Array.from({length:22},()=>{let m=item.clone();m.visible=false;this.g.add(m);return m});
   const bomb=new Kit();bomb.gem(0,.196,0,.453,.466,.453,0x342b3b);
   for(let j=0;j<7;j++){
    const a=TAU*j/7;
    bomb.line([.301*C(a),.258,.301*S(a)],[.553*C(a),.346,.553*S(a)],.064,0x28273b,6,.099)
   }
   bomb.cyl(0,.538,0,.159,.124,.198,0xeb4c21,9);bomb.gem(0,.708,0,.116,.15,.116,0xff9132);
   let mine=bomb.mesh(paint,false);
   this.hazards=sim.mines.map(t=>{let m=mine.clone(),lit=haze(0xff6235,.96);m.position.set(t.x,.163,t.z);
    const ring=new T.Mesh(new T.RingGeometry(.793,.846,32),new T.MeshBasicMaterial({color:0xff654b,side:T.DoubleSide}));
    ring.rotation.x=-PI/2;ring.position.y=.018;
    lit.position.y=.745;lit.scale.setScalar(1.674);m.add(lit,ring);this.g.add(m);return {m,lit}})
  }
  if(m==='push'){
   const k=new Kit(),f=7.26;
   k.cyl(0,-.256,0,7.23,7.32,.82,timber,64);
   k.cyl(0,.551,0,7.35,7.28,.197,plank,64,0,0xc17c4d);
   for(let j=0;j<48;j++){
    let a=TAU*j/48,b=TAU*(j+1)/48;
    function pt(u,r,y=.76){return [r*C(u),y,r*S(u)]}
    k.quad(pt(a,6.58),pt(a,f),pt(b,f),pt(b,6.58),j%2?0xd33f36:0xffcc79);
    k.quad(pt(a,1.66),pt(a,6.56),pt(b,6.56),pt(b,1.66),j%2?0xd5985b:0xc98650);
    k.line(pt(a,4.52,.779),pt(b,4.52,.779),.045,sail,4);
    if(j%6===0){
     let points=[pt(a-.254,.555,.79),pt(a,3.319,.794),pt(a+.254,.555,.79)];
     k.tri(points[0],points[1],pt(a,.559,.794),sail);k.tri(points[2],pt(a,.559,.794),points[1],dark)
    }
   }
   k.cyl(0,.742,0,.697,.691,.079,brass,16,0,0xb46548);
   this.disc=k.mesh(paint,false);this.g.add(this.disc)
  }
  if(m==='gates'){
   this.barriers=Array.from({length:6},()=>{
    let pair=[];
    for(let d of [-1,1]){
     let k=new Kit();
     k.box(0,.305,0,1,.585,.535,0xdc462b,0xff8148);
     for(let i=0;i<5;i++)k.box(i*.211-.422,.604,0,.09,.027,.539,0xffdf83);
     const low=k.mesh(paint,false);
     const h=new Kit();
     for(let i=0;i<6;i++)h.sub(-.41667+i/6,0,0,0,[.164,1,1],()=>{
      h.box(0,.875,0,1,1.749,.741,0x71447a,0xc46ae5);
      h.box(0,1.527,.372,.97,.163,.054,0xf797fc);
      h.box(0,.264,.372,.97,.163,.054,0xb57fea)
     });
     let high=h.mesh(paint,false);
     this.g.add(low,high);pair.push({low,high,d})
    }
    return pair
   })
  }
  if(m==='push'||m==='gates'){
   const coin=new Kit();coin.cyl(0,-.117,0,.369,.369,.234,0xffba24,16,0,0xffdf56);
   coin.cyl(0,-.122,0,.242,.241,.248,0xce7f19,10,0,0xffb224);coin.box(0,.135,0,.105,.04,.387,sail);
   this.coin=coin.mesh(paint,false);this.g.add(this.coin);const gl=haze(0xffdf61,.668);gl.scale.setScalar(1.964);this.coin.add(gl)
  }
 }

 fxPool(){
  const m=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffffff}),286);
  m.count=0;m.frustumCulled=false;this.g.add(m);this.particles=m;this.previous=0
 }
 particlesStep(){
  const sim=this.sim,m=this.particles;
  const dt=Math.max(0,sim.elapsed-this.previous);this.previous=sim.elapsed;
  for(const a of sim.events.splice(0)){
   const burst=['burst','fall','punch'].includes(a.kind),n=burst?27:a.kind==='dust'?4:9;
   for(let j=0;j<n;j++){
    const u=this.r()*TAU,r=(.633+this.r()*2.99)*(burst?1.54:1);
    let col=a.col>=0?paintColors[a.col]:0xcbfaff;
    if(a.kind==='fire'||a.kind==='burst')col=[0xff731a,0xffdb40,0xffd998,0x6a4839][j%4];
    if(a.kind==='fall')col=j%2?0xa9f4fc:0x4989c8;
    this.gfx.push({x:a.x,y:this.floor+.09+a.y,z:a.z,vx:C(u)*r,vz:S(u)*r,vy:1.55+this.r()*(burst?6:3),life:.241+this.r()*.45,s:(.073+.103*this.r())*a.amount,col})
   }
  }
  let alive=0;
  for(let a of this.gfx){
   a.life-=dt;if(a.life<=0)continue;
   a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.vy-=dt*16;
   if(a.y<0||alive>=m.instanceMatrix.count)continue;
   matrix.position.set(a.x,a.y,a.z);matrix.scale.setScalar(a.s*clamp(a.life*5,.017,1));matrix.updateMatrix();
   m.setMatrixAt(alive,matrix.matrix);m.setColorAt(alive,tmpC.set(a.col));this.gfx[alive++]=a
  }
  this.gfx.length=alive;m.count=alive;m.instanceMatrix.needsUpdate=true;
  if(m.instanceColor)m.instanceColor.needsUpdate=true
 }
 paint(forecast=null){
  const s=this.sim,m=this.mode,t=s.elapsed;
  if(this.fair)this.fair.update(forecast);
  if(this.field){
   for(let [i,c] of s.tiles.entries()){
    let h=this.floor,sc=1,l=t-c.stamp;
    tmpC.copy(c.who<0?this.empty[i%4]:this.tints[s.players[c.who].id]);
    if(m==='ice'){
     if(c.missing)sc=clamp(1-l*6,0,1);
     if(c.born&&t-c.born<.287)sc=clamp((t-c.born)*4,.151,1);
     if(c.crack){h+=S(t*32)*.043;tmpC.lerp(c.crack<.28?this.air:this.thin,.93)}
    }else if(l<.24)h+=.119*S(PI*l/.24);
    matrix.position.set(c.x,h-(1-sc)*.699,c.z);matrix.scale.setScalar(Math.max(.0001,sc));matrix.updateMatrix();
    this.field.setMatrixAt(i,matrix.matrix);this.field.setColorAt(i,tmpC)
   }
   this.field.instanceMatrix.needsUpdate=true;this.field.instanceColor.needsUpdate=true
  }
  if(m==='cannon'){
   this.hazards.forEach(({m,lit},i)=>{
    const a=s.mines[i];m.visible=a.off===0||(a.off<1.2&&S(t*20)>0);m.position.y=.177+.037*C(3.233*t+i);lit.material.opacity=.647+.34*S(5*t+i)
   });
   this.balls.forEach((v,i)=>{let b=s.bullets[i];v.visible=!!b;if(b)v.position.set(b.x,.657,b.z)})
  }
  if(m==='push')this.disc.scale.set(s.disc/s.w,1,s.disc/s.w);
  if(this.coin){const b=s.bonus;this.coin.visible=!!b;if(b){this.coin.position.set(b.x,this.floor+.757+.1*C(t*3),b.z);this.coin.rotation.set(.774,0,t*3.47)}}
  if(this.barriers)this.barriers.forEach((pair,i)=>{
   const w=s.gates[i];
   for(let {d,low,high} of pair){
    low.visible=!!w&&!w.high;high.visible=!!w&&w.high;
    if(!w)continue;
    const o=w.high?high:low,z=w.z,v=w.gap+w.half*d;let len=Math.abs(d*s.w-v);
    o.position.set(v+d*len*.5,this.floor,z);o.scale.x=len
   }
  });
  const pointMax=Math.max(...s.scores);
  this.cast.forEach(({root,body,arm,feet,sh,halo},i)=>{
   const p=forecast?.j===i?forecast:s.players[i],out=p.out>0,water=m==='cannon',walk=clamp(Math.hypot(p.vx,p.vz)/3.7,0,1),y=water?.085+.047*S(t*2.7+i):this.floor;
   const dash=p.dash>0,ph=p.run;
   root.visible=halo.visible=sh.visible=!out;this.pins[i].hidden=out;
   if(!out){
    root.position.set(p.x,y+p.y,p.z);root.rotation.y=p.face;
    sh.position.set(p.x,water?.164:y+.054,p.z);
    halo.position.set(p.x,water?.181:y+.079,p.z);halo.material.color.set(p.flash>0?0xffffff:paintColors[p.id]);
    halo.material.opacity=p.guard?.65+.34*C(t*26):1;
    body.rotation.z=p.flash?.2*C(t*44):water?.051*C(t*2.9+i):.043*S(ph)*walk;
    body.rotation.x=water?.081*S(t*1.95+i):dash?.379:walk*.124;
    body.position.y=water?0:.092*walk*Math.abs(S(ph));
    for(let j=0;j<arm.length;j++){
     let d=j?1:-1;feet[j].rotation.x=p.y>0?-.63*d:.745*walk*S(ph)*d;
     arm[j].rotation.x=dash?-1.314:-.79*walk*S(ph)*d;
     arm[j].rotation.z=(p.y>0?1.2:.197)*d
    }
    origin.copy(root.position);origin.y+=water?2.16:1.98;
    origin.project(this.w.camera);
    const pin=this.pins[i];
    pin.style.transform='translate3d('+Math.round((1+origin.x)*this.w.width*.5)+'px,'+Math.round((1-origin.y)*this.w.height*.5)+'px,0) translate(-50%,-88%)';
   }
   const score=String(p.points);if(this.scores[i].textContent!==score)this.scores[i].textContent=score;
   this.caps[i].classList.toggle('aheadscore',p.points===pointMax&&pointMax!==0);
   let status=p.out?'Возврат':water?'♥'.repeat(Math.max(0,p.hp)):ledger[m]||festivalLedger(s,p);
   if(this.ctrl[i].classList.contains('autopilot')!==!!p.bot){
    this.ctrl[i].classList.toggle('autopilot',!!p.bot)
    this.ctrl[i].innerHTML=p.bot?'Бот':this.ctrlBase[i]
   }
   this.caps[i].classList.toggle('onFire',m==='fuse'&&p.j===s.fuse.carrier);
   if(this.health[i].textContent!==status)this.health[i].textContent=status;
   this.bars[i].style.transform='scaleX('+clamp(1-p.cool/s.reload,0,1)+')'
  });
  this.particlesStep()
 }
 dispose(){
  const all=new Set(),mats=new Set();
  this.g.traverse(m=>{if(m.geometry&&!m.isSprite)all.add(m.geometry);if(m.isInstancedMesh)m.dispose();if(m.material&&m.material!==paint&&m.material!==lit)mats.add(m.material)});
  for(let g of all)g.dispose();for(let m of mats){if(!m.map?.userData.shared)m.map?.dispose();m.dispose()}
  this.w.scene.remove(this.g);this.w.channel=null
 }
}
