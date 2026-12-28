import {Table} from './board.js';import * as E from './engine.js';import * as U from './ui.js';
let world=new Table(document.querySelector('#sea')),ui=document.querySelector('#ui');let s=E.createGame(['Рубин','Лазурь','Янтарь'],[0,2,3],0,6641);
function preview(i){
 if(i===0){world.setMode('home');ui.innerHTML=U.titleScreen(false,null,{sound:true})}
 else if(i===1){world.setMode('home');ui.innerHTML=U.setup({names:['Рубин','Лазурь','Янтарь'],jobs:[0,2,3],mode:0,calm:false})}
 else{
  if(i===3)s=E.act(s,{type:'roll'});
  ui.innerHTML=U.tableUI(s,{sound:true},false);world.sync(s)
 }
 world.draw(.012)
}
window.pv=preview;preview(0);document.body.dataset.ready='true';

import {Challenge} from './challenge.js';
let game;
window.trygame=(i,at=0,multi=false)=>{
 if(game)game.end(null);
 ui.innerHTML=U.tableUI(s,{sound:true},false);world.sync(s);world.draw(.033);
 game=new Challenge(world,{type:i,seed:17054,cause:multi?'race':'expedition',level:2,ids:multi?[0,1,2]:[s.active]},s.p,()=>{},()=>{},false,s);
 if(at>=0){game.start();game.countdown=0;game.count.hidden=true;for(let t=0;t<at;t+=.02){if(multi&&i===0&&Math.abs(t-1)<.01)game.action("steer",0,-1);if(multi&&i===0&&Math.abs(t-1.54)<.01)game.action("steer",2,1);game.tick(.02)}}
 world.draw(.03)
}
