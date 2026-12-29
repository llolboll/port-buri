// Render the real tournament pieces into small transparent portrait sprites.
import * as T from 'three'
import {pirate} from '../src/pirates.js'
import {PIRATES,SAILS} from '../src/crews.js'
import {ship} from '../src/art.js'
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene()
scene.add(new T.HemisphereLight(0xfffaff,0xacc6df,1.82))
function light(color,p,x,y,z){
 const m=new T.DirectionalLight(color,p)
 m.position.set(x,y,z);scene.add(m)
}
light(0xffeed9,2.1,1.8,4,3.8)
light(0xbdeeff,2.45,-2,2,-3)
light(0xfbabb2,.65,-2,-1,.3)
function paint(isBoat,i){
 const n=isBoat?268:344
 renderer.setSize(n,n)
 const model=isBoat?ship(0xe44035,0,true,i):pirate(0,i,true).root
 const w=isBoat?2.068:1.027,y=isBoat?1.569:1.291
 const camera=new T.OrthographicCamera(-w,w,w,-w,.05,30)
 if(isBoat)camera.position.set(4.95,4.52,6.52)
 else camera.position.set(1.66,2.03,6.53)
 camera.lookAt(isBoat?.22:0,y,0)
 if(!isBoat)model.rotation.z=-.048
 scene.add(model)
 renderer.render(scene,camera)
 const url=renderer.domElement.toDataURL('image/webp',.94)
 scene.remove(model)
 model.traverse(o=>o.geometry?.dispose())
 return url
}
window.paintAll=()=>{
 const images={}
 PIRATES.forEach((p,i)=>images['portrait'+i]=paint(false,i))
 SAILS.forEach((p,i)=>images['vessel'+i]=paint(true,i))
 renderer.dispose()
 return images
}
