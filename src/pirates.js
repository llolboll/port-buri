import * as T from 'three'
import {Kit,PI,TAU,S,C,dark,brass,edge,sail,timber} from './art.js'
import {PIRATES,skinId} from './crews.js'

const ink=0x171929,navy=0x1d2541,white=0xfff9df,leaf=0x46ffe3
const teams=[0xf64e4a,0x1ac9ea,0xffbb1d]
const sides=[-1,1]

// Faceted volumes are baked into the body mesh. Feet and hands animate independently.
function oval(k,x,y,z,w,h,d,c,n=9){
 const ring=(a,b)=>Array.from({length:n},(_,i)=>[x+w*C(i*TAU/n)*a,y+h*b,z+d*S(i*TAU/n)*a])
 let a=ring(.38,-.94)
 for(const [f,v] of [[.88,-.54],[1,.09],[.83,.61],[.36,.96]]){
  const b=ring(f,v)
  for(let j=0;j<n;j++){
   const l=(j+1)%n
   k.quad(a[j],a[l],b[l],b[j],c,.85+v*.12,1)
   if(v<-.5)k.tri(a[j],a[l],[x,y-h,z],c,.73)
   if(v>.9)k.tri(b[j],b[l],[x,y+h,z],c)
  }
  a=b
 }
}
function feather(k,x,y,z,d,c,accent){
 k.sub(x,y,z,[0,.02,-d*.61],1,()=>{
  k.line([0,0,0],[d*.068,.562,-.11],.016,edge,4,.008)
  for(let i=0;i<7;i++){
   const v=i/7,b=(i+1)/7,r=(.5+.5*S(v*PI))*.128
   for(const e of sides){
    const l=[d*.068*v,v*.55,-.11*v],h=[d*.068*b,b*.55,-.11*b]
    k.quad(l,[l[0]+r*e,v*.55+.092,-.11*v-.072],[h[0]+r*e*.82,b*.55+.088,-.11*b-.072],h,i>4?accent:c,e===1?.92:.72,1.12)
   }
  }
  k.tri([-.046,.52,-.126],[.135*d,.72,-.155],[.097,.53,-.115],accent)
 })
}
function crest(k,x,y,z,c){
 k.sub(x,y,z,0,1,()=>{
  for(const d of sides){
   k.line([-.13*d,-.1,.003],[.13*d,.07,.003],.014,c)
   k.gem(-.13*d,-.1,.003,.035,.034,.021,c)
  }
  oval(k,0,.025,.02,.104,.083,.047,c,8)
  k.box(0,-.045,.027,.117,.077,.047,c)
  for(const d of sides)k.gem(.043*d,.019,.067,.028,.03,.01,ink)
 })
}
function tricorn(k,hue,trim,band,ghost){
 k.cyl(0,1.46,0,.522,.476,.289,hue,14)
 k.cyl(0,1.55,0,.534,.514,.099,band,14)
 const brim=(t,off)=>Array.from({length:24},(_,j)=>{
  const a=j*TAU/24,f=.54+.17*(1-S(3*a))*.5
  return [(f+t*.095)*S(a),1.473+off+t*(.24+.15*C(3*a)),(f+t*.064)*C(a)]
 })
 for(let j=0;j<24;j++){
  const l=(j+1)%24
  let a=brim(0,0),b=brim(1,0),c=brim(1,.044)
  k.quad(a[j],a[l],b[l],b[j],hue,.69,1)
  k.quad(b[j],b[l],c[l],c[j],trim)
 }
 if(!ghost)crest(k,0,1.693,.738,white)
 else k.gem(0,1.692,.737,.109,.15,.058,leaf)
}
function headwear(k,i,p){
 const {hue,hair}=p
 if(i===0){
  tricorn(k,navy,brass,hue,false)
  feather(k,-.317,1.52,-.115,-1,0xc32033,0xff6345)
  k.cyl(0,1.417,.014,.489,.489,.103,hue,13)
 }else if(i===1){
  for(const d of sides){
   for(let j=0;j<4;j++)oval(k,d*(.405+.048*S(j)),1.41-j*.158,-.085-.067*j,.184,.198,.203,j%2?hair:0xf84a24,7)
   k.gem(.56*d,1.53,.014,.206,.167,.195,hair)
  }
  oval(k,0,1.533,-.084,.525,.38,.54,hue)
  k.cyl(0,1.411,.012,.516,.523,.122,hue,14)
  k.cyl(0,1.422,.012,.524,.536,.026,brass,14)
  for(let j=-2;j<=2;j++)k.gem(j*.167,1.498,.539-.032*j*j,.042,.042,.022,white)
  for(const d of sides)k.line([.4,1.585,0],[.82,1.546+.23*d,-.16],.116,hue,5,.029)
  oval(k,.523,1.59,0,.157,.143,.162,hue)
  k.gem(-.225,1.382,.445,.164,.109,.125,hair)
  k.gem(-.319,1.362,.397,.106,.183,.09,0xff6935)
 }else if(i===2){
  oval(k,0,1.39,-.204,.576,.574,.53,0x245985,11)
  oval(k,0,1.668,.08,.546,.295,.609,hue,12)
  oval(k,0,1.514,.169,.527,.109,.529,white,11)
  k.shape([[-.063,1.854,.269],[-.063,1.851,-.312],[-.063,2.218,-.284]],[[.062,1.874,.269],[.062,1.851,-.312],[.062,2.218,-.284]],0x235887,hue)
  for(const d of sides){
   k.gem(d*.537,1.51,-.186,.331,.089,.196,hue)
   oval(k,d*.369,1.704,.486,.091,.102,.069,ink,8)
   k.gem(d*.356,1.747,.55,.033,.039,.021,white)
   for(let j=0;j<3;j++){
    const a=(j+.5)*.352
    k.cyl(d*.51*S(a),1.326+j*.01,.164+.519*C(a),.002,.073,.164,white,5)
   }
  }
 }else if(i===3){
  for(const d of sides){
   for(let j=0;j<6;j++){
    const a=.418+.046*S(j*1.52)
    oval(k,a*d,1.41-.134*j,-.015+.025*j,.148-.01*j,.152,.135,j%2?0xa586dd:hair,7)
   }
   k.cyl(.475*d,.712,.12,.099,.098,.067,brass,8)
  }
  feather(k,.288,1.492,-.12,1,0x16b8c2,leaf)
  feather(k,.368,1.47,-.164,1,0x7143aa,0xff9aff)
  tricorn(k,hue,0xffcd6b,0x37275c,true)
  for(let j=0;j<3;j++)k.gem(-.258+j*.156,1.419+j*.035,.437,.15,.122,.106,hair)
 }else if(i===4){
  oval(k,0,1.526,-.068,.55,.413,.535,0xa84925)
  k.cyl(0,1.446,0,.563,.553,.156,timber,14)
  k.cyl(0,1.424,0,.557,.564,.033,brass,14)
  for(const d of sides){
   k.line([d*.422,1.311,.008],[d*.571,1.31,.008],.18,timber,10)
   k.line([d*.56,1.31,.008],[d*.619,1.31,.008],.142,brass,10)
   k.line([d*.195,1.61,.326],[d*.195,1.61,.542],.186,brass,11)
   k.line([d*.195,1.61,.539],[d*.195,1.61,.564],.141,0x224b61,11)
   k.line([d*.195-.054,1.671,.568],[d*.195+.049,1.602,.568],.029,0x51e9ec,5)
   k.box(d*.218,1.866,-.127,.071,.056,.288,brass)
  }
  k.cyl(0,1.898,-.073,.148,.119,.105,brass,10)
 }else{
  tricorn(k,0x2d1f48,leaf,0x9256c6,false)
  for(let a=-2;a<=2;a++)k.gem(a*.181,1.827,-.199,.186,.33+.091*C(a*4),.15,a%2?0x279c8e:0x63e9bd)
  k.cyl(0,1.409,0,.49,.5,.122,0x733773,14)
 }
}
function head(k,i,p){
 const {skin,hair}=p
 oval(k,0,1.31,-.1,.481,.471,.447,hair)
 k.cyl(0,.881,.04,.281,.432,.172,skin,14)
 k.cyl(0,1.053,.04,.432,.458,.403,skin,14)
 for(const d of sides){
  oval(k,d*.433,1.182,.096,.088,.123,.093,skin,7)
  const x=d*.174
  if(i===0&&d===-1){
   k.line([-.436,1.424,.247],[.149,1.104,.49],.036,ink)
   oval(k,x,1.206,.472,.132,.132,.063,ink)
   k.gem(x,1.206,.532,.045,.055,.012,brass)
  }else if(i===5){
   oval(k,x,1.204,.441,.132,.151,.067,navy)
   k.gem(x,1.201,.511,.055,.086,.028,leaf)
  }else{
   oval(k,x,1.204,.447,.066,.094,.035,ink,8)
   k.gem(x-.014,1.238,.484,.019,.027,.014,white)
   k.line([d*.085,1.316,.491],[d*.259,1.361,.421],.029,hair,5,.021)
   if(i===1||i===3){
    k.line([x,1.263,.461],[x+.094*d,1.294,.441],.022,ink,5,.008)
    k.gem(.264*d,1.095,.404,.068,.035,.035,0xf56b5d)
   }
  }
  if(i===1||i===3||i===0&&d===1){
   for(let j=0;j<8;j++){
    const a=TAU*j/8,b=a+TAU/8
    k.line([.461*d+C(a)*.075,1.034+S(a)*.098,.213],[.461*d+C(b)*.075,1.034+S(b)*.098,.213],.021,edge,5)
   }
  }
 }
 if(i===5){
  k.gem(0,1.115,.49,.038,.045,.032,ink)
  k.box(0,1.02,.413,.363,.075,.05,navy)
  for(let j=-2;j<3;j++)k.box(.065*j,1.034,.444,.05,.058,.029,white)
 }else if(i===0||i===4){
  oval(k,0,.953,.206,.406,.215,.267,hair)
  for(let j=-2;j<=2;j++){
   const h=i===0?.261:.105
   k.gem(.132*j,.938+.024*Math.abs(j),.345-.013*j*j,.163,h-.021*Math.abs(j),.15,j%2?hair:i===0?0xc64318:0x763e21)
  }
  for(const d of sides){
   k.line([0,1.086,.468],[.263*d,1.038,.452],.074,hair,7,.096)
   k.line([.253*d,1.034,.455],[.401*d,1.136,.376],.092,hair,7,.013)
  }
  oval(k,0,1.123,.503,.085,.061,.084,skin,7)
 }else{
  k.line([-.068,1.04,.462],[.061,1.044,.462],.021,ink)
  k.line([.05,1.044,.465],[.115,1.079,.454],.02,ink,5,.01)
  if(i===2)k.box(0,1.025,.456,.194,.039,.033,white)
 }
 headwear(k,i,p)
}

