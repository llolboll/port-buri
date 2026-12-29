import {COLORS} from './data.js'
import {ic} from './icons.js'
import {esc} from './ui.js'
import {isControl} from './timeline.js'

// The decision-maker can differ from the ship that moved this turn.
export function decision(s,leader=s.active){
 if(s.phase==='auction')return s.auction.at
 if(s.phase==='vote')return s.vote.ids[s.vote.votes.length]
 if(s.phase==='project')return s.fund.done?leader:s.fund.ids[s.fund.bids.length]
 if(s.phase==='chapter'||s.phase==='race')return leader
 return s.active
}
const moves=new Set('respond item roll reroll crew repay loan move land raidOk bid end endNow takeTest build sell sellNow tech marketDo order trade partner offer accept decline expedition sail council vote voteReveal invest projectReveal fundMoney projectDone projectBack'.split(' '))
export function allowed(d,name){
 if(!d)return true
 if(name==='botNext'||name==='pace')return d.host&&d.access
 if(name==='accept'||name==='decline')return d.can&&!!d.r.offer
 if(moves.has(name))return d.can&&!d.r.offer
 return true
}
function lock(el,off){
 if(off){
  if(el.dataset.locked==null)el.dataset.locked=el.disabled?'already':'turn'
  el.disabled=true
 }else if(el.dataset.locked!=null){
  if(el.dataset.locked==='turn')el.disabled=false
  delete el.dataset.locked
 }
}
function trialBanner(s,t,d){
 const parent=document.querySelector('#quitLayer .panel')||document.querySelector('#pauseLayer .panel')||document.querySelector('.testintro, .arena .ahead')
 if(!parent)return
 const live=parent.classList.contains('ahead')
 let banner=parent.querySelector('.roundOwner')
 if(!banner){banner=document.createElement('span');banner.className='roundOwner';banner.setAttribute('role','status');parent.prepend(banner)}
 const text=d.disconnected?'Восстанавливаем связь…':d.r.fast?'Синхронизация…':live?
  (t.multi&&t.t.ids.length===2?'Дуэль · '+t.t.ids.map(i=>'№'+(i+1)).join(' и '):
   d.controls?(t.multi?'Все играют · ты №'+(d.seat+1):'Ты играешь'):'Играет '+s.p[t.t.ids[0]].name):
  (d.host?'Ты ведущий · №'+(d.seat+1):'Ведущий — '+s.p[d.leader].name+' · ты №'+(d.seat+1))
 if(banner.textContent!==text)banner.textContent=text
 banner.style.setProperty('--seat',COLORS[d.seat])
 for(const b of document.querySelectorAll('#layer [data-act^="ch:"]')){
  const [,a,n]=b.dataset.act.split(':')
  const off=isControl(a)?!d.host:(!d.controls||t.multi&&t.t.ids[+n]!==d.seat)
  lock(b,off||!d.access)
 }
}
export function identify(state,d){
 const {mode,s,challenge:t,lesson,busy,preview}=state
 if(mode!=='board'||!s||lesson||preview)return
 if(t){if(d)trialBanner(s,t,d);return}
 const role=d?.actor??decision(s),p=s.p[role]
 if(!p||s.phase==='over')return
 const acting=d?.can&&!d.r.offer
 const key=[role,d?.seat,acting,d?.away,d?.r.offer?.other,d?.leader,d?.member,d?.disconnected,busy,d?.r.pending,d?.r.sending].join(':')
 const orders=document.querySelector('.orders')
 if(orders&&key!==orders.dataset.turnKey){
  orders.dataset.turnKey=key
  orders.classList.toggle('observing',!!d&&!acting)
  orders.classList.toggle('ownTurn',!!acting&&!busy)
  orders.style.setProperty('--pc',COLORS[role])
  const header=orders.querySelector('.actor')
  if(header&&orders.classList.contains('botpanel')&&d?.away){
   header.querySelector('small').textContent='Бот на замене · №'+(role+1)
  }
  if(header&&!orders.classList.contains('botpanel')){
   const heading=d?.disconnected?'Восстанавливаем связь…':d?.r.pending||d?.r.sending?'Отправляем ход…':d?.r.offer?'Решает по обмену':busy?'Корабль в пути':
    d?(acting?(role===d.seat?'Твой ход':'Играй за №'+(role+1)+' · свободно'):'Сейчас ходит'):'Сейчас ходит'
   const title='<span class="turnNumber">'+(role+1)+'</span><div class="pname grow"><small>'+esc(heading)+'</small><b>'+esc(p.name)+'</b></div>'
   const ap=header.querySelector('.ap')
   header.innerHTML=title
   if(ap)header.append(ap)
   header.classList.add('identified');header.setAttribute('role','status')
  }
  orders.querySelector('.watchTurn')?.remove()
  if(d&&!orders.classList.contains('botpanel')){
   function caption(selector,text){
    const el=document.querySelector(selector)
    if(!el)return
    if(el.dataset.original==null)el.dataset.original=el.innerHTML
    if(acting){el.innerHTML=el.dataset.original;delete el.dataset.original}
    else el.textContent=text
   }
   if(s.phase==='ready'){
    caption('.phase-ready .orderbody>h2','Бросок кубиков')
    caption('.phase-ready .orderbody>h2+p',p.name+' бросает два кубика и выбирает длину маршрута.')
   }
   if(s.phase==='course'){
    caption('.phase-course .orderbody>h2','Выбор курса')
    caption('.phase-course .orderbody>h2+small',p.name+' выбирает остров для высадки.')
   }
   caption('.newfoot .latest','Ход №'+(role+1)+' · '+p.name+' · ты за №'+(d.seat+1))
  }
  if(d&&!acting&&!busy&&!orders.classList.contains('botpanel')){
   const phrases={danger:'Выбор защиты',ready:'Ожидаем бросок',course:'Выбор маршрута',land:'Решение на острове',auction:'Ожидаем ставку',manage:'Приказы капитана',vote:'Голосование',chapter:'Итоги главы',project:'Общий проект'}
   const title=d.r.offer?'Обмен на рассмотрении':phrases[s.phase]||'Ожидаем решение'
   const label=d.disconnected?'Возвращаемся в комнату':d.r.pending||d.r.sending?(d.r.intent||'Сверяем партию'):title
   const line=document.createElement('div')
   line.className='watchTurn';line.innerHTML=ic('eye',18)+'<span>'+esc(label)+'</span>'
   header?.after(line)
  }
  for(const [id,b] of [...document.querySelectorAll('.scorestrip .crewcell')].entries()){
   b.classList.toggle('acting',id===role)
   b.classList.toggle('localSeat',id===d?.seat)
   let prefix=b.querySelector('.whohead .scores b')
   if(prefix)prefix.textContent=(id===d?.seat?'Ты · ':'')+s.p[id].name+(s.p[id].bot?' · Бот':d?.r.roster[id]==='away'?' · замена':'')
  }
 }
 if(!d)return
 const panel=document.querySelector('#layer .panel')
 if(panel&&['atlas','tile','contracts','portfolio','ship','market','bank','offer','trade','confirm','project','vote','report'].includes(state.dialog)){
  let b=panel.querySelector('.dialogTurn')
  if(!b){b=document.createElement('div');b.className='dialogTurn';panel.prepend(b)}
  const caption=(d.disconnected?'Нет связи':d.r.pending||d.r.sending?(d.r.intent||'Сохраняем действие'):d.can?(d.r.offer?'Тебе предлагают обмен':'Твой ход'):'Сейчас решает')+' · №'+(role+1)+' '+p.name
  if(b.textContent!==caption)b.textContent=caption
  b.style.setProperty('--pc',COLORS[role])
 }
 for(const b of document.querySelectorAll('#ui [data-act],#layer [data-act]')){
  const name=b.dataset.act.split(':')[0]
  lock(b,!allowed(d,name)||(!acting&&!!b.closest('.ordersgrid')))
 }
 for(const b of document.querySelectorAll('#layer input[type=number],#layer select:not(#portSearch)'))lock(b,!acting)
 if(d.r.offer&&!d.can&&state.dialog!=='offer'){
  const row=orders?.querySelector('.watchTurn span')
  if(row&&row.textContent!=='Ответ на обмен')row.textContent='Ответ на обмен'
 }
}
