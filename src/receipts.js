// A receipt is only a move, never a peer-provided game state. It follows a
// successful write. Guests replay the same rules locally. The next scheduled
// heartbeat also verifies the snapshot, including after a missed broadcast.
const fastMoves=new Set('respond item roll reroll crew repay loan move land bid end build sell tech market order'.split(' '))
export const replayable=(s,cmd)=>fastMoves.has(cmd?.type)&&['ready','course','danger','auction','land','manage'].includes(s.phase)
export function mark(s){
 return [s.seed,s.turn,s.active,s.phase,s.serial,s.ap,s.log.length,s.auction?.at,...(s.tempest?[s.tempest.history.length,s.tempest.history.at(-1)?.result,s.tempest.crossing?.n]:[]),s.p.map(p=>[p.pos,p.cash,p.vp,p.debt,p.wind,p.cargo].join('/')).join(',')].join('|')
}
function identical(a,b){
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
 const keys=Object.keys(a).filter(k=>a[k]!==undefined)
 return keys.length===Object.keys(b).filter(k=>b[k]!==undefined).length&&keys.every(k=>Object.hasOwn(b,k)&&identical(a[k],b[k]))
}
export function confirmed(board,s){
 return !board.offer&&identical(board.s,{...s,time:board.s.time})
}
export function intent(cmd){
 if(!cmd)return ''
 if(cmd.type==='bid')return cmd.amount?'Ставка · '+cmd.amount:'Пас на торгах'
 if(cmd.type==='move')return 'Курс · '+cmd.n+' '+(cmd.n===1?'переход':cmd.n>=2&&cmd.n<=4?'перехода':'переходов')
 return ({respond:'Ответ на угрозу',roll:'Бросок кубиков',reroll:'Новый бросок',end:'Передаём ход',order:'Сдаём груз',build:'Улучшаем порт',tech:'Улучшаем корабль',land:cmd.what==='buy'?'Покупаем остров':'Высаживаемся',market:'Сделка на рынке'})[cmd.type]||'Сохраняем действие'
}
