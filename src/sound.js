export function createMixer(settings){
 const music=document.querySelector('#theme');let ac=null,active=false;
 function sync(home=active){
  active=home;
  if(!music)return;
  music.volume=settings.volume*.0054;
  if(active&&settings.music&&settings.sound&&!document.hidden)music.play().catch(()=>{});
  else if(!music.paused)music.pause()
 }
 function unlock(){
  if(!settings.sound)return;
  try{
   if(!ac)ac=new AudioContext();
   if(ac.state==='suspended')ac.resume().catch(()=>{});
   if(active&&music?.paused)sync()
  }catch{}
 }
 function fx(name){
  if(!settings.sound||!ac||!settings.volume)return;
  const t=ac.currentTime;
  const blip=(start,dur,hz,target,vol,type='sine')=>{
   const osc=ac.createOscillator(),gain=ac.createGain(),at=t+start;
   osc.type=type;osc.frequency.setValueAtTime(hz,at);osc.frequency.exponentialRampToValueAtTime(target,at+dur);
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(vol*settings.volume*.007,at+.005);gain.gain.exponentialRampToValueAtTime(.0001,at+dur);
   osc.connect(gain);gain.connect(ac.destination);osc.start(at);osc.stop(at+dur+.01)
  };
  if(name==='cannon'){blip(0,.15,167,42,.35,'triangle');blip(0,.05,487,145,.13,'square')}
  else if(name==='dash')blip(0,.164,83,386,.17,'triangle');
  else if(name==='splash'){blip(0,.28,327,76,.21,'triangle');blip(.07,.12,612,258,.099)}
  else if(name==='jump')blip(0,.18,249,634,.116);
  else if(name==='coin'){blip(0,.27,1650,1510,.28);blip(.038,.21,2673,2660,.105)}
  else if(name==='crash'){blip(0,.24,134,41,.37,'triangle');blip(.018,.28,225,53,.13,'sawtooth')}
  else if(name==='bell'){blip(0,1.28,687,683,.22);blip(0,.56,1419,1421,.137);blip(.007,.34,1978,1999,.074)}
  else if(name==='roll'){for(let i=0;i<8;i++){const hz=184+Math.random()*134;blip(i*.051+i*i*.008,.082,hz*2,hz*.57,.28,'triangle')}}
  else if(name==='start')blip(0,.24,329,812,.113);
  else if(name==='step')blip(0,.148,322,144,.139);
  else blip(0,.058,870,352,.112,'triangle')
 }
 document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',()=>sync());
 return {sync,unlock,fx}
}
