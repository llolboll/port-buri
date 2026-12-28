import assert from 'node:assert/strict'
import {BOARD,FLEETS} from '../src/data.js'
import {chart} from '../src/islands.js'
import * as E from '../src/engine.js'
import {shrine,RELICS} from '../src/relics.js'
import {confirmed,mark} from '../src/receipts.js'
const fresh=()=>E.createGame(FLEETS,[0,2,3],0,182,{chartSize:60})
const copy=s=>JSON.parse(JSON.stringify(s))
const step=(s,x)=>{
 const before=copy(s),next=E.act(s,x)
 assert.deepEqual(copy(s),before)
 assert.ok(E.validateSave(copy(next)),x.type+' / '+x.what+' / '+next.phase)
 assert.equal(mark(next),mark(E.act(copy(s),copy(x))))
 assert.ok(confirmed({s:copy(next)},{...next,time:next.time+1}))
 const damaged=copy(next)
 damaged.p[2].vp++
 assert.ok(!confirmed({s:damaged},next))
 return next
}
const at=i=>{
 const s=fresh()
 E.cur(s).pos=(i+58)%60
 let v=step(s,{type:'roll'});v.dice=[2,2]
 return step(v,{type:'move',n:2})
}
assert.equal(BOARD.length,60)
assert.equal(E.districts(fresh()).length,12)
const xy=chart(60)
for(let t of xy)for(let q of xy)if(t.i!==q.i)assert.ok(Math.hypot(t.x-q.x,t.z-q.z)>20)
for(let j=0;j<12;j++)assert.equal(BOARD.filter(t=>t.g===j).length,3)
for(const [j,i] of fresh().caches.entries()){
 let s=at(i)
 assert.equal(E.cur(s).items[j],1)
 assert.equal(s.found,j)
 assert.notEqual(s.caches[j],i)
 assert.ok(!s.p.some(p=>p.pos===s.caches[j]))
}
for(let t of BOARD.filter(t=>t.type==='wonder'||t.type==='clash')){
 const s=at(t.i),p=E.cur(s)
 const left=step(s,{type:'land',what:'left'}),right=step(s,{type:'land',what:'right'})
 assert.equal(right.phase,'manage')
 if(t.type==='wonder'){
  assert.equal(E.cur(left).items[shrine(t.i)],1)
  assert.equal(E.cur(left).vp,p.vp+3)
 }else{
  assert.equal(left.phase,'race')
  assert.deepEqual(left.test.ids,[0,1,2])
  assert.throws(()=>E.act(left,{type:'done',seed:left.test.seed,scores:[1,2]}))
  const done=step(left,{type:'done',seed:left.test.seed,scores:[3,2,1]})
  assert.deepEqual([done.turn,done.active,done.ap,done.phase],[s.turn,s.active,2,'manage'])
  assert.deepEqual(done.p.map((p,j)=>p.vp-s.p[j].vp),[4,2,1])
 }
}
for(const j of RELICS.keys()){
 const s=fresh(),p=E.cur(s)
 assert.throws(()=>E.act(s,{type:'item',j}))
 p.items[j]=2
 const used=step(s,{type:'item',j})
 assert.throws(()=>E.act(used,{type:'item',j}))
 assert.equal(E.cur(used).items[j],1)
 const rolled=step(used,{type:'roll'})
 assert.throws(()=>E.act(rolled,{type:'item',j}))
 if(j===3)for(let n=1;n<=12;n++){
  const route=E.courses(rolled).find(q=>q.n===n)
  assert.ok(route&&route.wind===0&&route.fee===0)
  assert.equal(E.cur(step(rolled,{type:'move',n})).pos,n)
 }
}
for(const invalid of [s=>s.caches.pop(),s=>s.caches[0]=59,s=>s.p[1].items[1]=100,s=>s.found=4,s=>s.itemUsed=-2,s=>s.caches=undefined]){
 const s=fresh();invalid(s);assert.ok(!E.validateSave(s))
}
const wind=step(fresh(),{type:'roll'});wind.dice=[6,6]
const long=E.courses(wind).find(q=>q.current)
assert.equal(long.n,17)
assert.equal(E.cur(step(wind,{type:'move',n:17})).wind,E.cur(wind).wind-2)
const classic=E.createGame(FLEETS,[0,2,3],0,182)
assert.equal(classic.tiles.length,36)
assert.throws(()=>E.act(classic,{type:'item',j:1}))
assert.ok(E.validateSave(classic))
console.log('PASS · 60 islands, spacing, 4 caches, 4 shrines, 4 island cups, inventory caps, currents, deterministic receipts, classic compatibility')
