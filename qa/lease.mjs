// Integration test for a temporary room on the configured Supabase project.
import assert from 'node:assert/strict'
import {voyage} from '../src/rooms.js'
import {createGame} from '../src/engine.js'
const fresh=code=>({tab:crypto.randomUUID(),key:crypto.randomUUID(),code})
const a=fresh(),board={s:createGame(['Рубин','Лазурь','Янтарь'],[1,2,3],0,1234)}
const room=await voyage(a,'create',{board})
assert.equal(room.seat,0); assert.equal(room.leader,0)
const {code,epoch,rev}=room
Object.assign(a,{code,epoch,rev})
let owner=a
try{
 const b=fresh(code),c=fresh(code)
 const [j,k]=await Promise.all([voyage(b,'enter'),voyage(c,'enter')])
 assert.deepEqual([j.seat,k.seat].sort(),[1,2])
 assert(!JSON.stringify(j).includes(a.key));assert(!JSON.stringify(k).includes(b.key))
 assert.equal((await voyage(fresh(code),'enter')).error,'full')
 assert.equal((await voyage(b,'close')).error,'denied')
 assert.equal((await voyage({...b,epoch,rev},'write',{board})).rejected,true)
 const write=await voyage(a,'write',{board:{...board,test:'A'}});assert.equal(write.rev,1)
 assert.equal((await voyage(a,'write',{board})).rejected,true)
 a.rev=1
 const progress={clock:322,events:[[0,'action',['start']]]}
 await voyage(a,'checkpoint',{trial:progress})
 const drop=await voyage(a,'detach')
 assert.equal(drop.leader,1)
 const [bb,cc]=await Promise.all([voyage(b,'pulse'),voyage(c,'pulse')])
 for(const x of [bb,cc]){
  assert.equal(x.leader,1);assert.equal(x.roster[0],'away');assert(x.epoch>epoch)
  assert.equal(x.board.test,'A');assert.deepEqual(x.trial,progress)
 }
 assert.equal((await voyage(a,'write',{board})).error,'replaced')
 owner={...a,tab:crypto.randomUUID()}
 const resume=await voyage(owner,'enter')
 assert.equal(resume.leader,1);assert.equal(resume.seat,0);assert.equal(resume.rev,1)
 assert.equal((await voyage(a,'pulse')).error,'replaced')
 assert.equal((await voyage(owner,'write',{board})).rejected,true)
 console.log('PASS concurrent join, lease fencing, checkpoint, original seat')
 const lead=j.seat===1?b:c
 const newTab={...lead,tab:crypto.randomUUID()}
 const takeover=await voyage(newTab,'enter')
 assert(takeover.epoch>bb.epoch);assert.equal(takeover.leader,1)
 assert.equal((await voyage(lead,'pulse')).error,'replaced')
 console.log('PASS duplicate browser tab')
 const other=j.seat===2?b:c
 await new Promise(resolve=>setTimeout(resolve,11900))
 const raced=await Promise.all([voyage(other,'pulse'),voyage(owner,'pulse')])
 assert(raced.every(v=>v.leader===raced[0].leader&&v.epoch===raced[0].epoch))
 assert.notEqual(raced[0].leader,1)
 assert.equal((await voyage({...newTab,epoch:takeover.epoch,rev:1},'write',{board})).rejected,true)
 console.log('PASS network partition, unique leader, old writer refused')
}finally{
 const x=await voyage(owner,'close');assert(x.closed)
 assert.equal((await voyage(owner,'enter')).error,'missing')
}
