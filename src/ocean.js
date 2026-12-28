import * as T from 'three'

// Only submit grid cells that can reach the canvas. This does not change the
// shader, the source vertices, sampling or the triangles along a visible edge.
export function clipOcean(plane){
 const geometry=plane.geometry,index=geometry.index
 const {width,height,widthSegments:cols,heightSegments:rows}=geometry.parameters
 const original=index.array.slice()
 index.setUsage(T.DynamicDrawUsage)
 const corner=new T.Vector3(),dir=new T.Vector3()
 let last=-1
 return camera=>{
  camera.getWorldDirection(dir)
  if(dir.y>-.08){
   if(last!==-1){
    index.array.set(original);index.clearUpdateRanges();index.needsUpdate=true
    geometry.setDrawRange(0,original.length);last=-1
   }
   return
  }
  let minX=cols,minZ=rows,maxX=0,maxZ=0
  for(let i=0;i<4;i++){
   corner.set((i&1)?1:-1,(i&2)?1:-1,0).unproject(camera)
   corner.addScaledVector(dir,(plane.position.y-corner.y)/dir.y)
   const x=cols*(.5+(corner.x-plane.position.x)/(plane.scale.x*width))
   const z=rows*(.5+(corner.z-plane.position.z)/(plane.scale.y*height))
   minX=Math.min(minX,x);maxX=Math.max(maxX,x)
   minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z)
  }
  // Allow for vertex displacement and for both triangles in every boundary cell.
  const pad=2+Math.ceil(.2/(Math.abs(dir.y)*Math.min(plane.scale.x,plane.scale.y)))
  const begin=v=>Math.max(0,Math.floor((v-pad)/4)*4)
  const end=(v,n)=>Math.min(n,Math.ceil((v+pad)/4)*4)
  const x0=begin(minX),x1=end(maxX,cols),z0=begin(minZ),z1=end(maxZ,rows)
  const key=((x0*256+x1)*256+z0)*256+z1
  if(last===key)return
  last=key
  const size=(x1-x0)*6
  let count=0
  if(size>0)for(let z=z0;z<z1;z++){
   const offset=(z*cols+x0)*6
   index.array.set(original.subarray(offset,offset+size),count)
   count+=size
  }
  geometry.setDrawRange(0,count)
  index.clearUpdateRanges()
  if(count){index.addUpdateRange(0,count);index.needsUpdate=true}
 }
}
