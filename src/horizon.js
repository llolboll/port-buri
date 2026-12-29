import * as T from 'three'
import {Kit,lit,randgen,S,C,TAU} from './art.js'

// The sky and the mountain silhouettes only appear when the horizon is in shot.
// Kept separate from the overhead scene so the normal render pass is unchanged.
const skyVert=`
varying vec3 ray;
void main(){
 ray=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const skyFrag=`
varying vec3 ray;
uniform float night;
uniform float storm;
void main(){
 vec3 d=normalize(ray);
 float h=max(0.,d.y);
 vec3 sun=normalize(vec3(-.57,.32,-.86));
 float v=max(dot(d,sun),0.);
 vec3 sky=mix(vec3(.94,.918,.803),vec3(.39,.8,.966),smoothstep(-.04,.245,h));
 sky=mix(sky,vec3(.075,.373,.77),smoothstep(.2,.82,h));
 sky+=pow(v,5.)*vec3(.185,.085,.013);
 sky=mix(sky,vec3(.32,.43,.582)+.29*(1.-h),storm*.81);
 sky=mix(sky,vec3(.35,.25,.5)*(1.-h)+vec3(.061,.098,.25),night*.9);
 sky+=vec3(.344,.233,.125)*pow(v,92.);
 sky=mix(sky,vec3(1.,.992,.839),smoothstep(.99845,.9989,v));
 float rim=exp(-abs(d.y)*48.);
 sky=mix(sky,vec3(.77,.883,.884),rim*.96);
 gl_FragColor=vec4(sky,1.);
}`

function clouds(){
 const k=new Kit(),r=randgen(55226)
 for(let i=0;i<32;i++){
  const a=TAU*(i+r()*.5)/32,sc=.55+r()*.99
  k.sub(S(a)*111,9+(i%3)*10+r()*15,C(a)*111,a,sc,()=>{
   const base=0xecf6ff
   for(let j=0;j<7;j++){
    const x=(j-3)*2.86,y=r()*3.36
    k.gem(x,y,r()*2,4.7+r()*2,1.9+r()*(j%3===0?2:4.4),3.7,base,r())
   }
   k.gem(.5,0,.7,13,1.63,3.8,0xd7e9f4)
  })
 }
 const m=k.mesh(lit,false)
 m.material=lit.clone();m.material.fog=false;m.receiveShadow=false
 return m
}
function headlands(){
 const k=new Kit(),r=randgen(17930)
 for(let j=0;j<20;j++){
  const a=TAU*(j+r()*.4)/20
  k.sub(S(a)*85,-.23,C(a)*85,a,.44+r()*.78,()=>{
   const h=4+r()*8
   for(let i=-1;i<=1;i++)k.gem(i*6,0,r()*5,8+r()*4,Math.max(3,h-3*Math.abs(i)),5+r()*4,i?0x599297:0x427e91,r()*.7)
   if(j%3===0)k.gem(.3,h*.75,.1,2.1,h*.31,2,0xe6f3fd)
  })
 }
 const m=k.mesh(lit,false)
 m.material=lit.clone();m.material.fog=false;m.receiveShadow=false
 return m
}
export function horizon(w){
 const group=new T.Group()
 const mat=new T.ShaderMaterial({vertexShader:skyVert,fragmentShader:skyFrag,side:T.BackSide,depthWrite:false,
  uniforms:{night:w.water.material.uniforms.night,storm:w.water.material.uniforms.storm}})
 const dome=new T.Mesh(new T.SphereGeometry(160,32,14),mat)
 dome.renderOrder=-2000
 const cloud=clouds(),hills=headlands()
 // A dedicated sea shares all textures and the live tide uniforms. Its grid
 // stays aligned to world units as the camera travels past the horizon.
 const seaMat=w.water.material.clone()
 seaMat.uniforms=w.water.material.uniforms
 seaMat.fragmentShader=seaMat.fragmentShader.replace('gl_FragColor=vec4(col,1.);',
  'float dist=length(pos.xz-cameraPosition.xz);col=mix(col,vec3(.77,.883,.884),smoothstep(24.,94.,dist));gl_FragColor=vec4(col,1.);')
 const ocean=new T.Mesh(new T.PlaneGeometry(224,224,182,182),seaMat)
 ocean.rotation.x=-Math.PI*.5
 group.add(dome,cloud,hills)
 group.visible=ocean.visible=false
 w.scene.add(group,ocean)
 const fog=new T.Fog(0xc3e1e9,19,91)
 return {group,cloud,ocean,fog,position(p,t){
  group.position.set(p.x,0,p.z);cloud.rotation.y=t*.0031
  const grid=224/182
  ocean.position.set(Math.round(p.x/grid)*grid,0,Math.round(p.z/grid)*grid)
 }}
}
