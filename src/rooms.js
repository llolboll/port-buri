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

// Keys stay on the device and never travel in invitations or Realtime broadcasts.
const prefix='buri.27.seat.'
function read(id){
 for(const area of ['localStorage','sessionStorage']){
  try{const item=JSON.parse(window[area].getItem(prefix+id));if(item)return item}catch{}
 }
 return null
}
export const remembered=code=>validCode(code)&&read(code)
export function recent(){
 const code=read('recent')
 return remembered(code)?code:null
}
export function remember(r){
 for(const area of ['localStorage','sessionStorage']){
  try{
   const db=window[area]
   db.setItem(prefix+r.code,JSON.stringify({key:r.key,seat:r.seat}))
   db.setItem(prefix+'recent',JSON.stringify(r.code))
   return area==='localStorage'
  }catch{}
 }
 return false
}
export function forget(code){
 if(!validCode(code))return
 for(const area of ['localStorage','sessionStorage']){
  try{
   const db=window[area]
   db.removeItem(prefix+code)
   if(db.getItem(prefix+'recent')===JSON.stringify(code))db.removeItem(prefix+'recent')
  }catch{}
 }
}
export async function voyage(credentials,op,data={}){
 const {code,key,tab,epoch,rev}=credentials
 const request={op,code,key,tab,epoch,rev,...data}
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),op==='create'||op==='enter'?16000:6800)
 try{
  const res=await fetch(url+'voyage',{method:'POST',headers:{apikey,'Content-Type':'application/json'},
   body:JSON.stringify({request}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
   signal:abort.signal,keepalive:op==='detach'})
  if(!res.ok)throw Error('Служба комнат · '+res.status)
  return await res.json()
 }finally{clearTimeout(timer)}
}
