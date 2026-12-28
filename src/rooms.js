// A browser publishable key only. Room codes are issued by the database.
const url='https://ywsqlujlsodhirilehiw.supabase.co/rest/v1/rpc/'
export const realtime='wss://ywsqlujlsodhirilehiw.supabase.co/realtime/v1'
export const apikey='sb_publishable_cLFDprVz3D-sW2jjpvQIDg_B6MadMDe'
export const site='https://llolboll.github.io/port-buri/'
export const validCode=code=>/^P[0-9A-F]{12}$/.test(code)
export const roomCode=value=>value.trim().toUpperCase().replace(/[\s-]/g,'')
export const prettyCode=code=>code.replace(/^(P?)(....)(....)(....)$/,(_,p,a,b,c)=>(p?'P-':'')+a+'-'+b+'-'+c)
export function inviteCode(hash){
 const code=roomCode(new URLSearchParams(hash.slice(1)).get('join')||'')
 return validCode(code)?code:null
}
async function rpc(method,body,closing=false){
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),9000)
 try{
  const res=await fetch(url+method,{method:'POST',headers:{apikey,'Content-Type':'application/json'},
   body:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
   signal:controller.signal,keepalive:closing})
  if(!res.ok)throw Error('Ошибка службы комнат ('+res.status+')')
  if(!closing)return await res.json()
 }finally{clearTimeout(timer)}
}
const isId=s=>typeof s==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s)
export async function register(){
 const room=await rpc('open_room',{})
 if(!room||!validCode(room.code)||!room.code.startsWith('P')||!isId(room.endpoint)||!isId(room.token))throw Error('Комната временно недоступна')
 return room
}
export async function find(code){
 const endpoint=await rpc('find_room',{invitation:code})
 return isId(endpoint)?endpoint:null
}
export function revoke(token){
 if(isId(token))return rpc('close_room',{token},true).catch(()=>{})
}
