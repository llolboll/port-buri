import {SAILS} from './crews.js'
import * as T from 'three'
import {Kit,paint,PI,TAU,S,C,timber,brass,edge,flag,randgen} from './art.js'
const hull=0x613124,iron=0x35405c,rope=0xffdea3,oak=0xba5e2e
function hoop(k,x,y,z,r,w,col){
 const pt=u=>[x+r*S(u),y+r*C(u),z]
 for(let i=0;i<32;i++)k.line(pt(i*TAU/32),pt((i+1)*TAU/32),w,col,7)
}
function wheel(){
 const k=new Kit()
 for(let j=0;j<8;j++){
  const a=j*PI/4
  k.sub(0,0,0,[0,0,a],1,()=>{
   k.cyl(0,.044,0,.026,.016,.27,oak,7)
   k.cyl(0,.233,0,.021,.027,.063,brass,8)
   k.cyl(0,.301,0,.018,.024,.094,hull,9)
   k.gem(0,.402,0,.031,.038,.03,brass)
  })
 }
 hoop(k,0,0,0,.299,.028,hull)
 hoop(k,0,0,.019,.3,.012,brass)
 k.line([0,0,-.076],[0,0,.039],.103,brass,12)
 k.line([0,0,.04],[0,0,.055],.082,iron,12)
 k.gem(0,0,.057,.032,.032,.018,edge)
 return k.mesh(paint,false)
}
function lantern(k,x,y,z){
 k.cyl(x,y,z,.077,.079,.095,iron,6)
 k.cyl(x,y+.094,z,.077,.085,.184,0xffcb58,6)
 for(let j=0;j<6;j++){
  const a=TAU*j/6
  k.cyl(x+.08*C(a),y+.08,z+.08*S(a),.008,.009,.222,iron,5)
 }
 k.cyl(x,y+.278,z,.11,.036,.088,iron,6)
 k.gem(x,y+.362,z,.027,.039,.027,edge)
}
export function quarterdeck(color,gun=false,sail=0){
 const k=new Kit(),r=randgen(6255634)
 const width=z=>.895-.37*Math.pow(Math.max(0,-z)/2.39,3)
 for(let i=0;i<27;i++){
  const z=1.1-.13*i
  k.box(0,.456,z,2*width(z),.13,.124,[0xd28a4c,0xcf7942,0xc96b37,0xe29b59][Math.floor(r()*4)])
  for(const d of [-1,1])k.cyl((width(z)-.108)*d,.518,z,.014,.014,.007,iron,5)
 }
 for(const d of [-1,1]){
  let old
  for(let i=0;i<8;i++){
   const z=1.08-.48*i,x=d*width(z),y=.898+.22*(i/7)**3
   k.box(x,(y+.35)*.5,z,.098,y-.35,.096,hull)
   k.box(x,y-.05,z,.118,.053,.133,brass)
   if(old){
    const [u,h,v]=old
    for(const [dy,w,c] of [[0,.068,oak],[.044,.02,edge],[-.236,.047,color]]){
     k.line([x,y+dy,z],[u,h+dy,v],w,c,6)
    }
    const a=[x,.29,z],b=[u,.29,v]
    k.quad(a,b,[u,h-.22,v],[x,y-.22,z],hull)
    k.quad([x,y-.174,z],[u,h-.174,v],[u,h-.047,v],[x,y-.047,z],color)
   }
   old=[x,y,z]
   if(i===5)lantern(k,x,y+.055,z)
  }
  k.line([d*.918,.878,-.976],[d*.835,3.8,1.323],.016,rope,5)
  k.line([d*.626,1.086,-2.14],[d*.825,3.8,1.323],.013,rope,5)
  k.line([d*.97,.83,-.642],[d*.825,3.8,1.323],.063,timber,8)
  k.line([d*.98,.95,-.635],[d*.915,3.57,1.586],.057,color,6)
  k.line([d*.332,.53,.9],[d*.572,1.02,1.1],.044,brass,6)
 }
 k.box(0,.746,-2.317,1.148,.55,.092,hull)
 k.box(0,1.04,-2.317,1.16,.116,.153,color,brass)
 k.box(0,.749,1.09,1.775,.54,.092,oak)
 k.box(0,1.053,1.09,1.842,.077,.146,brass)
 k.cyl(0,.524,.879,.142,.118,4.76,timber,10)
 for(let j=0;j<7;j++)k.cyl(0,1.28+j*.091,.879,.154,.154,.079,rope,10)
 const root=new T.Group()
 if(gun){
  k.box(0,.65,-1.257,1,.28,1.5,iron)
  k.line([0,.944,-.61],[0,.944,-2.52],.237,iron,14,.187)
  for(const z of [-.764,-1.211,-2.466])k.line([0,.944,z],[0,.944,z-.079],z>-1.5?.249:.222,brass,14)
  k.gem(0,1.198,-2.469,.027,.057,.043,color)
 }else{
  k.cyl(0,.51,-1.057,.068,.071,.393,iron,8)
  const helm=wheel();helm.position.set(0,.877,-.96);root.add(helm);root.userData.wheel=helm
  k.cyl(.55,1.048,-2.313,.019,.016,.756,brass,7)
  flag(k,.55,1.762,-2.313,.4,.236,sail?SAILS[sail].flag:color)
  if(sail===1){
   k.gem(.701,1.659,-2.258,.051,.056,.023,0xffefd3)
   k.line([.662,1.573,-2.257],[.75,1.618,-2.257],.009,edge,4)
   k.line([.665,1.624,-2.257],[.741,1.571,-2.257],.009,edge,4)
  }else if(sail===2){
   flag(k,.55,1.681,-2.297,.381,.066,0xffefd3)
  }else if(sail===3)k.gem(.689,1.638,-2.253,.074,.091,.028,0x184665)
 }
 root.add(k.mesh(paint,false))
 root.visible=false
 return root
}
// Two small sleeves and leather gloves, attached to the eye camera.
export function gloves(color,person){
 return [-1,1].map(d=>{
  const k=new Kit()
  k.line([0,-.126,.04],[0,.009,-.092],.047,color,8,.041)
  k.line([0,-.019,-.073],[0,.005,-.098],.044,brass,9)
  k.line([0,-.045,-.044],[0,-.022,-.072],.045,person.hue,9)
  k.gem(-d*.015,-.007,-.048,.019,.016,.019,edge)
  k.line([0,.005,-.098],[0,.066,-.15],.045,person.name==='Морок'?0x378983:hull,9,.039)
  k.gem(-d*.034,.024,-.122,.023,.032,.021,person.skin)
  for(let i=0;i<4;i++)k.line([d*(i-1.5)*.017,.053,-.132],[d*(i-1.5)*.017,.074,-.162],.011,person.skin,5)
  return k.mesh(paint,false)
 })
}
