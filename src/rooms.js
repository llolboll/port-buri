// A browser publishable key only. Room codes are issued by the database.
const url='https://ywsqlujlsodhirilehiw.supabase.co/rest/v1/rpc/'
export const realtime='wss://ywsqlujlsodhirilehiw.supabase.co/realtime/v1'
export const apikey='sb_publishable_cLFDprVz3D-sW2jjpvQIDg_B6MadMDe'
export const site='https://llolboll.github.io/port-buri/'
export const validCode=code=>/^P[0-9A-F]{12}$/.test(code)
// 48 bits of room id, preserving the original invitation format for older games.
const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export function prettyCode(code){
 if(!validCode(code))return ''
 let n=parseInt(code.slice(1),16),v=''
 for(let i=0;i<10;i++){v=alphabet[n%32]+v;n=Math.floor(n/32)}
 return v.slice(0,5)+'-'+v.slice(5)
}
export function roomCode(value){
 let v=String(value||'').trim().toUpperCase()
 const tag=v.match(/(?:^|[#?&])JOIN=([^?&#\s]+)/)
 if(tag)try{v=decodeURIComponent(tag[1]).toUpperCase()}catch{return ''}
 v=v.replace(/[\s\u200b\-–—−]/g,'').replace(/[АВЕКМНОРСТУХІ]/g,c=>'ABEKMHOPCTYXI'['АВЕКМНОРСТУХІ'.indexOf(c)])
 if(validCode(v))return v
 if(v.length!==10)return ''
 let n=0
 for(const ch of v.replaceAll('O','0').replace(/[IL]/g,'1')){
  const index=alphabet.indexOf(ch)
  if(index<0)return ''
  n=n*32+index
 }
 return n<2**48?'P'+n.toString(16).padStart(12,'0').toUpperCase():''
}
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
 const request={op,code,key,tab,epoch,rev,client:3,tempest:1,...data}
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),op==='create'||op==='enter'?16000:6800)
 try{
  const res=await fetch(url+'voyage',{method:'POST',headers:{apikey,'Content-Type':'application/json'},
   body:JSON.stringify({request}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
   signal:abort.signal,keepalive:op==='detach'})
  if(!res.ok)throw Error('Служба комнат · '+res.status)
  return await res.json()
 }finally{clearTimeout(timer)}
}
