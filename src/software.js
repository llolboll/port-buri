import * as T from 'three'

// Keep the normal WebGL path intact. Some browsers expose the WebGL classes
// while refusing all contexts, so the test is on an actual drawing surface.
export function graphics(world,canvas){
 const forced=new URLSearchParams(location.search).get('graphics')==='cpu'
 if(!forced){
  try{
   const context=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
   if(context){
    const graphics=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
    document.body.dataset.graphics='webgl2'
    return graphics
   }
  }catch(error){console.warn('WebGL 2 недоступен',error)}
 }
 // If GL failed after allocating the context, that canvas can't become a 2D
 // canvas. Place the new surface underneath and retain the original input target.
 let surface=canvas,ctx=canvas.getContext('2d',{alpha:false})
 if(!ctx){
  surface=document.createElement('canvas')
  surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  canvas.before(surface);canvas.style.opacity=0
  ctx=surface.getContext('2d',{alpha:false})
 }
 if(!ctx)throw Error('Canvas 2D недоступен')
 document.body.dataset.graphics='cpu'
 return new SoftwareRenderer(world,surface,ctx)
}

const encode=new Uint8Array(4096)
for(let i=0;i<4096;i++){
 const c=i/4095
 encode[i]=Math.round(255*(c<.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055))
}
const rgb=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r
const channel=x=>encode[Math.min(4095,Math.max(0,x*4095|0))]
const mix=(a,b,t)=>0xff000000|(((a&0xff00ff)*(256-t)+(b&0xff00ff)*t)>>>8&0xff00ff)|(((a&0xff00)*(256-t)+(b&0xff00)*t)>>>8&0xff00)
const seaColors=new Uint32Array(256)
for(let i=0;i<256;i++){
 const shallow=Math.max(0,(168-i)/93),surf=Math.max(0,1-Math.abs(79-i)/7)
 seaColors[i]=mix(mix(rgb(11,102,146),rgb(42,210,203),Math.min(256,shallow*255)|0),rgb(202,255,234),Math.min(242,Math.max(0,shallow-1)*180+surf*141)|0)
}

