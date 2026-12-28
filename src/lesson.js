import * as E from './engine.js';
import {FLEETS} from './data.js';
import {btn} from './ui.js';
import {ic} from './icons.js';

// A seeded trip through the real economy. The live match is held separately.
export const sample=()=>E.createGame(FLEETS,[0,2,3],0,182,{bots:[false,true,true],tutorial:true});
export function instruction(s,page){
 const p=E.cur(s);
 if(s.turn===1){
  if(s.phase==='ready')return [1,'roll','Учебная глава','Ты управляешь красным «Рубином». Остальные капитаны — боты. Здесь один раунд и общая арена. Цель игры — набрать больше всех очков к финалу. Звезда у имени показывает текущий счёт. Брось кубики справа.'];
  if(s.phase==='course')return [2,'move:2','Два кубика, три варианта','Выпали 5 и 2. Бесплатно можно плыть на 5, 2 или 7 островов. Ветер позволяет сдвинуться ещё на шаг. Нажми +2 и плыви в Смоляную.'];
  if(s.phase==='land')return [3,'land:buy','Займи причал','Купи Смоляную за 90 монет. Теперь соперники будут платить тебе за остановку. На торгах порт мог бы достаться другому игроку.'];
  if(s.ap===2)return page==='portfolio'?
   [5,'build:2:0','Построй склад','Заплати 40 монет и отдай один ящик. Пошлина вырастет с 16 до 24 монет. Стройка в точке стоянки дешевле на 15 монет.']:
   [4,'portfolio','У тебя два приказа','После прибытия можно выполнить два действия. На бирже меняют груз, в порту строят и улучшают корабль. В походе можно выиграть славу. Начни со склада. Выбери «Стройки» справа.'];
  if(s.ap===1)return page==='contracts'?
   [7,'order:0:'+s.orders[0].id,'Доставь два ящика','Первый заказ принимают в любом порту. Сдай оставшиеся два ящика и получи '+E.payout(s,s.orders[0]).cash+' монет и '+E.payout(s,s.orders[0]).vp+' славы.']:
   [6,'contracts','Один приказ остался','Ящики нужны для стройки и торговли. Нажми «Заказы», чтобы обменять оставшийся груз на деньги и славу.'];
  return [8,'end','Ход завершён','Появился красный флаг, а заказ принёс деньги. Передай ход «Лазури». Оба бота сыграют сами, а затем вас ждёт мини-игра на троих.']
 }
 return [9,'leaveLesson','Первая глава пройдена','Ты построил склад, выполнил заказ и сыграл с ботами на арене. '+E.ranking(s).map((v,i)=>(i+1)+'. '+s.p[v.id].name+' — '+v.total).join(' · ')+'. В большой партии откроются тайные проекты, законы, кредиты и абордаж.']
}
export function display(s,page,root){
 const [step,action,title,text]=instruction(s,page),finished=step===9;
 const next=root.querySelector('[data-act="'+action+'"]');
 const headline='<div class="tutorhead"><span>'+ic('wheel',17)+' Учебный рейс · '+step+' / 9</span>'+btn('leaveLesson',finished?'В меню':'Выйти','','link')+'</div>';
 const body=headline+'<h3>'+title+'</h3><p>'+text+'</p>'+
   (finished?btn('lessonNew','Настроить партию','ship','primary full'):'')+
   '<div class="tutorline"><i style="width:'+100*step/9+'%"></i></div>';
 root.querySelector('.tutor')?.remove();
 if(page){
  const scroll=root.querySelector('.scroll');
  if(scroll)scroll.insertAdjacentHTML('afterbegin','<div class="tutor inset">'+body+'</div>')
 }else{
  root.insertAdjacentHTML('beforeend','<section class="tutor free">'+body+'</section>')
 }
 for(const b of root.querySelectorAll('button[data-act]')){
  let a=b.dataset.act;
  if(!['leaveLesson','lessonNew','close','sound','fs',action].includes(a))b.disabled=true
 }
 if(next){
  next.classList.add('lessonnext');
  requestAnimationFrame(()=>{if(next.isConnected)next.scrollIntoView({block:'nearest',behavior:'instant'})})
 }
 document.querySelectorAll('.haven').forEach(t=>t.classList.toggle('learnmove',action==='move:2'&&t.dataset.tile==='2'))
}
