import assert from 'node:assert/strict'
import {Contest} from '../src/contests.js'
import {act,arenaSeries,createGame,validateSave} from '../src/engine.js'
import {PIRATES,SAILS} from '../src/crews.js'
import {roomCode,inviteCode,prettyCode} from '../src/rooms.js'
import {randgen} from '../src/art.js'
const random=randgen(832171)
const controls=[0,1,2]
const blank=()=>createGame(['A','B','C'],[0,2,3],0,1234,{chartSize:60})
const old=blank()
for(const p of old.p){delete p.skin;delete p.sail}
assert.ok(validateSave(old))
for(let skin=0;skin<PIRATES.length;skin++)for(let sail=0;sail<SAILS.length;sail++){
 const s=blank()
 Object.assign(s.p[2],{skin,sail})
 assert.ok(validateSave(s))
 assert.equal(act(s,{type:'roll'}).p[2].sail,sail)
}
old.p[1].skin=6
assert.equal(validateSave(old),false)
for(let i=0;i<2000;i++){
 const code='P'+[0,1,2].map(()=>Math.floor(random()*65536).toString(16).padStart(4,'0')).join('').toUpperCase()
 const human=prettyCode(code)
 assert.equal(human.length,11)
 for(const raw of [code,human,human.toLowerCase(),human.replace('-',' '),code.replace(/^P(....)(....)(....)$/,(_,a,b,c)=>'P-'+a+'-'+b+'-'+c),'https://llolboll.github.io/port-buri/?v=3.0#join='+code,'#join='+human]){
  assert.equal(roomCode(raw),code,raw)
 }
 assert.equal(inviteCode('#join='+human),code)
}
assert.equal(prettyCode('P000000000000'),'00000-00000')
assert.equal(roomCode('7ZZZZ-ZZZZZ'),'PFFFFFFFFFFFF')
assert.equal(roomCode('9ZZZZ-ZZZZZ'),'')
console.log('PASS 2,000 room ids, 24 outfits, legacy save')
for(const n of [1,3,5,8,16])for(let i=0;i<16;i++){
 let s=arenaSeries(blank(),i,n,12354+i)
 const cash=s.p.map(q=>q.cash),turn=s.active
 const seen=new Set()
 for(let j=0;j<n;j++){
  assert.equal(s.phase,'race');assert.equal(s.series.results.length,j)
  if(j===0)assert.equal(s.test.type,i)
  assert.ok(validateSave(s))
  seen.add(s.test.type)
  s=act(s,{type:'done',seed:s.test.seed,scores:[j,j-2,j+4]})
 }
 assert.ok(validateSave(s))
 assert.equal(seen.size,n);assert.equal(s.series,undefined)
 assert.equal(s.phase,'ready');assert.equal(s.active,turn);assert.deepEqual(s.p.map(q=>q.cash),cash)
}
console.log('PASS 80 room playlists, every opener and size')
function play(i,seed,fps,difficulty){
 const g=new Contest(i,seed,2,controls,()=>{},difficulty)
 g.players.forEach(p=>p.bot=true)
 for(let frame=0;!g.done&&frame<fps*70;frame++){
  g.advance(1/fps)
  if(frame%fps===0){
   assert.ok(g.players.every(p=>Number.isFinite(p.x+p.z+p.vx+p.vz+p.y+p.points)))
   if(g.drops)assert.ok(g.drops.length<=30)
   if(g.waves)assert.ok(g.waves.length<=4)
  }
  g.events.length=0
 }
 assert.equal(g.done,true)
 assert.equal(g.stepIndex,g.length*100)
 assert.ok(g.scores.every(Number.isSafeInteger))
 if(i===14)assert.ok(g.players.every(p=>p.points===p.wins+p.lap*3))
 return [g.scores,g.players.map(p=>[p.x,p.z,p.y,p.lap,p.jumps,p.wins])]
}
for(let i of [13,14,15]){
 const totals=[0,0,0],hi=[0,0,0],lo=[0,0,0]
 for(let j=0;j<21;j++){
  const seed=Math.floor(random()*1e8)+1
  const p=play(i,seed,30,j%3)
  if(j<5)for(let fps of [20,60,144])assert.deepEqual(play(i,seed,fps,j%3),p)
  for(const k of controls){
   totals[k]+=p[0][k]
   if(p[0][k]===Math.max(...p[0]))hi[k]++
   if(p[0][k]===Math.min(...p[0]))lo[k]++
  }
 }
 console.log('arena',i,'totals',totals,'firsts',hi,'lasts',lo)
 assert.ok(totals.every(n=>n>0))
}
{
 const g=new Contest(13,8594,1,controls)
 g.nextWave=88;g.pearls=[]
 const p=g.players[0]
 g.waves=[{x:p.x+2.35,z:p.z,radius:0,age:0,speed:5,hit:0}]
 g.input('KeyQ',true);g.advance(.4);g.input('KeyQ',false)
 assert.equal(p.jumps,1);assert.equal(p.points,1)
 g.advance(.16);assert.equal(p.points,1)
 g.advance(1)
 g.waves=[{x:p.x,z:p.z,radius:0,age:-.004,speed:5,hit:0}]
 g.advance(.2);assert.equal(p.points,-1)
}
{
 const g=new Contest(14,8594,1,controls)
 const p=g.players[0]
 Object.assign(p,g.course[2]);g.advance(.01);assert.equal(p.gate,0)
 for(let i=0;i<8;i++){Object.assign(p,g.course[i]);g.advance(.01)}
 assert.equal(p.gate,0);assert.equal(p.lap,1);assert.equal(p.points,11)
}
{
 const g=new Contest(15,8594,1,controls)
 const p=g.players[0]
 g.nextStar=88;g.drops=[{x:p.x-Math.sign(p.x||1)*1.8,z:p.z,kind:'gold',vx:0,vz:0,age:0}]
 g.input('KeyQ',true);g.advance(.56);g.input('KeyQ',false)
 assert.equal(p.points,4)
 g.drops=[{x:p.x,z:p.z,kind:'bomb',vx:0,vz:0,age:0}]
 g.advance(.05);assert.equal(p.points,1)
}
console.log('PASS frame-independent physics, wave timing, all checkpoints, boosts, stars and bombs')
