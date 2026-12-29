// Run against an isolated PGlite database by default, or disposable rooms with --remote.
import assert from 'node:assert/strict'
import {readFileSync as file,readdirSync} from 'node:fs'
import {voyage} from '../src/rooms.js'
import {createGame,validateSave,act} from '../src/engine.js'
const remote=process.argv.includes('--remote')
let db
async function start(){
 if(remote)return
 // npm install --prefix ./qa/localpg --ignore-scripts @electric-sql/pglite@0.6.4
 const {PGlite}=await import('./localpg/node_modules/@electric-sql/pglite/dist/index.js')
 db=new PGlite()
 await db.exec('create schema port_private;create role anon;create role authenticated;grant usage on schema port_private to anon;')
 const sql=readdirSync('supabase/migrations').filter(x=>/voyage_recovery|pirate_lobby|stormy_waters_lobby/.test(x)).sort()
 for(const f of sql)await db.exec(file('supabase/migrations/'+f,'utf8'))
 await db.exec('set role anon')
}
const run=async (a,op,data={})=>remote?voyage(a,op,data):(await db.query('select public.voyage($1::jsonb) as v',[JSON.stringify({...a,op,...data})])).rows[0].v
const fresh=code=>({tab:crypto.randomUUID(),key:crypto.randomUUID(),code})
const style=(skin,sail=0,nick='')=>({client:3,tempest:1,look:{skin,sail,nick}})
async function test(two,tempest=false){
 const a=fresh(),initial=createGame(['A','B','C'],[0,2,3],0,1234,{tempest,chartSize:60,bots:[false,false,two]})
 const board={s:two?act(initial,{type:'friendly',index:14,seed:9944}):initial}
 const r=await run(a,'create',{board,waiting:true,...style(3,1,'Волна')})
 assert.equal(r.seat,0); assert.equal(r.leader,0)
 const {code,epoch,rev}=r
 Object.assign(a,{code,epoch,rev})
 const b=fresh(code),c=fresh(code),x=fresh(code)
 try{
  assert.deepEqual(r.lobby.ready,[false,false,false])
  const meta=await run({code},'preview')
  assert.deepEqual(meta.slots,['taken','open',two?'bot':'open'])
  assert.deepEqual(Object.keys(meta).sort(),['settings','slots','waiting'])
  assert.equal(meta.settings.arena,two?14:-1)
  assert.equal(meta.settings.size,60)
  assert.equal(meta.settings.tempest,tempest)
  if(tempest&&!remote)assert.equal((await run(x,'enter',{client:3})).error,'update')
  assert.equal((await run(a,'write',{board})).rejected,true)
  if(!remote)assert.equal((await run(x,'enter')).error,'update')
  const s=two?1:2
  const g=await run(b,'enter',{...style(5,3),prefer:s})
  assert.equal(g.seat,s)
  assert.equal(g.lobby.looks[s].nick,'Морок')
  assert.equal((await run(c,'enter',{...style(1),prefer:s})).error,'occupied')
  assert.equal((await run(b,'release',{place:1})).error,'denied')
  assert.equal((await run(x,'ready',{value:true})).error,'denied')
  let vote=await run(b,'ready',{value:true})
  assert.equal(vote.lobby.ready[s],true)
  vote=await run(b,'dress',style(2,2,'Клык'))
  assert.equal(vote.lobby.ready[s],false)
  assert.equal(vote.lobby.looks[s].skin,2)
  await run(b,'ready',{value:true})
  const d=await run(b,'detach')
  assert.equal(d.lobby.ready[s],false)
  assert.equal(d.roster[s],'away')
  b.tab=crypto.randomUUID()
  const back=await run(b,'enter',style(3,1,'Другое имя'))
  assert.equal(back.lobby.looks[s].nick,'Клык')
  assert.equal(back.lobby.ready[s],false)
  if(!two){
   assert.equal((await run(x,'enter',style(4))).seat,1)
   await run(x,'vacate')
   assert.equal((await run({code},'preview')).slots[1],'open')
   await run(x,'enter',style(4))
   await run(x,'detach')
   assert.equal((await run(a,'release',{place:1})).roster[1],'open')
   assert.equal((await run(c,'enter',style(0,0,'Волна'))).seat,1)
   await run(c,'ready',{value:true})
  }
  assert.equal((await run(x,'enter',style(1))).error,'full')
  assert.equal((await run(a,'ready',{value:true})).lobby.ready[0],true)
  assert.equal((await run(a,'ready',{value:false})).lobby.ready[0],false)
  await run(b,'ready',{value:true})
  const start=await run(a,'ready',{value:true})
  assert.equal(start.rev,1)
  assert.equal(start.lobby,null)
  assert.ok(validateSave(start.board.s))
  assert.equal(start.board.s.p[0].name,'Волна')
  assert.equal(start.board.s.p[s].skin,2)
  assert.equal(start.board.s.p[s].sail,2)
  assert.equal(start.board.s.p[1].name,two?'Клык':'Волна №2')
  assert.equal(start.board.s.p[2].bot,two)
  if(tempest&&!remote)assert.equal((await run(x,'enter',{client:3})).error,'update')
  const client=await run({...b,epoch,rev},'pulse')
  assert.deepEqual(client.board,start.board)
  const late=await run(b,'dress',style(4))
  assert.deepEqual(late.board,start.board)
  assert.equal(late.rev,1)
  assert.equal((await run(a,'ready',{value:true})).rev,1)
  assert.equal((await run(a,'write',{board})).rejected,true)
  console.log(tempest?'Бурные воды':'Классика',two?'2 + bot':'3 players','PASS')
 }finally{
  const closed=await run(a,'close')
  assert.equal(closed.closed,true)
  assert.equal((await run({code},'preview')).error,'missing')
 }
}
try{await start();await test(false);await test(true);await test(false,true)}catch(e){console.error(String(e).slice(0,360),e.stack?.split('\n').slice(-4));process.exitCode=1}finally{await db?.close()}
