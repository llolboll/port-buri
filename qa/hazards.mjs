import assert from 'node:assert/strict'
import * as E from '../src/engine.js'
import {eventAt,latestEvent,outlook,hazards} from '../src/hazards.js'
import {mark,replayable} from '../src/receipts.js'
import {decide,botTurn,actor} from '../src/robots.js'
import {FLEETS,MODES} from '../src/data.js'
const game=(seed,options={})=>E.createGame(FLEETS,[0,2,3],0,seed,{tempest:true,...options})
const normal=game(182,{tempest:false})
assert(E.validateSave(normal)&&normal.v===1&&!Object.hasOwn(normal,'tempest'))
assert(!game(182,{tutorial:true}).tempest)
assert.deepEqual(E.act(normal,{type:'roll'}).dice,[5,2])
for(let i=1;i<=128;i++){
 const s=game(i)
 let last=null
 for(let r=1;r<=36;r+=5){
  const events=Array.from({length:5},(_,j)=>eventAt(s,r+j).key)
  assert.equal(new Set(events).size,5)
  assert.notEqual(last,events[0])
  if(r===1){assert.equal(events[0],'tornado');assert(events.indexOf('raiders')>=3)}
  last=events[4]
 }
}
function incoming(kind,params={},port=0){
 let s=game(182)
 while(eventAt(s).key!==kind){s.round++;s.turn+=3}
 const p=E.cur(s)
 Object.assign(p,params)
 if(port)Object.assign(s.tiles[2],{owner:p.id,level:port,branch:port>=3?1:0})
 s=E.act(s,{type:'roll'})
 const n=outlook(s).gate||1
 s.dice=[1,n]
 assert.equal(E.courses(s).find(t=>t.n===n).danger,true)
 if(n>1){
  const safe=E.act(s,{type:'move',n:1})
  assert.equal(safe.phase,'land')
  assert.equal(safe.tempest.history.length,0)
 }
 s=E.act(s,{type:'move',n})
 assert.equal(s.phase,'danger')
 assert(E.validateSave(s))
 assert.throws(()=>E.act(s,{type:'respond',at:s.turn+1,choice:'risk'}))
 assert.throws(()=>E.act(s,{type:'land',what:'buy'}))
 return s
}
const reply=(s,choice='risk')=>E.act(s,{type:'respond',choice,at:s.turn})
for(const h of hazards){
 const s=incoming(h.key)
 const unarmed=incoming(h.key,{wind:0,cargo:0,cash:0})
 assert.throws(()=>reply(unarmed,'pay'))
 assert.throws(()=>reply(unarmed,'defend'))
 unarmed.seed=1
 const noLoss=reply(unarmed)
 assert(E.validateSave(noLoss)&&E.cur(noLoss).debt===0)
 for(const choice of ['pay','defend','risk']){
  const next=reply(s,choice)
  assert(E.validateSave(next)&&latestEvent(next))
  assert.equal(next.phase,'land')
  assert.equal(next.ap,2)
  assert.throws(()=>reply(next,choice))
  assert.deepEqual(next,reply(JSON.parse(JSON.stringify(s)),choice))
  assert(replayable(next,{type:'respond'}))
  assert.notEqual(mark(s),mark(next))
 }
}
for(const [part,stock] of [[0,{wind:7}],[1,{cargo:13}],[2,{}],[3,{}]]){
 const tech=[0,0,0,0];tech[part]=1
 const s=incoming('storm',{tech,...stock})
 s.seed=1
 const next=reply(s)
 assert.equal(E.sum(E.cur(next).tech),0)
 assert.equal(E.sum(E.cur(s).tech),1)
 assert.equal(E.cur(next).cargo,Math.min(E.cur(s).cargo,E.capacity(E.cur(next))))
 assert.equal(E.cur(next).wind,Math.min(E.cur(s).wind,E.maxWind(E.cur(next))))
 assert(E.validateSave(next))
}
for(const key of ['pirates','tornado','tsunami','storm']){
 const s=incoming(key,{cargo:4,tech:[1,1,1,2]})
 s.seed=1
 const next=reply(s)
 assert.equal(latestEvent(next).die,1)
 assert.equal(E.sum(E.cur(next).tech),key==='storm'?4:5)
 assert.equal(E.cur(next).cargo,key==='tsunami'?1:key==='storm'?4:2)
 s.seed=12345678
 for(let k=0;k<200&&!latestEvent(reply(s)).won;k++)s.seed+=31415
 const won=reply(s)
 assert(latestEvent(won).won)
 assert.equal(E.cur(won).vp,3)
 assert.equal(E.cur(won).cash,343)
}
for(const level of [1,2,3,4]){
 const s=incoming('raiders',{},level)
 s.seed=1
 assert.equal(outlook(s).target,2)
 const next=reply(s)
 const b=next.tiles[2]
 assert.equal(b.level,Math.max(1,level-1))
 assert.equal(b.owner,s.active)
 assert.equal(b.branch,level===4?1:0)
 assert(E.validateSave(next))
 assert.deepEqual(reply(s,'pay').tiles[2],s.tiles[2])
}
const malformed=incoming('pirates')
malformed.tempest.crossing.from=22
assert(!E.validateSave(malformed))
delete malformed.tempest
assert(!E.validateSave(malformed))
console.log('PASS forecasts, loss caps, sea battles, protection, raid targets, saves and replay')
let totals={games:0,moves:0,turns:0,raids:0,damage:0,events:0,losses:0,peakBytes:0,actions:{}}
for(const size of [28,36,60])for(let mode=0;mode<3;mode++)for(let ai=0;ai<3;ai++){
 const seed=1977+mode*19+ai*141+size*41
 let s=E.createGame(FLEETS,[0,2,3],mode,seed,{chartSize:size,tempest:true,aiLevel:ai,bots:[false,true,true],calm:ai===0})
 let steps=0
 while(s.phase!=='over'){
  assert(E.validateSave(s),[s.turn,s.phase,mode,size,ai].join(' '))
  assert(++steps<3000)
  const cmd=actor(s)?botTurn(s):decide(s)
  if(s.phase==='danger'){
   const action=cmd.choice
   assert.equal(cmd.type,'respond')
   totals.actions[action]=(totals.actions[action]||0)+1
   const info=E.dangerOptions(s)
   if(info.h.target>=0)totals.raids++
   s=JSON.parse(JSON.stringify(s))
   const next=E.act(s,cmd)
   if(!latestEvent(next).won){
    totals.losses++
    if(info.loss.part>=0)totals.damage++
   }
   totals.events++
   s=next
  }else s=E.act(s,cmd)
 }
 assert(E.validateSave(s))
 assert.equal(s.turn,MODES[mode].rounds*3)
 const bytes=Buffer.byteLength(JSON.stringify(s))
 assert(bytes<480000)
 totals.games++;totals.moves+=steps;totals.turns+=s.turn;totals.peakBytes=Math.max(totals.peakBytes,bytes)
}
console.log('PASS',totals)