// Flat-shaded triangle rasterizer for the same Three scene, including the
// perspective camera, moving actors, instanced tile fields and coloured sails.
class SoftwareRenderer {
 constructor(world,canvas,ctx){
  this.world=world;this.canvas=canvas;this.ctx=ctx;this.software=true
  this.shadowMap={enabled:false}
  this.vp=new T.Matrix4();this.view=new T.Matrix4();this.frustum=new T.Frustum()
  this.worldMatrix=new T.Matrix4();this.instance=new T.Matrix4()
  this.tint=new T.Color();this.screen=new T.Vector3()
  this.buf=new Float32Array(0);this.clipped=new Float64Array(12)
  this.static=[];this.actors=[];this.overlay=[];this.effects=[]
  this.fixedCamera=new T.Matrix4();this.fixedObjects=[]
 }
 setClearColor(){}
 setPixelRatio(ratio){this.ratio=ratio}
 setSize(w,h){
  const budget=[340000,665000,1210000][this.world.hq]||665000
  const factor=Math.min(this.ratio,Math.sqrt(budget/Math.max(1,w*h)))
  const width=Math.max(1,Math.round(w*factor)),height=Math.max(1,Math.round(h*factor))
  if(width===this.width&&height===this.height)return
  this.width=this.canvas.width=width;this.height=this.canvas.height=height
  this.image=this.ctx.createImageData(width,height)
  this.pixels=new Uint32Array(this.image.data.buffer)
  this.z=new Float32Array(width*height)
  this.fixedPixels=new Uint32Array(width*height);this.fixedZ=new Float32Array(width*height)
  this.cached=false
 }
 render(scene,camera){
  scene.updateMatrixWorld()
  if(!camera.parent)camera.updateMatrixWorld()
  this.camera=camera;this.fog=scene.fog
  const vp=this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  this.frustum.setFromProjectionMatrix(vp)
  const p=camera.projectionMatrix.elements
  this.perspective=!!camera.isPerspectiveCamera
  this.fx=p[0]*this.width*.5;this.fy=-p[5]*this.height*.5
  this.cx=(1-p[8]+p[12])*this.width*.5-.5;this.cy=(1+p[9]-p[13])*this.height*.5-.5
  this.static.length=this.actors.length=this.overlay.length=this.effects.length=0
  scene.traverseVisible(obj=>{
   const mat=obj.material
   if(!mat||!mat.visible||mat.isShaderMaterial||mat.opacity<.01)return
   if(obj.isSprite||mat.map){this.effects.push(obj);return}
   if(!obj.isMesh||(!obj.isInstancedMesh&&obj.frustumCulled&&!this.frustum.intersectsObject(obj)))return
   if(mat.transparent)this.overlay.push(obj)
   else if(!obj.matrixAutoUpdate&&this.world.mode==='board')this.static.push(obj)
   else this.actors.push(obj)
  })
  // The terrain and chart do not change between moves. Reuse depth as well
  // as colour, so moving ships correctly pass behind rocks and buildings.
  const key=this.world.arch,sea=this.world.water.material.uniforms
  const weather=sea.storm.value+2*sea.night.value
  const fixed=this.static.length>0&&!this.perspective&&!this.world.moving
  if(fixed&&this.cached&&this.arch===key&&this.weather===weather&&this.fixedCamera.equals(vp)&&this.static.length===this.fixedObjects.length&&this.static.every((o,i)=>o===this.fixedObjects[i])){
   this.pixels.set(this.fixedPixels);this.z.set(this.fixedZ)
  }else{
   this.background(camera,sea)
   for(const obj of this.static)this.drawObject(obj)
   if(fixed){
    this.fixedPixels.set(this.pixels);this.fixedZ.set(this.z)
    this.arch=key;this.fixedCamera.copy(vp);this.weather=weather;this.fixedObjects=this.static.slice()
   }
   if(!fixed)this.fixedObjects.length=0
   this.cached=fixed
  }
  for(const obj of this.actors)this.drawObject(obj)
  for(const obj of this.overlay)this.drawObject(obj)
  for(const obj of this.effects)this.glow(obj)
  this.ctx.putImageData(this.image,0,0)
  this.shadowMap.needsUpdate=false
 }
 // Intersect camera rays with the ocean. The same shoreline distance texture
 // as the shader is used, so shallow water stays attached to each island.
 background(cam,sea){
  const w=this.width,h=this.height,depth=this.z,out=this.pixels
  const m=cam.matrixWorld.elements,fp=this.perspective
  const atlas=sea.atlas.value>0&&sea.shore.value.image,span=sea.shoreSpan.value
  const tex=sea.sea.value.image,noise=tex.data,side=tex.width,shore=atlas?.data,n=atlas?.width
  const tint=Math.min(175,sea.night.value*105+sea.storm.value*65)|0
  const haze=rgb(192,225,230),dark=rgb(11,29,71)
  const dx=-this.cx/this.fx,shift=this.world.time*3|0
  for(let y=0;y<h;y++){
   const start=y*w,dy=(y-this.cy)/this.fy
   const gap=fp?m[5]*dy-m[9]:-m[9]
   if(gap>=-.00001){
    const sky=mix(rgb(75,159,230),rgb(229,240,223),Math.max(0,256-gap*465)|0)
    out.fill(mix(sky,dark,tint),start,start+w);depth.fill(-1e8,start,start+w);continue
   }
   const d=fp?-m[13]/gap:-(m[13]+dy*m[5])/gap
   const f=fp?d:1
   let x=m[12]+(dx*m[0]+dy*m[4])*f-d*m[8],z=m[14]+(dx*m[2]+dy*m[6])*f-d*m[10]
   const sx=m[0]*f/this.fx,sz=m[2]*f/this.fx
   const fog=fp?Math.min(256,Math.max(0,(d-18)*3.56))|0:0
   depth.fill(fp?1/d:-d,start,start+w)
   if(fog===256){out.fill(mix(haze,dark,tint),start,start+w);continue}
   // Two adjacent pixels share a water sample. Geometry retains full resolution.
   for(let j=0;j<w;j+=2,x+=2*sx,z+=2*sz){
    const u=((x*15+side*64)|0)%side,v=((z*27+side*64+shift)|0)%side
    const ix=(v*side+u)*4
    let dist=184
    if(shore){
     const a=((x/span+.5)*n)|0,b=((z/span+.5)*n)|0
     dist=a>=0&&b>=0&&a<n&&b<n?shore[b*n+a]:255
    }else if(!sea.race.value)dist=Math.min(255,Math.sqrt(x*x*.72+z*z)*18)
    const col=seaColors[Math.min(255,Math.max(0,dist+noise[ix]*.04-5))|0]
    const light=(noise[ix+1]>>3)+(noise[ix+2]>>3)+(noise[ix+2]>215&&noise[ix+1]>152?62:0)
    let c=mix(col,rgb(138,240,239),light)
    if(fog)c=mix(c,haze,fog)
    if(tint)c=mix(c,dark,tint)
    out[start+j]=c;if(j+1<w)out[start+j+1]=c
   }
  }
 }
 drawObject(o){
  if(o.isInstancedMesh){
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,this.instance)
    this.worldMatrix.multiplyMatrices(o.matrixWorld,this.instance)
    this.tint.copy(o.material.color)
    if(o.instanceColor){
     const c=o.instanceColor.array
     this.tint.r*=c[i*3];this.tint.g*=c[i*3+1];this.tint.b*=c[i*3+2]
    }
    this.mesh(o.geometry,o.material,this.worldMatrix,this.tint)
   }
  }else this.mesh(o.geometry,o.material,o.matrixWorld,o.material.color)
 }
 mesh(geo,mat,model,tint){
  const pos=geo.attributes.position.array,norm=geo.attributes.normal?.array
  const indices=geo.index?.array,colors=mat.vertexColors&&geo.attributes.color?.array
  const count=indices?indices.length:pos.length/3,cam=this.camera
  const m=this.view.multiplyMatrices(cam.matrixWorldInverse,model).elements
  const near=cam.near,far=cam.far,fp=this.perspective,fx=this.fx,fy=this.fy,cx=this.cx,cy=this.cy
  if(this.buf.length<pos.length)this.buf=new Float32Array(pos.length)
  const buf=this.buf
  // Store projected numerators for vertices behind the near plane. They
  // participate only in clipping and must never be divided by zero.
  for(let i=0;i<pos.length;i+=3){
   const x=pos[i],y=pos[i+1],z=pos[i+2]
   const d=-(m[2]*x+m[6]*y+m[10]*z+m[14]),scale=fp&&d>=near?1/d:1
   buf[i]=(m[0]*x+m[4]*y+m[8]*z+m[12])*fx*scale+cx
   buf[i+1]=(m[1]*x+m[5]*y+m[9]*z+m[13])*fy*scale+cy
   buf[i+2]=d
  }
  const b=model.elements,unlit=mat.isMeshBasicMaterial||!norm
  const sx=1/(Math.sqrt(b[0]*b[0]+b[1]*b[1]+b[2]*b[2])||1)
  const sy=1/(Math.sqrt(b[4]*b[4]+b[5]*b[5]+b[6]*b[6])||1)
  const sz=1/(Math.sqrt(b[8]*b[8]+b[9]*b[9]+b[10]*b[10])||1)
  const ax=(-.48*b[0]+.74*b[1]+.47*b[2])*sx,ay=(-.48*b[4]+.74*b[5]+.47*b[6])*sy,az=(-.48*b[8]+.74*b[9]+.47*b[10])*sz
  const w=this.width,h=this.height,fog=mat.fog&&this.fog
  const glow=mat.emissive,emission=glow&&mat.emissiveIntensity||0
  this.alpha=mat.transparent?(mat.opacity*256)|0:256
  this.write=mat.depthWrite
  const end=Math.min(count,geo.drawRange.start+geo.drawRange.count)
  for(let k=geo.drawRange.start;k<end;k+=3){
   const a=(indices?indices[k]:k)*3,b1=(indices?indices[k+1]:k+1)*3,c=(indices?indices[k+2]:k+2)*3
   const d0=buf[a+2],d1=buf[b1+2],d2=buf[c+2]
   if((d0<near&&d1<near&&d2<near)||(d0>far&&d1>far&&d2>far))continue
   const x0=buf[a],y0=buf[a+1],x1=buf[b1],y1=buf[b1+1],x2=buf[c],y2=buf[c+1]
   const cut=d0<near||d1<near||d2<near
   const area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0)
   if(!cut&&(Math.abs(area)<.057||(x0<0&&x1<0&&x2<0)||(y0<0&&y1<0&&y2<0)||(x0>=w&&x1>=w&&x2>=w)||(y0>=h&&y1>=h&&y2>=h)))continue
   let light=1
   if(!unlit){
    const nx=norm[a],ny=norm[a+1],nz=norm[a+2]
    const sun=(nx*ax+ny*ay+nz*az)*(area>0?-1:1)
    const up=Math.abs(nx*b[1]*sx+ny*b[5]*sy+nz*b[9]*sz)
    light=.51+up*.25+Math.max(0,sun)*.75
   }
   let r=tint.r*light,g=tint.g*light,blue=tint.b*light
   if(colors){
    r*=(colors[a]+colors[b1]+colors[c])/3;g*=(colors[a+1]+colors[b1+1]+colors[c+1])/3
    blue*=(colors[a+2]+colors[b1+2]+colors[c+2])/3
   }
   if(emission){r+=glow.r*emission;g+=glow.g*emission;blue+=glow.b*emission}
   let color=rgb(channel(r),channel(g),channel(blue))
   if(fog){
    let t=Math.min(1,Math.max(0,((d0+d1+d2)/3-fog.near)/(fog.far-fog.near)))
    color=mix(color,rgb(195,225,233),t*t*(3-2*t)*245|0)
   }
   if(cut)this.clip(a,b1,c,color)
   else this.triangle(x0,y0,fp?1/d0:-d0,x1,y1,fp?1/d1:-d1,x2,y2,fp?1/d2:-d2,color)
  }
 }
 // Sutherland-Hodgman clipping for large surfaces close to the helm.
 clip(a,b,c,color){
  const src=this.buf,out=this.clipped,near=this.camera.near,fp=this.perspective
  let count=0,i=c
  for(let k=0;k<3;k++){
   const j=k===0?a:k===1?b:c
   const u=src[i+2],v=src[j+2]
   if((u>=near)!==(v>=near)){
    const t=(near-u)/(v-u),p=fp&&u>=near?u:1,q=fp&&v>=near?v:1,denom=fp?near:1
    out[count++]=this.cx+((src[i]-this.cx)*p*(1-t)+(src[j]-this.cx)*q*t)/denom
    out[count++]=this.cy+((src[i+1]-this.cy)*p*(1-t)+(src[j+1]-this.cy)*q*t)/denom
    out[count++]=fp?1/near:-near
   }
   if(v>=near){out[count++]=src[j];out[count++]=src[j+1];out[count++]=fp?1/v:-v}
   i=j
  }
  for(let k=6;k<count;k+=3)this.triangle(out[0],out[1],out[2],out[k-3],out[k-2],out[k-1],out[k],out[k+1],out[k+2],color)
 }
 triangle(x0,y0,z0,x1,y1,z1,x2,y2,z2,color){
  let t
  if(y1<y0){t=y0;y0=y1;y1=t;t=x0;x0=x1;x1=t;t=z0;z0=z1;z1=t}
  if(y2<y0){t=y0;y0=y2;y2=t;t=x0;x0=x2;x2=t;t=z0;z0=z2;z2=t}
  if(y2<y1){t=y1;y1=y2;y2=t;t=x1;x1=x2;x2=t;t=z1;z1=z2;z2=t}
  const begin=Math.max(0,Math.ceil(y0)),limit=Math.min(this.height,Math.ceil(y2))
  if(begin>=limit)return
  const full=(x2-x0)/(y2-y0),upper=(x1-x0)/(y1-y0||1),lower=(x2-x1)/(y2-y1||1)
  const dz=(z2-z0)/(y2-y0),dx=(x1-x0)-(y1-y0)*full
  if(Math.abs(dx)<1e-8)return
  const step=(z1-z0-(y1-y0)*dz)/dx
  const w=this.width,out=this.pixels,depth=this.z,alpha=this.alpha,write=this.write
  for(let y=begin;y<limit;y++){
   const x=x0+(y-y0)*full,other=y<y1?x0+(y-y0)*upper:x1+(y-y1)*lower
   const l=Math.max(0,Math.ceil(x<other?x:other)),r=Math.min(w,Math.ceil(x>other?x:other))
   let d=z0+(y-y0)*dz+(l-x)*step
   const last=y*w+r
   for(let j=y*w+l;j<last;j++,d+=step){
    if(d<=depth[j])continue
    out[j]=alpha>=256?color:mix(out[j],color,alpha)
    if(write)depth[j]=d
   }
  }
 }
 glow(o){
  const screen=this.screen.setFromMatrixPosition(o.matrixWorld).applyMatrix4(this.camera.matrixWorldInverse)
  const d=-screen.z
  if(d<this.camera.near||d>this.camera.far)return
  const f=this.perspective?1/d:1,z=this.perspective?f:-d
  const x=this.cx+screen.x*this.fx*f,y=this.cy+screen.y*this.fy*f
  const scale=o.matrixWorld.getMaxScaleOnAxis(),w=this.width,h=this.height
  const r=Math.min(w*.5,this.fx*f*scale*(o.isSprite?1:o.geometry.parameters.width)*.5)
  const v=o.isSprite?r:r*o.geometry.parameters.height/o.geometry.parameters.width*(this.perspective?.48:.72)
  const mat=o.material,c=mat.color,ink=rgb(channel(c.r),channel(c.g),channel(c.b))
  const strength=mat.opacity*(o.isSprite?128:148)
  for(let j=Math.max(0,Math.ceil(y-v));j<=Math.min(h-1,y+v);j++){
   const row=1-((j-y)/v)**2
   for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(w-1,x+r);i++){
    const a=row-((i-x)/r)**2,k=j*w+i
    if(a<=0||this.z[k]>=z)continue
    this.pixels[k]=mix(this.pixels[k],ink,strength*a*a*a|0)
   }
  }
 }
}