export function pirate(id,skin,preview=false){
 const i=skinId(skin,id),p=PIRATES[i],colour=preview?p.hue:teams[id]
 const root=new T.Group(),body=new T.Group(),k=new Kit(),arm=[],feet=[]
 root.add(body)
 k.cyl(0,.315,0,.269,.352,.53,colour,10)
 k.cyl(0,.329,0,.284,.297,.159,navy,10)
 k.box(0,.409,.288,.171,.128,.045,edge)
 k.box(0,.409,.32,.11,.064,.021,timber)
 k.cyl(0,.492,0,.313,.32,.072,p.hue,12)
 for(const d of sides){
  k.line([d*.251,.819,.203],[d*.081,.548,.304],.059,navy,5,.025)
  k.line([d*.214,.819,.232],[d*.062,.553,.316],.018,edge,4,.008)
  k.cyl(d*.331,.735,0,.153,.143,.08,brass,8)
  for(let j=0;j<3;j++)k.gem(.109*d,.542+j*.085,.293,.026,.027,.032,edge)
 }
 k.cyl(0,.778,.024,.293,.362,.124,i===5?0x713579:sail,12)
 k.gem(0,.784,.365,.105,.133,.059,edge)
 k.gem(0,.781,.401,.071,.077,.049,i===5?leaf:p.hue)
 k.gem(-.03,.82,-.36,.3,.203,.151,p.hue)
 k.tri([-.082,.878,-.377],[.408,.785,-.928],[.178,.588,-.804],colour)
 head(k,i,p)
 body.add(k.mesh())
 for(const d of sides){
  const a=new Kit()
  a.cyl(0,-.256,0,.133,.143,.316,colour,8)
  a.cyl(0,-.293,0,.144,.146,.094,navy,8)
  a.cyl(0,-.249,0,.148,.148,.037,brass,8)
  a.gem(0,-.373,.043,.144,.148,.153,p.skin)
  const am=a.mesh()
  am.position.set(d*.352,.808,0);arm.push(am);body.add(am)
  const f=new Kit()
  f.cyl(0,-.329,0,.122,.125,.329,navy,8)
  f.box(0,-.339,.065,.247,.18,.341,timber)
  f.cyl(0,-.232,0,.136,.14,.036,brass,8)
  const ft=f.mesh()
  ft.position.set(d*.154,.433,0);feet.push(ft);body.add(ft)
 }
 return {root,body,arm,feet}
}
