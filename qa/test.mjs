import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/engine.js';
import * as Bots from '../src/robots.js';
import {Contest,bindings,normalizeKey} from '../src/contests.js';
import {fairways,chart,approach} from '../src/islands.js';
import {BOARD,MODES,FLEETS,RACES} from '../src/data.js';
import * as Q from '../src/puzzles.js';
const eq=assert.deepEqual,ok=assert.ok,move=E.act;
const create=(seed=182,mode=0,extra={})=>E.createGame(FLEETS,[0,2,3],mode,seed,extra);
function rules(){
 let s=create(),p=E.cur(s);eq(p.id,0);
 assert.throws(()=>move(s,{type:'end'}));
 s=move(s,{type:'roll'});eq(s.dice,[5,2]);
 eq(E.courses(s).map(o=>o.n),[1,2,3,4,5,6,7,8]);
 const backup=JSON.stringify(s);
 assert.throws(()=>move(s,{type:'move',n:24}));eq(JSON.stringify(s),backup);
 s=move(s,{type:'move',n:2});s=move(s,{type:'land',what:'buy'});eq(E.rent(s,2),16);
 s=move(s,{type:'build',i:2,branch:0});eq(E.rent(s,2),24);eq(s.p[0].cash,195);eq(s.p[0].cargo,2);
 assert.throws(()=>move(s,{type:'build',i:2,branch:0}));
 const trade={type:'trade',other:1,give:{i:2,cash:0,cargo:0,wind:0},take:{i:-1,cash:155,cargo:1,wind:0}};
 let sold=move(s,trade);eq(sold.tiles[2].owner,1);eq(sold.p[0].cash,350);eq(sold.ap,0);
 assert.throws(()=>move(sold,{type:'crew'}));assert.throws(()=>move(s,{...trade,take:{...trade.take,cargo:19}}));
 s=move(s,{type:'order',i:0,id:s.orders[0].id});eq(s.p[0].cargo,0);eq(s.p[0].vp,6);
 s=move(s,{type:'end'});s=move(s,{type:'roll'});eq(s.dice,[4,2]);
 s=move(s,{type:'move',n:2});const charge=move(s,{type:'land',what:'pay'});eq(charge.p[0].cash,276);
 const risk=move(s,{type:'land',what:'risk'});eq(move(risk,{type:'done',seed:risk.test.seed,won:true}).p[1].cash,319);
 eq(move(risk,{type:'done',seed:risk.test.seed,won:false}).p[1].cash,289);
 s.p[1].cash=1;const debt=move(s,{type:'land',what:'pay'});eq(debt.p[1].debt,23);eq(debt.p[1].cash,0);
 let bid=move(move(move(create(),{type:'roll'}),{type:'move',n:2}),{type:'land',what:'bid'});
 for(let cmd of [[1,70],[2,75],[0,0],[1,0]])bid=move(bid,{type:'bid',at:cmd[0],amount:cmd[1]});
 eq(bid.tiles[2].owner,2);eq(bid.p[2].cash,250);
 let raid=create();Object.assign(raid,{round:7,turn:19,phase:'land',expedition:1,signal:0});E.cur(raid).pos=2;
 for(let i of [1,2])Object.assign(raid.tiles[i],{level:1,owner:i-1});
 const duel=move(raid,{type:'land',what:'raid'});ok(E.validateSave(duel));
 const win=move(duel,{type:'done',seed:duel.test.seed,scores:[2,1]});eq(win.tiles[2].owner,0);
 const loss=move(duel,{type:'done',seed:duel.test.seed,scores:[1,1]});eq(loss.tiles[2].owner,1);
 win.p[1].pos=0;win.active=1;eq(E.patrol(win,3)[0].price,9);win.law=2;eq(E.patrol(win,3).length,0);
 eq(E.cupAwards([8,8,7]).map(v=>v.vp),[4,4,1]);eq(E.chapterAwards([0,0,0]).map(v=>v.vp),[6,6,6]);
 for(const mod of [null,{}, {phase:'bogus'},{p:[]},{s:'x',decks:{cup:[-1]}},{phase:'race',test:{ids:[0,1]}},{phase:'land',expedition:null},{cups:[{}]},{tutorial:true},{aiLevel:8},{phase:'project'},{seed:0},{initialSeed:[]},{phase:'vote'}]){
   ok(!E.validateSave(mod&&Object.keys(mod).length?{...create(),...mod}:mod))
 }
 const legacy=create();for(const k of ['cups','festival','aiLevel','lastRace','campaign','projects','tutorial'])delete legacy[k];legacy.p.forEach(p=>delete p.bot);ok(E.validateSave(legacy))
}
function maps(){
 for(const n of [28,36,60]){
  const t=chart(n),curves=fairways(t);eq(curves.length,n);
  let length=0,min=Infinity;
  for(let [i,c] of curves.entries()){
   ok(c.getPointAt(0).distanceTo(approach(t[i]))<1e-5);ok(c.getPointAt(1).distanceTo(approach(t[(i+1)%n]))<1e-5);
   for(let j=0;j<=125;j++){
    const p=c.getPointAt(j/125);
    for(const a of t)min=Math.min(min,Math.hypot((p.x-a.x)/(a.r+.54),(p.z-a.z)/(a.d+.54)));
   }
   length+=c.getLength()
  }
  ok(min>1,'blocked passage '+min);console.log(n,'islands. Course',Math.round(length),'clear.')
 }
}
function puzzles(){
 for(let n=0;n<4;n++)for(let seed=1;seed<=240;seed++){
  const p=Q.canals(seed,n);ok(!Q.flow(p.size,p.src,p.tiles).win);ok(E.sum(p.turns)<=p.steps);
  p.turns.forEach((v,i)=>{for(let j=0;j<v;j++)p.tiles[i]=Q.turnMask(p.tiles[i])});ok(Q.flow(p.size,p.src,p.tiles).win);
  const c=Q.cargoPuzzle(seed,n);eq(Q.totals(c.cargo,c.answer),c.target);eq(c.qty,c.answer.length);
  const l=Q.lockPick(seed,n);eq(Q.compare(l.key,l.key),[l.size,0]);
  const r=Q.road(seed,n,true);ok(r.gates.every((g,i)=>!g.rocks.includes(g.lane)&&(!i||g.time>r.gates[i-1].time&&Math.abs(g.lane-r.gates[i-1].lane)<=1)));
 }
}
function friendly(){
 const original=create()
 for(let index=0;index<RACES.length;index++){
  const playing=move(original,{type:'friendly',index,seed:231+index})
  ok(E.validateSave(playing))
  eq(playing.test.ids,[0,1,2])
  eq(playing.test.type,index)
  assert.throws(()=>move(playing,{type:'roll'}))
  const complete=move(playing,{type:'done',seed:231+index,won:true,scores:[2,6,9]})
  ok(E.validateSave(complete))
  eq(complete,{...original,test:null})
  eq(move(complete,{type:'roll'}).dice,move(original,{type:'roll'}).dice)
 }
 assert.throws(()=>move(original,{type:'friendly',index:RACES.length,seed:551}))
 assert.throws(()=>move(move(original,{type:'roll'}),{type:'friendly',index:0,seed:551}))
}
function arenas(){
 const room=i=>new Contest(i,2026,1,[0,1,2]);
 const paint=room(3);eq(normalizeKey('Numpad7'),'Digit7');eq(new Set(bindings.flat()).size,15);
 for(let c of ['KeyW','KeyQ','Numpad4','Numpad7','KeyL','KeyU'])paint.input(c,true);
 paint.advance(.151);ok(paint.players.every(p=>p.dash&&p.points>=5));ok(paint.players[2].vx>0&&paint.players[1].vx<0&&paint.players[0].vz<0);
 paint.clear();ok(paint.players.every(p=>!p.pressed.size));
 const ice=room(5);ice.advance(.81);ok(ice.players.every(p=>p.out));ice.advance(1.33);ok(ice.players.every(p=>!p.out));
 ice.input('KeyQ',true);ice.advance(.19);ok(ice.players[0].y>.7);
 const ships=room(4);ships.input('Digit7',true);ships.advance(.02);ok(ships.bullets.length);ships.clear();
 ships.bullets=[{x:ships.w-.01,z:0,id:1,vx:15,vz:0,life:5,bounce:1}];ships.advance(.01);ok(ships.bullets[0].vx<0&&!ships.bullets[0].bounce);
 const [a,b]=ships.players;Object.assign(a,{x:ships.mines[0].x,z:ships.mines[0].z});ships.advance(.01);eq(a.hp,2);
 a.guard=0;ships.damage(a,b,1,0);a.guard=0;ships.damage(a,b,1,0);ok(a.out);eq(b.points,4);ships.advance(1.3);eq(a.hp,3);
 const gates=room(6);gates.nextGate=99;gates.gates=[{speed:6,z:2.24,gap:-8,half:1,high:false,passed:[],hit:[]}];
 gates.players.forEach(p=>p.z=4);gates.input('KeyU',true);gates.advance(.51);eq(gates.scores,[-2,-2,2]);
 const push=room(7);Object.assign(push.players[0],{x:4,z:0});Object.assign(push.players[1],{x:5.7,z:0});
 push.input('KeyD',true);push.input('KeyQ',true);push.advance(.51);ok(push.players[1].out&&push.players[0].points===3);
 for(let i=3;i<RACES.length;i++)for(let skill=0;skill<3;skill++){
  const simulate=dt=>{
    let g=new Contest(i,5511,skill,[0,1,2],()=>{},skill);g.players.forEach(p=>p.bot=true);
    while(!g.done){g.advance(dt);g.events.length=0}
    ok(g.players.every(p=>Number.isFinite(p.x+p.y+p.z+p.vx+p.vz+p.vy)&&Number.isInteger(p.points)));
    eq(g.stepIndex,g.length*100);return g.scores
  };
  eq(simulate(.025),simulate(1/60))
 }
}
function campaigns(){
 const count=Number(process.argv[2])||6;let games=0,actions=0,live=0,played=new Set();
 for(let game=0;game<count;game++)for(let mode=0;mode<3;mode++)for(let calm of [false,true]){
  const opt={calm,chartSize:Number(process.argv[3])||undefined,bots:[false,true,true],aiLevel:game%3};
  let s=E.createGame(FLEETS,[0,2,3].map(x=>(x+game)%6),mode,182+game*865317,opt);
  const initial=s,cmds=[];
  const record=!opt.chartSize&&game===1&&mode===0&&!calm;
  while(s.phase!=='over'){
   if(!E.validateSave(s))throw Error('Rejected '+[game,mode,calm,s.phase,s.turn]);
   if(actions%11===0)s=JSON.parse(JSON.stringify(s));
   if(record&&s.phase==='chapter'&&s.round===24){
    const fixture=structuredClone(s);
    fixture.p.forEach(p=>{p.bot=false;p.cash=Math.max(156,p.cash);p.cargo=Math.max(2,p.cargo)});
    fs.writeFileSync('qa/lategame.json',JSON.stringify(fixture));
   }
   const cmd=Bots.actor(s)?Bots.botTurn(s):Bots.decide(s);cmds.push(cmd);
   if(s.phase==='race'){live++;played.add(s.test.type)}
   try{s=move(s,cmd)}catch(e){console.error({game,mode,calm,phase:s.phase,turn:s.turn,cmd});throw e}
   actions++;ok(cmds.length<4000)
  }
  ok(E.validateSave(s));eq(s.turn,MODES[mode].rounds*3);eq(s.trace.length,6);
  eq(s.cups.length,calm?6:s.round);
  if(!calm)eq(new Set(s.cups.slice(0,RACES.length).map(c=>c.type)).size,Math.min(s.cups.length,RACES.length));
  eq(s.projects.length,mode===0?6:0);
  if(record){
   fs.writeFileSync('qa/replay.json',JSON.stringify({initial,cmds,final:s}));
   fs.writeFileSync('qa/finale.json',JSON.stringify(s))
  }
  games++
 }
 eq(played.size,RACES.length);
 console.log('Verified',games,'full games,',actions,'actions,',live,'joint challenges. All modes, AI levels and calm rules.')
}
rules();maps();puzzles();friendly();arenas();campaigns();console.log('PASS');
