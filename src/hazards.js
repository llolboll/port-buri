import {BOARD,TECH} from './data.js'

// Costs are [coins, crates, wind]. The five threats are dealt separately from
// all economic events. Reading the forecast never advances the dice stream.
export const hazards=[
 {key:'tornado',name:'Торнадо',icon:'vortex',perk:0,
  body:'Смерч тянет корабль к воронке. Ящики срываются с палубы.',
  defense:'Выйти из воронки',cost:[0,0,2],fallback:'Сбросить балласт',price:[0,1,0],risk:'Поймать поток',
  rule:'Срывает до 2 ящиков и отнимает 1 ветер.'},
 {key:'storm',name:'Гроза',icon:'bolt',perk:3,
  body:'Молния бьёт в снасти. Команда ждёт приказа.',
  defense:'Укрыться в бухте',cost:[0,0,2],fallback:'Поставить громоотвод',price:[38,0,0],risk:'Пройти под грозой',
  rule:'Повреждает одно улучшение. На базовом корабле портит до 2 ящиков.'},
 {key:'pirates',name:'Пираты',icon:'skull',perk:2,
  body:'Чёрные паруса на траверзе. Корсары требуют выкуп.',
  defense:'Оторваться от погони',cost:[0,0,2],fallback:'Заплатить выкуп',price:[32,0,0],risk:'Дать залп',
  rule:'Уносят до 2 ящиков и 25 монет. При пустом трюме пробивают борт.'},
 {key:'tsunami',name:'Цунами',icon:'wave',perk:1,
  body:'Поднимается стена воды. Успей закрепить груз.',
  defense:'Развернуться носом',cost:[0,0,2],fallback:'Укрепить палубу',price:[0,1,0],risk:'Оседлать волну',
  rule:'Смывает до 3 ящиков. Если груза меньше двух, вместо этого повреждает корабль.'},
 {key:'raiders',name:'Мародёры',icon:'raid',perk:2,
  body:'Мародёры высадились у причала. Защитить его можно с любого расстояния.',
  defense:'Выслать подкрепление',cost:[0,1,1],fallback:'Нанять стражу',price:[34,0,0],risk:'Поднять ополчение',
  rule:'Снимают один уровень причала. У базового грабят склады. Владение не теряется.'}
]
function sequence(seed,block){
 let x=(seed^Math.imul(block+1,0x9e3779b1))>>>0
 const deck=[0,1,2,3,4]
 for(let i=4;i>0;i--){
  x=(Math.imul(x,1664525)+1013904223)>>>0
  const j=x%(i+1)
  ;[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 // Start with a visible tornado, leave time to buy a port before the first raid.
 if(block===0){
  const first=deck.indexOf(0)
  ;[deck[first],deck[0]]=[deck[0],deck[first]]
  if(deck[1]===4||deck[2]===4){
   const raid=deck.indexOf(4)
   ;[deck[raid],deck[4]]=[deck[4],deck[raid]]
  }
 }
 return deck
}
export function eventAt(s,round=s.round){
 const block=Math.floor((round-1)/5),deck=sequence(s.initialSeed,block)
 if(block&&deck[0]===sequence(s.initialSeed,block-1)[4]){
  const t=deck[0];deck[0]=deck[1];deck[1]=t
 }
 return hazards[deck[(round-1)%5]]
}
export function outlook(s){
 if(!s.tempest)return null
 const h=eventAt(s),p=s.p[s.active]
 let target=-1
 if(h.key==='raiders'){
  for(let i=0;i<s.tiles.length;i++){
   const b=s.tiles[i]
   if(b.owner===p.id&&(target<0||b.level>s.tiles[target].level))target=i
  }
 }
 const gate=target>=0?0:s.round===1?4:3+((s.initialSeed>>>((s.round*3)%23))+s.round)%4
 const waterRaid=h.key==='raiders'&&target<0
 return {...h,gate,target,
  body:waterRaid?'Своих причалов нет. Мародёры на шлюпках тянутся к грузу.':h.body,
  risk:waterRaid?'Отбить налёт':h.risk,
  defense:waterRaid?'Уйти от шлюпок':h.defense,
  fallback:waterRaid?'Откупиться':h.fallback,
  warning:target<0?'Опасны пути от +'+gate+' шагов':'Набег на «'+BOARD[target].name+'» при любом ходе'}
}
export function intercept(s,from,n){
 if(!s.tempest||n<outlook(s).gate)return false
 s.tempest.crossing={from,n}
 s.phase='danger'
 return true
}
function damage(s,h,p){
 let cargo=0,cash=0,wind=0,part=-1,port=-1
 // Never remove more than one installed level. Capacity changes are handled
 // by the same credit() used by the rest of the economy.
 const hole=h.key==='storm'||h.key==='tsunami'&&p.cargo<2||h.key==='pirates'&&!p.cargo
 if(hole){
  const installed=p.tech.map((level,i)=>level?i:-1).filter(i=>i>=0)
  if(installed.length)part=installed[(s.initialSeed+s.turn*17)%installed.length]
  else{cargo=2;if(p.cargo<2)cash=22}
 }else if(h.key==='tornado'){cargo=2;wind=1}
 else if(h.key==='tsunami')cargo=3
 else if(h.key==='pirates'){cargo=2;cash=25}
 else if(h.target>=0&&s.tiles[h.target].level>1)port=h.target
 else{cargo=h.target>=0?1:2;cash=35}
 return {cash:Math.min(cash,p.cash),cargo:Math.min(cargo,p.cargo),wind:Math.min(wind,p.wind),part,port}
}
function describe(s,p,d){
 const out=[]
 if(d.part>=0)out.push('Пробоина · '+TECH[d.part].name+' '+p.tech[d.part]+' → '+(p.tech[d.part]-1))
 if(d.port>=0){
  const level=s.tiles[d.port].level
  out.push('«'+BOARD[d.port].name+'» · ур. '+level+' → '+(level-1)+(level===3?' без специализации':''))
 }
 if(d.cash)out.push('−'+d.cash+' мон.')
 if(d.cargo)out.push('−'+d.cargo+' груз.')
 if(d.wind)out.push('−'+d.wind+' ветер')
 return out.join(' · ')||'Терять нечего'
}
function protection(p,type,name,cost){
 const [cash,cargo,wind]=cost
 return {type,name,cash,cargo,wind,allowed:p.cash>=cash&&p.cargo>=cargo&&p.wind>=wind}
}
export function response(s,capacity,maxWind){
 const h=outlook(s),p=s.p[s.active],part=p.tech[h.perk]
 const fort=h.target>=0&&s.tiles[h.target].level===4
 const threshold=Math.max(2,4-part-(fort?1:0))
 const loss=damage(s,h,p)
 if(loss.part>=0){
  const after={...p,tech:p.tech.slice()}
  after.tech[loss.part]--
  loss.cargo=Math.max(0,p.cargo-capacity(after))
  loss.wind=Math.max(0,p.wind-maxWind(after))
 }
 const plans=[protection(p,'defend',h.defense,h.cost),protection(p,'pay',h.fallback,h.price)]
 return {h,threshold,fort,part,plans,loss,penalty:describe(s,p,loss)}
}
export function settle(s,cmd,info,roll,credit){
 const {h,threshold,plans,loss,penalty}=info,p=s.p[s.active]
 const opt=plans.find(o=>o.type===cmd.choice),risk=cmd.choice==='risk'
 if(cmd.at!==s.turn||!risk&&!opt?.allowed)throw Error('Это решение сейчас недоступно.')
 const die=risk?roll():0,won=!risk||die>=threshold
 let title=risk?h.risk:opt.name
 let result
 if(!risk){
  const fame=cmd.choice==='defend'?1:0
  credit(p,-opt.cash,-opt.cargo,-opt.wind,fame)
  result=describe(s,p,opt)+(fame?' · +1 слава':'')
 }else if(won){
  credit(p,18,0,0,3)
  result='+18 мон. · +3 славы'
 }else{
  if(loss.part>=0)p.tech[loss.part]--
  if(loss.port>=0){
   const b=s.tiles[loss.port]
   b.level--
   if(b.level<3)b.branch=0
  }
  credit(p,-loss.cash,-loss.cargo,-loss.wind)
  result=penalty
 }
 const row={turn:s.turn,site:h.target>=0?h.target:p.pos,choice:cmd.choice,die,threshold,won,title,result}
 s.tempest.history.push(row)
 delete s.tempest.crossing
 return h.name+' · '+(h.target>=0?'«'+BOARD[h.target].name+'» · ':'')+title+(die?' · выпало '+die:'')+' · '+result
}
export function latestEvent(s){
 const v=s.tempest?.history.at(-1)
 return v?.turn===s.turn?v:null
}
const int=(n,l,u)=>Number.isInteger(n)&&n>=l&&n<=u
export function validTempest(s){
 if(s.v===1)return s.tempest===undefined&&s.phase!=='danger'
 if(s.v!==2||!s.tempest||s.series||s.tutorial||s.rules!==2)return false
 const {crossing,history}=s.tempest
 if(!Array.isArray(history)||history.length>s.turn)return false
 if(!history.every((a,i)=>a&&int(a.turn,1,s.turn)&&(!i||a.turn>history[i-1].turn)
  &&int(a.site,0,s.tiles.length-1)&&['risk','defend','pay'].includes(a.choice)&&int(a.threshold,2,4)
  &&(a.choice==='risk'?int(a.die,1,6):a.die===0)&&a.won===(a.die===0||a.die>=a.threshold)
  &&[a.title,a.result].every(t=>typeof t==='string'&&t.length<=180)))return false
 if(['ready','course','danger'].includes(s.phase)&&latestEvent(s))return false
 if(s.phase!=='danger')return crossing===undefined
 const max=s.tiles.length===60?17:13
 return int(crossing?.from,0,s.tiles.length-1)&&int(crossing.n,Math.max(1,outlook(s).gate),max)
   &&(crossing.from+crossing.n)%s.tiles.length===s.p[s.active].pos
}
