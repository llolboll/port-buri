import {chart} from './islands.js'
import {BOARD,COLORS,GUILDS,STOPS} from './data.js'
import {RELICS,findAt,shrine} from './relics.js'
import {cur,courses,cardPrice,rent,districts,routeMap,lapIncome} from './engine.js'
import {ic} from './icons.js'
import {btn,esc,row,ib,wind,gold,player,panel} from './ui.js'

const NAMES=['Все','Курс','Тайники','Общие арены','Святилища','Владения']
const notes={
 start:'Здесь принимают любой заказ. При пересечении старта флот выдаёт аванс.',
 market:'Выгодный курс на бирже. Возьми бесплатный груз или монеты с товаром.',
 trial:'Выбирай между испытанием и припасами.',
 dock:'Заход на верфь снижает стоимость улучшения корабля на 30 монет.',
 event:'В гавани ждёт событие с двумя исходами.',
 clash:'Вызови обоих соперников на арену. Все получат награду, и ты продолжишь ход.'
}
const toPoint=({x,z},b)=>[+(410+x*b).toFixed(2),+(254+z*b).toFixed(2)]
function rose(){
 return '<g transform="translate(410 254)" opacity=".15" stroke="#bceadf" fill="none">'+[44,54,132,205,272,372].map(r=>'<circle r="'+r+'" stroke-dasharray="'+(r===54?'1 4':'0')+'"/>').join('')+
  Array.from({length:16},(_,i)=>'<path transform="rotate('+i*22.5+')" d="M0 -490V-65 L-6 -5 L0 0 L6 -5 L0 -65"/>').join('')+'</g>'
}
const tone=(s,t)=>s.tiles[t.i].owner>=0?COLORS[s.tiles[t.i].owner]:GUILDS[t.g]?.hue||'#ffe4a0'
function grid(s,selected,mode,ways){
 const all=chart(s.tiles.length),b=Math.min(371/Math.max(...all.map(t=>Math.abs(t.x))),211/Math.max(...all.map(t=>Math.abs(t.z))))
 const xy=all.map(t=>toPoint(t,b)),p=cur(s)
 const path=xy.map(([x,z],i)=>{
  const [u,v]=xy[(i+1)%xy.length],heading=Math.atan2(v-z,u-x)*180/Math.PI
  const on=ways.some(w=>(i-p.pos+all.length)%all.length<w.n)
  return '<g class="'+(on?'litWay':'faintWay')+'"><path d="M'+x+' '+z+'L'+u+' '+v+'"/><path class="dir" d="M-3 -3.2L4.6 0L-3 3.2L-1 0Z" transform="translate('+((x+u)/2)+' '+((z+v)/2)+') rotate('+heading+')"/></g>'
 }).join('')
 const svg='<svg aria-hidden="true" viewBox="0 0 820 508">'+rose()+path+'</svg>'
 const markers=xy.map(([x,y],i)=>{
  const t=BOARD[i],b=s.tiles[i],owners=s.p.filter(p=>p.pos===i)
  const relic=findAt(s,i),cache=relic>=0,route=ways.find(w=>w.i===i),mine=selected===i
  const hit=[true,route,cache,t.type==='clash',t.type==='wonder',b.owner>=0][mode]
  const tag=cache?'Тайник · '+RELICS[relic].name:t.g>=0?GUILDS[t.g].name:STOPS[t.type][1]
  const flags=owners.map(q=>'<i style="--fleet:'+COLORS[q.id]+'">'+(q.id+1)+'</i>').join('')
  return '<button data-act="atlasPick:'+i+'" class="mapPin '+(mine?'picked ':'')+(owners.length?'shipPin ':'')+(hit?'':'faded ')+(route?'possible ':'')+(cache?'chestPin ':'')+(t.g<0?'basePin':'')+'" aria-pressed="'+mine+'" title="'+esc(i+' · '+t.name+' — '+tag)+'" style="--tone:'+tone(s,t)+';left:'+x/8.2+'%;top:'+y/5.08+'%">'+
   '<b>'+i+'</b>'+(flags?'<span class="fleetPins">'+flags+'</span>':'')+(cache?'<span class="glint">✦</span>':'')+'</button>'
 }).join('')
 return '<div class="oceanGrid">'+svg+markers+'<div class="gridNote">СЕВЕР ↑</div><div class="gridCount">'+all.length+' островов · '+districts(s).length+' районов</div></div>'
}
function portInfo(s,i,ways){
 const t=BOARD[i],v=s.tiles[i],p=cur(s),o=ways.find(q=>q.i===i),n=s.tiles.length
 const j=findAt(s,i),item=t.type==='wonder'?RELICS[shrine(i)]:RELICS[j]
 const district=GUILDS[t.g]
 const labels=row(ib('atlasPick:'+((i+n-1)%n),'left','Предыдущий остров','quiet')+'<b>Остров '+i+'</b>'+ib('atlasPick:'+((i+1)%n),'right','Следующий остров','quiet'),'between')
 const detail=t.g>=0?(v.owner>=0?row(player(s.p[v.owner])+gold('−'+rent(s,i)),'between')+'<p>Уровень '+v.level+' · пошлина за высадку</p>':row('Цена причала'+gold(cardPrice(s,i)),'between')+'<p>Базовая пошлина · '+t.base+'</p>'):'<p>'+(notes[t.type]||'Выбери реликвию со славой или припасы.')+'</p>'
 const step=(i-p.pos+n)%n,near=s.p.filter(q=>q.pos===i).map(player)
 const foot=o&&!p.bot?btn('move:'+o.n,'Плыть сюда +'+o.n+(o.wind?wind(o.wind):'')+(o.fee?gold('−'+o.fee):''),'ship','primary full'):''
 return '<section class="seaInfo" style="--tone:'+tone(s,t)+'">'+labels+
  '<small>'+ic(district?.sigil||STOPS[t.type][0],16)+' '+(district?.name||STOPS[t.type][1])+'</small><h2>'+esc(t.name)+'</h2>'+
  '<div class="gridDistance">'+(step?'Через '+step+' '+(step%10===1&&step!==11?'переход':step%10>=2&&step%10<=4&&!(step>=12&&step<=14)?'перехода':'переходов'):'Сейчас здесь')+
  (i===0?gold('+'+lapIncome(s)):'')+'</div>'+
  (near.length?row(near.join(''),'wrap'):'')+detail+
  (item?'<div class="gridRelic"><b>'+ic(item.icon,16)+' '+(j>=0?'Тайник · ':'')+item.name+'</b><p>'+item.desc+'</p></div>':'')+
  '<div class="gridButtons">'+foot+btn('locate:'+i,'Рассмотреть в 3D','eye','dark full')+btn('tile:'+i,'Сведения об острове','info','link full')+'</div></section>'
}
export function navigation(s,index=cur(s).pos,mode=0){
 const ways=s.phase==='course'?courses(s):[],grand=!!s.caches
 const filters=NAMES.map((str,i)=>!grand&&[2,3,4].includes(i)?'':btn('atlasFilter:'+i,str,'',i===mode?'primary':'dark',i===1&&!ways.length)).join('')
 const select='<select id="portSearch" aria-label="Найти остров">'+routeMap(s).map(t=>'<option value="'+t.i+'" '+(index===t.i?'selected':'')+'>'+t.i+' · '+esc(t.name)+'</option>').join('')+'</select>'
 const jump=s.p.map(q=>btn('atlasPick:'+q.pos,player(q),'ship','link')).join('')
 const controls=grand?'<div class="relicStrip">'+s.caches.map((i,j)=>'<button data-act="atlasPick:'+i+'" style="--tone:'+RELICS[j].color+'">'+ic(RELICS[j].icon,19)+'<span><b>'+RELICS[j].name+'</b><small>'+i+' · '+BOARD[i].name+'</small></span></button>').join('')+'</div>':''
 return panel('Морская карта','<div class="gridBar">'+filters+select+'</div><div class="chartBody">'+grid(s,index,mode,ways)+portInfo(s,index,ways)+'</div>'+controls,
  'xl nautical',row(jump,'wrap')+row(btn('legend','Справочник','book','dark')+btn('close','К игре','back','primary')),'compass')
}
export function initialPin(s,mode,index){
 const options=[[],s.phase==='course'?courses(s).map(w=>w.i):[],s.caches||[],...['clash','wonder'].map(type=>routeMap(s).filter(t=>t.type===type).map(t=>t.i)),s.tiles.flatMap((v,i)=>v.owner>=0?[i]:[])]
 const pins=options[mode]||[],p=cur(s)
 return pins.includes(index)||!pins.length?index:pins.slice().sort((a,b)=>(a+s.tiles.length-p.pos)%s.tiles.length-(b+s.tiles.length-p.pos)%s.tiles.length)[0]
}
