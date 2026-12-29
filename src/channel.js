import * as T from 'three';
import {PI,TAU,S,C,clamp,Kit,tree,ship,lit,dark,brass,edge,sail,timber,wood,plank,paint} from './art.js';
import {paintShips,shadow,haze} from './world.js';
export class Channel{
 constructor(w,ids,road,captains=[]){
  this.w=w;this.road=road;this.ids=ids;this.n=ids.length;this.g=new T.Group();w.channel=this;
  w.setMode('trial');w.scene.add(this.g);w.renderer.shadowMap.needsUpdate=true;
  this.spacing=8.86;this.boats=[];this.items=[];this.sides=[];
  let k=new Kit(),buoy=new Kit(),rock=new Kit(),wake=new Kit();
  for(let i=0;i<8;i++){
   let x=S(i*2.581)*i*.108,z=C(i*2.581)*i*.095;
   rock.gem(x,.238,z,.417+.156*C(i),1.37-i*.134,.526, i%3===0?0x675959:0x514758,i)
  }
  rock.cyl(0,.94,0,.277,.128,.339,0xce8157,7);
  for(let j=0;j<2;j++)rock.sub(0,1.475,0,[0,0,(j-.5)*1.57],1,()=>rock.box(0,0,0,.612,.127,.144,0xff5541));
  buoy.cyl(0,.063,0,.456,.403,.153,0xee7922,14);
  buoy.cyl(0,.216,0,.39,.39,.105,0xffdf8d,14);
  buoy.cyl(0,.321,0,.4,.374,.162,0xe68c23,14);
  buoy.cyl(0,.484,0,.369,.315,.072,0xffe6aa,14);
  buoy.cyl(0,.55,0,.313,.273,.051,0xffbb29,12);
  for(let l=0;l<4;l++){
   let a=PI*l*.5,b=a+.49;buoy.tri([0,.609,0],[.263*C(a),.609,.263*S(a)],[.15*C(b),.609,.15*S(b)],0xfff8d7)
  }
  for(const d of [-1,1])for(let i=0;i<17;i++){
   const x=d*(.369+i*.036+.04*S(i)*i*.21),z=.265+i*.152;
   wake.tri([x,0,z],[x+.106*d,.012,z+.026],[x+.158*d,0,z+.253],i%4?0xdbffff:0x5cd1ea,1,1,.61)
  }
  const wm=lit.clone();wm.transparent=true;wm.opacity=.81;wm.depthWrite=false;
  const protoRock=rock.mesh(),protoCoin=buoy.mesh(),protoWake=wake.mesh(wm,false),protoShadow=shadow(2.4,2.52,.864),protoGlow=shadow(2.59,2.62,.84,0xffe242);
  this.sx=1;
  for(let j=0;j<this.n;j++){
   let base=this.base(j);
   for(let t of [-1,1]){
    let x=base+1.204*t;
    for(let i=0;i<60;i++){
     let z=i*.52-16;k.quad([x-.015,.079,z],[x+.015,.079,z],[x+.015,.079,z+.23],[x-.015,.079,z+.23],0x76beb6)
    }
   }
   let sh=ship(paintShips[ids[j]],ids[j],true,captains[j]?.sail),mesh=new T.Group(),trail=protoWake.clone(),oval=protoShadow.clone();
   sh.rotation.y=PI/2;sh.scale.setScalar(.94);oval.scale.set(.805,1.529,1);trail.position.y=.12;
   mesh.add(sh,trail,oval);this.g.add(mesh);this.boats.push({mesh,sh,trail});
   const items=[];
   for(let a=0;a<6;a++){
    let pieces=[protoCoin.clone(),protoRock.clone(),protoRock.clone()],shades=[protoGlow.clone(),protoShadow.clone(),protoShadow.clone()];
    this.g.add(...pieces,...shades);items.push({pieces,shades})
   }
   this.items.push(items)
  }
  for(let j=0;j<=this.n;j++){
   let x=this.base(j)-this.spacing*.5;
   for(let i=0;i<50;i++){
    let z=-14+i*.587;
    k.box(x,.13,z,.074,.069,.621,0xc79757);
    if(i%3===0){
     k.cyl(x,.022,z,.156,.148,.23,0xee6437,8);k.cyl(x,.23,z,.157,.114,.193,sail,8);k.cyl(x,.424,z,.123,.062,.141,0xcd4834,8)
    }
   }
   if(j===0||j===this.n){
    for(let i=0;i<20;i++){
     let z=i*1.65-17,l=x+(j===0?-1:1)*(2.01+C(i)*.512);
     k.gem(l,.165,z,1.32+.34*S(i),.898+.457*C(i*1.51),1.725,0x765a42,i);
     if(i%2===0)tree(k,l,.462,z,1.34+.87*S(i*.691),i%4)
    }
   }
  }
  let side=k.mesh();this.g.add(side);
  this.position()
 }
 base(j){return (j-(this.n-1)/2)*this.spacing}
 position(){
  const {camera:cam,width:w,height:h}=this.w,a=w/h;
  this.space=Math.max(16.7,30.23/a);const size=this.space;
  cam.left=-size*a*.5;cam.right=size*a*.5;cam.top=size*.5;cam.bottom=-size*.5;
  cam.position.set(0,36,19.5);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  this.w.canvas.style.setProperty('--lane',(this.spacing*w/(size*a))+'px')
 }
 paint(time,players){
  let speed=this.space*.305,target=this.space*.27;
  for(const [j,{mesh,sh,trail}] of this.boats.entries()){
   const p=players[j];let x=this.base(j)+(p.x-1)*2.399;
   mesh.position.set(x,0,target);sh.position.y=.078+C(time*4+j)*.071;
   sh.rotation.order='YXZ';sh.rotation.y=PI/2-.186+(p.x-p.lane)*.439;sh.rotation.x=.066*S(time*3)+(p.x-p.lane)*.22;
   sh.rotation.z=.034*S(time*5.31+j);
   sh.visible=!(time-p.hit<.5&&time>0&&Math.floor(time*15)%2);trail.scale.y=1+.192*S(time*13);trail.scale.z=1+.087*C(time*10);
   let count=0;
   for(let i=0;i<this.road.gates.length;i++){
    const gate=this.road.gates[i],v=target-(gate.time-time)*speed;if(v<-(this.space*.656)||v>this.space*.65)continue;
    const ring=this.items[j][count++];if(!ring)break;
    for(let n=0;n<3;n++){
     let thing=ring.pieces[n],shade=ring.shades[n];
     const lane=n===0?gate.lane:gate.rocks[n-1];
     thing.visible=shade.visible=lane!=null&&!(i<p.next&&p.picked[i]===lane);
     if(!thing.visible)continue;
     const xo=this.base(j)+(lane-1)*2.4;
     thing.position.set(xo,n===0?.135+.083*C(i+time*5):0,v);shade.position.set(xo,.081,v);
     thing.rotation.y=n?i*3.43:time*2;thing.rotation.z=n?0:.18*S(i+time*3.43)
    }
   }
   for(let k=count;k<6;k++){let a=this.items[j][k];for(let m of [...a.pieces,...a.shades])m.visible=false}
  }
 }
 dispose(){
  const seen=new Set(),mats=new Set();
  this.g.traverse(m=>{if(m.geometry)seen.add(m.geometry);if(m.material&&m.material!==paint&&m.material!==lit)mats.add(m.material)});
  for(let g of seen)g.dispose();for(let m of mats){if(!m.map?.userData.shared)m.map?.dispose();m.dispose()}
  this.w.scene.remove(this.g);this.w.channel=null
 }
}
