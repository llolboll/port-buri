import {BOARD} from './data.js'

// Four separate search areas. Their routes are independent of the dice stream.
// Collecting a cache moves it to another unoccupied port in that quarter.
export const RELICS=[
 {name:'Печать горна',icon:'coin',color:'#ffad75',desc:'Даёт 90 монет сразу.',gift:[90,0,0,0]},
 {name:'Веер бури',icon:'wind',color:'#c1f591',desc:'Даёт до 4 ветра в пределах запаса.',gift:[0,0,4,0]},
 {name:'Солнечный скарабей',icon:'crate',color:'#ffdd6e',desc:'Даёт до 4 ящиков и 2 славы.',gift:[0,4,0,2]},
 {name:'Астролябия',icon:'compass',color:'#b2c8ff',desc:'Любой ход от 1 до 12 без ветра. Патрули пропустят бесплатно.',gift:[0,0,0,0]}
]
export const shrine=i=>Math.floor((i-36)/6)
export const findAt=(s,i)=>s.caches?.indexOf(i)??-1
export const isGrand=s=>s.tiles.length===60
const areas=RELICS.map((_,j)=>BOARD.filter(t=>t.g>=0&&Math.floor(t.i/15)===j).map(t=>t.i))
export function scatter(s){
 s.caches=areas.map((a,j)=>a[(s.initialSeed+Math.floor(s.initialSeed/(j+1))+j*13)%a.length])
 s.p.forEach(p=>p.items=[0,0,0,0])
 s.itemUsed=s.found=-1
}
export function stash(p,j){
 if(p.items[j]===2){p.vp+=3;return 'Запас полон · +3 славы'}
 p.items[j]++
 return 'В трюме · '+RELICS[j].name
}
export function discover(s,p){
 const j=findAt(s,p.pos)
 if(j<0)return ''
 const next=areas[j].filter(i=>!s.p.some(p=>p.pos===i))
 s.caches[j]=next[(s.initialSeed+s.turn*17+j*7)%next.length]
 s.found=j
 return stash(p,j)
}
export function validItems(s){
 if(!isGrand(s))return s.caches===undefined&&s.itemUsed===undefined&&s.found===undefined&&s.p.every(p=>p.items===undefined)
 return Array.isArray(s.caches)&&s.caches.length===4&&s.caches.every((i,j)=>areas[j].includes(i))&&
  [s.itemUsed,s.found].every(v=>Number.isInteger(v)&&v>=-1&&v<4)&&
  s.p.every(p=>Array.isArray(p.items)&&p.items.length===4&&p.items.every(n=>Number.isInteger(n)&&n>=0&&n<=2))
}
export function canUse(s,j){
 return isGrand(s)&&Number.isInteger(j)&&j>=0&&j<4&&['ready','course'].includes(s.phase)&&s.itemUsed===-1&&s.p[s.active].items[j]>0
}
