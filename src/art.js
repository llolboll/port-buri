import {SAILS,sailId} from './crews.js'
import * as T from 'three';
export const PI=Math.PI, TAU=2*PI, S=Math.sin, C=Math.cos;
export function randgen(seed){return ()=>{let t=seed+=0x6d2b79f5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const paint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,shininess:5,specular:0x101212});
export const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const colors=new Map();
const clr=h=>{if(!colors.has(h))colors.set(h,new T.Color(h));return colors.get(h)};
const tmp1=new T.Vector3(),tmp2=new T.Vector3(),up=new T.Vector3(0,1,0),quat=new T.Quaternion(),ee=new T.Euler();
export const dark=0x243249,wood=0x864531,plank=0xcf8246,timber=0x552938,brass=0xf9b34c,edge=0xffdb83,sail=0xfff1cf,red=0xe03d26;
export class Kit {
 constructor(){this.v=[];this.c=[];this.matrix=new T.Matrix4();this.tone=1}
 sub(x,y,z,rot,scale,f){
  const m=this.matrix;this.matrix=m.clone();
  this.matrix.multiply(new T.Matrix4().compose(tmp1.set(x,y,z),rot?.isQuaternion?rot:quat.setFromEuler(ee.set(...(Array.isArray(rot)?rot:[0,rot||0,0]))),Array.isArray(scale)?tmp2.set(...scale):tmp2.setScalar(scale||1)));
  f(this);this.matrix=m
 }
 point(a,h,k){
  tmp1.set(...a).applyMatrix4(this.matrix);this.v.push(tmp1.x,tmp1.y,tmp1.z);
  const t=clr(h);k*=this.tone;this.c.push(t.r*k,t.g*k,t.b*k)
 }
 tri(a,b,c,h,f=1,g=f,k=f){this.point(a,h,f);this.point(b,h,g);this.point(c,h,k)}
 quad(a,b,c,d,h,f=1,g=f){this.tri(a,b,c,h,f,f,g);this.tri(a,c,d,h,f,g,g)}
 shape(low,high,h,top=h,bot=h,shade=.72){
  const n=low.length;
  for(let i=0;i<n;i++){
   const j=(i+1)%n;this.quad(low[i],low[j],high[j],high[i],h,shade,1);
   if(i>0&&i<n-1){
    this.tri(high[0],high[i],high[j],top);
    if(bot!==null)this.tri(low[0],low[j],low[i],bot,.58)
   }
  }
 }
 box(x,y,z,w,h,d,col,roof=col,shade=.76){
  let wx=w/2,dz=d/2;const row=t=>[[x-wx,t,z-dz],[x+wx,t,z-dz],[x+wx,t,z+dz],[x-wx,t,z+dz]];
  this.shape(row(y-h/2),row(y+h/2),col,roof,col,shade)
 }
 cyl(x,y,z,r0,r1,h,col,n=10,rot=0,roof=col,shade=.76){
  let bottom=[],top=[];for(let i=0;i<n;i++){let a=rot+i*TAU/n;bottom.push([x+r0*C(a),y,z+r0*S(a)]);top.push([x+r1*C(a),y+h,z+r1*S(a)])}
  this.shape(bottom,top,col,roof,col,shade)
 }
 line(a,b,r,h,n=5,r2=r){
  const p=new T.Vector3(...b).sub(new T.Vector3(...a));let len=p.length();
  if(len<.0001)return;
  this.sub(...a,new T.Quaternion().setFromUnitVectors(up,p.normalize()),1,()=>this.cyl(0,0,0,r,r2,len,h,n))
 }
 gem(x,y,z,a,b,c,h,j=0){
  let ring=[];
  for(let i=0;i<6;i++)ring.push([x+a*C(i*PI/3+j),y+S(i*4+j)*b*.18,z+c*S(i*PI/3+j)]);
  for(let i=0;i<6;i++){
   let l=ring[i],r=ring[(i+1)%6];this.tri(l,r,[x+a*.09,y+b,z-c*.12],h,.8,.82,1.08);this.tri(r,l,[x,y-b,z],h,.8,.8,.46)
  }
 }
 mesh(mat=paint,cast=true){
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(this.v,3));geo.setAttribute("color",new T.Float32BufferAttribute(this.c,3));geo.computeVertexNormals();geo.computeBoundingSphere();
  const m=new T.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=true;return m
 }
}
export function flag(k,x,y,z,w,h,col){
 let tail=[x+w,y-.06*h,z-.05*w],tip=[x+w*.85,y-h*.51,z-.04*w],back=[x+w,y-h,z-.05*w],a=[x+.5*w,y+h*.09,z+.12*w],b=[x+.5*w,y-h*.82,z+.12*w];
 k.quad([x,y,z],[x,y-h,z],b,a,col);k.quad(a,b,back,tip,col,.77,1);k.tri(a,tip,tail,col)
}
export function tree(k,x,y,z,h,kind=0){
 k.cyl(x,y,z,h*.045,h*.025,h*.33,wood,5);
 if(kind<3){
  let green=[0x147058,0x378755,0x136369][kind];
  for(let j=0;j<3;j++)k.cyl(x,y+h*(.15+.207*j),z,h*(.235-.044*j),0,h*.47,green,7,j,green,.48)
 }else if(kind===3){
  k.gem(x,y+h*.58,z,h*.154,h*.58,h*.17,0x1c6552)
 }else{
  k.gem(x,y+h*.55,z,h*.37,h*.38,h*.37,0x748c37);
  k.gem(x+h*.14,y+h*.72,z-h*.07,h*.31,h*.34,h*.32,0x98b33c)
 }
}
export function house(k,x,y,z,w,h,d,roof,wall=sail,detail=1){
 k.box(x,y+.045,z,w*1.12,.12,d*1.1,0x78605a);
 k.box(x,y+h/2,z,w,h,d,wall,wall,.72);
 const a=x-w*.59,b=x+w*.59,m=z-d*.58,n=z+d*.58,t=y+h+.37*w;
 const L=[a,y+h,m],R=[b,y+h,m],A=[a,y+h,n],B=[b,y+h,n],P=[x,t,n],Q=[x,t,m];
 for(const p of [m+.075*d,n-.075*d])k.tri([x-w*.5,y+h-.01,p],[x+w*.5,y+h-.01,p],[x,t-.01,p],wall)
 k.quad(L,A,P,Q,roof);k.quad(R,B,P,Q,roof,.79,.96);
 k.line(P,Q,w*.04,roof,5);
 k.line(A,P,w*.03,roof,4);k.line(B,P,w*.03,roof,4);
 k.box(x,y+.26*h,z+d*.502,w*.21,h*.53,.035,timber);
 if(detail){
  const lamp=0xffc453;
  for(let i of [-1,1]){
   k.box(x+w*i*.315,y+h*.59,z+d*.51,w*.166,h*.31,.038,dark);
   k.box(x+w*i*.315,y+h*.58,z+d*.518,w*.11,h*.21,.04,lamp);
   k.box(x+w*i*.315,y+h*.405,z+d*.54,w*.21,.027,.059,plank);
   for(let j of [-1,1]){
    k.box(x+w*i*.506,y+h*.57,z+d*.248*j,.04,h*.29,d*.16,dark);
    k.box(x+w*i*.515,y+h*.57,z+d*.248*j,.04,h*.2,d*.10,lamp)
   }
  }
  k.box(x+w*.28,t-w*.093,z-d*.25,w*.14,w*.41,w*.14,wall); k.box(x+w*.28,t+w*.12,z-d*.25,w*.179,w*.059,w*.179,timber)
 }
}
export function tower(k,x,y,z,sc=1){
 k.sub(x,y,z,0,sc,()=>{
  k.cyl(0,0,0,.81,.74,.36,0x78625b,14);
  k.cyl(0,.35,0,.77,.77,.12,sail,14);
  k.cyl(0,.46,0,.675,.624,.76,sail,20);
  k.cyl(0,1.22,0,.624,.579,.68,red,20);
  k.cyl(0,1.90,0,.579,.531,.74,sail,20);
  k.cyl(0,2.64,0,.531,.49,.65,red,20);
  k.cyl(0,3.29,0,.49,.46,.54,sail,20);
  k.cyl(0,3.83,0,.475,.73,.19,dark,20);
  k.cyl(0,4.02,0,.75,.75,.094,brass,24);
  k.cyl(0,4.1,0,.72,.72,.09,dark,24);
  k.cyl(0,4.18,0,.474,.474,.18,red,16);
  k.cyl(0,4.34,0,.427,.427,.54,0xffdb78,14);
  k.cyl(0,4.86,0,.536,.54,.097,dark,16);
  k.cyl(0,4.956,0,.57,.30,.335,red,16);
  k.cyl(0,5.29,0,.304,.06,.192,red,16);
  k.cyl(0,5.46,0,.055,.026,.64,brass,8);
  k.gem(0,6.1,0,.074,.093,.074,edge);flag(k,0,6.025,0,.85,.327,red);
  for(let i=0;i<16;i++){
   let u=i*TAU/16,v=u+TAU/16;
   k.cyl(.68*C(u),4.17,.68*S(u),.022,.02,.322,dark,5);
   k.line([.68*C(u),4.49,.68*S(u)],[.68*C(v),4.49,.68*S(v)],.022,brass);
   if(i%2===0)k.cyl(.432*C(u),4.35,.432*S(u),.032,.032,.52,dark,5)
  }
  for(const a of [0,PI/2,-PI/2,PI]){
   k.sub(0,0,0,a,1,()=>{
    k.box(0,.746,.65,.32,.6,.077,timber);
    for(let i=0;i<3;i++){k.box(0,1.5+i*.814,.612-i*.055,.152,.298,.065,dark);k.box(0,1.5+i*.814,.639-i*.055,.077,.20,.022,0xffda73)}
   })
  }
 })
}
export function ship(color,number=0,full=true,pattern=0){
 pattern=sailId(pattern)
 const canvas=SAILS[pattern].hue
 const k=new Kit(),deep=0x22243b;
 const coords=[[-1.28,-.45],[-.65,-.53],[.5,-.51],[1.14,-.33],[1.73,0],[1.14,.33],[.5,.51],[-.65,.53],[-1.28,.45]];
 function hull(y,sc){return coords.map(([x,z])=>[x*sc,y+Math.pow(Math.abs(x)/1.8,3)*.165+Math.max(0,-x-1)*.4,z*sc])}
 const layers=[[.015,.77],[.18,.92],[.235,.943],[.42,1],[.47,1.015],[.57,1.02],[.609,1.04]];
 const hs=[deep,brass,wood,brass,color,edge];
 for(let i=0;i<layers.length-1;i++){
  let a=hull(...layers[i]),b=hull(...layers[i+1]);
  for(let j=0;j<a.length;j++){let l=(j+1)%a.length;k.quad(a[j],a[l],b[l],b[j],hs[i]);if(i===layers.length-2)k.tri([0,.6,0],b[l],b[j],plank)}
 }
 k.box(-.908,.794,0,.69,.32,.824,deep);k.box(-.908,.978,0,.81,.087,.918,color);k.box(-.908,1.04,0,.82,.039,.93,brass);
 for(let e of [-1,1]){
  for(let j=0;j<3;j++)k.box(-1.126+j*.22,.80,e*.42,.124,.16,.031,edge);
  for(let j=0;j<5;j++)k.box(-.615+j*.366,.362,e*.5,.135,.11,.041,deep);
  k.line([-.96,1.18,e*.455],[-.04,2.91,0],.0115,deep,3);
  k.line([-.61,.66,e*.495],[.02,2.055,0],.0096,timber,3);
  k.line([.75,.71,e*.399],[.02,2.055,0],.0096,timber,3)
 }
 k.line([1,.691,0],[2.116,1.02,0],.064,timber,7,.035);k.line([2.11,1.02,0],[-.02,2.918,0],.012,deep,3);
 k.cyl(-.041,.51,0,.062,.032,2.664,timber,8);
 k.cyl(-.041,2.955,0,.051,.035,.275,brass,8);
 k.gem(-.041,3.24,0,.079,.084,.079,edge);
 flag(k,-.04,3.21,0,-.896,.32,color);
 function cloth(x,y,w,h,tint,symbol){
  const nu=full||pattern?10:6,nv=full||pattern?7:4;
  function pt(u,v,offset=0){
   const f=(u-.5)*w*(1-.18*v);
   return [x+.19*S(PI*v)+.225*S(PI*u)+f*.677+offset, y+h*v+.115*Math.pow(2*u-1,2),-f*.736+offset*.77]
  }
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   let a=i/nu,b=j/nv,c=(i+1)/nu,d=(j+1)/nv;
   let hcol=i===0||i===nu-1||j===0?tint:(symbol?canvas:tint)
   if(pattern===2)hcol=(i>>1)%2?color:canvas
   if(pattern===1&&!symbol&&i>0&&i<nu-1&&j>0)hcol=canvas
   if(pattern===3)hcol=j===0||i===0||i===nu-1?(symbol?0x52e6dc:color):j===1?0x428daa:canvas
   k.quad(pt(a,b),pt(c,b),pt(c,d),pt(a,d),hcol,.79+.21*b,.85+.15*d)
  }
  k.line(pt(-.09,1,-.04),pt(1.09,1,-.04),.048,timber,7);
  k.line(pt(-.02,0,0),pt(1.02,0,0),.026,brass,5);
  if(symbol&&pattern===1){
   const tile=(u,v,a,b,h,delta=.063)=>{
    k.quad(pt(u,v,delta),pt(u+a,v,delta),pt(u+a,v+b,delta),pt(u,v+b,delta),h)
   }
   for(let d of [-1,1]){
    for(let n=0;n<7;n++)tile(.468+d*(n-3)*.054,.552+(n-3)*.062,.062,.083,sail)
    for(let n=0;n<2;n++)tile(.442+d*.188,.477+d*(n?-.206:.206),.089,.108,sail)
   }
   for(let j=0;j<12;j++){
    const dot=a=>pt(.5+.152*S(a),.616+.234*C(a),.088)
    k.tri(pt(.5,.616,.091),dot(j*TAU/12),dot((j+1)*TAU/12),sail)
   }
   tile(.424,.338,.155,.191,sail,.083)
   for(let d of [-1,1])tile(.471+d*.061,.579,.055,.091,deep,.121)
  }else if(symbol&&pattern===3){
   const curve=(a,r)=>pt(.5+r*S(a)*.207,.543+r*C(a)*.307,.087)
   for(let n=0;n<20;n++){
    const a=TAU*n/20,b=TAU*(n+1)/20
    k.quad(curve(a,.8),curve(b,.8),curve(b,1),curve(a,1),edge)
   }
   for(let j=0;j<8;j++){
    let a=j*PI/4,b=a+PI/4
    k.tri(pt(.5,.543,.1),curve(a,j%2?.21:.7),curve(b,j%2?.7:.21),0x6cfff5)
   }
  }else if(symbol&&pattern===0){
   for(let n=0;n<8;n++){
    let a=n*PI/4, b=a+PI/4, h=.263, w=.142;
    const dots=(u,r)=>pt(.5+S(u)*w*r,.56+C(u)*h*r,.033);
    k.tri(pt(.5,.56,.052),dots(a,n%2?.54:1),dots(b,n%2?1:.54),color)
   }
  }
 }
 cloth(.001,.855,1.99,1.055,color,true);cloth(.004,2.10,1.432,.646,color,false);
 k.tri([1.98,1.049,0],[.254,2.548,0],[.745,1.105,0],canvas);
 k.tri([1.98,1.049,0],[.745,1.105,0],[.657,.856,0],color);
 k.tri([-1.27,1.24,0],[-.153,2.66,0],[-.452,1.135,0],pattern?canvas:color);
 k.line([-1.22,.96,0],[-1.22,1.88,0],.042,timber);
 flag(k,-1.22,1.827,0,-.512,.314,sail);
 return k.mesh()
}
export function island(small=false){
 const r=randgen(11771),k=new Kit(),g=new T.Group();
 function terrain(x,z,w,d,height,grass,seed){
  const n=16,base=[];
  for(let i=0;i<n;i++){
   const a=i*TAU/n,f=.884+r()*.21;base.push([w*f*C(a),d*f*S(a)])
  }
  const layer=(y,s)=>base.map(p=>[x+p[0]*s,y,z+p[1]*s]);
  let bands=[[-.29,1.12],[.147,1.06],[.35,1],[height*.93,.846],[height,.79]];
  for(let j=0;j<bands.length-1;j++){
   const a=layer(...bands[j]),b=layer(...bands[j+1]);
   for(let i=0;i<n;i++){
    const l=(i+1)%n,col=j===0?0xcf9555:j===1?0xf9ce89:j===2?[0x796461,0x906e60,0xa58263,0x806861][i%4]:grass;
    k.quad(a[i],a[l],b[l],b[i],col,.58+r()*.25,1);
    if(j===3)k.tri([x,height,z],b[i],b[l],grass,.97,.94+r()*.09,.94+r()*.09);
    if(j===2&&r()<.72) k.gem(a[i][0],.32,a[i][2],.235+r()*.431,.321+r()*(height*.57),.336+r()*.293,0x84736a,i)
   }
  }
 }
 terrain(0,0,5.45,3.867,.943,0x8cad51);
 terrain(-.87,-.536,2.81,2.43,1.64,0x86a647);
 terrain(-1.234,-.718,1.997,1.691,2.025,0x95b84b);
 terrain(2.84,-1.238,1.89,1.749,1.368,0x85ae52);
 terrain(-3.78,1.26,1.35,1.35,.965,0xa7ae4c);
 tower(k,-1.21,2.005,-.7,.967);
 for(let [x,z,a,w,h,d,col,alt] of [
 [-2.4,.09,.49,.626,.597,.701,0x256478,2],[-1.04,.537,.035,.77,.752,.865,red,2],
 [.102,.234,-.22,.72,.61,.787,0xd95129,1.63],[.756,-.637,.18,.825,.81,.89,0x2a6576,1.625],
 [2.4,-1.16,.5,.75,.81,.9,0x206675,1.34],[3.32,-1.31,-.34,.71,.96,.93,0xd84126,1.34],
 [1.731,.6,.15,1.024,1.02,.98,0x28878c,.94],[2.825,.636,.36,.929,.71,1.06,red,.94],
 [3.68,.189,.57,.742,1.01,.72,0xcc4425,.94],[3.133,1.682,.495,.866,.603,.774,0x276e84,.94],
 [1.981,1.797,-.144,.806,.754,.85,red,.94],[.59,2.052,.32,.798,.817,.795,0xcf3b27,.94],
 [-.538,2.34,-.13,.862,.734,.819,0x256477,.94],[-3.837,1.18,.52,.86,.744,.864,red,.96],
 [-2.592,1.963,.56,.808,.954,.845,0xca4829,.94]]){
  k.sub(x,alt,z,a,1,()=>house(k,0,0,0,w,h,d,col,r()<.43?0xffbe71:sail))
 }
 for(let i=0;i<65;i++){
  let a=i*2.3999,rr= r(),x=C(a)*(3.66+rr*.75),z=S(a)*(2.18+rr*.724);
  if(z>.126&&x>-.82)continue;
  if(z>1.17&&x<-2.18)continue;
  tree(k,x,.898,z,.806+r()*1.04,Math.floor(r()*5))
 }
 for(const [x,z,y] of [[-2.67,-.748,1.99],[-2.15,1.03,1.58],[-1.68,.874,1.61],[.076,-1.07,1.95],[1.42,1.584,.938],[3.731,1.02,.94],[3.978,-1.287,1.33],[1.473,-1.063,.95],[-1.623,1.992,.938],[-3.04,1.415,.927]]){
  tree(k,x,y,z,1.218+r()*.78,3);tree(k,x+.259,y,z-.338,.891+r()*.63,4)
 }
 for(let i=0;i<18;i++)k.box(-.464+i*.082,.909+i*.0415,1.89-i*.05,.357,.086,.206,0xe6c47b);
 for(let j=0;j<5;j++){
  const h=j===0?1.141:j===4?.712:1;
  k.sub(-3.358+j*1.736,.011,3.12-Math.abs(j-2)*.31,(j-2)*.314,h,()=>{
   for(let l=0;l<12;l++)k.box(0,.371, .16*l,.631,.104,.149,l%2?plank:0xb76a34);
   for(let l of [0,.713,1.246,1.806])for(let s of [-1,1]){
    k.cyl(.31*s,-.056,l,.069,.074,.621,timber,7,0,0xebae57)
   }
   for(let l=0;l<6;l++)k.box(0,.924-l*.088,.131*l,.603,.114,.163,wood);
   k.box(.117,.555,1.734,.29,.28,.291,0xd88b40);k.box(.117,.555,1.734,.113,.292,.302,wood);
   k.cyl(-.131,.418,1.202,.146,.114,.323,timber,8,0,plank);
   k.cyl(-.131,.625,1.202,.132,.129,.045,brass,8)
  })
 }
 for(let i=0;i<80;i++){
  let a=TAU*r(),b=1.023+.219*r(),sz=.085+.31*r();
  if(S(a)>.28&&Math.abs(C(a))<.89)continue;
  k.gem(5.472*C(a)*b,.012,3.89*S(a)*b,sz,sz*.89,sz*.93,r()>.5?0x866a50:0x6a6561,a)
 }
 // Windmill overlooking the quay
 k.sub(3.043,1.308,-.328,.167,.743,()=>{
  k.cyl(0,0,0,.6,.341,2.56,0xffd98e,12);k.cyl(0,2.56,0,.534,0,.67,red,12);
  for(let i=0;i<3;i++)k.box(0,.41+i*.622,.554-i*.058,.14,.27,.12,timber);
  k.cyl(0,1.45,0,.554,.544,.092,timber,12)
 });
 const rotor=new Kit();
 for(let i=0;i<4;i++)rotor.sub(0,0,0,[0,0,PI*i*.5],1,()=>{
  rotor.box(0,.807,0,.059,1.56,.053,timber);
  rotor.box(.173,.968,0,.291,1.169,.033,0xffdf9a);
  for(let j=0;j<5;j++)rotor.box(.164,.406+j*.275,.023,.34,.026,.026,wood)
 });
 rotor.gem(0,0,.036,.146,.145,.116,brass);
 const rot=rotor.mesh();rot.position.set(3.112,2.938,.096);rot.rotation.y=.167;rot.scale.setScalar(.749);
 g.add(k.mesh(),rot);g.userData.rotor=rot;
 return g
}
