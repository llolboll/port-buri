import {clipOcean} from './ocean.js';
import * as T from 'three';
import {PI,TAU,S,C,clamp,Kit,tree,island,ship,lit,randgen} from './art.js';

export const paintShips=[0xff503d,0x24cee5,0xffbb29];
const vertexShader='varying vec3 pos;uniform float tm;uniform float storm;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;pos.y+=(.046+storm*.05)*(sin(pos.x*1.3+tm)*.48+cos(pos.x*.86+pos.z*2.+tm*1.44)*.35+sin(pos.z*1.7-tm*.8)*.5); gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}';
const fragmentShader='varying vec3 pos;uniform float tm;uniform float storm;uniform sampler2D sea;uniform float night;uniform float race;uniform float atlas;uniform float shoreSpan;uniform sampler2D shore;'+
'void main(){vec2 p=pos.xz;p.y-=race*tm*2.35;float t=tm*.48;vec3 n=texture2D(sea,p*vec2(.035,.076)+vec2(.012*t,.021*t)).rgb;vec3 m=texture2D(sea,p*vec2(.087,.245)-vec2(.034*t,.079*t)+n.xy*.05).rgb;vec3 q=texture2D(sea,p*.016).rgb;'+
'float d=mix(length(p*vec2(.84,1.12)),7.35+.923*q.g,race)-.53*q.g-.46*n.g;if(atlas>.5){float nearCoast=texture2D(shore,pos.xz/shoreSpan+.5).r;d=nearCoast*14.64-.19*n.g+.1*m.r;}float island=1.-smoothstep(3.5,8.5,d);float outer=smoothstep(7.,19.,d);float surf=abs(d-4.36+.11*m.g);'+
'vec3 deep=mix(vec3(.021,.155,.252),vec3(.023,.327,.456),q.r*.87+q.b*.15); vec3 blue=mix(deep,vec3(.016,.525,.64),.25+.8*q.b-.25*outer);vec3 col=mix(blue,vec3(.087,.802,.737),island*(.8+q.r*.28));'+
'col=mix(col,vec3(.38,.93,.817),island*island*.42); col+=vec3(.15,.23,.20)*island*(.9-smoothstep(.03,.36,surf));col-=(n.g-.5)*vec3(.04,.087,.08);'+
'float wave=abs(sin(p.y*6.+t*2.35+n.r*6.+m.b*1.78+p.x*1.3));float glint=smoothstep(.88,.996,wave)*smoothstep(.59,.88,m.g)*(.12+q.b*.58);'+
'float crest=smoothstep(.73,.79,n.b*.35+m.b*.65)*.09;float wave2=abs(sin((d+t*.3)*10.+n.g*3.));float froth=(1.-smoothstep(.042,.092,surf))*(.4+m.g*.52)+(1.-smoothstep(.12,1.29,surf))*smoothstep(.89,.99,wave2)*smoothstep(.42,.687,m.r)*.81;'+
'col+=vec3(.03,.065,.09)*(m.r-.41);col=mix(col,vec3(.003,.106,.166),outer*.58); col=mix(col,col*vec3(.68,.77,.94),storm); col=mix(col,vec3(.91,.995,.983),min(1.,glint*.93+crest+froth));col=mix(col,col*vec3(.68,.62,.8),night); gl_FragColor=vec4(col,1.);}';
function waterMesh(){
 const r=randgen(121),size=384,buf=new Uint8Array(size*size*4);
 for(let c=0;c<3;c++){
  const n=[9,16,24][c],arr=Array.from({length:n*n},r),sm=v=>v*v*(3-2*v);
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){
   let x=i*n/size,z=j*n/size,lo=Math.floor(x),b=Math.floor(z),u=sm(x-lo),v=sm(z-b);
   const get=(a,y)=>arr[((lo+a)%n)*n+(b+y)%n];
   buf[(i*size+j)*4+c]=255*((1-u)*((1-v)*get(0,0)+v*get(0,1))+u*((1-v)*get(1,0)+v*get(1,1)));
   buf[(i*size+j)*4+3]=255
  }
 }
 const tex=new T.DataTexture(buf,size,size);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 const sea=new T.Mesh(new T.PlaneGeometry(224,224,182,182),new T.ShaderMaterial({uniforms:{sea:{value:tex},tm:{value:0},storm:{value:0},night:{value:0},race:{value:0},atlas:{value:0},shore:{value:tex},shoreSpan:{value:1}},vertexShader,fragmentShader}));sea.rotation.x=-PI/2;return sea
}
let softMap;
function softDisc(){
 if(softMap)return softMap;
 let canvas=document.createElement("canvas");canvas.width=canvas.height=128;
 const ctx=canvas.getContext("2d"),gr=ctx.createRadialGradient(64,64,1,64,64,64);
 gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.24,'rgba(255,255,255,.52)');gr.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
 softMap=new T.CanvasTexture(canvas);softMap.userData.shared=true;return softMap
}
export function haze(col,opacity=.56,style='soft'){
 const map=softDisc();return new T.Sprite(new T.SpriteMaterial({map,color:col,opacity,transparent:true,blending:style==='soft'?T.AdditiveBlending:T.NormalBlending,depthWrite:false}))
}
export function shadow(w,h,opacity=.46,color=0x022139){
 const map=softDisc();
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false}));
 mesh.rotation.x=-PI/2;mesh.position.y=.087;return mesh
}
export class World{
 constructor(canvas){
  this.canvas=canvas;this.width=0;this.height=0;this.time=0;this.mode='home';this.visible=true;this.hq=1;this.pitch=.525;this.yaw=.409;
  const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  renderer.setClearColor(0x0c526e);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-12,12,8,-8,.1,350);
  this.sky=new T.HemisphereLight(0xfff6de,0x9fe5ff,2.08);scene.add(this.sky);
  const sun=this.sun=new T.DirectionalLight(0xffecd4,2.56);sun.position.set(-11,20,10);sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:69});sun.shadow.normalBias=.027;sun.shadow.bias=-.0002;scene.add(sun);
  const rim=new T.DirectionalLight(0xaceeff,.91);rim.position.set(6,5,-12);scene.add(rim);
  this.water=waterMesh();this.clipSea=clipOcean(this.water);scene.add(this.water);
  this.core=new T.Group();scene.add(this.core);
  this.town=island();this.core.add(this.town);this.core.add(shadow(15,9,.72));
  const beam=this.beam=haze(0xffbb47,.87);beam.scale.setScalar(2.75);beam.position.set(-1.04,6.476,-.277);this.core.add(beam);
  const pin=haze(0xffec94,.98);pin.position.copy(beam.position);pin.scale.setScalar(.862);this.core.add(pin);
  this.far=new T.Group();scene.add(this.far);
  const rand=randgen(8192);
  for(let [x,z,sc] of [[-12.92,-7.2,.91],[8.29,-10.65,1.16],[11.3,-7.99,.65],[-13.65,7.67,1.09],[13.2,5.6,1.42],[-2.15,-14.5,.81],[-14,-8,2.16],[-16,2.8,1.96],[17,-3,1.79],[-.37,20,1.32]]){
   const k=new Kit();
   for(let j=0;j<11;j++){let v=j*2.399,rr=j*.221;
    k.gem(C(v)*rr,.034,S(v)*rr*.74,.78+.494*rand(),.288+1.423*(1-j/12)*rand(),.7+.482*rand(),j>6?0x7d695b:0x66754c,j)
   }
   for(let j=0;j<9;j++)tree(k,C(j*2.4)*rand()*1.41,.331,S(j*2.4)*rand()*.78,1.24+rand()*1.9,j%3);
   let m=k.mesh();m.scale.setScalar(sc);m.position.set(x,0,z);this.far.add(m);
   let shade=shadow(8.7*sc,5.24*sc,.497,0x45ffdb);shade.position.set(x,.093,z);this.far.add(shade)
  }
  this.boats=[];this.home=new T.Group();scene.add(this.home);
  for(const [i,x,z,ang,sc] of [[0,1.952,7.187,-.036,1.14],[1,-3.845,5.648,.143,.875],[2,5.94,3.88,-.501,.895]]){
   let g=new T.Group(),s=ship(paintShips[i],i);s.rotation.y=ang;g.position.set(x,0,z);g.scale.setScalar(sc);
   const sh=shadow(5.08,1.78,.85);sh.rotation.order='YXZ';sh.rotation.y=ang;g.add(s,sh);this.boats.push({s,g,x,z});this.home.add(g)
  }
  this.foam=this.foamLines();this.scene.add(this.foam);this.birds=[];
  const bird=new Kit();bird.tri([0,0,0],[-.31,.155,.04],[-.255,.087,.129],0xfff7dc);bird.tri([0,0,0],[.31,.155,.04],[.255,.087,.129],0xfff7dc);
  bird.tri([-.31,.155,.04],[-.255,.087,.129],[-.55,.064,.186],0xfff7dc);bird.tri([.31,.155,.04],[.255,.087,.129],[.55,.064,.186],0xfff7dc);
  const mesh=bird.mesh(lit,false);
  for(let i=0;i<9;i++){let b=mesh.clone();scene.add(b);this.birds.push(b)}
  this.zoom=1;this.pan=new T.Vector3();this.updateSize();renderer.shadowMap.needsUpdate=true;
 }
 foamLines(){
  const k=new Kit(),r=randgen(15161);
  for(let i=0;i<1435;i++){
   let x=(r()-.5)*51,z=(r()-.5)*37,w=.065+r()**3*.472,yd=.045+r()*.05,dp=r()*.023+.012;
   k.quad([x,yd,z],[x+w,yd,z-w*.11],[x+w*.82,yd,z+dp-w*.09],[x-w*.1,yd,z+dp],i%4?0x6ad2d8:0xffffff)
  }
  const m=lit.clone();m.transparent=true;m.opacity=.469;m.depthWrite=false;return k.mesh(m,false)
 }
 updateSize(){
  let w=innerWidth,h=innerHeight;this.width=w;this.height=h;
  this.renderer.setPixelRatio(this.hq===2?Math.min(1.65,Math.max(1.25,devicePixelRatio||1)):this.hq===1?Math.min(1.15,devicePixelRatio||1):.76);this.renderer.setSize(w,h,false);
 }
 position(){
  const a=this.width/this.height,cam=this.camera,home=this.mode==='home',tm=this.time;
  if(home){this.pitch=.531;this.yaw=.388+S(tm*.065)*.038}
  const look=home?new T.Vector3(-3.48,2.68,2.11):this.pan;
  const size=home?Math.max(12.37,22.94/a):Math.max(19.72,31.72/a)/this.zoom;
  cam.left=-size*a*.5;cam.right=size*a*.5;cam.top=size*.5;cam.bottom=-size*.5;
  cam.position.set(S(this.yaw)*C(this.pitch)*42,S(this.pitch)*42,C(this.yaw)*C(this.pitch)*42).add(look);cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 draw(dt){
  this.time+=dt;const tm=this.time;
  if(this.mode==='home'||this.moving)this.position();
  this.clipSea(this.camera);
  this.water.material.uniforms.atlas.value=this.mode==='board'?1:0;this.water.material.uniforms.race.value=this.mode==='trial'?1:0;this.water.material.uniforms.tm.value=tm;this.foam.visible=this.mode!=='board';this.foam.position.x=.42*S(tm*.42);this.foam.position.z=.234*S(tm*.713);
  if(this.mode==='home'){
  this.town.userData.rotor.rotation.z=tm*-.823;this.beam.material.opacity=.832+.144*C(tm*1.84);
  for(const [i,{s,g,x,z}] of this.boats.entries()){
   g.position.x=x+.227*S(i*1.233+tm*.245);g.position.z=z+.285*C(i*1.67+tm*.333);
   s.position.y=.028+.062*C(i*1.5+tm*1.324);s.rotation.x=.066*S(tm*.982+i);s.rotation.z=.034*S(tm*1.38+2*i)
  }
  }
  for(const [i,b] of this.birds.entries()){
   b.visible=this.mode!=='trial';if(!b.visible)continue;
   if(this.mode==='board'){
    let u=tm*.146+i*2.39;b.position.set(C(u)*((i%3)*6+14),6+1.013*C(u),S(u*1.5)*15);b.rotation.y=-u;b.scale.setScalar(.91);continue
   }
   let u=(tm*.193+i*1.60)*(i%2?1:-1);
   b.position.set(C(u)*(5.45+i*.58),3.88+1.25*S(i*1.59)+S(u*1.647),S(u)*(3.48+i*.63));b.rotation.y=-u+(i%2?0:PI);b.rotation.z=S(u*3.5)*.49;b.scale.set(.4+.37*(i%3)*.52,.62+.35*C(tm*4.8+i*2.23),.6)
  }
  if(this.tick)this.tick(dt);
  this.eyes?.sync(0)
  if(!this.eyes?.render(dt))this.renderer.render(this.scene,this.camera)
 }
}
