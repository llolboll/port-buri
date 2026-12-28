"""Dev build + real room RPC. Measure input to movement and authority delay, with software rasterization disabled."""
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import sys,time
from statistics import median
from pathlib import Path
import json
label=sys.argv[1] if len(sys.argv)>1 else 'sample'
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='build'))
Thread(target=srv.serve_forever,daemon=True).start()
url='http://localhost:%d/PortBuri.html'%srv.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 contexts=[b.new_context(viewport={'width':1050,'height':692}) for _ in range(3)]
 log=[]
 pages=[None]*3
 def until(p,expr):
  deadline=time.monotonic()+52
  while time.monotonic()<deadline:
   if p.evaluate('!!('+expr+')'):return
   p.wait_for_timeout(145)
  raise AssertionError('timeout '+expr)
 def new(i,link=url):
  p=contexts[i].new_page()
  pages[i]=p
  p.set_default_timeout(51000)
  p.on('pageerror',lambda e:log.append(str(e)))
  p.on('console',lambda msg:print(i,msg.text[:120]) if msg.type=='warning' and ('Action' in msg.text or 'fallback' in msg.text) else None)
  p.add_init_script("""localStorage.setItem('buri.1.options',JSON.stringify({quality:0,motion:0,music:false,sound:false,botPace:2}));
  // Renderer is exercised separately in net.py. Avoid three concurrent software rasterizers.
  for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced'])WebGL2RenderingContext.prototype[name]=()=>{};""")
  p.goto(link,wait_until='domcontentloaded',timeout=88000)
  until(p,'window.portQA')
  if link!=url:
   p.click('#joinRoom')
   until(p,'portQA.online?.seat==='+str(i)+' && portQA.online.access')
  return p
 def status(p):return p.evaluate('portQA.online')
 def equal():
  games=[p.evaluate('portQA.game') for p in pages]
  for g in games:g.pop('time',None)  # Local elapsed playtime includes menu and rendering delay.
  assert games[0]==games[1]==games[2], [k for k in games[0] if not games[0][k]==games[1].get(k)==games[2].get(k)]
 def wait_all(expr):
  for p in pages:until(p,expr)

 try:
  h=new(0)
  h.evaluate('portQA.create(0,182);portQA.play()')
  h.click('#netBar');h.click('#hostRoom')
  invite=url+'#'+h.input_value('#roomLink').split('#')[1]
  h.click('#toBoard')
  g=new(1,invite);z=new(2,invite)
  wait_all("portQA.online?.roster.every(t=>t==='here')")
  h.click('#netBar');h.click('#arcadeRoom');h.select_option('#roomArena','3');h.click('#goArena')
  wait_all("portQA.trial?.phase==='intro'")
  h.click('[data-act="ch:start"]')
  wait_all("portQA.trial?.time>.2")
  print('Measuring canvas transforms from guest key presses')
  data=g.evaluate("""async ()=>{
   let times=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),frame=()=>new Promise(r=>requestAnimationFrame(r))
   const t=portQA.trial,p=t.game.players[1],obj=t.channel.cast[1].root
   const fire=(type,code)=>document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code}))
   for(let i=0;i<14;i++){
    const dx=p.x>0?-1:1,code=dx>0?'KeyD':'KeyA'
    await sleep(220+Math.random()*83)
    let start=performance.now(),x=obj.position.x,px=p.x,view=0,sim=0
    fire('keydown',code)
    while(!(sim&&view)&&performance.now()-start<2250){
     await frame()
     if(!view&&(obj.position.x-x)*dx>.023)view=performance.now()-start
     if(!sim&&(p.x-px)*dx>.023)sim=performance.now()-start
    }
    await sleep(106)
    fire('keyup',code)
    times.push([Math.round(view),Math.round(sim)])
    await sleep(187)
   }
   return times
  }""")
  print('Movement samples',data)
  assert all(t[0] and t[1] for t in data)
  h.evaluate("portQA.call('ch:pause')")
  wait_all("portQA.trial.paused")
  states=[p.evaluate('[portQA.trial.time,portQA.trial.pts,portQA.trial.game.players.map(v=>[v.x,v.y,v.z,v.cool,v.bot])]') for p in pages]
  assert states[0]==states[1]==states[2],states
  h.evaluate("portQA.call('ch:quit');portQA.call('ch:giveup');portQA.call('ch:finish')")
  wait_all('!portQA.trial&&portQA.game.phase==="ready"&&portQA.online.access')
  def act(cmd):
   p=pages[status(h)['actor']]
   ms=p.evaluate("""async cmd=>{
    const rev=portQA.online.rev,at=performance.now()
    portQA.call(cmd)
    while(portQA.online.rev===rev&&performance.now()-at<5500)await new Promise(r=>requestAnimationFrame(r))
    if(portQA.online.rev===rev)throw Error('No commit for '+cmd)
    return Math.round(performance.now()-at)
   }""",cmd)
   rev=status(p)['rev']
   wait_all("portQA.online.rev==="+str(rev)+" && portQA.online.access")
   return ms
  act('roll');act('move:2');act('land:bid')
  host=[];other=[]
  for i in range(12):
   (host if status(h)['actor']==0 else other).append(act('bid:'+str(50+5*i)))
  equal()
  print('Auction commands (ms)',host,other)
  results={'movement':median(t[0] for t in data),'engine':median(t[1] for t in data),'own':median(host),'guest':median(other),'samples':data,'hostBids':host,'guestBids':other}
  print('Medians ms', {k:v for k,v in results.items() if isinstance(v,(int,float))})
  Path('qa/lag-'+label+'.json').write_text(json.dumps(results))
  h.click('#netBar');h.click('#stopRoom');h.click('#confirmClose')
  wait_all('!portQA.online')
  assert not log,log
  print('PASS')
 except Exception:
  print('Errors',log[:3])
  for p in pages:
   try:
    if p and not p.is_closed():print('State',p.evaluate('[portQA.online,portQA.game?.phase,portQA.trial?.phase,portQA.trial?.time,portQA.trial?.paused,document.body.innerText.slice(-210)]'))
   except Exception:pass
  raise
 finally:b.close()
srv.shutdown()
