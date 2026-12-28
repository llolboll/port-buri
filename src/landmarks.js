import {TAU,S,C,dark,timber,plank,brass,edge,sail,flag,tree,house} from './art.js'

// Each structure is baked into the island's single vertex-colour mesh.
function ring(k,x,y,z,r,b,col,slope=0){
 const point=a=>[x+C(a)*r,y+S(a)*r*C(slope),z+S(a)*r*S(slope)]
 for(let i=0;i<24;i++)k.line(point(i*TAU/24),point((i+1)*TAU/24),b,col,5)
}
function forge(k,hue,phase){
 const iron=0x493648,ember=0xff571e
 for(let i=0;i<3;i++){
  const h=[2.5,3.8,2.1][i],x=-1.05+i*.88,z=-.44+S(phase+i)*.16
  k.cyl(x,0,z,.54,.27,h,iron,8)
  for(const u of [.22,.64,.85,.98]){
   const r=.54-.27*u+.05;k.cyl(x,h*u,z,r,r,.115,u===.85?hue:brass,8)
  }
  k.cyl(x,h+.1,z,.25,.19,.09,ember,8)
  for(let j=0;j<3;j++)k.gem(x+.09*S(j+phase),h+.16+j*.166,z,.13-.023*j,.21,.115,j===0?0xff3d00:edge)
 }
 k.box(0,.71,.18,2,1.42,1.02,0x743c41,hue)
 k.box(0,1.41,.2,2.16,.19,1.16,iron,brass)
 k.box(0,.55,.72,1.04,1.12,.06,dark)
 k.box(0,.49,.76,.76,.94,.06,ember)
 for(const i of [-1,0,1])k.box(i*.22,.54,.83,.07,1.06,.08,iron)
 for(let i=0;i<5;i++)k.cyl(-1.1+i*.55,1.49,.66,.095,.095,.2,brass,6)
 k.box(0,.01,1.07,.59,.1,.76,ember,edge)
}
function windmill(k,hue,phase){
 k.cyl(0,0,0,.91,.51,2.55,sail,10)
 for(let i=0;i<3;i++)k.cyl(0,.11+i*1.12,0,.92-i*.17,.92-i*.17,.115,timber,10)
 k.cyl(0,2.52,0,.89,.09,1.02,hue,12)
 k.gem(0,3.55,0,.15,.23,.15,brass)
 k.box(0,.42,.851,.49,.85,.14,timber)
 k.box(0,.42,.93,.35,.69,.067,plank)
 for(const x of [-.345,.345])k.box(x,1.57,.601,.2,.37,.11,0x336781)
 for(let j=0;j<4;j++)k.sub(0,2.29,.89,[0,0,.37+.31*phase+TAU*j/4],1,()=>{
  k.box(0,.85,0,.085,1.7,.11,timber)
  k.box(.203,1.129,0,.389,1.09,.046,sail)
  k.box(.206,1.619,.011,.41,.13,.06,hue)
  for(let i=0;i<4;i++)k.box(.21,.57+.31*i,.05,.41,.035,.047,brass)
 })
 k.gem(0,2.29,.99,.212,.212,.19,brass)
}
function temple(k,hue){
 const lapis=0x256690
 for(let i=0;i<8;i++){
  const w=2.76-.252*i
  k.box(0,.161+i*.312,-.14,w,.321,w*.77,i===5?lapis:0xe6a24f,0xffdb8b)
 }
 k.box(0,2.79,-.14,.91,.76,.81,sail)
 k.box(0,3.238,-.14,1.24,.17,1.05,lapis,brass)
 k.cyl(0,3.3,-.14,.71,0,.57,hue,4,.78)
 for(let i=0;i<10;i++)k.box(0,.119+i*.239,1.31-i*.104,.71,.247,.25,i===9?brass:0xffd692)
 for(const sign of [-1,1]){
  const x=sign*1.15
  k.box(x,.97,.99,.3,1.94,.3,0xffc971)
  k.box(x,1.84,.99,.34,.15,.34,lapis)
  k.cyl(x,1.94,.99,.22,0,.53,brass,4,.785)
  k.gem(x,1.18,1.149,.068,.36,.069,lapis)
 }
}
function stars(k,hue,phase){
 const night=0x2e3362,glow=0x71edff
 k.cyl(0,0,0,1.16,1.05,.32,night,12)
 k.cyl(0,.32,0,.99,.95,1.32,sail,12)
 for(let j=0;j<10;j++)k.sub(0,0,0,j*TAU/10,1,()=>{
  k.box(0,.951,.96,.243,.833,.08,night)
  k.box(0,1.012,1.01,.108,.54,.04,glow)
 })
 k.cyl(0,1.63,0,1.16,1.13,.14,brass,12)
 k.cyl(0,1.77,0,1.1,.884,.45,hue,12)
 k.cyl(0,2.22,0,.884,.254,.398,hue,12)
 k.cyl(0,2.6,0,.25,.11,.986,brass,8)
 k.gem(0,3.57,0,.47,.68,.47,glow)
 ring(k,0,3.57,0,1.1,.059,edge,.24)
 ring(k,0,3.57,0,.96,.046,brass,1.15)
 k.gem(C(phase)*1.1,3.57+S(phase)*1.1,S(phase)*.24,.156,.156,.156,0xff8585)
}
const builds=[forge,windmill,temple,stars]
export function landmark(k,t,hue,rnd){
 const shrine=t.type==='wonder',g=t.g,phase=t.i%3
 const dx=shrine?0:phase===0?.73:-.72
 k.sub(dx,.762,-.403,shrine?-.12:.12*phase,shrine?1.13:.78+.067*phase,()=>builds[g-8](k,hue,phase))
 if(!shrine)k.sub(dx>0?-.92:.97,.76,.33,dx*.46,.94,()=>house(k,0,0,0,1.28,1.09,1.04,hue,sail))
 for(let i=0;i<7;i++){
  const a=TAU*i/7+.14,x=2.04*C(a),z=1.34*S(a)-.11,h=.789+.68*rnd()
  if(g===9){
   if(i!==2)tree(k,x,.75,z,h+.55,i%3)
   for(let j=0;j<4;j++)k.gem(x+.174*S(j*1.7),.858,z+C(j*1.7)*.23,.081,.159,.079,j%2?sail:0xf18a46)
  }else if(g===10){
   k.gem(x,.72,z,h*.23,h*.29,h*.31,0xc17a35)
   k.gem(x+.196,.77,z,h*.12,h*.18,.12,0xffb937)
  }else{
   k.gem(x,.66,z,h*.351,h*.574,h*.32,g===8?0x443545:0x544da4)
   k.gem(x-.088,.88,z+.12,h*.148,h*.631,h*.136,g===8?0xf98133:0xacfffc)
  }
 }
 if(shrine){
  for(const side of [-1,1]){
   k.cyl(1.69*side,.76,.31,.069,.069,1.74,timber,6)
   flag(k,1.69*side,2.43,.31,.62,.44,hue)
  }
  k.cyl(0,.76,1.41,.41,.36,.29,brass,8)
  k.gem(0,1.32,1.41,.227,.403,.227,edge)
 }
}
