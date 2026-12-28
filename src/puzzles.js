import {randgen,clamp} from './art.js';
export const randomInt=(r,n)=>Math.floor(r()*n);
export const shuffle=(r,a)=>{const copy=a.slice();for(let i=a.length-1;i>0;i--){let j=randomInt(r,i+1);[copy[i],copy[j]]=[copy[j],copy[i]]}return copy};
const range=n=>Array.from({length:n},(_,i)=>i);
export function compare(key,row){
 let same=0,near=0;
 row.forEach((v,i)=>{if(v===key[i])same++;else if(key.includes(v))near++});return [same,near]
}
export function lockPick(seed,level){
 const r=randgen(seed),size=level<2?3:4,count=level<1?5:level<3?6:7,
 digits=range(count).map(x=>x+1),key=shuffle(r,digits).slice(0,size);
 const first=shuffle(r,digits).slice(0,size);
 if(first.join('')===key.join(''))first.reverse();
 return {size,digits,key,row:[],tries:[first],left:level===0?8:7}
}
export const turnMask=n=>((n<<1)&15)|(n>>>3);
export const vec=[[0,-1],[1,0],[0,1],[-1,0]];
export function flow(size,src,tiles){
 const open=new Set(),list=[];
 let start=src*size;if(tiles[start]&8){open.add(start);list.push(start)}
 let win=false;
 for(let i=0;i<list.length;i++){
  const id=list[i],c=id%size,b=Math.floor(id/size);
  for(let dir=0;dir<4;dir++){
   if(!(tiles[id]&(1<<dir)))continue;
   let x=c+vec[dir][0],y=b+vec[dir][1],j=y*size+x;
   if(x===size&&y===size-1-src)win=true;
   if(x>=0&&y>=0&&x<size&&y<size&&!open.has(j)&&tiles[j]&(1<<((dir+2)%4))){list.push(j);open.add(j)}
  }
 }
 return {open,win}
}
export function canals(seed,level){
 const r=randgen(seed),size=level>1?5:4,src=randomInt(r,size);
 for(let tryId=0;tryId<60;tryId++){
  const path=[src*size],last=(size-src)*size-1;let calls=0;
  function walk(){
   if(++calls>1100)return false;const i=path.at(-1),x=i%size,y=Math.floor(i/size);
   if(i===last)return path.length>=size*2-1;
   if(path.length>size*3+1)return false;
   for(const [a,b] of shuffle(r,vec)){
    let j=(y+b)*size+x+a;
    if(x+a<0||x+a>=size||y+b<0||y+b>=size||path.includes(j))continue;
    path.push(j);if(walk())return true;path.pop()
   }
   return false
  }
  if(!walk())continue;
  const dir=(a,b)=>a-b===1?8:b-a===1?2:a-b===size?1:4;
  let solved=range(size*size).map(()=>[3,5,6,9,10,12,7][randomInt(r,7)]);
  path.forEach((k,i)=>{solved[k]=(i?dir(k,path[i-1]):8)|(i===path.length-1?2:dir(k,path[i+1]))});
  let cost=0,turns=[];
  let tiles=solved.map((m,i)=>{
   let period=m===5||m===10?2:4,num=randomInt(r,period);
   const rev=(period-num)%period;turns.push(path.includes(i)?rev:0);if(path.includes(i))cost+=rev;
   for(let j=0;j<num;j++)m=turnMask(m);return m
  });
  if(cost<size||flow(size,src,tiles).win)continue;
  return {size,src,tiles,turns,path,steps:cost+9-level*2}
 }
 throw new Error('Не удалось проложить канал.')
}
export function cargoPuzzle(seed,level){
 const r=randgen(seed),n=level>1?12:9,qty=level===0?3:level===1?4:level===2?4:5;
 const cargo=[];while(cargo.length<n){
  let a=1+randomInt(r,8+level*2),b=3+randomInt(r,15+level*4);if(!cargo.some(c=>c[0]===a&&c[1]===b))cargo.push([a,b])
 }
 let answer=shuffle(r,range(n)).slice(0,qty),target=totals(cargo,answer);
 return {cargo,target,chosen:[],answer,qty,left:level===0?5:3}
}
export function totals(cargo,chosen){
 return chosen.reduce((v,i)=>[v[0]+cargo[i][0],v[1]+cargo[i][1]],[0,0])
}
export function flags(seed,level){
 const r=randgen(seed),items=range(3).map((_,j)=>range(3+level+j).map(()=>randomInt(r,4)));
 return {items,lives:level<2?3:2,seq:0,k:0,cycle:Math.max(.49,.74-level*.062)}
}
export function road(seed,level,group){
 const r=randgen(seed),n=(group?21:15)+level*2;
 let lane=1,now=2.95;
 const gates=range(n).map((_,j)=>{
  const prior=lane;
  const other=[0,1,2].filter(l=>Math.abs(l-prior)<=1);
  lane=other[randomInt(r,other.length)];
  let hard=j>1&&r()<(level+1)*.178;
  let rocks=shuffle(r,[0,1,2].filter(i=>i!==lane)).slice(0,hard?2:1);
  if(j>0)now+=1.36-level*.123-.159*j/n+.144*(r()-.5);
  return {time:now,lane,rocks}
 });
 return {gates,goal:Math.floor(n*(level===0?1.36:level===1?1.7:level===2?2:2.28)),duration:now+.935}
}
export function shots(seed,level,multi){
 const r=randgen(seed),n=multi?8:6;
 return {waves:range(n).map((_,i)=>({dir:r()<.5?1:-1,target:r()*.693+.158,speed:(1.65+i*.162+level*.315+r()*.257),arc:.188-level*.022,phase:r()*6.28})),duration:3.58,goal:[5,6,7,8][level]}
}
export function reaction(seed){
 let r=randgen(seed);
 return Array.from({length:8},(_,i)=>({at:1.04+r()*2.75,trap:i>0&&r()<.65,feint:.41+r()*.32}))
}
