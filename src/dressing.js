import {ic} from './icons.js'
import {PIRATES,SAILS,cleanName,face,outfit} from './crews.js'
import {esc} from './ui.js'

export const press=(id,text,icon='',kind='')=>'<button type="button" class="'+kind+'" id="'+id+'">'+(icon?ic(icon,20):'')+text+'</button>'
export const shipArt=(sail,extra='')=>'<span class="paperShip vessel'+sail+' '+extra+'" aria-hidden="true"></span>'
export function dock(box,step,title,content,back,keys='',style=''){
 box.className='dock '+style
 const nav=step<0?'':('<nav aria-label="Вход в игру">'+['Капитан','Комната','Готовность'].map((label,i)=>
  '<span class="'+(step===i?'current':step>i?'finished':'')+'"><i>'+(step>i?ic('check',14):i+1)+'</i>'+label+'</span>').join('')+'</nav>')
 box.innerHTML='<header><b>'+ic('anchor',21)+' Порт Бурь</b>'+nav+
  (back?'<button type="button" id="dockBack" aria-label="Назад">'+ic('back',19)+' Назад</button>':'')+
  '</header><div class="dockPage"><h2 id="netTitle">'+esc(title)+'</h2>'+content+'</div>'
 box.setAttribute('aria-labelledby','netTitle')
 box.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Enter'&&e.target.tagName==='INPUT'&&keys){
   e.preventDefault();box.querySelector('#'+keys)?.click()
  }
 }
 if(back)box.querySelector('#dockBack').onclick=back
 if(!box.open)box.showModal()
 box.scrollTop=0
}
export function dressing(box,initial,{back,finish,create,label,primary='saveCrew',step=0,title='Выбери пирата',info=''}){
 const profile={...outfit(initial.skin,initial.sail),nick:cleanName(initial.nick)}
 const $=sel=>box.querySelector(sel)
 const wardrobe='<div class="wardrobe">'+
  '<section class="crewPoster"><div class="posterArt"><span class="rose"></span><span id="portrait"></span></div>'+
  '<h3></h3><span id="epithet"></span>'+
  '<label for="pirateNick">Твоё имя в игре</label><input id="pirateNick" maxlength="16" spellcheck="false" autocomplete="off" value="'+esc(profile.nick)+'"></section>'+
  '<div class="outfits"><div class="railTitle"><b>Капитан</b><span>6 образов</span></div>'+
  '<div class="skinRack">'+PIRATES.map((p,i)=>'<button type="button" class="lookCard" data-skin="'+i+'" style="--hue:'+p.tint+'" title="'+p.title+'">'+
   face({skin:i})+'<b>'+p.name+'</b><i>'+ic('check',15)+'</i></button>').join('')+'</div>'+
  '<div class="railTitle"><b>Паруса</b><span id="sailName"></span></div>'+
  '<div class="sailRack">'+SAILS.map((s,i)=>'<button class="lookCard" type="button" style="--hue:#ffdb88" data-sail="'+i+'" aria-label="'+s.name+'" title="'+s.name+'">'+shipArt(i)+'<i>'+ic('check',14)+'</i></button>').join('')+'</div></div></div>'+
  '<footer><p id="netInfo" role="status">'+esc(info||'Внешность не влияет на характеристики.')+'</p>'+
  (create?press('newRoom','Создать комнату','add'):'')+press(primary,label,'arrow','netPrimary')+'</footer>'
 dock(box,step,title,wardrobe,back,primary,'fitting')
 function repaint(){
  const p=PIRATES[profile.skin]
  $('.crewPoster').style.setProperty('--hue',p.tint)
  $('#portrait').innerHTML=face(profile,'largeBust')
  $('.crewPoster h3').textContent=p.name
  $('#epithet').textContent=p.title
  $('#pirateNick').placeholder=p.name
  $('#sailName').textContent=SAILS[profile.sail].name
  for(const key of ['skin','sail']){
   for(const button of box.querySelectorAll('[data-'+key+']')){
    button.setAttribute('aria-pressed',String(+button.dataset[key]===profile[key]))
    button.onclick=()=>{
     profile[key]=+button.dataset[key];repaint()
    }
   }
  }
 }
 repaint()
 function choose(cb){
  const nick=$('#pirateNick').value
  profile.nick=cleanName(nick)
  if(nick.trim()&&!profile.nick){
   $('#netInfo').textContent='Для имени используй буквы или цифры.'
   $('#pirateNick').focus();return
  }
  cb({...profile})
 }
 $('#'+primary).onclick=()=>choose(finish)
 if(create)$('#newRoom').onclick=()=>choose(create)
}
